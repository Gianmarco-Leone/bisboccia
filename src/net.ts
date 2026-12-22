// Connessione peer-to-peer con PeerJS, topologia a stella:
// l'host tiene l'elenco dei giocatori e lo stato, i client parlano solo con l'host.

import Peer, { type DataConnection, type PeerOptions } from 'peerjs'
import type { Game } from './games.ts'
import { saveHost } from './session.ts'
import { sameName } from './util.ts'

/** Prefisso fisso del progetto, per non scontrarsi con altri siti sul server pubblico di PeerJS. */
const PEER_PREFIX = 'bisboccia-q7m2x9-'

export interface PlayerInfo {
  name: string
  connected: boolean
  isHost: boolean
}

/** Messaggi dall'host ai giocatori. */
export type HostMessage =
  | { type: 'welcome'; gameId: string; name: string; started: boolean }
  | { type: 'rejected'; reason: string }
  | { type: 'replaced' } // lo stesso giocatore è entrato da un'altra finestra
  | { type: 'players'; players: PlayerInfo[] }
  | { type: 'started' }
  | { type: 'game'; data: unknown }
  | { type: 'ping' }

/** Messaggi dai giocatori all'host. */
export type ClientMessage =
  | { type: 'join'; name: string; deviceId: string }
  | { type: 'game'; data: unknown }
  | { type: 'ping' }

/** Ogni quanto ci si scambia un "ping" per capire se l'altro è ancora collegato. */
const PING_MS = 4000
/** Dopo quanto silenzio una connessione si considera persa. */
const TIMEOUT_MS = 15000

/** Attesa massima tra un tentativo automatico di ricollegarsi e il successivo. */
const MAX_RETRY_MS = 60000

/**
 * Quanto aspettare prima di riprovare: raddoppia a ogni tentativo fallito, fino a un minuto.
 * Il server pubblico di PeerJS blocca per un po' chi fa troppe richieste (errore 429), e
 * tutti i dispositivi sulla stessa Wi-Fi contano come uno solo: per questo aggiungo un po'
 * di caso, così non riprovano tutti nello stesso istante.
 */
export function retryDelay(attempt: number, firstMs: number): number {
  return Math.min(firstMs * 2 ** attempt, MAX_RETRY_MS) * (1 + Math.random() * 0.3)
}

/** Spiega in parole semplici perché il collegamento non è riuscito. */
export function connectionProblem(err: unknown): string {
  // L'errore vero resta nella Console del browser.
  console.error('Collegamento non riuscito:', err)
  if (!navigator.onLine) return 'Sembra che non ci sia internet. Controlla la connessione e riprova.'
  const type = (err as { type?: string }).type ?? ''
  if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(type)) {
    return 'Il servizio che collega i dispositivi non risponde. Se internet funziona, aspetta qualche minuto e riprova.'
  }
  if ((err as Error).message === 'timeout') {
    // Il codice esiste e il server risponde, ma i due dispositivi non riescono a parlarsi.
    return 'La partita non risponde a questo dispositivo. Controlla che siate sulla stessa rete Wi-Fi e senza VPN, poi riprova.'
  }
  return 'Qualcosa è andato storto. Controlla la connessione a internet e riprova.'
}

/** Identificativo di questo dispositivo: serve a riconoscere chi rientra. */
function deviceId(): string {
  const key = 'bisboccia-dispositivo'
  let id = localStorage.getItem(key)
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36)
    localStorage.setItem(key, id)
  }
  return id
}

function randomCode(): string {
  return String(Math.floor(Math.random() * 10000)).padStart(4, '0')
}

// ---------------------------------------------------------------------------
// Host
// ---------------------------------------------------------------------------

interface HostPlayer {
  name: string
  deviceId: string
  conn: DataConnection | null // null = l'host stesso, o giocatore non collegato
  isHost: boolean
}

export class Host {
  code = ''
  started = false
  private peer!: Peer
  private players: HostPlayer[] = []
  private lastSeen = new Map<DataConnection, number>()
  private timer = 0
  private closed = false

  /** Chiamato ogni volta che la lista dei giocatori cambia. */
  onPlayers: (players: PlayerInfo[]) => void = () => {}
  /** Chiamato quando un giocatore manda un messaggio di gioco. */
  onGameMessage: (from: string, data: unknown) => void = () => {}
  /** Chiamato quando un giocatore entra (anche se rientra). */
  onJoin: (name: string) => void = () => {}
  /** Decide se un giocatore nuovo può entrare: restituisce il motivo del rifiuto, o null. */
  canJoin: (name: string) => string | null = () => null
  /** Stato del gioco da salvare con la partita (lo aggiorna il gioco, poi chiama `save()`). */
  gameState: unknown = undefined

  readonly game: Game

  constructor(game: Game, hostName: string | null) {
    this.game = game
    if (hostName) this.players.push({ name: hostName, deviceId: deviceId(), conn: null, isHost: true })
  }

  get hostName(): string | null {
    return this.players.find((p) => p.isHost)?.name ?? null
  }

  /** Rimette i giocatori di una partita salvata, scollegati finché non rientrano. */
  restore(players: { name: string; deviceId: string }[]): void {
    for (const p of players) this.players.push({ ...p, conn: null, isHost: false })
  }

  /**
   * Apre la partita. Senza `code` cerca un codice libero; con `code` riapre quella
   * partita, riprovando per un po' se il codice risulta ancora occupato (dopo un
   * refresh il server di PeerJS può metterci qualche secondo a liberarlo).
   */
  async open(code?: string): Promise<string> {
    for (let attempt = 0; attempt < (code ? 20 : 10); attempt++) {
      const tryCode = code ?? randomCode()
      try {
        this.peer = await openPeer(PEER_PREFIX + tryCode)
        this.code = tryCode
        this.listen()
        this.save()
        return tryCode
      } catch (err) {
        if ((err as { type?: string }).type !== 'unavailable-id') throw err
        // Codice occupato: con un codice nuovo ne provo un altro, altrimenti aspetto e riprovo.
        if (code) await new Promise((r) => setTimeout(r, 2000))
      }
    }
    throw new Error('Nessun codice libero trovato')
  }

  get playerList(): PlayerInfo[] {
    return this.players.map((p) => ({
      name: p.name,
      connected: p.isHost || !!p.conn?.open,
      isHost: p.isHost,
    }))
  }

  start(): void {
    this.started = true
    this.broadcast({ type: 'started' })
    this.save()
  }

  /** Salva la partita sul dispositivo, per riprenderla dopo un refresh. */
  save(): void {
    if (this.closed) return // partita chiusa con "Esci": non va più salvata
    saveHost({
      gameId: this.game.id,
      code: this.code,
      hostName: this.hostName,
      players: this.players.filter((p) => !p.isHost).map((p) => ({ name: p.name, deviceId: p.deviceId })),
      started: this.started,
      game: this.gameState,
    })
  }

  /** Manda un messaggio di gioco a tutti i giocatori collegati. */
  sendGame(data: unknown): void {
    this.broadcast({ type: 'game', data })
  }

  /** Manda un messaggio di gioco a un solo giocatore. */
  sendGameTo(name: string, data: unknown): void {
    const p = this.players.find((x) => sameName(x.name, name))
    if (p?.conn?.open) p.conn.send({ type: 'game', data } satisfies HostMessage)
  }

  close(): void {
    this.closed = true
    clearInterval(this.timer)
    this.peer?.destroy()
  }

  private listen(): void {
    // Se perdo il server di segnalazione le connessioni restano, ma mi ricollego
    // per poter accettare nuovi giocatori. Se non riesce, aspetto sempre di più.
    let attempt = 0
    let openSince = Date.now()
    this.peer.on('open', () => {
      openSince = Date.now()
    })
    this.peer.on('disconnected', () => {
      // Riparto dall'attesa breve solo se il collegamento era rimasto su per un po'.
      if (openSince && Date.now() - openSince > MAX_RETRY_MS) attempt = 0
      openSince = 0
      setTimeout(() => {
        if (!this.peer.destroyed) this.peer.reconnect()
      }, retryDelay(attempt++, 1000))
    })
    this.peer.on('connection', (conn) => {
      this.lastSeen.set(conn, Date.now())
      conn.on('data', (raw) => {
        this.lastSeen.set(conn, Date.now())
        this.handle(conn, raw as ClientMessage)
      })
      conn.on('close', () => this.changed())
      conn.on('error', () => this.changed())
    })
    // Ping a tutti e chiusura delle connessioni rimaste in silenzio troppo a lungo
    // (i telefoni con lo schermo spento spesso spariscono senza avvisare).
    this.timer = window.setInterval(() => {
      const now = Date.now()
      for (const [conn, seen] of this.lastSeen) {
        if (!conn.open || now - seen > TIMEOUT_MS) {
          this.lastSeen.delete(conn)
          if (conn.open) conn.close()
          this.changed()
        }
      }
      this.broadcast({ type: 'ping' })
    }, PING_MS)
  }

  private handle(conn: DataConnection, msg: ClientMessage): void {
    if (msg.type === 'join') {
      this.join(conn, msg.name, msg.deviceId)
      return
    }
    const player = this.players.find((p) => p.conn === conn)
    if (player && msg.type === 'game') this.onGameMessage(player.name, msg.data)
  }

  private join(conn: DataConnection, name: string, device: string): void {
    const reject = (reason: string) => {
      conn.send({ type: 'rejected', reason } satisfies HostMessage)
      setTimeout(() => conn.close(), 500)
    }

    const existing = this.players.find((p) => sameName(p.name, name))
    if (existing) {
      if (existing.isHost) return reject('Questo nome è già usato da chi ha creato la partita.')
      if (existing.conn?.open && existing.deviceId !== device) {
        return reject('Questo nome è già usato da un altro giocatore. Scegline un altro.')
      }
      // Rientro: lo stesso giocatore si ricollega e riprende il suo posto.
      // Se la vecchia finestra è ancora aperta la avviso, così non prova a riprendersi il posto.
      const old = existing.conn
      if (old && old !== conn) {
        if (old.open) old.send({ type: 'replaced' } satisfies HostMessage)
        setTimeout(() => old.close(), 500)
      }
      existing.conn = conn
      existing.deviceId = device
    } else {
      if (this.players.length >= this.game.maxPlayers) {
        return reject(`La partita è piena (massimo ${this.game.maxPlayers} giocatori).`)
      }
      const reason = this.canJoin(name)
      if (reason) return reject(reason)
      this.players.push({ name, deviceId: device, conn, isHost: false })
    }

    const player = existing ?? this.players[this.players.length - 1]
    conn.send({
      type: 'welcome',
      gameId: this.game.id,
      name: player.name,
      started: this.started,
    } satisfies HostMessage)
    this.changed()
    this.onJoin(player.name)
  }

  private changed(): void {
    const players = this.playerList
    this.broadcast({ type: 'players', players })
    this.onPlayers(players)
    this.save()
  }

  private broadcast(msg: HostMessage): void {
    for (const p of this.players) {
      if (p.conn?.open) p.conn.send(msg)
    }
  }
}

// ---------------------------------------------------------------------------
// Giocatore (client)
// ---------------------------------------------------------------------------

export class Client {
  private peer: Peer | null = null
  private conn: DataConnection | null = null
  private closedByUs = false
  private lastSeen = 0
  private timer = 0

  onMessage: (msg: HostMessage) => void = () => {}
  /** La connessione con l'host è caduta (il giocatore può riprovare). */
  onLost: () => void = () => {}

  readonly code: string
  readonly name: string

  constructor(code: string, name: string) {
    this.code = code
    this.name = name
  }

  /**
   * Si collega all'host. Fallisce con "not-found" se la partita non esiste.
   * Si può richiamare per ricollegarsi dopo una disconnessione.
   */
  async connect(): Promise<void> {
    this.cleanup()
    this.closedByUs = false
    const peer = await openPeer()
    this.peer = peer

    await new Promise<void>((resolve, reject) => {
      const conn = peer.connect(PEER_PREFIX + this.code, { reliable: true })
      const timer = setTimeout(() => {
        const pc = conn.peerConnection
        console.error('Collegamento diretto non riuscito. ICE:', pc?.iceConnectionState, pc?.iceGatheringState)
        fail(new Error('timeout'))
      }, 10000)
      // L'errore di PeerJS passa com'è, così il messaggio può spiegarne il motivo.
      const onPeerError = (err: Error & { type?: string }) => {
        fail(err.type === 'peer-unavailable' ? new Error('not-found') : err)
      }
      const fail = (err: Error) => {
        clearTimeout(timer)
        peer.destroy()
        reject(err)
      }
      peer.on('error', onPeerError)
      conn.on('open', () => {
        clearTimeout(timer)
        peer.off('error', onPeerError)
        this.conn = conn
        this.lastSeen = Date.now()
        conn.on('data', (raw) => {
          this.lastSeen = Date.now()
          const msg = raw as HostMessage
          if (msg.type !== 'ping') this.onMessage(msg)
        })
        conn.on('close', () => this.lost())
        conn.on('error', () => this.lost())
        conn.send({ type: 'join', name: this.name, deviceId: deviceId() } satisfies ClientMessage)
        this.timer = window.setInterval(() => {
          if (Date.now() - this.lastSeen > TIMEOUT_MS) return this.lost()
          if (conn.open) conn.send({ type: 'ping' } satisfies ClientMessage)
        }, PING_MS)
        resolve()
      })
    })
  }

  sendGame(data: unknown): void {
    if (this.conn?.open) this.conn.send({ type: 'game', data } satisfies ClientMessage)
  }

  close(): void {
    this.closedByUs = true
    this.cleanup()
  }

  private cleanup(): void {
    clearInterval(this.timer)
    this.conn = null
    this.peer?.destroy()
    this.peer = null
  }

  private lost(): void {
    if (this.closedByUs || !this.conn) return
    this.cleanup()
    this.onLost()
  }
}

// ---------------------------------------------------------------------------

/**
 * Server per collegare i dispositivi (ICE). Lo STUN di Google basta quando i dispositivi
 * si possono parlare direttamente (es. stessa Wi-Fi). Con i dati mobili (4G/5G) serve un
 * server ponte TURN: indirizzi e credenziali arrivano dalle variabili d'ambiente
 * VITE_TURN_URLS (separati da virgola), VITE_TURN_USERNAME e VITE_TURN_CREDENTIAL.
 * Senza variabili si usa solo lo STUN. Vedi README, sezione "Server TURN".
 */
function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }]
  const urls = (import.meta.env.VITE_TURN_URLS ?? '')
    .split(',')
    .map((u: string) => u.trim())
    .filter(Boolean)
  if (urls.length) {
    servers.push({
      urls,
      username: import.meta.env.VITE_TURN_USERNAME,
      credential: import.meta.env.VITE_TURN_CREDENTIAL,
    })
  }
  return servers
}

/**
 * Server di segnalazione. In sviluppo è quello locale di docker-compose.yml, sullo stesso
 * indirizzo da cui è aperto il sito; nel sito pubblicato è sempre quello pubblico di PeerJS.
 */
function signalingServer(): PeerOptions {
  const port = import.meta.env.VITE_PEER_PORT
  if (!import.meta.env.DEV || !port) return {}
  return { host: location.hostname, port: Number(port), path: '/', secure: false }
}

/** Crea un Peer e aspetta che sia registrato sul server di segnalazione. */
function openPeer(id?: string): Promise<Peer> {
  return new Promise((resolve, reject) => {
    const options = { ...signalingServer(), config: { iceServers: iceServers() } }
    const peer = id ? new Peer(id, options) : new Peer(options)
    const onError = (err: unknown) => {
      peer.destroy()
      reject(err)
    }
    peer.once('open', () => {
      peer.off('error', onError)
      resolve(peer)
    })
    peer.once('error', onError)
  })
}
