// Basket: la fisica del tiro, senza disegno (la usa il campo, e si può provare da sola).
// Gravità, rimbalzi su ferro, tabellone e pavimento: niente esiti decisi in anticipo.
//
// Coordinate in metri: x verso destra, y verso l'alto, z in avanti (verso il canestro).
// Chi tira sta a z = 0.

export const G = 9.81
export const RIM_Y = 3.05
export const TUBE = 0.02 // spessore del ferro
export const BOARD_W = 1.8
export const BOARD_BOTTOM = 2.9
export const BOARD_TOP = 3.95
export const START = { x: 0, y: 1.05, z: 0 } // dove parte la palla
export const STEP = 1 / 240

/**
 * Misure e "materiali" regolabili. Il gioco è da sala giochi, non da palazzetto:
 * anello più largo del vero e ferro morbido, così è più facile ma resta fisica vera.
 */
export const PARAMS = {
  /** Raggio della palla (vera: 0,12). */
  ballR: 0.115,
  /** Raggio dell'anello (vero: 0,23). */
  rimR: 0.3,
  /** Quanto rimbalza la palla sul ferro e sul tabellone (0 = per niente, 1 = come una molla). */
  eRim: 0.35,
  eBoard: 0.4,
  /** Velocità che la palla conserva di lato quando tocca il ferro. */
  rimGrip: 0.85,
  /** Metri di distanza per ogni "altezza del campo al secondo" di velocità del dito. */
  power: 1.9,
  /**
   * Gesto meno sensibile: quanto dell'errore di mira (di lato) e di forza (in profondità)
   * arriva alla palla. 0,5 = un errore del dito sposta la palla la metà. Più basso = più facile.
   */
  assistSide: 0.35,
  assistDepth: 0.22,
  /** Tempo di volo = arcBase + arcSlope × distanza: più alto = parabola più alta, entra più dall'alto. */
  arcBase: 0.8,
  arcSlope: 0.08,
}
export type Params = typeof PARAMS

/** Distanza tra centro dell'anello e tabellone. */
export const boardGap = (p: Params) => p.rimR + 0.15

/** Tempo di volo fino all'altezza del canestro: più lontano, parabola più alta. */
export const flightTime = (p: Params, dz: number) => p.arcBase + p.arcSlope * Math.max(0, dz)

export interface Flight {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  made: boolean
  /** Ha toccato ferro o tabellone (se no, è un "ciuff"). */
  touched: boolean
}

/**
 * Lancio. `xRaw`, `zRaw`: dove andrebbe la palla secondo il dito, senza aiuti;
 * `refX`, `hz`: dove sarà il canestro quando arriva la palla. Il gesto viene reso meno
 * sensibile riducendo la distanza dal canestro; poi la palla vola per conto suo.
 */
export function launch(p: Params, xRaw: number, zRaw: number, refX: number, hz: number): Flight {
  const tx = refX + (xRaw - refX) * p.assistSide
  const tz = hz + (zRaw - hz) * p.assistDepth
  const tf = flightTime(p, tz - START.z)
  return {
    ...START,
    vx: (tx - START.x) / tf,
    vz: (tz - START.z) / tf,
    vy: (RIM_Y - START.y) / tf + 0.5 * G * tf,
    made: false,
    touched: false,
  }
}

/** Un passo di simulazione. Restituisce 'made' quando entra, 'floor' quando tocca terra. */
export function step(p: Params, f: Flight, hx: number, hz: number): 'made' | 'floor' | null {
  const prevY = f.y
  f.vy -= G * STEP
  if (f.made && f.y < RIM_Y && f.y > RIM_Y - 0.45) {
    // Dentro la retina: rallenta.
    f.vx *= 0.96
    f.vz *= 0.96
    f.vy *= 0.985
  }
  f.x += f.vx * STEP
  f.y += f.vy * STEP
  f.z += f.vz * STEP
  let result: 'made' | 'floor' | null = null

  // Ferro: anello orizzontale, la palla rimbalza sul punto più vicino.
  const qx = f.x - hx
  const qz = f.z - hz
  const ql = Math.hypot(qx, qz)
  if (ql > 1e-6) {
    const px = hx + (p.rimR * qx) / ql
    const pz = hz + (p.rimR * qz) / ql
    const dx = f.x - px
    const dy = f.y - RIM_Y
    const dz = f.z - pz
    const d = Math.hypot(dx, dy, dz)
    const min = p.ballR + TUBE
    if (d < min && d > 1e-6) {
      const nx = dx / d
      const ny = dy / d
      const nz = dz / d
      f.x = px + nx * min
      f.y = RIM_Y + ny * min
      f.z = pz + nz * min
      const vn = f.vx * nx + f.vy * ny + f.vz * nz
      if (vn < 0) {
        f.vx -= (1 + p.eRim) * vn * nx
        f.vy -= (1 + p.eRim) * vn * ny
        f.vz -= (1 + p.eRim) * vn * nz
        f.vx *= p.rimGrip
        f.vz *= p.rimGrip
        f.touched = true
      }
    }
  }

  // Tabellone.
  const bz = hz + boardGap(p)
  if (
    f.vz > 0 &&
    f.z + p.ballR > bz &&
    f.z < bz + 0.3 &&
    Math.abs(f.x - hx) < BOARD_W / 2 &&
    f.y > BOARD_BOTTOM &&
    f.y < BOARD_TOP
  ) {
    f.z = bz - p.ballR
    f.vz = -f.vz * p.eBoard
    f.touched = true
  }

  // Canestro: il centro della palla scende attraverso l'anello.
  if (!f.made && prevY >= RIM_Y && f.y < RIM_Y && f.vy < 0 && Math.hypot(f.x - hx, f.z - hz) < p.rimR - 0.03) {
    f.made = true
    result = 'made'
  }

  // Pavimento.
  if (f.y < p.ballR) {
    f.y = p.ballR
    f.vy = -f.vy * 0.55
    f.vx *= 0.8
    f.vz *= 0.8
    if (!f.made) result = 'floor'
  }
  return result
}
