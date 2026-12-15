// Disegna e indovina, lato giocatore: chi disegna ha la tela e gli strumenti,
// gli altri scrivono le risposte. Il disegno si vede solo sullo schermo grande.

import type { Client } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { COLORS, ERASER, clearCanvas, drawLine, hintHtml, scoresHtml, type Line, type PublicState, type ToClient, type ToHost } from './shared.ts'

/** Ogni quanto si mandano i pezzi di disegno allo schermo grande. */
const SEND_MS = 40

export function clientDisegna(client: Client, el: HTMLElement): (data: unknown) => void {
  let s: PublicState | null = null
  let word = ''
  let choices: string[] = []
  /** Schermata costruita: si ricostruisce solo quando cambia (così tela e campo di testo restano). */
  let screen = ''

  const send = (msg: ToHost) => client.sendGame(msg)
  const me = () => s?.scores.find((p) => p.name === client.name)

  const update = () => {
    if (!s) return
    const drawing = s.drawer === client.name
    const kind = `${s.phase}-${s.turn}-${drawing ? 'drawer' : 'guesser'}`
    if (kind !== screen) {
      screen = kind
      build()
    }
    refresh()
  }

  const build = () => {
    const st = s!
    const drawing = st.drawer === client.name
    if (st.phase === 'choosing' && drawing) {
      el.innerHTML = `
        <div class="narrow center">
          <h2>Tocca a te! Scegli cosa disegnare</h2>
          <div class="dr-choices">${choices.map((w, i) => `<button class="btn btn-secondary" data-i="${i}" type="button">${escapeHtml(w)}</button>`).join('')}</div>
          <p class="muted"><span id="left"></span> secondi per scegliere</p>
        </div>`
      el.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b) =>
        b.addEventListener('click', () => send({ t: 'choose', i: Number(b.dataset.i) })),
      )
    } else if (st.phase === 'drawing' && drawing) {
      buildCanvas()
    } else if (st.phase === 'drawing') {
      el.innerHTML = `
        <div class="narrow center">
          <div class="dr-top"><span id="info"></span><div id="left" class="dr-timer"></div></div>
          <div id="hint"></div>
          <form id="guess" class="dr-guess">
            <input id="text" class="input" maxlength="30" autocomplete="off" autocapitalize="off" placeholder="Cosa sta disegnando?">
            <button class="btn" type="submit">Invia</button>
          </form>
          <p id="msg" class="muted"></p>
          <div id="scores"></div>
        </div>`
      const input = el.querySelector<HTMLInputElement>('#text')!
      input.focus()
      el.querySelector('#guess')!.addEventListener('submit', (e) => {
        e.preventDefault()
        if (input.value.trim()) send({ t: 'guess', text: input.value.trim() })
        input.value = ''
        input.focus()
      })
    } else {
      el.innerHTML = `
        <div class="narrow center">
          <div id="status"></div>
          <div id="scores"></div>
        </div>`
    }
  }

  /** Aggiorna le parti che cambiano ogni secondo. */
  const refresh = () => {
    const st = s!
    const set = (id: string, html: string) => {
      const node = el.querySelector(`#${id}`)
      if (node) node.innerHTML = html
    }
    set('left', String(st.left))
    el.querySelector('#left')?.classList.toggle('hurry', st.phase === 'drawing' && st.left <= 10)
    set('hint', st.hint ? hintHtml(st.hint) : '')
    set('info', `disegna <strong>${escapeHtml(st.drawer)}</strong>`)
    set('scores', scoresHtml(st))

    const mine = me()
    if (st.phase === 'drawing' && st.drawer !== client.name && mine?.gained != null) {
      el.querySelector('#guess')?.remove()
      set('msg', `<span class="dr-ok">🎉 Hai indovinato! +${mine.gained} punti</span>`)
    }

    const status: Record<string, string> = {
      setup: `<h2>Ciao ${escapeHtml(client.name)}!</h2><p>Aspettiamo che lo schermo grande inizi la partita.</p>`,
      choosing: `<p>✏️ <strong>${escapeHtml(st.drawer)}</strong> sta scegliendo cosa disegnare…</p>`,
      reveal: `<p>La parola era</p><p class="dr-word">${escapeHtml(st.word)}</p>${
        mine?.gained ? `<p class="dr-ok">+${mine.gained} punti</p>` : ''
      }`,
      paused: '<p>Un attimo: la partita sta per riprendere.</p>',
      ended: '<h2>Partita finita!</h2><p>Guardate la classifica sullo schermo grande.</p>',
    }
    set('status', status[st.phase] ?? '')
  }

  // --- Tela di chi disegna --------------------------------------------------

  const buildCanvas = () => {
    let color = 0
    let width = 0
    el.innerHTML = `
      <div class="dr-drawer">
        <div class="dr-top"><span>Disegna: <strong class="dr-secret">${escapeHtml(word)}</strong></span><div id="left" class="dr-timer"></div></div>
        <canvas id="pad"></canvas>
        <div class="dr-tools">
          ${COLORS.slice(0, ERASER)
            .map((c, i) => `<button class="dr-color ${i === 0 ? 'selected' : ''}" data-c="${i}" style="background:${c}" type="button" aria-label="Colore"></button>`)
            .join('')}
          <button class="dr-tool" data-c="${ERASER}" type="button">Gomma</button>
          <button class="dr-tool" data-w type="button">Grosso</button>
          <button id="clear" class="dr-tool" type="button">Cancella tutto</button>
        </div>
      </div>`
    const canvas = el.querySelector<HTMLCanvasElement>('#pad')!
    // Tela alla risoluzione dello schermo, sempre 4:3 come quella grande.
    const rect = canvas.getBoundingClientRect()
    canvas.width = Math.round(rect.width * devicePixelRatio)
    canvas.height = Math.round((rect.width * 3 * devicePixelRatio) / 4)
    const ctx = canvas.getContext('2d')!
    clearCanvas(ctx)

    // Strumenti
    el.querySelectorAll<HTMLButtonElement>('[data-c]').forEach((b) =>
      b.addEventListener('click', () => {
        color = Number(b.dataset.c)
        el.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('selected', x === b))
      }),
    )
    const sizeBtn = el.querySelector<HTMLButtonElement>('[data-w]')!
    sizeBtn.addEventListener('click', () => {
      width = width === 0 ? 1 : 0
      sizeBtn.classList.toggle('selected', width === 1)
    })
    el.querySelector('#clear')!.addEventListener('click', () => {
      clearCanvas(ctx)
      send({ t: 'clear' })
    })

    // Disegno: i punti si raccolgono e partono a piccoli pezzi.
    let last: number[] | null = null
    let pending: number[] = []
    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)]
    }
    const line = (p: number[]): Line => ({ c: color, w: color === ERASER ? 2 : width, p })
    let sent = false // il primo pezzo può essere un punto solo (un pallino)
    const flush = () => {
      if (pending.length < 2 || (pending.length === 2 && sent)) return
      send({ t: 'line', line: line(pending) })
      sent = true
      pending = pending.slice(-2) // il pezzo dopo riparte dall'ultimo punto
    }
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId)
      last = point(e)
      pending = [...last]
      sent = false
      drawLine(ctx, line(last))
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!last) return
      const p = point(e)
      drawLine(ctx, line([...last, ...p]))
      last = p
      pending.push(...p)
    })
    const stop = () => {
      if (!last) return
      flush()
      last = null
      pending = []
    }
    canvas.addEventListener('pointerup', stop)
    canvas.addEventListener('pointercancel', stop)
    const timer = window.setInterval(() => {
      if (!canvas.isConnected) return clearInterval(timer)
      if (last) flush()
    }, SEND_MS)
  }

  return (data) => {
    const msg = data as ToClient
    if (msg.t === 'guess-ko') {
      const node = el.querySelector('#msg')
      if (node) {
        node.textContent = 'No, riprova!'
        setTimeout(() => node.textContent === 'No, riprova!' && (node.textContent = ''), 1500)
      }
      return
    }
    if (msg.t === 'state') {
      s = msg.s
      if (msg.word) word = msg.word
      if (msg.choices) choices = msg.choices
      update()
    }
  }
}
