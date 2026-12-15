// Dati e regole del Sinco: le 40 carte napoletane, le 10 cartelle 5×5 e le vincite.
// Regole complete in docs/giochi/sinco.md.

import { seededRng, shuffle } from '../tombola/data.ts'

// ---------------------------------------------------------------------------
// Carte napoletane
// ---------------------------------------------------------------------------

/** I 4 semi, nell'ordine delle righe del tabellone. */
export const SUITS = [
  { id: 'coppe', name: 'coppe', emoji: '🏆' },
  { id: 'denari', name: 'denari', emoji: '' }, // moneta d'oro disegnata con il CSS
  { id: 'spade', name: 'spade', emoji: '🗡️' },
  { id: 'bastoni', name: 'bastoni', emoji: '🪵' },
] as const

/** Valori da 1 (asso) a 10 (re): nome per la voce e lettera sulla carta. */
const VALUE_NAMES = ['Asso', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Fante', 'Cavallo', 'Re']
/** Sulla carta solo numero e seme, anche per fante (8), cavallo (9) e re (10). */
const VALUE_LABELS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10']

/** Una carta è un numero da 0 a 39: seme × 10 + (valore − 1). */
export type CardId = number

export const suitOf = (c: CardId) => Math.floor(c / 10)
export const valueOf = (c: CardId) => (c % 10) + 1
export const cardId = (suit: number, value: number): CardId => suit * 10 + value - 1

/** "Re di coppe", "Asso di denari"… */
export function cardName(c: CardId): string {
  return `${VALUE_NAMES[valueOf(c) - 1]} di ${SUITS[suitOf(c)].name}`
}

export function cardLabel(c: CardId): { value: string; suit: string } {
  return { value: VALUE_LABELS[valueOf(c) - 1], suit: SUITS[suitOf(c)].emoji }
}

// ---------------------------------------------------------------------------
// Cartelle
// ---------------------------------------------------------------------------

/** Una cartella: 25 carte, riga per riga (indice = riga × 5 + colonna). */
export type Cartella = CardId[]

export const CARTELLE_COUNT = 10

/**
 * Le 10 cartelle, sempre uguali come in una scatola vera (seme fisso).
 * La cartella n ha nella prima riga i 4 assi, 2, 3… (cartella 1 = assi, cartella 10 = re):
 * è il poker. Al centro ognuna ha una carta diversa dalle altre cartelle.
 */
function generateCartelle(): Cartella[] {
  const rng = seededRng('sinco')
  const all = Array.from({ length: 40 }, (_, i) => i)
  return Array.from({ length: CARTELLE_COUNT }, (_, i) => {
    const value = i + 1
    const poker = shuffle([0, 1, 2, 3].map((s) => cardId(s, value)), rng)
    // Centro: valori e semi tutti diversi tra le cartelle (6, 7, 8, 9, 10, 1, 2…).
    const centre = cardId(i % 4, ((i + 5) % 10) + 1)
    const rest = shuffle(all.filter((c) => !poker.includes(c) && c !== centre), rng).slice(0, 20)
    const cells = [...poker, ...rest.slice(0, 8), centre, ...rest.slice(8)]
    return cells
  })
}

/** CARTELLE[0] è la cartella 1. */
export const CARTELLE = generateCartelle()

// ---------------------------------------------------------------------------
// Vincite
// ---------------------------------------------------------------------------

export const PRIZES = ['Centro', 'Angoli', 'Rombo', 'Poker', 'Sinco'] as const
/** Indice di "Sinco" in PRIZES: chi lo fa chiude la partita. */
export const SINCO = 4

const LINES = [
  [0, 1, 2, 3, 4], // lato in alto
  [20, 21, 22, 23, 24], // lato in basso
  [0, 5, 10, 15, 20], // lato a sinistra
  [4, 9, 14, 19, 24], // lato a destra
  [0, 6, 12, 18, 24], // diagonale
  [4, 8, 12, 16, 20], // diagonale
]

/** Caselle che servono per ogni vincita (per il Sinco basta una delle 6 linee). */
const PRIZE_CELLS: number[][][] = [
  [[12]], // centro
  [[0, 4, 20, 24]], // 4 angoli
  [[7, 11, 13, 17]], // rombo intorno al centro
  [[0, 1, 2, 3]], // poker: le 4 carte uguali in alto
  LINES,
]

/** La cartella ha la vincita, contando solo le carte segnate ed estratte? */
export function hasPrize(cartella: Cartella, prize: number, valid: Set<CardId>): boolean {
  return PRIZE_CELLS[prize].some((cells) => cells.every((i) => valid.has(cartella[i])))
}

/** Per colorare le caselle delle vincite sulla cartella. */
export function cellKind(i: number): string {
  if (i === 0) return 'angolo poker'
  if (i === 12) return 'centro'
  if ([0, 4, 20, 24].includes(i)) return 'angolo'
  if ([7, 11, 13, 17].includes(i)) return 'rombo'
  if (i < 4) return 'poker'
  return ''
}
