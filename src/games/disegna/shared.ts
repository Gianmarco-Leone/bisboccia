// Disegna e indovina: tipi dei messaggi e funzioni comuni a schermo grande e telefoni.

import { escapeHtml } from '../../util.ts'

export type Phase = 'setup' | 'choosing' | 'drawing' | 'reveal' | 'paused' | 'ended'

export interface Settings {
  /** Secondi per disegnare. */
  seconds: number
  /** Giri: in ogni giro disegnano tutti una volta. */
  rounds: number
}

export interface Score {
  name: string
  score: number
  connected: boolean
  /** Punti presi nel turno in corso (null = non ha ancora indovinato). */
  gained: number | null
}

/** Stato mandato a tutti ogni secondo. */
export interface PublicState {
  phase: Phase
  round: number
  rounds: number
  /** Numero del turno: cambia a ogni nuovo disegnatore. */
  turn: number
  drawer: string
  /** Parola nascosta: "_" per le lettere non ancora uscite, spazi veri tra le parole. */
  hint: string
  /** La parola, solo a turno finito. */
  word: string
  left: number
  scores: Score[]
}

/** Un pezzo di linea: colore, spessore e punti x,y (0-1000) uno dopo l'altro. */
export interface Line {
  c: number
  w: number
  p: number[]
}

export type ToClient =
  | { t: 'state'; s: PublicState; word?: string; choices?: string[] }
  | { t: 'guess-ko' }

export type ToHost =
  | { t: 'choose'; i: number }
  | { t: 'line'; line: Line }
  | { t: 'clear' }
  | { t: 'guess'; text: string }

/** Colori della matita; l'ultimo è la gomma (colore dello sfondo). */
export const COLORS = ['#222222', '#e03131', '#1c7ed6', '#2f9e44', '#fab005', '#8d5524', '#ffffff']
export const ERASER = COLORS.length - 1
/** Spessori su una tela larga 1000: sottile, grosso, gomma. */
export const WIDTHS = [6, 16, 40]

/** Confronto delle risposte: niente maiuscole, accenti, spazi e punteggiatura. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

/** Disegna un pezzo di linea su una tela qualsiasi (le coordinate sono in millesimi). */
export function drawLine(ctx: CanvasRenderingContext2D, line: Line): void {
  const { width, height } = ctx.canvas
  const p = line.p
  if (p.length < 2) return
  ctx.strokeStyle = COLORS[line.c] ?? COLORS[0]
  ctx.lineWidth = ((WIDTHS[line.w] ?? WIDTHS[0]) * width) / 1000
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo((p[0] * width) / 1000, (p[1] * height) / 1000)
  // Un punto solo diventa un pallino.
  if (p.length === 2) ctx.lineTo((p[0] * width) / 1000 + 0.01, (p[1] * height) / 1000)
  for (let i = 2; i + 1 < p.length; i += 2) ctx.lineTo((p[i] * width) / 1000, (p[i + 1] * height) / 1000)
  ctx.stroke()
}

export function clearCanvas(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = COLORS[ERASER]
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
}

/** Parola nascosta con le lettere: una casella per carattere. */
export function hintHtml(hint: string): string {
  return `<div class="dr-hint">${[...hint]
    .map((ch) => (ch === ' ' ? '<span class="dr-gap"></span>' : `<span class="dr-letter">${ch === '_' ? '' : ch}</span>`))
    .join('')}</div>`
}

/** Classifica, dal primo all'ultimo. */
export function scoresHtml(s: PublicState): string {
  return `<ol class="dr-scores">${s.scores
    .map(
      (p) => `<li class="${p.connected ? '' : 'offline'} ${p.gained !== null && p.name !== s.drawer ? 'guessed' : ''}">
        <span>${p.name === s.drawer && s.phase !== 'ended' ? '✏️ ' : ''}${escapeHtml(p.name)}</span>
        <strong>${p.score}${p.gained ? ` <small>+${p.gained}</small>` : ''}</strong>
      </li>`,
    )
    .join('')}</ol>`
}
