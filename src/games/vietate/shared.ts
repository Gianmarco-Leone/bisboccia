// Parole vietate: tipi dei messaggi, cicalino e schermata del giocatore, condivisa tra i telefoni
// e l'host quando gioca anche lui. Timer, punti e squadre usano gli stili di Disegna, Quiz e Mimo.

import { escapeHtml } from '../../util.ts'
import type { Card } from './cards.ts'

/**
 * setup: impostazioni; ready: chi spiega preme "Via!"; playing: si spiega, il tempo scorre;
 * result: riepilogo del turno; ended: classifica finale.
 */
export type Phase = 'setup' | 'ready' | 'playing' | 'result' | 'ended'
/** ok: indovinata; pass: passata; buzz: detta una parola vietata; time: tempo scaduto su questa carta. */
export type Outcome = 'ok' | 'pass' | 'buzz' | 'time'

export interface Settings {
  /** Chi ha creato la partita gioca anche lui (altrimenti il suo schermo fa da tabellone). */
  hostPlays: boolean
  seconds: 45 | 60 | 90
  rounds: 1 | 2 | 3
  /** Numero di squadre. */
  teams: number
}

export const TEAMS = [
  { emoji: '🔴', name: 'Rossi' },
  { emoji: '🔵', name: 'Blu' },
  { emoji: '🟢', name: 'Verdi' },
  { emoji: '🟡', name: 'Gialli' },
]

export const teamLabel = (t: number) => `${TEAMS[t].emoji} ${TEAMS[t].name}`

/**
 * Lancio prima del "Via!": none = da fare; spinning = le parole scorrono;
 * normal / double = il turno dura il tempo impostato o il doppio.
 */
export type Spin = 'none' | 'spinning' | 'normal' | 'double'
/** Quanto scorrono le parole del lancio, in millisecondi. */
export const SPIN_MS = 3000
const SPIN_WORDS = { normal: 'Standard', double: 'Tempo doppio' }

/** "Passo" a disposizione in ogni turno. */
export const PASSES = 3
/** Secondi del riepilogo prima del turno dopo. */
export const RESULT_SECONDS = 8

export interface PlayerRow {
  name: string
  connected: boolean
  team: number
}

export interface TeamRow {
  team: number
  score: number
  members: string[]
}

/** Una carta del turno e come è finita (by = chi ha premuto il cicalino). */
export interface LogRow {
  word: string
  outcome: Outcome
  by?: string
}

/** Stato della partita che l'host manda a tutti (ogni secondo mentre si spiega). */
export interface PublicState {
  phase: Phase
  /** Giro in corso (da 1) e giri totali. */
  round: number
  rounds: number
  speaker: string
  speakerTeam: number
  /** Lancio del turno (prima del "Via!"). */
  spin: Spin
  left: number
  /** Durata del turno: il tempo impostato, o il doppio se il lancio dice "Tempo doppio". */
  seconds: number
  /** Secondi al turno dopo, nel riepilogo. */
  next: number
  /** Carte del turno in corso (o appena finito). */
  log: LogRow[]
  /** Cicalini premuti dall'inizio: quando cresce, suona su tutti i dispositivi. */
  buzzes: number
  players: PlayerRow[]
  teams: TeamRow[]
}

/** La carta, solo per chi spiega e per le squadre avversarie. */
export interface Mine {
  card: Card | null
  passes: number
}

export type ToClient = { t: 'state'; s: PublicState; mine: Mine }

/** I bottoni mandano la parola della carta: così un doppio tocco non vale per la carta dopo. */
export type ToHost = { t: 'spin' } | { t: 'go' } | { t: 'ok'; word: string } | { t: 'pass'; word: string } | { t: 'buzz'; word: string }

/** Mescola un elenco (Fisher-Yates), restituendone una copia. */
export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Punti fatti nel turno: +1 per ogni indovinata, -1 per ogni cicalino. */
export const turnPoints = (log: LogRow[]) => log.filter((r) => r.outcome === 'ok').length - log.filter((r) => r.outcome === 'buzz').length

const signed = (n: number) => (n > 0 ? `+${n}` : String(n))

// --- Cicalino ----------------------------------------------------------------------

let audio: AudioContext | null = null

/** I browser fanno suonare solo dopo un tocco: l'audio si prepara al primo tocco sulla pagina. */
function unlockAudio(): void {
  if (!audio) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    audio = new AC()
  }
  if (audio.state === 'suspended') audio.resume().catch(() => {})
}
addEventListener('pointerdown', unlockAudio, { passive: true })

/** Suono del cicalino (generato dal browser, nessun file) e vibrazione dove c'è. */
export function buzzer(): void {
  navigator.vibrate?.(400)
  if (!audio) return
  const t = audio.currentTime
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = 'square'
  osc.frequency.setValueAtTime(190, t)
  osc.frequency.setValueAtTime(150, t + 0.2)
  gain.gain.setValueAtTime(0.2, t)
  gain.gain.setValueAtTime(0.2, t + 0.5)
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t + 0.7)
}

// --- Pezzi di interfaccia ------------------------------------------------------------

const nextText = (s: PublicState) => (s.phase === 'result' && s.next > 0 ? `Prossimo turno tra ${s.next}…` : '')

/**
 * Aggiorna solo timer e conto alla rovescia, senza ridisegnare (così i bottoni restano
 * toccabili). Restituisce false se la schermata va ridisegnata da capo.
 */
export function tick(el: HTMLElement, s: PublicState, key: string): boolean {
  if (el.dataset.pvKey !== key) {
    el.dataset.pvKey = key
    return false
  }
  el.querySelectorAll<HTMLElement>('.pv-timer').forEach((t) => {
    t.textContent = s.phase === 'playing' ? String(s.left) : ''
    t.classList.toggle('hurry', s.phase === 'playing' && s.left <= 10)
  })
  el.querySelectorAll<HTMLElement>('.pv-next').forEach((n) => (n.textContent = nextText(s)))
  return true
}

export const timerHtml = (s: PublicState) =>
  `<div class="dr-timer mm-timer pv-timer ${s.phase === 'playing' && s.left <= 10 ? 'hurry' : ''}">${s.phase === 'playing' ? s.left : ''}</div>`

/** Lancio: bottone (solo per chi spiega) e campo in cui scorrono le parole. */
export function rollHtml(s: PublicState, button: boolean): string {
  const text = s.spin === 'normal' || s.spin === 'double' ? SPIN_WORDS[s.spin] : s.spin === 'spinning' ? SPIN_WORDS.normal : '?'
  return `
    <div class="pv-roll">
      ${button ? `<button id="spin" class="btn btn-secondary" type="button" ${s.spin === 'none' ? '' : 'disabled'}>🎲 Lancia</button>` : ''}
      <div class="pv-reel pv-reel-${s.spin}" aria-live="polite">${text}</div>
    </div>`
}

/** Fa scorrere le parole nel campo del lancio, rallentando, finché arriva il risultato dall'host. */
export function animateReel(root: HTMLElement): void {
  const reel = root.querySelector<HTMLElement>('.pv-reel-spinning')
  if (!reel || reel.dataset.anim) return
  reel.dataset.anim = '1'
  let delay = 60
  let i = 0
  const step = () => {
    if (!reel.isConnected || !reel.classList.contains('pv-reel-spinning')) return
    i++
    reel.textContent = i % 2 ? SPIN_WORDS.double : SPIN_WORDS.normal
    delay = Math.min(delay * 1.1, 420)
    setTimeout(step, delay)
  }
  setTimeout(step, delay)
}

/** Testo del risultato del lancio. */
export const spinText = (s: PublicState) =>
  s.spin === 'double' ? `⏱️ Tempo doppio: ${s.seconds} secondi!` : s.spin === 'normal' ? `Turno standard: ${s.seconds} secondi.` : ''

/** Chi spiega, con la squadra. */
export const speakerLabel = (s: PublicState) => `<strong>${escapeHtml(s.speaker)}</strong> (${teamLabel(s.speakerTeam)})`

/** La carta: parola da far indovinare e parole vietate. */
export const cardHtml = (c: Card) => `
  <div class="pv-card">
    <div class="pv-word">${escapeHtml(c.word)}</div>
    <ul class="pv-banned">${c.banned.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
  </div>`

/** Punti del turno in corso. */
export const turnHtml = (s: PublicState) =>
  `<div class="pv-turn">Turno: <strong>${signed(turnPoints(s.log))}</strong>${s.spin === 'double' ? ' <small class="pv-x2">⏱️ tempo doppio</small>' : ''}</div>`

const icon = (r: LogRow) => ({ ok: '✅', pass: '⏭️', buzz: '📢', time: '⏰' })[r.outcome]

function rowText(r: LogRow): string {
  const w = `<strong>${escapeHtml(r.word)}</strong>`
  if (r.outcome === 'ok') return `${w} indovinata`
  if (r.outcome === 'pass') return `${w} passata`
  if (r.outcome === 'buzz') return `${w}: parola vietata!${r.by ? ` (cicalino di ${escapeHtml(r.by)})` : ''}`
  return `${w}: tempo scaduto`
}

/** Com'è finita l'ultima carta, per tutti (si aggiorna a ogni carta). */
export function lastHtml(s: PublicState): string {
  const r = s.log[s.log.length - 1]
  return r ? `<p class="center pv-last pv-o-${r.outcome}">${icon(r)} ${rowText(r)}</p>` : ''
}

/** Riepilogo del turno: punti e carte. */
export function summaryHtml(s: PublicState): string {
  const pts = turnPoints(s.log)
  return `
    <p class="mm-big">Fine del turno di ${speakerLabel(s)}</p>
    <div class="pv-word">${signed(pts)} ${pts === 1 || pts === -1 ? 'punto' : 'punti'} ai ${teamLabel(s.speakerTeam)}</div>
    ${
      s.log.length
        ? `<ul class="pv-log">${s.log.map((r) => `<li class="pv-o-${r.outcome}">${icon(r)} ${rowText(r)}</li>`).join('')}</ul>`
        : '<p class="muted">Nessuna carta in questo turno.</p>'
    }
    <p class="muted pv-next">${nextText(s)}</p>`
}

/** Punti delle squadre con i nomi dei giocatori. */
export function scoresHtml(s: PublicState, me = ''): string {
  const live = s.phase !== 'setup' && s.phase !== 'ended'
  return `<ol class="dr-scores qz-teams">${s.teams
    .map(
      (t) => `<li class="${live && t.team === s.speakerTeam ? 'guessed' : ''}">
        <span>${teamLabel(t.team)}<small class="mm-members">${t.members
          .map((n) => {
            const p = s.players.find((x) => x.name === n)
            const tag = live && n === s.speaker ? ' <small class="bf-tag">spiega</small>' : ''
            return `<span class="${p?.connected ? '' : 'offline'} ${n === me ? 'qz-me' : ''}">${escapeHtml(n)}${tag}</span>`
          })
          .join('')}</small></span>
        ${s.phase === 'setup' ? '' : `<strong>${t.score}</strong>`}
      </li>`,
    )
    .join('')}</ol>`
}

/** Classifica finale con il podio. */
export function podiumHtml(s: PublicState): string {
  const medals = ['🥇', '🥈', '🥉']
  return `<ol class="dr-podium">${s.teams
    .map((t, i) => `<li><span>${medals[i] ?? `${i + 1}.`} ${teamLabel(t.team)}</span><strong>${t.score}</strong></li>`)
    .join('')}</ol>`
}

/** Squadre vincitrici (anche a pari merito). */
export function winners(s: PublicState): string[] {
  const top = Math.max(...s.teams.map((t) => t.score))
  return s.teams.filter((t) => t.score === top).map((t) => teamLabel(t.team))
}

export const winnersText = (w: string[]) => (w.length > 1 ? `Pari merito: ${w.join(', ')}` : `Vincono i ${w[0]}!`)

// --- Schermo sempre acceso per chi spiega ---------------------------------------------

let lock: { release: () => Promise<void> } | null = null

/** Chi spiega tiene il telefono in mano senza toccarlo a lungo: lo schermo non si spegne. */
export function keepAwake(on: boolean): void {
  const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
  if (on && !lock && nav.wakeLock) {
    nav.wakeLock
      .request('screen')
      .then((l) => (lock = l))
      .catch(() => {})
  } else if (!on && lock) {
    lock.release().catch(() => {})
    lock = null
  }
}

// --- Schermata del giocatore -----------------------------------------------------

export interface Actions {
  send: (msg: ToHost) => void
}

/**
 * Schermata del giocatore (telefono, o host che gioca).
 * `extra` = bottoni in più (es. per l'host che gioca), con la funzione che li collega.
 */
export function playerView(
  el: HTMLElement,
  s: PublicState,
  mine: Mine,
  me: string,
  act: Actions,
  extra: { html: string; bind: (el: HTMLElement) => void } = { html: '', bind: () => {} },
): void {
  const iSpeak = s.speaker === me
  const myTeam = s.players.find((p) => p.name === me)?.team ?? null
  const mate = myTeam === s.speakerTeam
  keepAwake(iSpeak && (s.phase === 'ready' || s.phase === 'playing'))
  const key = JSON.stringify(['p', s.phase, s.round, s.speaker, s.spin, s.log.length, s.players, s.teams, mine, extra.html])
  if (tick(el, s, key)) return

  let main = ''
  if (s.phase === 'setup') {
    main = `
      <div class="center">
        <h2>🤐 Parole vietate</h2>
        <p>Aspettiamo che inizi la partita.</p>
        ${myTeam !== null ? `<p class="mm-big">Sei nei <strong>${teamLabel(myTeam)}</strong></p>` : ''}
        <p class="muted">A turno qualcuno fa indovinare più parole possibile alla sua squadra, senza dire
        le parole vietate. Le altre squadre vedono la carta e suonano il cicalino se sentono una parola vietata.</p>
      </div>`
  } else if (s.phase === 'ready') {
    main = iSpeak
      ? `
        <p class="center mm-big">🗣️ Tocca a te spiegare!</p>
        <p class="center">${
          s.spin === 'none' ? 'Prima lancia: il turno può essere standard o a tempo doppio.' : s.spin === 'spinning' ? 'Vediamo…' : `<strong>${spinText(s)}</strong>`
        }</p>
        ${rollHtml(s, true)}
        <p class="center muted">Fai indovinare più parole possibile ai ${teamLabel(s.speakerTeam)}.
        Non dire le parole vietate e nemmeno un pezzo della parola. Puoi passare ${PASSES} volte.</p>
        <button id="go" class="btn btn-wide mm-ok" type="button" ${s.spin === 'normal' || s.spin === 'double' ? '' : 'disabled'}>▶️ Via!</button>`
      : `
        <p class="center mm-big">🗣️ Sta per spiegare ${speakerLabel(s)}</p>
        ${rollHtml(s, false)}
        <p class="center">${spinText(s)}</p>
        <p class="center muted">${
          mate
            ? 'Preparati a indovinare a voce!'
            : 'Tu controlli: vedrai la carta e premi 📢 se senti una parola vietata.'
        }</p>`
  } else if (s.phase === 'playing') {
    if (iSpeak && mine.card) {
      main = `
        <div class="mm-acting">${timerHtml(s)}${turnHtml(s)}</div>
        ${cardHtml(mine.card)}
        <button id="ok" class="btn btn-wide mm-ok" type="button">✅ Indovinata!</button>
        <button id="pass" class="btn btn-secondary btn-wide" type="button" ${mine.passes ? '' : 'disabled'}>⏭️ Passo (${
          mine.passes === 1 ? 'ne resta 1' : `ne restano ${mine.passes}`
        })</button>
        ${lastHtml(s)}`
    } else if (!mate && mine.card) {
      main = `
        <p class="center">Spiega ${speakerLabel(s)}: controlla le parole vietate!</p>
        <div class="mm-acting">${timerHtml(s)}${turnHtml(s)}</div>
        ${cardHtml(mine.card)}
        <button id="buzz" class="btn btn-wide pv-buzz" type="button">📢 Vietata!</button>
        ${lastHtml(s)}`
    } else {
      main = `
        <p class="center mm-big">🗣️ Spiega ${speakerLabel(s)}</p>
        <div class="mm-acting">${timerHtml(s)}${turnHtml(s)}</div>
        <p class="center mm-big">Indovina a voce!</p>
        ${lastHtml(s)}`
    }
  } else if (s.phase === 'result') {
    main = `<div class="center">${summaryHtml(s)}</div>`
  } else {
    main = `
      <div class="center">
        <h2>🏆 ${winnersText(winners(s))}</h2>
        ${podiumHtml(s)}
      </div>`
  }

  el.innerHTML = `
    <div class="narrow mm-play pv-play">
      ${s.phase === 'setup' ? '' : `<div class="bf-round">Giro ${s.round} di ${s.rounds}</div>`}
      ${main}
      ${extra.html}
      ${s.phase === 'ended' ? '' : `<h3>${s.phase === 'setup' ? 'Squadre' : 'Punti'}</h3>${scoresHtml(s, me)}`}
    </div>`

  const word = mine.card?.word ?? ''
  /** Un tocco solo per carta: il bottone si spegne finché non arriva la carta dopo. */
  const press = (id: string, msg: ToHost) =>
    el.querySelector<HTMLButtonElement>(id)?.addEventListener('click', (e) => {
      el.querySelectorAll<HTMLButtonElement>('#ok, #pass, #buzz').forEach((b) => (b.disabled = true))
      ;(e.currentTarget as HTMLButtonElement).disabled = true
      act.send(msg)
    })
  press('#ok', { t: 'ok', word })
  press('#pass', { t: 'pass', word })
  press('#buzz', { t: 'buzz', word })
  el.querySelector('#go')?.addEventListener('click', () => act.send({ t: 'go' }))
  el.querySelector<HTMLButtonElement>('#spin')?.addEventListener('click', (e) => {
    ;(e.currentTarget as HTMLButtonElement).disabled = true
    act.send({ t: 'spin' })
  })
  animateReel(el)
  extra.bind(el)
}
