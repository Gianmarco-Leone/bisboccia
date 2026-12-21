// Elenco dei giochi mostrati nella home.
// `ready: false` = la card si vede ma il gioco non si può ancora aprire.

export interface Game {
  id: string
  emoji: string
  title: string
  description: string
  minPlayers: number
  maxPlayers: number
  /** L'host partecipa come giocatore (scrive il proprio nome). */
  hostPlays: boolean
  ready: boolean
  /** Colore del gioco, usato per l'ombra della card. */
  color: string
  /**
   * Modalità da scegliere nella sala d'attesa (es. Dadi: da soli o con gli altri).
   * `solo`: si gioca solo sull'host, senza codice né giocatori.
   */
  modes?: { id: string; label: string; hint: string; solo?: boolean }[]
}

export const MAX_PLAYERS = 12

/**
 * Gioco di servizio per controllare che i dispositivi si vedano.
 * Non compare tra le card: si apre dal bottone in fondo alla home.
 */
export const TEST_GAME: Game = {
  id: 'prova',
  emoji: '🔌',
  title: 'Prova connessione',
  description: 'Controlla che tutti i dispositivi si vedano. Premi il bottone e guarda gli altri schermi.',
  minPlayers: 1,
  maxPlayers: MAX_PLAYERS,
  hostPlays: true,
  ready: true,
  color: '#868e96',
}

/** Giochi mostrati come card nella home. */
export const GAMES: Game[] = [
  {
    id: 'tombola',
    emoji: '🎱',
    title: 'Tombola',
    description: 'Il classico delle feste: cartelle sul telefono, tabellone sull’host e le frasi della tombola romana.',
    minPlayers: 1,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: true,
    color: '#e03131',
  },
  {
    id: 'undercover',
    emoji: '🕵️',
    title: 'Undercover',
    description: 'Tutti hanno una parola, ma qualcuno ne ha una diversa. Scoprite chi bluffa.',
    minPlayers: 3,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: false,
    color: '#3b5bdb',
  },
  {
    id: 'quiz',
    emoji: '❓',
    title: 'Quiz a squadre',
    description: 'Domande a risposta multipla in 9 categorie, anche a tema Natale: vince chi risponde giusto e più in fretta.',
    minPlayers: 1,
    maxPlayers: MAX_PLAYERS,
    hostPlays: false,
    ready: true,
    color: '#0ca678',
    modes: [
      { id: 'singoli', label: '👤 Ognuno per sé', hint: 'Ognuno risponde dal suo telefono e ha il suo punteggio.' },
      { id: 'squadre', label: '👥 A squadre', hint: 'Da 2 a 4 squadre: il punteggio della squadra è la media dei suoi giocatori.' },
    ],
  },
  {
    id: 'probabile',
    emoji: '👉',
    title: 'Chi è più probabile che…',
    description: 'Esce una frase e tutti votano chi del gruppo è più probabile che lo faccia.',
    minPlayers: 3,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: false,
    color: '#f76707',
  },
  {
    id: 'disegna',
    emoji: '🎨',
    title: 'Disegna e indovina',
    description: 'Uno disegna sul telefono, il disegno appare sullo schermo grande e gli altri indovinano.',
    minPlayers: 2,
    maxPlayers: MAX_PLAYERS,
    hostPlays: false,
    ready: true,
    color: '#e64980',
  },
  {
    id: 'dadi',
    emoji: '🎲',
    title: 'Dadi',
    description: 'Dadi 3D da lanciare sul telefono, per questo gioco o per qualsiasi gioco da tavolo.',
    minPlayers: 1,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: true,
    color: '#1098ad',
    modes: [
      { id: 'solo', label: '🎲 Da solo', hint: 'Lanci tu su questo dispositivo e vedi l\'elenco dei lanci.', solo: true },
      { id: 'gruppo', label: '👥 Con gli altri', hint: 'Ognuno lancia dal suo telefono e tutti vedono i punteggi del giro.' },
    ],
  },
  {
    id: 'basket',
    emoji: '🏀',
    title: 'Basket',
    description: 'Tira a canestro con il dito dal tuo telefono: vince chi segna di più, a tempo o con 10 o 15 tiri.',
    minPlayers: 1,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: true,
    color: '#ff7a1a',
    modes: [
      { id: 'gruppo', label: '👥 Con gli altri', hint: 'Ognuno tira dal suo telefono, anche tu da qui (o questo schermo fa solo da tabellone).' },
      { id: 'solo', label: '🏀 Da solo', hint: 'Giochi tu su questo dispositivo, senza codice né giocatori.', solo: true },
    ],
  },
  {
    id: 'sinco',
    emoji: '🃏',
    title: 'Sinco',
    description: 'Il gioco napoletano delle feste con le carte napoletane e il tabellone 5×5.',
    minPlayers: 2,
    maxPlayers: 10,
    hostPlays: true,
    ready: true,
    color: '#2f9e44',
  },
  {
    id: 'mimo',
    emoji: '🎭',
    title: 'Mimo',
    description: 'Il telefono ti dà una parola: mimala senza parlare mentre gli altri indovinano.',
    minPlayers: 3,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: true,
    color: '#ae3ec9',
    modes: [
      { id: 'singoli', label: '👤 Ognuno per sé', hint: 'Indovinano tutti: 2 punti a chi indovina e 1 a chi mima.' },
      { id: 'squadre', label: '👥 A squadre', hint: 'Da 2 a 4 squadre: indovina solo la squadra di chi mima.' },
    ],
  },
  {
    id: 'vietate',
    emoji: '🤐',
    title: 'Parole vietate',
    description: 'Fai indovinare una parola alla tua squadra senza dire quelle vietate. Occhio al cicalino!',
    minPlayers: 4,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: false,
    color: '#e8590c',
  },
  {
    id: 'mercante',
    emoji: '🧺',
    title: 'Mercante in fiera',
    description: 'Compra, vendi e scambia le carte all’asta: vince chi tiene le carte fortunate fino alla fine.',
    minPlayers: 2,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: false,
    color: '#9c6644',
  },
  {
    id: 'battuta',
    emoji: '🤭',
    title: 'Battuta finale',
    description: 'Completa la frase con la carta più assurda che hai in mano: chi fa più ridere scarta.',
    minPlayers: 3,
    maxPlayers: 10,
    hostPlays: true,
    ready: true,
    color: '#74b816',
  },
]

export function findGame(id: string): Game | undefined {
  return [TEST_GAME, ...GAMES].find((g) => g.id === id)
}
