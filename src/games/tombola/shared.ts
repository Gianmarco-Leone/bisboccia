// Tipi e funzioni di disegno condivisi tra host (tabellone) e giocatori.

import { escapeHtml } from '../../util.ts'
import { PRIZES, type Card } from './data.ts'

export interface Settings {
  /** Estrazione automatica accesa. */
  auto: boolean
  /** Secondi tra un'estrazione automatica e l'altra. */
  interval: 5 | 8 | 12
  /** Con più vincitori sullo stesso numero: vincono tutti o solo il primo. */
  ties: 'all' | 'first'
  tombolino: boolean
  /** Frasi per famiglie al posto di quelle volgari. */
  family: boolean
  /** Voce sull'host. */
  audio: boolean
  /** La voce dice anche la frase del numero, non solo il numero. */
  phrases: boolean
  /** Il tabellone controlla da solo le cartelle a ogni numero e assegna le vincite. */
  autoWins: boolean
}

export interface Win {
  prize: number
  names: string[]
  /** Quanti numeri erano usciti quando è stata vinta (serve per i pari merito). */
  draw: number
}

/** Stato della partita che l'host manda a tutti. */
export interface PublicState {
  phase: 'setup' | 'playing' | 'ended'
  drawn: number[]
  /** Frase dell'ultimo numero uscito. */
  phrase: string
  /** Prossima vincita in palio (indice in PRIZES), oppure -1 se non ce ne sono più. */
  prize: number
  wins: Win[]
  ties: Settings['ties']
  /** Numeri delle cartelle (da 1 a 90) di ogni giocatore. */
  assigned: Record<string, number[]>
}

/** Una cartella del mazzo con il suo numero. */
export interface NumberedCard {
  n: number
  card: Card
}

export type ToClient = { t: 'state'; s: PublicState; cards: NumberedCard[] | null } | { t: 'claim-ko'; msg: string }

/**
 * pick: scelta delle cartelle. Con `numbers` vuoto il tabellone assegna `count` cartelle
 * libere a caso (tenendo quelle che il giocatore ha già); altrimenti assegna proprio quelle.
 */
export type ToHost = { t: 'pick'; count: number; numbers: number[] } | { t: 'claim'; marks: number[] }

/** Una vincita si può ancora dichiarare a pari merito (stesso numero estratto)? */
export function tieOpen(s: PublicState): boolean {
  const last = s.wins[s.wins.length - 1]
  return s.ties === 'all' && !!last && last.draw === s.drawn.length
}

export function lastNumberHtml(s: PublicState): string {
  const last = s.drawn[s.drawn.length - 1]
  return `
    <div class="tb-last">
      <div class="tb-ball">${last ?? '–'}</div>
      <div>
        <div class="tb-phrase">${last ? escapeHtml(s.phrase) : 'Pronti?'}</div>
        <div class="muted">Usciti: ${s.drawn.length} su 90</div>
      </div>
    </div>
  `
}

export function prizeHtml(s: PublicState): string {
  const now = s.prize >= 0 ? `In palio: <strong>${PRIZES[s.prize]}</strong>` : 'Tutte le vincite sono state assegnate'
  const wins = s.wins
    .map((w) => `<li><strong>${PRIZES[w.prize]}</strong>: ${w.names.map(escapeHtml).join(', ')}</li>`)
    .join('')
  return `<div class="tb-prize">${now}</div>${wins ? `<ul class="tb-wins">${wins}</ul>` : ''}`
}

/** Cartella di un giocatore (3 × 9) con il suo numero. `marked` = numeri segnati. */
export function cardHtml(card: Card, marked: Set<number>, number: number, clickable: boolean): string {
  const cells = card
    .flat()
    .map((n) => {
      if (n === 0) return '<span class="tb-cell empty"></span>'
      const cls = marked.has(n) ? 'tb-cell marked' : 'tb-cell'
      return clickable
        ? `<button type="button" class="${cls}" data-n="${n}">${n}</button>`
        : `<span class="${cls}">${n}</span>`
    })
    .join('')
  return `<div><div class="tb-card-label">Cartella ${number}</div><div class="tb-card">${cells}</div></div>`
}

/** Tabellone completo 9 righe × 10 colonne, diviso nei 6 blocchi-cartella. */
export function tabelloneHtml(drawn: number[]): string {
  const out = new Set(drawn)
  const last = drawn[drawn.length - 1]
  let html = '<div class="tb-board-wrap"><div class="tb-board">'
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 10; c++) {
      const n = r * 10 + c + 1
      const cls = ['tb-num']
      if (out.has(n)) cls.push('out')
      if (n === last) cls.push('last')
      if (c === 5) cls.push('gap-left')
      if (r % 3 === 0 && r > 0) cls.push('gap-top')
      html += `<span class="${cls.join(' ')}">${n}</span>`
    }
  }
  return html + '</div></div>'
}

/** Elenco piccolo "chi ha quali cartelle". */
export function assignedHtml(s: PublicState): string {
  const rows = Object.entries(s.assigned)
    .filter(([, list]) => list.length)
    .map(([name, list]) => `${escapeHtml(name)}: ${list.join(', ')}`)
  return rows.length ? `<p class="tb-assigned">Cartelle — ${rows.join(' · ')}</p>` : ''
}
