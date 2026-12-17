// Basket: il campo in 3D con three.js (la stessa libreria dei Dadi, nessuna libreria nuova).
// La fisica del tiro è in physics.ts ed è la stessa di prima: qui c'è solo il disegno,
// il gesto del dito e le scritte sopra il campo.
// Si carica solo aprendo il gioco (import dinamico da shared.ts); three.js è condiviso con i Dadi.
//
// Coordinate del gioco in metri: x verso destra, y verso l'alto, z in avanti (verso il canestro).
// In three.js la telecamera guarda verso -z, quindi un punto (x, y, z) va disegnato in (x, y, -z).

import * as THREE from 'three'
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

const BALL_R = PARAMS.ballR
const RIM_R = PARAMS.rimR
const BOARD_GAP = boardGap(PARAMS)
const NET_DEPTH = 0.42

// --- Telecamera ----------------------------------------------------------------
const CAM_Z = -1.6
const CAM_H = 1.55
/** Lunghezza focale in altezze del campo (più alta = più zoom). */
const FOCAL = 0.9
/** Linea dell'orizzonte, in frazione dell'altezza del campo dall'alto. */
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

// --- Texture disegnate al volo (niente immagini da scaricare) ---------------------

function ballTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#e8691c'
  g.fillRect(0, 0, 512, 256)
  // Grana della pelle.
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgb(255 160 90 / 0.25)' : 'rgb(120 40 0 / 0.18)'
    g.fillRect(Math.random() * 512, Math.random() * 256, 2, 2)
  }
  g.strokeStyle = '#2a1205'
  g.lineWidth = 5
  g.beginPath()
  g.moveTo(0, 128)
  g.lineTo(512, 128)
  for (const x of [0, 256, 512]) {
    g.moveTo(x, 0)
    g.lineTo(x, 256)
  }
  g.stroke()
  // Le due cuciture curve.
  for (const cx of [128, 384]) {
    g.beginPath()
    for (let y = 0; y <= 256; y += 4) {
      const x = cx + Math.sin((y / 256) * Math.PI) * 70 * (cx === 128 ? 1 : -1)
      if (y === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function boardTexture(): THREE.CanvasTexture {
  // 200 pixel per metro: tabellone 1,8 × 1,05 m.
  const c = document.createElement('canvas')
  c.width = 360
  c.height = 210
  const g = c.getContext('2d')!
  g.fillStyle = '#fff6e6'
  g.fillRect(0, 0, 360, 210)
  g.strokeStyle = '#35e0ff'
  g.lineWidth = 12
  g.strokeRect(6, 6, 348, 198)
  // Quadrato di mira: 0,6 × 0,45 m, con il lato basso all'altezza del ferro.
  const bottom = 210 - (RIM_Y - BOARD_BOTTOM) * 200
  g.strokeStyle = '#ff4f9a'
  g.lineWidth = 8
  g.strokeRect(120, bottom - 90, 120, 90)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function createCourt(container: HTMLElement): Court {
  container.innerHTML = `
    <canvas class="bk-canvas"></canvas>
    <canvas class="bk-trail"></canvas>
    <div class="bk-pops"></div>
    <div class="bk-overlay" hidden><strong></strong><span></span></div>
    <div class="bk-hint" hidden>👆 Trascina il dito verso il canestro</div>
  `
  const canvas = container.querySelector<HTMLCanvasElement>('.bk-canvas')!
  const trailCanvas = container.querySelector<HTMLCanvasElement>('.bk-trail')!
  const trailCtx = trailCanvas.getContext('2d')!
  const pops = container.querySelector<HTMLElement>('.bk-pops')!
  const overlayEl = container.querySelector<HTMLElement>('.bk-overlay')!
  const hintEl = container.querySelector<HTMLElement>('.bk-hint')!

  // --- Scena ------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#15102e')
  scene.fog = new THREE.Fog('#15102e', 9, 24)

  const camera = new THREE.PerspectiveCamera()
  camera.position.set(0, CAM_H, -CAM_Z)

  scene.add(new THREE.HemisphereLight('#c9bfff', '#2a1e63', 1.6))
  const sun = new THREE.DirectionalLight('#fff6e6', 2.2)
  sun.position.set(2.5, 9, 2)
  sun.target.position.set(0, 0, -4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 7, bottom: -5, near: 1, far: 20 })
  scene.add(sun, sun.target)
  // Luce colorata vicino al canestro, da sala giochi.
  const glow = new THREE.PointLight('#ff4f9a', 2.5, 6)
  scene.add(glow)

  // Pavimento con le righe al neon.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: '#2b2163', roughness: 0.85 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.z = -10
  floor.receiveShadow = true
  const grid = new THREE.GridHelper(60, 60, '#ff4f9a', '#ff4f9a')
  const gridMat = grid.material as THREE.LineBasicMaterial
  gridMat.transparent = true
  gridMat.opacity = 0.35
  grid.position.set(0, 0.003, -10)
  scene.add(floor, grid)

  // Palla.
  const ballTex = ballTexture()
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_R, 32, 24),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.7, emissive: '#5a2000', emissiveIntensity: 0.5 }),
  )
  ballMesh.castShadow = true
  scene.add(ballMesh)

  // Canestro: tabellone, palo, ferro e retina in un gruppo che si sposta insieme.
  const hoop = new THREE.Group()
  const boardTex = boardTexture()
  const edge = new THREE.MeshStandardMaterial({ color: '#35e0ff', emissive: '#0a4d5c', roughness: 0.4 })
  const board = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W, BOARD_TOP - BOARD_BOTTOM, 0.05), [
    edge,
    edge,
    edge,
    edge,
    // Tabellone illuminato da dietro, come nelle sale giochi.
    new THREE.MeshStandardMaterial({ map: boardTex, emissive: '#ffffff', emissiveMap: boardTex, emissiveIntensity: 0.55, roughness: 0.5 }),
    edge,
  ])
  board.position.set(0, (BOARD_TOP + BOARD_BOTTOM) / 2, -(BOARD_GAP + 0.025))
  board.castShadow = true
  const metal = new THREE.MeshStandardMaterial({ color: '#4a3f8f', roughness: 0.5, metalness: 0.3 })
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, BOARD_TOP - 0.2, 16), metal)
  pole.position.set(0, (BOARD_TOP - 0.2) / 2, -(BOARD_GAP + 0.6))
  pole.castShadow = true
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.6), metal)
  arm.position.set(0, BOARD_TOP - 0.45, -(BOARD_GAP + 0.36))
  const rimMat = new THREE.MeshStandardMaterial({ color: '#ff7a1a', emissive: '#5a1f00', roughness: 0.35, metalness: 0.4 })
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM_R, TUBE, 12, 56), rimMat)
  rim.rotation.x = Math.PI / 2
  rim.position.y = RIM_Y
  rim.castShadow = true
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, BOARD_GAP - RIM_R), rimMat)
  bracket.position.set(0, RIM_Y, -(RIM_R + (BOARD_GAP - RIM_R) / 2))
  const net = new THREE.Mesh(
    new THREE.CylinderGeometry(RIM_R, RIM_R * 0.6, NET_DEPTH, 16, 4, true),
    new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.75 }),
  )
  net.position.y = RIM_Y - NET_DEPTH / 2
  hoop.add(board, pole, arm, rim, bracket, net)
  scene.add(hoop)

  // --- Misure del campo e prospettiva ----------------------------------------
  let W = 0
  let H = 0
  let F = 0
  const resize = () => {
    W = container.clientWidth
    H = container.clientHeight
    if (!W || !H) return
    F = H * FOCAL
    renderer.setSize(W, H, false)
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
    trailCanvas.width = Math.round(W * dpr)
    trailCanvas.height = Math.round(H * dpr)
    trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // Telecamera con l'orizzonte un po' sotto la metà (come una foto "decentrata").
    const near = 0.1
    const k = near / F
    camera.near = near
    camera.far = 60
    camera.projectionMatrix.makePerspective(-(W / 2) * k, (W / 2) * k, HORIZON * H * k, -(1 - HORIZON) * H * k, near, 60)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(container)
  resize()

  /** Stessa prospettiva della telecamera, per capire dove punta il dito. */
  const sx = (x: number, z: number) => W / 2 + (F * x) / (z - CAM_Z)
  const sy = (y: number, z: number) => H * HORIZON - (F * (y - CAM_H)) / (z - CAM_Z)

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

  const pop = (text: string, kind: string) => {
    const el = document.createElement('div')
    el.className = `bk-pop ${kind}`
    el.textContent = text
    pops.append(el)
    setTimeout(() => el.remove(), 1300)
  }

  const decide = (ok: boolean) => {
    if (decided) return
    decided = true
    resetAt = performance.now() + (ok ? 900 : 500)
    if (ok) {
      pop(ball.touched ? 'CANESTRO!' : 'CIUFF!', ball.touched ? 'canestro' : 'ciuff')
      netKick = 1
    }
    court.onShot(ok)
  }

  // --- Disegno -----------------------------------------------------------------
  const drawTrail = () => {
    trailCtx.clearRect(0, 0, W, H)
    if (trail.length < 2) return
    trailCtx.strokeStyle = 'rgb(53 224 255 / 0.55)'
    trailCtx.lineWidth = 6
    trailCtx.lineCap = 'round'
    trailCtx.lineJoin = 'round'
    trailCtx.beginPath()
    trailCtx.moveTo(trail[0].x, trail[0].y)
    for (const p of trail) trailCtx.lineTo(p.x, p.y)
    trailCtx.stroke()
  }

  let hintShown = false
  const updateHint = () => {
    const show = thrown === 0 && court.enabled && !flying && !big
    if (show !== hintShown) {
      hintShown = show
      hintEl.hidden = !show
    }
  }

  // --- Ciclo -------------------------------------------------------------------
  let last = performance.now()
  let acc = 0
  let trailDirty = false
  const frame = (now: number) => {
    if (destroyed) return
    if (!container.isConnected) return court.destroy()
    const dt = Math.min(0.1, (now - last) / 1000) // telefoni lenti: la palla non va al rallentatore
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
      hoop.position.set(hx, 0, -hz)
      glow.position.set(hx, 0.6, -hz + 0.4)
      ballMesh.position.set(ball.x, ball.y, -ball.z)
      ballMesh.rotation.x = spin
      // La retina si allunga e ondeggia quando la palla passa.
      net.scale.set(1 - netKick * 0.15, 1 + netKick * 0.35, 1 - netKick * 0.15)
      net.position.y = RIM_Y - (NET_DEPTH * net.scale.y) / 2
      net.rotation.y = Math.sin(now / 70) * netKick * 0.3
      renderer.render(scene, camera)
      if (dragging || trailDirty) {
        drawTrail()
        trailDirty = dragging
      }
      updateHint()
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  // --- Dito ----------------------------------------------------------------------
  let trail: { x: number; y: number; t: number }[] = []
  let dragging = false

  const pos = (e: PointerEvent) => {
    const r = container.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }
  }
  container.addEventListener('pointerdown', (e) => {
    if (!court.enabled || flying) return
    dragging = true
    trail = [pos(e)]
    container.setPointerCapture(e.pointerId)
    e.preventDefault()
  })
  container.addEventListener('pointermove', (e) => {
    if (!dragging) return
    trail.push(pos(e))
    if (trail.length > 40) trail.shift()
  })
  const release = (e: PointerEvent) => {
    if (!dragging) return
    dragging = false
    trailDirty = true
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
    setTimeout(() => {
      trail = []
      trailDirty = true
    }, 150)
    if (!court.enabled || flying || dirY > -H * 0.04 || speed < MIN_SWIPE) return
    throwBall(dirX, dirY, speed)
  }
  container.addEventListener('pointerup', release)
  container.addEventListener('pointercancel', () => {
    dragging = false
    trail = []
    trailDirty = true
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
      overlayEl.hidden = !big
      overlayEl.classList.toggle('bk-overlay-num', !!big && big.text.length <= 3)
      overlayEl.querySelector('strong')!.textContent = big?.text ?? ''
      overlayEl.querySelector('span')!.textContent = big?.small ?? ''
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      ro.disconnect()
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const mat of mats) mat.dispose()
      })
      ballTex.dispose()
      boardTex.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }

  // Quando non si può tirare il dito sul campo fa scorrere la pagina (per vedere la classifica).
  let enabled = false
  Object.defineProperty(court, 'enabled', {
    get: () => enabled,
    set: (v: boolean) => {
      enabled = v
      container.style.touchAction = v ? 'none' : 'pan-y'
    },
  })
  court.enabled = false
  return court
}
