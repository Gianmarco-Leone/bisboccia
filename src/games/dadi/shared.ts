// Dadi: tipi dei messaggi e pezzi comuni tra host e giocatori
// (tavolo 3D, pannello con i comandi, "scuoti per tirare").

import { escapeHtml } from '../../util.ts'
import type { DiceTable } from './dice3d.ts'

export interface Roll {
  name: string
  values: number[]
  /** Numero progressivo del lancio: serve a capire se è nuovo. */
  id: number
}

export interface PublicState {
  /** Ultimo lancio di ognuno in questo giro. */
  round: Record<string, number[]>
  /** Somma di tutti i lanci di ognuno, finché non si azzera. */
  totals: Record<string, number>
  last: Roll | null
  /** Da soli: tutti i lanci, dal più recente. */
  log: Roll[]
}

/** names: chi gioca (host e giocatori), per la tabella del giro. */
export type ToClient = { t: 'state'; s: PublicState; names: string[] }
export type ToHost = { t: 'roll'; values: number[] }

/** Dadi a caso da mostrare fermi sul tavolo prima del primo lancio. */
export const randomDice = (count: number) => Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6))

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
export const rollText = (values: number[]) => (values.length > 1 ? `${values.join(' + ')} = ${sum(values)}` : String(values[0] ?? ''))

/** Il lancio arrivato è valido? Da 1 a 6 dadi, ognuno da 1 a 6. */
export const validRoll = (values: unknown): values is number[] =>
  Array.isArray(values) && values.length >= 1 && values.length <= 6 && values.every((v) => Number.isInteger(v) && v >= 1 && v <= 6)

// --- Tavolo 3D (caricato solo quando serve) ----------------------------------

/** Crea il tavolo 3D dentro `el`: three.js e cannon-es si scaricano solo adesso. */
export async function loadTable(el: HTMLElement): Promise<DiceTable> {
  const { createDiceTable } = await import('./dice3d.ts')
  return createDiceTable(el)
}

// --- Numero di dadi e "scuoti per tirare" (scelte di ogni dispositivo) --------

const COUNT_KEY = 'bisboccia-dadi-quanti'
const SHAKE_KEY = 'bisboccia-dadi-scuoti'
export const savedCount = () => Math.min(6, Math.max(1, Number(localStorage.getItem(COUNT_KEY)) || 2))
export const saveCount = (n: number) => localStorage.setItem(COUNT_KEY, String(n))

/** Lo scuotimento ha senso solo sui dispositivi touch con il sensore di movimento. */
export const canShake = () => 'ontouchstart' in window && 'DeviceMotionEvent' in window
export const shakeOn = () => canShake() && localStorage.getItem(SHAKE_KEY) === 'si'

let shakeHandler: ((e: DeviceMotionEvent) => void) | null = null

/**
 * Accende o spegne "scuoti per tirare". Su iPhone il browser chiede il permesso
 * (va chiamato al tocco dell'interruttore). Restituisce se è acceso.
 */
export async function setShake(on: boolean, onShake: () => void): Promise<boolean> {
  if (shakeHandler) window.removeEventListener('devicemotion', shakeHandler)
  shakeHandler = null
  if (on) {
    const motion = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }
    if (motion.requestPermission) {
      const answer = await motion.requestPermission().catch(() => 'denied')
      if (answer !== 'granted') on = false
    }
  }
  localStorage.setItem(SHAKE_KEY, on ? 'si' : 'no')
  if (!on) return false
  let lastShake = 0
  shakeHandler = (e) => {
    const a = e.accelerationIncludingGravity
    if (!a) return
    const force = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0)
    // A riposo vale circa 9,8 (la gravità): una scossa decisa supera 25.
    if (force > 25 && Date.now() - lastShake > 1500) {
      lastShake = Date.now()
      onShake()
    }
  }
  window.addEventListener('devicemotion', shakeHandler)
  return true
}

/** Su iPhone il permesso vale solo per la pagina: dopo un refresh lo riattivo al primo tocco. */
export function resumeShake(onShake: () => void): void {
  if (!shakeOn()) return
  const motion = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }
  if (!motion.requestPermission) {
    setShake(true, onShake)
    return
  }
  document.addEventListener('click', () => setShake(true, onShake), { once: true })
}

// --- Pannello ------------------------------------------------------------------

/** Comandi per lanciare: quanti dadi, "Lancia", scuoti. */
export function controlsHtml(count: number, rolling: boolean): string {
  return `
    <div class="dd-controls">
      <div class="dd-count" role="group" aria-label="Quanti dadi">
        ${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" class="dd-count-btn ${n === count ? 'selected' : ''}" data-count="${n}">${n}</button>`).join('')}
      </div>
      <button id="roll" class="btn btn-wide" type="button" ${rolling ? 'disabled' : ''}>${rolling ? 'Rotolano…' : `Lancia ${count === 1 ? 'il dado' : `${count} dadi`}`}</button>
      ${canShake() ? `<label class="check"><input id="shake" type="checkbox" ${shakeOn() ? 'checked' : ''}> Scuoti il telefono per tirare</label>` : ''}
    </div>
  `
}

/** Risultato grande dell'ultimo lancio. */
export function resultHtml(last: Roll | null, me: string): string {
  if (!last) return '<div class="dd-result muted">Lancia i dadi!</div>'
  return `<div class="dd-result"><small>${last.name === me ? 'Hai fatto' : `${escapeHtml(last.name)} ha fatto`}</small><strong>${rollText(last.values)}</strong></div>`
}

/** Tabella del giro: ultimo lancio di ognuno e totale (più piccolo). */
export function roundHtml(s: PublicState, names: string[], last: string | undefined): string {
  const rows = names
    .map((name) => {
      const r = s.round[name]
      return `<tr class="${name === last ? 'dd-last' : ''}">
        <td>${escapeHtml(name)}</td>
        <td class="dd-roll">${r ? `<strong>${sum(r)}</strong> <small>${r.length > 1 ? r.join(' + ') : ''}</small>` : '<span class="muted">–</span>'}</td>
        <td class="dd-total">${s.totals[name] ?? 0}</td>
      </tr>`
    })
    .join('')
  return `<table class="dd-round"><thead><tr><th>Giocatore</th><th>Questo giro</th><th>Totale</th></tr></thead><tbody>${rows}</tbody></table>`
}
