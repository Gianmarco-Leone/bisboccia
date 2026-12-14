// Connessione peer-to-peer con PeerJS, topologia a stella:
// l'host tiene l'elenco dei giocatori e lo stato, i client parlano solo con l'host.

import Peer, { type DataConnection } from 'peerjs'
import type { Game } from './games.ts'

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

function sameName(a: string, b: string): boolean {
  return a.toLocaleLowerCase('it') === b.toLocaleLowerCase('it')
}

// ---------------------------------------------------------------------------
// Host
// ---------------------------------------------------------------------------

interface HostPlayer {
  name: string
  deviceId: string
  conn: DataConnection | null // null = l'host stesso
}

export class Host {
  code = ''
  started = false
  private peer!: Peer
  private players: HostPlayer[] = []
  private lastSeen = new Map<DataConnection, number>()
  private timer = 0

  /** Chiamato ogni volta che la lista dei giocatori cambia. */
  onPlayers: (players: PlayerInfo[]) => void = () => {}
  /** Chiamato quando un giocatore manda un messaggio di gioco. */
  onGameMessage: (from: string, data: unknown) => void = () => {}
  /** Chiamato quando un giocatore entra (anche se rientra). */
  onJoin: (name: string) => void = () => {}

  readonly game: Game

  constructor(game: Game, hostName: string | null) {
    this.game = game
    if (hostName) this.players.push({ name: hostName, deviceId: deviceId(), conn: null })
  }

  /** Apre la partita e trova un codice libero. */
  async open(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = randomCode()
      try {
        this.peer = await openPeer(PEER_PREFIX + code)
        this.code = code
        this.listen()
        return code
      } catch (err) {
        if ((err as { type?: string }).type !== 'unavailable-id') throw err
        // Codice già usato da un'altra partita: ne provo un altro.
      }
    }
    throw new Error('Nessun codice libero trovato')
  }

  get playerList(): PlayerInfo[] {
    return this.players.map((p) => ({
      name: p.name,
      connected: p.conn === null || p.conn.open,
      isHost: p.conn === null,
    }))
  }

  start(): void {
    this.started = true
    this.broadcast({ type: 'started' })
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
    clearInterval(this.timer)
    this.peer?.destroy()
  }

  private listen(): void {
    // Se perdo il server di segnalazione le connessioni restano, ma mi ricollego
    // per poter accettare nuovi giocatori.
    this.peer.on('disconnected', () => {
      setTimeout(() => {
        if (!this.peer.destroyed) this.peer.reconnect()
      }, 1000)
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
      if (existing.conn === null) return reject('Questo nome è già usato da chi ha creato la partita.')
      if (existing.conn.open && existing.deviceId !== device) {
        return reject('Questo nome è già usato da un altro giocatore. Scegline un altro.')
      }
      // Rientro: lo stesso giocatore si ricollega e riprende il suo posto.
      if (existing.conn !== conn) existing.conn.close()
      existing.conn = conn
      existing.deviceId = device
    } else {
      if (this.players.length >= this.game.maxPlayers) {
        return reject(`La partita è piena (massimo ${this.game.maxPlayers} giocatori).`)
      }
      this.players.push({ name, deviceId: device, conn })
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
      const timer = setTimeout(() => fail(new Error('timeout')), 10000)
      const onPeerError = (err: { type?: string }) => {
        fail(new Error(err.type === 'peer-unavailable' ? 'not-found' : 'error'))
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

/** Crea un Peer e aspetta che sia registrato sul server di segnalazione. */
function openPeer(id?: string): Promise<Peer> {
  return new Promise((resolve, reject) => {
    const options = { config: { iceServers: iceServers() } }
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
