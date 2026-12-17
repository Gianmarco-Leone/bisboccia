// Basket: impostazioni, posizioni del canestro, tipi dei messaggi e pezzi di interfaccia
// comuni a schermo grande e telefoni. Classifica e podio usano gli stili di Disegna (dr-scores, dr-podium).

import { escapeHtml } from '../../util.ts'

/** Durata della partita a tempo, in secondi. */
export const SECONDS = 60
/** Secondi di 3-2-1 prima di iniziare. */
export const COUNTDOWN = 3

export type Kind = 'tempo' | 'tiri10' | 'tiri15'

export interface Settings {
  /** Difficile: il canestro scorre a destra e sinistra. */
  hard: boolean
  kind: Kind
}

export const DEFAULT_SETTINGS: Settings = { hard: false, kind: 'tempo' }

export const KINDS: { id: Kind; label: string }[] = [
  { id: 'tempo', label: `A tempo (${SECONDS} secondi)` },
  { id: 'tiri10', label: 'A tiri (10 tiri)' },
  { id: 'tiri15', label: 'A tiri (15 tiri)' },
]

/** Tiri della partita (0 = partita a tempo). */
export const totalShots = (kind: Kind): number => (kind === 'tiri10' ? 10 : kind === 'tiri15' ? 15 : 0)

export const settingsLabel = (s: Settings): string =>
  `${s.hard ? 'Difficile' : 'Facile'} · ${s.kind === 'tempo' ? `${SECONDS} secondi` : `${totalShots(s.kind)} tiri`}`

/** Posizione del canestro per un tiro: distanza in metri, angolo (-1 sinistra, 1 destra), partenza del movimento. */
export interface Spot {
  dist: number
  angle: number
  phase: number
}

/** Numero casuale "ripetibile": con lo stesso seme esce sempre la stessa sequenza. */
function random(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** La posizione numero `i` della partita: uguale su tutti i dispositivi che hanno lo stesso seme. */
export function spotAt(seed: number, i: number): Spot {
  const rnd = random(seed * 7919 + i * 104729)
  rnd()
  return { dist: 2.5 + rnd() * 3.5, angle: rnd() * 2 - 1, phase: rnd() }
}

export const newSeed = (): number => Math.floor(Math.random() * 1e9)

/** Carica il campo (canvas e fisica) solo quando serve. */
export const loadCourt = () => import('./court.ts')

// --- Messaggi -----------------------------------------------------------------

export type Phase = 'setup' | 'countdown' | 'play' | 'ended'

export interface PlayerScore {
  name: string
  score: number
  shots: number
  connected: boolean
  /** Gioca la partita in corso (chi entra a partita iniziata aspetta la prossima). */
  playing: boolean
}

export interface PublicState {
  phase: Phase
  settings: Settings
  seed: number
  /** Numero della partita: cambia a ogni "Rigioca". */
  round: number
  /** Secondi del 3-2-1, o secondi rimasti nella partita a tempo. */
  left: number
  players: PlayerScore[]
}

export type ToClient = { t: 'state'; s: PublicState }
/** `n` = numero del tiro (da 1), per non contare due volte lo stesso tiro. */
export type ToHost = { t: 'shot'; n: number; made: boolean; round: number }

// --- Interfaccia ---------------------------------------------------------------

/** Classifica: punti, e nella partita a tiri anche quanti tiri ha fatto ognuno. */
export function scoresHtml(s: PublicState, opts: { me?: string; flash?: Set<string> } = {}): string {
  const total = totalShots(s.settings.kind)
  const players = s.players.filter((p) => p.playing)
  if (!players.length) return '<p class="muted">Nessun giocatore.</p>'
  return `<ol class="dr-scores bk-scores">${players
    .map(
      (p) => `<li class="${p.connected ? '' : 'offline'} ${opts.flash?.has(p.name) ? 'guessed' : ''} ${p.name === opts.me ? 'qz-me' : ''}">
        <span>${escapeHtml(p.name)}${total ? ` <small class="muted">${Math.min(p.shots, total)}/${total}</small>` : ''}</span>
        <strong>${p.score}</strong>
      </li>`,
    )
    .join('')}</ol>`
}

/** Podio finale con le medaglie (a pari punti stessa posizione). */
export function podiumHtml(s: PublicState): string {
  const medals = ['🥇', '🥈', '🥉']
  const players = s.players.filter((p) => p.playing)
  return `<ol class="dr-podium">${players
    .map((p) => {
      const pos = players.findIndex((x) => x.score === p.score)
      return `<li><span>${medals[pos] ?? `${pos + 1}.`} ${escapeHtml(p.name)}</span><strong>${p.score}</strong></li>`
    })
    .join('')}</ol>`
}

/** Chi ha fatto più canestri (anche a pari merito). */
export function winners(s: PublicState): string[] {
  const players = s.players.filter((p) => p.playing)
  const top = players[0]?.score ?? 0
  return top > 0 ? players.filter((p) => p.score === top).map((p) => p.name) : []
}

/** Riga in alto durante il tiro: canestri e tempo o tiri rimasti. */
export function hudHtml(score: number, settings: Settings, shots: number, left: number | null): string {
  const total = totalShots(settings.kind)
  const right =
    total > 0
      ? `<span class="bk-hud-item">Tiro <strong>${Math.min(shots + 1, total)}</strong>/${total}</span>`
      : `<span class="bk-hud-item ${left !== null && left <= 10 ? 'hurry' : ''}">⏱ <strong>${left ?? SECONDS}</strong></span>`
  return `<span class="bk-hud-item">🏀 <strong>${score}</strong></span>${right}`
}
