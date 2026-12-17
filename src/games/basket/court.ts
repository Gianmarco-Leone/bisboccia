// Basket: il campo. Canvas 2D con un po' di prospettiva e una piccola fisica scritta da noi
// (gravità, rimbalzi su ferro, tabellone e pavimento), niente librerie.
// Si carica solo aprendo il gioco (import dinamico da shared.ts).
//
// Coordinate del mondo in metri: x verso destra, y verso l'alto, z in avanti (verso il canestro).
// Chi tira sta a z = 0; la telecamera è un po' dietro e più in alto.

import {
  BOARD_BOTTOM,
  BOARD_TOP,
  BOARD_W,
  PARAMS,
  RIM_Y,
  START,
  STEP,
  TUBE,
  boardGap,
  flightTime,
  launch,
  step,
  type Flight,
} from './physics.ts'
import type { Spot } from './shared.ts'

// --- Misure (in metri): la fisica è in physics.ts ---------------------------------
const BALL_R = PARAMS.ballR
const RIM_R = PARAMS.rimR
const BOARD_GAP = boardGap(PARAMS)
const NET_DEPTH = 0.42

// --- Telecamera ----------------------------------------------------------------
const CAM_Z = -1.6
const CAM_H = 1.55
/** Linea dell'orizzonte, in frazione dell'altezza del canvas. */
const HORIZON = 0.56

// --- Tiro (forza e aiuti sono in PARAMS, in physics.ts) ------------------------
/** Gesto minimo per tirare (altezze del campo al secondo). */
const MIN_SWIPE = 0.6
/** Quanto è largo il campo, come angolo: x massimo = SIDE * distanza dalla telecamera. */
const SIDE = 0.17
/** Velocità del canestro che scorre (stesso angolo al secondo a ogni distanza). */
const MOVE_SPEED = 0.13


export interface Court {
  /** Mette il canestro nella posizione del prossimo tiro (se la palla è in volo, dopo). */
  setSpot(spot: Spot, hard: boolean): void
  /** Si può tirare. */
  enabled: boolean
  /** Esito di ogni tiro. */
  onShot: (made: boolean) => void
  /** Ferma il tiro in corso e rimette la palla in mano (senza esito). */
  reset(): void
  /** Scritta grande sopra il campo (3-2-1, "Tempo scaduto!"…); null per toglierla. */
  overlay(text: string | null, small?: string): void
  destroy(): void
}

interface FloatText {
  text: string
  color: string
  born: number
}

export function createCourt(container: HTMLElement): Court {
  const canvas = document.createElement('canvas')
  canvas.className = 'bk-canvas'
  container.append(canvas)
  const ctx = canvas.getContext('2d')!

  let W = 0
  let H = 0
  let F = 0
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
    W = canvas.clientWidth
    H = canvas.clientHeight
    F = H * 0.9
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()

  // --- Stato --------------------------------------------------------------------
  let spot: Spot = { dist: 4.5, angle: 0, phase: 0 }
  let hard = false
  let spotSince = performance.now()
  let pending: { spot: Spot; hard: boolean } | null = null

  const idle = (): Flight => ({ ...START, vx: 0, vy: 0, vz: 0, made: false, touched: false })
  let ball = idle()
  let flying = false
  let flightStart = 0
  let decided = false
  let resetAt = 0
  let spin = 0
  let spinSpeed = 0
  let netKick = 0
  let thrown = 0 // tiri fatti su questo campo (per l'aiuto "trascina il dito")
  const texts: FloatText[] = []
  let big: { text: string; small?: string } | null = null
  let destroyed = false

  // --- Canestro ------------------------------------------------------------------
  const hoopZ = () => spot.dist
  /** Posizione x del canestro al tempo `t` (ms, come performance.now). */
  const hoopX = (t: number) => {
    const reach = SIDE * (spot.dist - CAM_Z)
    if (!hard) return spot.angle * reach
    // Va avanti e indietro a velocità costante, senza mai fermarsi.
    const period = (4 * SIDE) / MOVE_SPEED
    const u = (spot.phase + (t - spotSince) / 1000 / period) % 1
    const tri = u < 0.5 ? u * 4 - 1 : 3 - u * 4
    return tri * reach
  }

  const applySpot = (s: Spot, h: boolean) => {
    const same = s.dist === spot.dist && s.angle === spot.angle && s.phase === spot.phase && h === hard
    spot = s
    hard = h
    if (!same) spotSince = performance.now()
  }

  // --- Prospettiva -------------------------------------------------------------
  const sx = (x: number, z: number) => W / 2 + (F * x) / (z - CAM_Z)
  const sy = (y: number, z: number) => H * HORIZON - (F * (y - CAM_H)) / (z - CAM_Z)
  const scale = (z: number) => F / (z - CAM_Z)

  // --- Tiro ----------------------------------------------------------------------
  const throwBall = (dirX: number, dirY: number, speed: number) => {
    const now = performance.now()
    const hz = hoopZ()
    // Dove andrebbe il tiro secondo il dito: forza = distanza, direzione = punto del campo indicato.
    const zRaw = PARAMS.power * speed
    const ballSx = sx(START.x, START.z)
    const ballSy = sy(START.y, START.z)
    const rimSy = sy(RIM_Y, hz)
    const aimSx = ballSx + (dirX / -dirY) * (ballSy - rimSy)
    const xRaw = ((aimSx - W / 2) * (hz - CAM_Z)) / F
    // Il canestro di riferimento è dove sarà quando arriva la palla (conta se si muove).
    const refX = hoopX(now + flightTime(PARAMS, hz - START.z) * 1000)
    ball = launch(PARAMS, xRaw, zRaw, refX, hz)
    flying = true
    flightStart = now
    decided = false
    spinSpeed = -8 - speed * 2
    thrown++
  }

  const decide = (ok: boolean) => {
    if (decided) return
    decided = true
    resetAt = performance.now() + (ok ? 900 : 500)
    if (ok) {
      texts.push({ text: ball.touched ? 'CANESTRO!' : 'CIUFF!', color: ball.touched ? '#ffd23f' : '#35e0ff', born: performance.now() })
      netKick = 1
    }
    court.onShot(ok)
  }

  // --- Disegno -----------------------------------------------------------------
  const drawFloor = () => {
    const hy = H * HORIZON
    const sky = ctx.createLinearGradient(0, 0, 0, hy)
    sky.addColorStop(0, '#15102e')
    sky.addColorStop(1, '#2a1e63')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, hy)
    const floor = ctx.createLinearGradient(0, hy, 0, H)
    floor.addColorStop(0, '#2b2163')
    floor.addColorStop(1, '#3d2f86')
    ctx.fillStyle = floor
    ctx.fillRect(0, hy, W, H - hy)
    // Righe del parquet al neon.
    ctx.strokeStyle = 'rgb(255 79 154 / 0.22)'
    ctx.lineWidth = 1
    for (let z = 0; z <= 14; z += 1) {
      const y = sy(0, z)
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }
    for (let x = -6; x <= 6; x += 1) {
      ctx.beginPath()
      ctx.moveTo(sx(x, -1), sy(0, -1))
      ctx.lineTo(sx(x, 40), sy(0, 40))
      ctx.stroke()
    }
  }

  const drawShadow = () => {
    const k = scale(ball.z)
    const r = BALL_R * k * Math.max(0.4, 1 - ball.y / 8)
    ctx.fillStyle = 'rgb(5 3 15 / 0.45)'
    ctx.beginPath()
    ctx.ellipse(sx(ball.x, ball.z), sy(0, ball.z), r, r * 0.35, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  const drawBoard = (hx: number) => {
    const hz = hoopZ()
    const bz = hz + BOARD_GAP
    const k = scale(bz)
    // Palo dietro il tabellone.
    const poleZ = bz + 0.5
    ctx.fillStyle = '#4a3f8f'
    const pw = 0.12 * scale(poleZ)
    ctx.fillRect(sx(hx, poleZ) - pw / 2, sy(BOARD_TOP - 0.3, poleZ), pw, sy(0, poleZ) - sy(BOARD_TOP - 0.3, poleZ))
    // Tabellone.
    const x0 = sx(hx - BOARD_W / 2, bz)
    const x1 = sx(hx + BOARD_W / 2, bz)
    const y0 = sy(BOARD_TOP, bz)
    const y1 = sy(BOARD_BOTTOM, bz)
    ctx.fillStyle = 'rgb(255 246 230 / 0.94)'
    ctx.strokeStyle = '#35e0ff'
    ctx.lineWidth = Math.max(1.5, 0.04 * k)
    ctx.beginPath()
    ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 0.05 * k)
    ctx.fill()
    ctx.stroke()
    // Quadrato di mira.
    ctx.strokeStyle = '#ff4f9a'
    ctx.lineWidth = Math.max(1.5, 0.035 * k)
    ctx.strokeRect(sx(hx - 0.3, bz), sy(RIM_Y + 0.45, bz), 0.6 * k, 0.45 * k)
    // Supporto del ferro.
    ctx.fillStyle = '#c4500f'
    ctx.fillRect(sx(hx - 0.06, bz), sy(RIM_Y + 0.02, bz), 0.12 * k, 0.1 * k)
  }

  /** Punti del ferro: metà dietro (front = false) o metà davanti. */
  const rimPath = (hx: number, front: boolean) => {
    const hz = hoopZ()
    ctx.beginPath()
    const n = 24
    for (let i = 0; i <= n; i++) {
      const a = (front ? Math.PI : 0) + (i / n) * Math.PI
      const x = hx + Math.cos(a) * RIM_R
      const z = hz + Math.sin(a) * RIM_R
      const X = sx(x, z)
      const Y = sy(RIM_Y, z)
      if (i === 0) ctx.moveTo(X, Y)
      else ctx.lineTo(X, Y)
    }
  }

  const drawRim = (hx: number, front: boolean) => {
    const k = scale(hoopZ())
    ctx.strokeStyle = front ? '#ff7a1a' : '#c4500f'
    ctx.lineWidth = Math.max(2, TUBE * 2 * k)
    ctx.lineCap = 'round'
    rimPath(hx, front)
    ctx.stroke()
  }

  const drawNet = (hx: number, now: number) => {
    const hz = hoopZ()
    const kick = netKick * Math.sin(now / 60) * 0.06
    const depth = NET_DEPTH + netKick * 0.12
    const n = 12
    ctx.strokeStyle = 'rgb(255 255 255 / 0.75)'
    ctx.lineWidth = Math.max(1, 0.012 * scale(hz))
    const top: [number, number][] = []
    const bottom: [number, number][] = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      top.push([sx(hx + Math.cos(a) * RIM_R, hz + Math.sin(a) * RIM_R), sy(RIM_Y, hz + Math.sin(a) * RIM_R)])
      const r = RIM_R * 0.6
      const bzz = hz + Math.sin(a) * r
      bottom.push([sx(hx + Math.cos(a) * r + kick, bzz), sy(RIM_Y - depth, bzz)])
    }
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      // Rombi della retina: ogni filo va in basso verso il filo accanto.
      const j = (i + 1) % n
      ctx.moveTo(top[i][0], top[i][1])
      ctx.lineTo(bottom[j][0], bottom[j][1])
      ctx.moveTo(top[j][0], top[j][1])
      ctx.lineTo(bottom[i][0], bottom[i][1])
    }
    ctx.moveTo(bottom[0][0], bottom[0][1])
    for (let i = 1; i <= n; i++) ctx.lineTo(bottom[i % n][0], bottom[i % n][1])
    ctx.stroke()
  }

  const drawBall = () => {
    const X = sx(ball.x, ball.z)
    const Y = sy(ball.y, ball.z)
    const r = BALL_R * scale(ball.z)
    const g = ctx.createRadialGradient(X - r * 0.35, Y - r * 0.35, r * 0.1, X, Y, r)
    g.addColorStop(0, '#ffb066')
    g.addColorStop(1, '#d4570f')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(X, Y, r, 0, Math.PI * 2)
    ctx.fill()
    // Cuciture che girano.
    ctx.save()
    ctx.beginPath()
    ctx.arc(X, Y, r, 0, Math.PI * 2)
    ctx.clip()
    ctx.translate(X, Y)
    ctx.rotate(spin)
    ctx.strokeStyle = 'rgb(40 15 0 / 0.75)'
    ctx.lineWidth = Math.max(1, r * 0.08)
    ctx.beginPath()
    ctx.moveTo(-r, 0)
    ctx.lineTo(r, 0)
    ctx.moveTo(0, -r)
    ctx.lineTo(0, r)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(-r * 1.25, 0, r * 0.95, -0.9, 0.9)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(r * 1.25, 0, r * 0.95, Math.PI - 0.9, Math.PI + 0.9)
    ctx.stroke()
    ctx.restore()
  }

  const drawTrail = () => {
    if (trail.length < 2) return
    ctx.strokeStyle = 'rgb(53 224 255 / 0.5)'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(trail[0].x, trail[0].y)
    for (const p of trail) ctx.lineTo(p.x, p.y)
    ctx.stroke()
  }

  const pixelFont = (px: number) => `${Math.round(px)}px 'Press Start 2P', monospace`

  const drawTexts = (now: number) => {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i]
      const age = (now - t.born) / 1000
      if (age > 1.2) {
        texts.splice(i, 1)
        continue
      }
      ctx.globalAlpha = Math.min(1, 2.4 - age * 2)
      ctx.font = pixelFont(Math.min(W * 0.085, 34) * (1 + Math.min(age, 0.15)))
      ctx.fillStyle = t.color
      ctx.shadowColor = t.color
      ctx.shadowBlur = 12
      ctx.fillText(t.text, W / 2, H * 0.62 - age * H * 0.06)
      ctx.shadowBlur = 0
    }
    ctx.globalAlpha = 1
  }

  const drawOverlay = () => {
    if (big) {
      ctx.fillStyle = 'rgb(5 3 15 / 0.55)'
      ctx.fillRect(0, 0, W, H)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#ffd23f'
      ctx.shadowColor = '#ffd23f'
      ctx.shadowBlur = 16
      const size = big.text.length <= 3 ? Math.min(W * 0.25, 110) : Math.min(W * 0.07, 30)
      ctx.font = pixelFont(size)
      wrap(big.text, W / 2, H * 0.42, W * 0.9, size * 1.4)
      ctx.shadowBlur = 0
      if (big.small) {
        ctx.fillStyle = '#fff6e6'
        ctx.font = `600 ${Math.round(Math.min(W * 0.05, 20))}px Rubik, system-ui, sans-serif`
        wrap(big.small, W / 2, H * 0.42 + size * 1.6, W * 0.85, Math.min(W * 0.05, 20) * 1.4)
      }
    } else if (thrown === 0 && court.enabled && !flying) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fff6e6'
      ctx.font = `600 ${Math.round(Math.min(W * 0.048, 19))}px Rubik, system-ui, sans-serif`
      ctx.fillText('👆 Trascina il dito verso il canestro', W / 2, H * 0.965)
    }
  }

  /** Testo su più righe, centrato. */
  const wrap = (text: string, x: number, y: number, max: number, line: number) => {
    const words = text.split(' ')
    const lines: string[] = []
    let cur = ''
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w
      if (ctx.measureText(next).width > max && cur) {
        lines.push(cur)
        cur = w
      } else cur = next
    }
    lines.push(cur)
    lines.forEach((l, i) => ctx.fillText(l, x, y + (i - (lines.length - 1) / 2) * line))
  }

  // --- Ciclo -------------------------------------------------------------------
  let last = performance.now()
  let acc = 0
  const frame = (now: number) => {
    if (destroyed) return
    if (!canvas.isConnected) return court.destroy()
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now

    if (flying) {
      acc += dt
      while (acc >= STEP) {
        const r = step(PARAMS, ball, hoopX(now), hoopZ())
        if (r === 'made') decide(true)
        else if (r === 'floor') decide(false)
        acc -= STEP
      }
      spin += spinSpeed * dt
      if (!decided && now - flightStart > 4000) decide(false)
      if (decided && now > resetAt) {
        flying = false
        ball = idle()
        if (pending) {
          applySpot(pending.spot, pending.hard)
          pending = null
        }
      }
    } else {
      acc = 0
      ball.y = START.y + Math.sin(now / 400) * 0.015
    }
    netKick = Math.max(0, netKick - dt * 1.6)

    if (W && H) {
      const hx = hoopX(now)
      const hz = hoopZ()
      ctx.clearRect(0, 0, W, H)
      drawFloor()
      drawShadow()
      // La palla è dentro la retina o dietro il ferro: va disegnata prima di retina e ferro davanti.
      const inside = Math.hypot(ball.x - hx, ball.z - hz) < RIM_R + BALL_R && ball.y < RIM_Y + 0.05
      const behind = ball.z > hz + BOARD_GAP
      if (behind) drawBall()
      drawBoard(hx)
      drawRim(hx, false)
      if (inside && !behind) drawBall()
      drawNet(hx, now)
      drawRim(hx, true)
      if (!inside && !behind) drawBall()
      drawTrail()
      drawTexts(now)
      drawOverlay()
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  // --- Dito ----------------------------------------------------------------------
  let trail: { x: number; y: number; t: number }[] = []
  let dragging = false

  const pos = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!court.enabled || flying) return
    dragging = true
    trail = [pos(e)]
    canvas.setPointerCapture(e.pointerId)
    e.preventDefault()
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return
    trail.push(pos(e))
    if (trail.length > 40) trail.shift()
  })
  const release = (e: PointerEvent) => {
    if (!dragging) return
    dragging = false
    trail.push(pos(e))
    const end = trail[trail.length - 1]
    // Velocità negli ultimi 100 ms del gesto; direzione dell'intero gesto.
    let i = trail.length - 1
    while (i > 0 && end.t - trail[i - 1].t <= 100) i--
    const from = trail[Math.max(0, Math.min(i, trail.length - 2))]
    const dt = Math.max(16, end.t - from.t) / 1000
    const speed = (from.y - end.y) / H / dt
    const dirX = end.x - trail[0].x
    const dirY = end.y - trail[0].y
    setTimeout(() => (trail = []), 150)
    if (!court.enabled || flying || dirY > -H * 0.04 || speed < MIN_SWIPE) return
    throwBall(dirX, dirY, speed)
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', () => {
    dragging = false
    trail = []
  })

  const court: Court = {
    enabled: false,
    onShot: () => {},
    setSpot(s, h) {
      if (flying) pending = { spot: s, hard: h }
      else applySpot(s, h)
    },
    reset() {
      flying = false
      decided = true
      pending = null
      ball = idle()
    },
    overlay(text, small) {
      big = text === null ? null : { text, small }
    },
    destroy() {
      destroyed = true
      ro.disconnect()
    },
  }

  // Quando non si può tirare il dito sul campo fa scorrere la pagina (per vedere la classifica).
  let enabled = false
  Object.defineProperty(court, 'enabled', {
    get: () => enabled,
    set: (v: boolean) => {
      enabled = v
      canvas.style.touchAction = v ? 'none' : 'pan-y'
    },
  })
  return court
}
