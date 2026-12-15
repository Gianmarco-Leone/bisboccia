// Tipi e funzioni di disegno condivisi tra host (tabellone) e giocatori.

import { escapeHtml } from '../../util.ts'
import { CARTELLE, PRIZES, SUITS, cardId, cardLabel, cardName, cellKind, suitOf, type CardId } from './data.ts'

export interface Settings {
  /** Chi ha creato la partita gioca anche lui con una cartella. */
  hostPlays: boolean
  /** Estrazione automatica accesa. */
  auto: boolean
  /** Secondi tra un'estrazione automatica e l'altra. */
  interval: 5 | 8 | 12
  /** Con più vincitori sulla stessa carta: vincono tutti o solo il primo. */
  ties: 'all' | 'first'
  /** Voce sull'host. */
  audio: boolean
  /** L'host controlla da solo le cartelle a ogni carta e assegna le vincite. */
  autoWins: boolean
}

export interface Win {
  prize: number
  names: string[]
  /** Quante carte erano uscite quando è stata vinta (serve per i pari merito). */
  draw: number
}

/** Stato della partita che l'host manda a tutti. */
export interface PublicState {
  phase: 'setup' | 'playing' | 'ended'
  drawn: CardId[]
  wins: Win[]
  ties: Settings['ties']
  /** Numero della cartella (da 1 a 10) di ogni giocatore. */
  assigned: Record<string, number>
}

export type ToClient = { t: 'state'; s: PublicState } | { t: 'claim-ko'; msg: string }

/** change: in preparazione il giocatore chiede un'altra cartella. */
export type ToHost = { t: 'claim'; marks: CardId[] } | { t: 'change' }

/** Una vincita si può ancora dichiarare a pari merito (nessuna carta estratta nel frattempo)? */
export function tieOpen(s: PublicState): boolean {
  const last = s.wins[s.wins.length - 1]
  return s.ties === 'all' && !!last && last.draw === s.drawn.length
}

/** Una carta napoletana disegnata con il CSS. */
export function cardHtml(c: CardId, extra = ''): string {
  const l = cardLabel(c)
  return `<span class="sc-card s-${SUITS[suitOf(c)].id} ${extra}" title="${cardName(c)}">
    <b>${l.value}</b><i>${l.suit || '<span class="sc-coin"></span>'}</i>
  </span>`
}

export function lastCardHtml(s: PublicState): string {
  const last = s.drawn[s.drawn.length - 1]
  return `
    <div class="sc-last">
      ${last === undefined ? '<span class="sc-card sc-back"></span>' : cardHtml(last)}
      <div>
        <div class="tb-phrase">${last === undefined ? 'Pronti?' : cardName(last)}</div>
        <div class="muted">Uscite: ${s.drawn.length} su 40</div>
      </div>
    </div>
  `
}

/** Elenco delle 5 vincite: chi le ha fatte, o "in palio". */
export function prizesHtml(s: PublicState): string {
  return `<ul class="sc-prizes">${PRIZES.map((p, i) => {
    const names = s.wins.filter((w) => w.prize === i).flatMap((w) => w.names)
    return `<li class="${names.length ? 'won' : ''}"><strong>${p}</strong> ${
      names.length ? escapeHtml(names.join(', ')) : `<span class="muted">${s.phase === 'ended' ? 'non vinto' : 'in palio'}</span>`
    }</li>`
  }).join('')}</ul>`
}

/** Tabellone delle uscite: 4 righe (semi) × 10 colonne (valori). */
export function boardHtml(drawn: CardId[]): string {
  const out = new Set(drawn)
  const last = drawn[drawn.length - 1]
  let html = '<div class="sc-grid sc-board" style="--cols:10">'
  for (let s = 0; s < 4; s++) {
    for (let v = 1; v <= 10; v++) {
      const c = cardId(s, v)
      html += cardHtml(c, `${out.has(c) ? 'out' : ''} ${c === last ? 'last' : ''}`)
    }
  }
  return html + '</div>'
}

/** Il giocatore vuole i colori delle vincite sulla cartella? Si sceglie su ogni dispositivo. */
const COLORS_KEY = 'bisboccia-sinco-colori'
export const prizeColors = () => localStorage.getItem(COLORS_KEY) !== 'no'
export const setPrizeColors = (on: boolean) => localStorage.setItem(COLORS_KEY, on ? 'si' : 'no')

/** Interruttore "Colori delle vincite" con la legenda (se accesi). */
export function colorsHtml(): string {
  return `<label class="check sc-colors"><input id="colors" type="checkbox" ${prizeColors() ? 'checked' : ''}> Colori delle vincite sulla cartella</label>${prizeColors() ? legendHtml : ''}`
}

/** Cartella 5×5 con il suo numero. `marked` = carte segnate (con il fagiolo). */
export function cartellaHtml(n: number, marked: Set<CardId>, clickable: boolean): string {
  const colors = prizeColors()
  const cells = CARTELLE[n - 1]
    .map((c, i) => {
      const cls = `${colors ? cellKind(i) : ''} ${marked.has(c) ? 'marked' : ''}`
      return clickable
        ? `<button type="button" class="sc-cell ${cls}" data-c="${c}">${cardHtml(c)}</button>`
        : `<span class="sc-cell ${cls}">${cardHtml(c)}</span>`
    })
    .join('')
  return `<div class="sc-cartella-wrap"><div class="tb-card-label">Cartella ${n}</div><div class="sc-grid sc-cartella" style="--cols:5">${cells}</div></div>`
}

/** Legenda dei colori delle caselle sulla cartella. */
const legendHtml = `<p class="sc-legend">
  <span class="sc-dot centro"></span> Centro <span class="sc-dot angolo"></span> Angoli
  <span class="sc-dot rombo"></span> Rombo <span class="sc-dot poker"></span> Poker<br>Sinco: un lato o una diagonale completi
</p>`
