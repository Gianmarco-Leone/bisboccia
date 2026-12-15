// Dati e regole della Tombola: frasi, generazione delle cartelle, controllo delle vincite.
// Regole complete in docs/giochi/tombola.md.

/** Frasi della tombola romana (Tombola Tiburtina). Indice 0 = numero 1. */
const FRASI = [
  'lu più rossu', 'luddù', 'baciu', 'bara', 'la mano', 'la befana', 'i dolori', 'l’occhiali', 'le scarpe', 'merluzzo e baccalà',
  'i zeppetti', 'la dozzina', 'fortuna', 'san Valentino', 'i belli', 'se dice ma nun se fa', 'la desgrazzia', 'er sangue', 'mbriacò', 'la festa',
  'la primavera', 'le carrozzelle', 'bucio de’ culo', 'la vigilia', 'Natale', 'Santo Stefano', 'co’ l’innocenti so’ finite le feste e li quattrini', 'er prete', 'pozzi cascà', 'spigni che c’entra',
  'ogni giorno ne capita uno', 'er pesciarolo', 'l’anni de Cristo', 'la coccia', 'gabbia de matti', 'er ballo', 'er frate', 'la battilonda', 'er cappio ar collo', 'la gallina canta',
  'er cortello', 'er caffè', 'le campanelle', 'le ricottelle', 'er vino bono', 'i sordi', 'morto che parla', 'oggi li conto e domani te li porto', 'la ciccia', 'mezzo quintale',
  'er giardino', 'tu’ madre', 'er vecchio', 'er cappello', 'le spie der colle', 'colui che cade rotolando', 'er gobbo', 'zi’ Checca', 'i peli', 'la Madonna',
  'er cacciatore', 'l’ammazzato', 'la sposa', 'er vestito bono', 'er piagnone', 'le du’ zitelle', 'la chitarra', 'la contestazione', 'su e giù', 'nessuno la picchia',
  'Peppulitto', 'la morra', 'l’ospedale', 'la grotta', 'la purce', 'la fontana', 'le gambe delle vecchie', 'er quadretto', 'er ladro', 'la pelosa',
  'i fiori', 'er pranzo', 'er tempaccio', 'la Chiesa', 'le anime der purgatorio', 'la bottega', 'i pidocchi', 'l’occhialoni', 'la vecchia', 'la paura',
]

/** Sostituzioni per l'impostazione "Frasi per famiglie" (dalla smorfia napoletana). */
const FRASI_FAMIGLIA: Record<number, string> = {
  3: 'il bacio',
  16: 'la fortuna',
  23: 'lo scemo',
  52: 'la mamma',
  59: 'i capelli',
  80: 'la bocca',
}

export function frase(n: number, family: boolean): string {
  return (family && FRASI_FAMIGLIA[n]) || FRASI[n - 1]
}

// ---------------------------------------------------------------------------
// Vincite
// ---------------------------------------------------------------------------

export const PRIZES = ['Ambo', 'Terna', 'Quaterna', 'Cinquina', 'Tombola', 'Tombolino'] as const

/** Indice di "Tombola" in PRIZES. */
export const TOMBOLA = 4

/**
 * Una cartella è una lista di righe; ogni riga è una lista di caselle,
 * 0 = casella vuota. Le cartelle dei giocatori sono 3×9, quelle del tabellone 3×5.
 */
export type Card = number[][]

/** Controlla se una cartella ha la vincita `prize`, contando solo i numeri segnati ed estratti. */
export function hasPrize(card: Card, prize: number, valid: Set<number>): boolean {
  if (prize >= TOMBOLA) return card.every((row) => row.every((n) => n === 0 || valid.has(n)))
  const needed = prize + 2 // ambo = 2, terna = 3, …
  return card.some((row) => row.filter((n) => n !== 0 && valid.has(n)).length >= needed)
}

// ---------------------------------------------------------------------------
// Cartelle
// ---------------------------------------------------------------------------

/** Generatore di numeri casuali "con seme": stesso seme, stessa sequenza. */
export type Rng = () => number

export function seededRng(seed: string): Rng {
  // Hash del seme (FNV-1a) e poi mulberry32.
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(list: T[], rng: Rng): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

/** Numeri della colonna c: 1-9, 10-19, …, 80-90. */
function columnNumbers(c: number): number[] {
  const from = c === 0 ? 1 : c * 10
  const to = c === 8 ? 90 : c * 10 + 9
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

/**
 * Genera una "serie" di 6 cartelle classiche (3 righe × 9 colonne, 15 numeri,
 * 5 per riga) che insieme contengono tutti i numeri da 1 a 90 una volta sola.
 */
function generateSeries(rng: Rng): Card[] {
  for (;;) {
    const series = tryGenerateSeries(rng)
    if (series) return series
  }
}

function tryGenerateSeries(rng: Rng): Card[] | null {
  // 1. Quanti numeri ha ogni cartella in ogni colonna: almeno 1, al massimo 3, 15 in tutto.
  const counts = Array.from({ length: 6 }, () => Array(9).fill(1) as number[])
  const extraPerColumn = Array.from({ length: 9 }, (_, c) => columnNumbers(c).length - 6)
  const extraPerCard = Array(6).fill(6) as number[]
  for (let c = 0; c < 9; c++) {
    for (let k = 0; k < extraPerColumn[c]; k++) {
      const choices = [0, 1, 2, 3, 4, 5].filter((card) => extraPerCard[card] > 0 && counts[card][c] < 3)
      if (choices.length === 0) return null
      // Preferisco le cartelle che hanno ancora più posti liberi, per non bloccarmi alla fine.
      const max = Math.max(...choices.map((card) => extraPerCard[card]))
      const best = shuffle(choices.filter((card) => extraPerCard[card] === max), rng)
      counts[best[0]][c]++
      extraPerCard[best[0]]--
    }
  }

  // 2. Distribuisco i numeri di ogni colonna tra le cartelle.
  const numbers = Array.from({ length: 6 }, () => [] as number[][])
  for (let c = 0; c < 9; c++) {
    const pool = shuffle(columnNumbers(c), rng)
    for (let card = 0; card < 6; card++) {
      numbers[card][c] = pool.splice(0, counts[card][c]).sort((a, b) => a - b)
    }
  }

  // 3. Per ogni cartella scelgo in quali righe stanno i numeri (5 per riga).
  const cards: Card[] = []
  for (let card = 0; card < 6; card++) {
    const layout = placeRows(counts[card], rng)
    if (!layout) return null
    const grid: Card = [Array(9).fill(0), Array(9).fill(0), Array(9).fill(0)]
    for (let c = 0; c < 9; c++) {
      layout[c].forEach((row, i) => (grid[row][c] = numbers[card][c][i]))
    }
    cards.push(grid)
  }
  return cards
}

/** Per ogni colonna sceglie le righe occupate (in ordine), con 5 numeri per riga. */
function placeRows(counts: number[], rng: Rng): number[][] | null {
  for (let attempt = 0; attempt < 50; attempt++) {
    const perRow = [0, 0, 0]
    const layout: number[][] = []
    let ok = true
    // Prima le colonne più piene, poi le altre in ordine casuale.
    const order = shuffle([...Array(9).keys()], rng).sort((a, b) => counts[b] - counts[a])
    for (const c of order) {
      const rows = shuffle([0, 1, 2], rng)
        .filter((r) => perRow[r] < 5)
        .sort((a, b) => perRow[a] - perRow[b])
        .slice(0, counts[c])
      if (rows.length < counts[c]) {
        ok = false
        break
      }
      rows.sort((a, b) => a - b).forEach((r) => perRow[r]++)
      layout[c] = rows
    }
    if (ok && perRow.every((n) => n === 5)) return layout
  }
  return null
}

/** Seme del mazzo di default. Cambiandolo cambiano le 90 cartelle per tutti. */
export const DEFAULT_SEED = 'bisboccia'

/**
 * Mazzo di 90 cartelle numerate (15 serie da 6): deck[0] è la cartella 1.
 * Lo stesso seme dà sempre lo stesso mazzo.
 */
export function generateDeck(seed: string): Card[] {
  const rng = seededRng(seed)
  const deck: Card[] = []
  for (let i = 0; i < 15; i++) deck.push(...generateSeries(rng))
  return deck
}

/** Seme casuale per "Genera nuove cartelle". */
export function randomSeed(): string {
  return Math.random().toString(36).slice(2, 10)
}

/** Le 6 "cartelle" del tabellone: blocchi di 3 righe × 5 colonne. */
export function tabelloneCards(): Card[] {
  const cards: Card[] = []
  for (let block = 0; block < 3; block++) {
    for (let half = 0; half < 2; half++) {
      const card: Card = []
      for (let r = 0; r < 3; r++) {
        const start = (block * 3 + r) * 10 + half * 5 + 1
        card.push([start, start + 1, start + 2, start + 3, start + 4])
      }
      cards.push(card)
    }
  }
  return cards
}
