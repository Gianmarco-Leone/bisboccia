// Quiz a squadre: tipi dei messaggi e pezzi di interfaccia comuni a schermo grande e telefoni.
// Timer, classifica e podio usano gli stili di Disegna e indovina (dr-timer, dr-scores, dr-podium).

import { escapeHtml } from '../../util.ts'

export type Phase = 'setup' | 'question' | 'reveal' | 'paused' | 'ended'
export type Mode = 'singoli' | 'squadre'

export interface Settings {
  /** Categorie scelte (id di CATEGORIES). */
  categories: string[]
  /** Domande per partita. */
  count: number
  /** Secondi per rispondere. */
  seconds: number
  /** Numero di squadre (solo in modalità squadre). */
  teams: number
}

export const TEAMS = [
  { emoji: '🔴', name: 'Rossi' },
  { emoji: '🔵', name: 'Blu' },
  { emoji: '🟢', name: 'Verdi' },
  { emoji: '🟡', name: 'Gialli' },
]

/** Lettere e colori delle 4 risposte. */
export const LETTERS = ['A', 'B', 'C', 'D']

export interface PlayerScore {
  name: string
  score: number
  connected: boolean
  /** Squadra (indice di TEAMS), null se si gioca ognuno per sé. */
  team: number | null
  /** Ha già risposto alla domanda in corso. */
  answered: boolean
  /** Punti presi con l'ultima domanda (solo quando si svela la risposta). */
  gained: number | null
}

export interface TeamScore {
  team: number
  /** Media dei punti dei giocatori della squadra. */
  score: number
  members: string[]
}

/** Stato mandato a tutti ogni secondo. */
export interface PublicState {
  phase: Phase
  mode: Mode
  /** Numero della domanda (da 1) e domande totali. */
  index: number
  total: number
  category: string
  question: string
  /** Le 4 risposte, nell'ordine in cui si vedono. */
  answers: string[]
  left: number
  /** Posizione della risposta giusta (-1 finché non si svela). */
  correct: number
  /** Chi ha scelto cosa (solo quando si svela). */
  picks: Record<string, number>
  /** Secondi alla prossima domanda (-1 = conto alla rovescia fermo). */
  next: number
  players: PlayerScore[]
  teams: TeamScore[]
}

export type ToClient = { t: 'state'; s: PublicState; mine: number | null }
export type ToHost = { t: 'answer'; i: number }

export const teamLabel = (t: number) => `${TEAMS[t].emoji} ${TEAMS[t].name}`

/** Mescola un elenco (Fisher-Yates), restituendone una copia. */
export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Classifica: squadre (se ci sono) e giocatori. */
export function scoresHtml(s: PublicState, me = ''): string {
  const teams = s.teams.length
    ? `<ol class="dr-scores qz-teams">${s.teams
        .map(
          (t) => `<li class="qz-team-${t.team}">
            <span>${teamLabel(t.team)} <small class="muted">(${t.members.length})</small></span>
            <strong>${t.score}</strong>
          </li>`,
        )
        .join('')}</ol>`
    : ''
  const players = `<ol class="dr-scores">${s.players
    .map(
      (p) => `<li class="${p.connected ? '' : 'offline'} ${p.gained ? 'guessed' : ''} ${p.name === me ? 'qz-me' : ''}">
        <span>${p.team !== null ? TEAMS[p.team].emoji + ' ' : ''}${escapeHtml(p.name)}</span>
        <strong>${p.score}${p.gained ? ` <small>+${p.gained}</small>` : ''}</strong>
      </li>`,
    )
    .join('')}</ol>`
  return teams + players
}

/** Le 4 risposte. Sul telefono sono bottoni; quando si svela, la giusta si accende. */
export function answersHtml(s: PublicState, opts: { buttons?: boolean; mine?: number | null; names?: boolean } = {}): string {
  const reveal = s.correct >= 0
  return `<div class="qz-answers">${s.answers
    .map((a, i) => {
      const cls = ['qz-answer', `qz-a${i}`]
      if (reveal) cls.push(i === s.correct ? 'right' : 'wrong')
      if (opts.mine === i) cls.push('mine')
      const who = opts.names && reveal ? Object.keys(s.picks).filter((n) => s.picks[n] === i) : []
      const tag = opts.buttons ? 'button' : 'div'
      return `<${tag} class="${cls.join(' ')}" data-i="${i}" ${opts.buttons ? 'type="button"' : ''}>
        <span class="qz-letter">${LETTERS[i]}</span>
        <span class="qz-text">${escapeHtml(a)}${who.length ? `<small>${who.map(escapeHtml).join(', ')}</small>` : ''}</span>
      </${tag}>`
    })
    .join('')}</div>`
}

/** Vincitori: le squadre o i giocatori con più punti (anche a pari merito). */
export function winners(s: PublicState): string[] {
  if (s.teams.length) {
    const top = s.teams[0]?.score ?? 0
    return s.teams.filter((t) => t.score === top).map((t) => teamLabel(t.team))
  }
  const top = s.players[0]?.score ?? 0
  return s.players.filter((p) => p.score === top).map((p) => p.name)
}
