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
}

export const MAX_PLAYERS = 12

export const GAMES: Game[] = [
  {
    id: 'prova',
    emoji: '🔌',
    title: 'Prova connessione',
    description: 'Controlla che tutti i dispositivi si vedano. Premi il bottone e guarda gli altri schermi.',
    minPlayers: 1,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: true,
  },
  {
    id: 'tombola',
    emoji: '🎱',
    title: 'Tombola',
    description: 'Il classico delle feste: cartelle sul telefono, tabellone sull’host e le frasi della tombola romana.',
    minPlayers: 1,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: false,
  },
  {
    id: 'canzone',
    emoji: '🎵',
    title: 'Indovina la canzone',
    description: 'Parte un pezzo: chi lo riconosce schiaccia il buzzer e dice il titolo.',
    minPlayers: 1,
    maxPlayers: MAX_PLAYERS,
    hostPlays: false,
    ready: false,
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
  },
  {
    id: 'quiz',
    emoji: '❓',
    title: 'Quiz a squadre',
    description: 'Domande a risposta multipla: vince chi risponde giusto e più in fretta.',
    minPlayers: 1,
    maxPlayers: MAX_PLAYERS,
    hostPlays: false,
    ready: false,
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
  },
  {
    id: 'disegna',
    emoji: '🎨',
    title: 'Disegna e indovina',
    description: 'Uno disegna sul telefono, gli altri provano a indovinare cosa sia.',
    minPlayers: 2,
    maxPlayers: MAX_PLAYERS,
    hostPlays: true,
    ready: false,
  },
]

export function findGame(id: string): Game | undefined {
  return GAMES.find((g) => g.id === id)
}
