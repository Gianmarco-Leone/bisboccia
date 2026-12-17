// Basket: una partita giocata su questo dispositivo (telefono del giocatore o host "Da solo").
// Tiene canestri e tiri e sceglie la posizione del canestro per il tiro successivo.

import type { Court } from './court.ts'
import { spotAt, totalShots, type Settings } from './shared.ts'

export interface LocalRound {
  score: number
  shots: number
  /** Ha finito i tiri (solo partita a tiri). */
  readonly done: boolean
}

/**
 * Collega il campo a una partita. A tempo si cambia posizione dopo ogni canestro
 * (dopo un errore si ritenta dalla stessa); a tiri si cambia a ogni tiro.
 */
export function playRound(
  court: Court,
  settings: Settings,
  seed: number,
  start: { score: number; shots: number },
  onShot: (made: boolean, r: LocalRound) => void,
): LocalRound {
  const total = totalShots(settings.kind)
  const r = {
    score: start.score,
    shots: start.shots,
    get done() {
      return total > 0 && this.shots >= total
    },
  }
  const place = () => court.setSpot(spotAt(seed, settings.kind === 'tempo' ? r.score : r.shots), settings.hard)
  court.reset()
  place()
  court.onShot = (made) => {
    r.shots++
    if (made) r.score++
    if (r.done) court.enabled = false
    else place()
    onShot(made, r)
  }
  return r
}

/** Allenamento: posizioni a caso, i tiri non contano. */
export function practice(court: Court, hard = false): void {
  const seed = Math.floor(Math.random() * 1e9)
  let i = 0
  court.reset()
  court.setSpot(spotAt(seed, i), hard)
  court.onShot = (made) => {
    if (made) court.setSpot(spotAt(seed, ++i), hard)
  }
}
