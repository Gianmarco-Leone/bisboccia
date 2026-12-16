// Tavolo 3D dei dadi: three.js per la grafica, cannon-es per la fisica.
// Questo file (con le due librerie) si scarica solo quando si apre "Dadi".
//
// Come funziona un lancio: la fisica viene simulata tutta in anticipo (in pochi millisecondi),
// registrando la posizione di ogni dado fotogramma per fotogramma; poi la si riproduce a schermo.
// Così si sa subito come finisce e, per mostrare il lancio di un altro giocatore, si può "girare"
// il disegno del dado perché si fermi proprio sui numeri che ha fatto lui.

import * as CANNON from 'cannon-es'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export interface DiceTable {
  /**
   * Lancia `count` dadi: il risultato lo decide la fisica. `values` si sa subito (la fisica è
   * già simulata), `done` arriva quando i dadi si fermano a schermo.
   */
  roll(count: number): { values: number[]; done: Promise<void> }
  /** Lancia dei dadi che si fermano su questi numeri (il lancio di un altro giocatore). */
  show(values: number[]): Promise<void>
  /** Dadi fermi sul tavolo, senza animazione. */
  place(values: number[]): void
  dispose(): void
}

/** Valore di ogni faccia nell'ordine dei materiali di three.js: +x, −x, +y, −y, +z, −z (opposte fanno 7). */
const FACE_VALUES = [1, 6, 2, 5, 3, 4]
const NORMALS = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 0, -1),
]
const UP = new THREE.Vector3(0, 1, 0)
const normalOf = (value: number) => NORMALS[FACE_VALUES.indexOf(value)]

const STEP = 1 / 60
const SIZE = 1 // lato del dado

/** Posizioni dei puntini su una faccia (da 0 a 1). */
const PIPS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [[0.27, 0.27], [0.73, 0.73]],
  3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
  4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
  5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
  6: [[0.27, 0.23], [0.73, 0.23], [0.27, 0.5], [0.73, 0.5], [0.27, 0.77], [0.73, 0.77]],
}

function faceTexture(value: number): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fffdf7'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = value === 1 ? '#c92a2a' : '#2a2024'
  const r = value === 1 ? size * 0.13 : size * 0.09
  for (const [x, y] of PIPS[value]) {
    ctx.beginPath()
    ctx.arc(x * size, y * size, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function createDiceTable(el: HTMLElement): DiceTable {
  // --- Grafica ---------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  el.append(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 100)
  camera.position.set(0, 20, 7)
  camera.lookAt(0, 0, 0)

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a70, 1.6))
  const sun = new THREE.DirectionalLight(0xffffff, 2.2)
  sun.position.set(-4, 14, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 })
  scene.add(sun)

  // Il piano del tavolo: riceve solo l'ombra, il colore è quello della pagina (sfondo trasparente).
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.22 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const geometry = new RoundedBoxGeometry(SIZE, SIZE, SIZE, 4, 0.14)
  const materials = FACE_VALUES.map(
    (v) => new THREE.MeshStandardMaterial({ map: faceTexture(v), roughness: 0.35, metalness: 0 }),
  )
  let meshes: THREE.Mesh[] = []

  /** Una mesh per dado, dentro un gruppo: il gruppo segue la fisica, la mesh può essere girata. */
  const setCount = (count: number) => {
    while (meshes.length < count) {
      const mesh = new THREE.Mesh(geometry, materials)
      mesh.castShadow = true
      const group = new THREE.Group()
      group.add(mesh)
      scene.add(group)
      meshes.push(mesh)
    }
    while (meshes.length > count) scene.remove(meshes.pop()!.parent!)
  }

  // --- Bordi del tavolo: quello che si vede dalla telecamera ------------------
  let bounds = { x: 4, zTop: -5, zBottom: 5 }
  const resize = () => {
    const w = el.clientWidth
    const h = el.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // Distanza della telecamera: il lato corto del tavolo misura circa 9 dadi, così i dadi
    // hanno la stessa grandezza "giusta" su telefono e su PC.
    const visible = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect)
    camera.position.set(0, 20, 7).setLength(9 / visible)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    // Punti del piano y=0 che stanno agli angoli dello schermo.
    const ray = new THREE.Raycaster()
    const plane = new THREE.Plane(UP, 0)
    const corner = (x: number, y: number) => {
      ray.setFromCamera(new THREE.Vector2(x, y), camera)
      return ray.ray.intersectPlane(plane, new THREE.Vector3())!
    }
    const bottom = corner(1, -1)
    const top = corner(1, 1)
    // Margini: in alto di più, perché la telecamera è inclinata e il dado alto "sporge" verso l'alto.
    const margin = SIZE * 0.6
    bounds = { x: Math.min(bottom.x, top.x) - margin, zTop: top.z + margin * 2, zBottom: bottom.z - margin }
    render()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(el)

  const render = () => renderer.render(scene, camera)

  // --- Fisica -------------------------------------------------------------------
  /** Simula un lancio di `count` dadi e registra i fotogrammi: frames[f][d] = [x,y,z,qx,qy,qz,qw]. */
  const simulate = (count: number) => {
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -40, 0), allowSleep: true })
    const diceMat = new CANNON.Material()
    const floorMat = new CANNON.Material()
    const wallMat = new CANNON.Material()
    world.addContactMaterial(new CANNON.ContactMaterial(diceMat, floorMat, { friction: 0.35, restitution: 0.35 }))
    world.addContactMaterial(new CANNON.ContactMaterial(diceMat, wallMat, { friction: 0, restitution: 0.6 }))
    world.addContactMaterial(new CANNON.ContactMaterial(diceMat, diceMat, { friction: 0.1, restitution: 0.4 }))

    const addPlane = (position: CANNON.Vec3, axis: CANNON.Vec3, angle: number, material: CANNON.Material) => {
      const body = new CANNON.Body({ mass: 0, material, shape: new CANNON.Plane() })
      body.position.copy(position)
      body.quaternion.setFromAxisAngle(axis, angle)
      world.addBody(body)
    }
    const X = new CANNON.Vec3(1, 0, 0)
    const Y = new CANNON.Vec3(0, 1, 0)
    addPlane(new CANNON.Vec3(0, 0, 0), X, -Math.PI / 2, floorMat)
    addPlane(new CANNON.Vec3(0, 0, bounds.zTop), X, 0, wallMat) // in alto
    addPlane(new CANNON.Vec3(0, 0, bounds.zBottom), Y, Math.PI, wallMat) // in basso
    addPlane(new CANNON.Vec3(-bounds.x, 0, 0), Y, Math.PI / 2, wallMat) // a sinistra
    addPlane(new CANNON.Vec3(bounds.x, 0, 0), Y, -Math.PI / 2, wallMat) // a destra
    addPlane(new CANNON.Vec3(0, 12, 0), X, Math.PI / 2, wallMat) // soffitto

    // I dadi partono dal basso (vicino a chi guarda) e vengono lanciati verso l'alto.
    const perRow = Math.max(1, Math.min(count, Math.floor((bounds.x * 2) / (SIZE * 1.4))))
    const bodies = Array.from({ length: count }, (_, i) => {
      const body = new CANNON.Body({
        mass: 1,
        material: diceMat,
        shape: new CANNON.Box(new CANNON.Vec3(SIZE / 2, SIZE / 2, SIZE / 2)),
        sleepSpeedLimit: 0.15,
        sleepTimeLimit: 0.4,
        linearDamping: 0.1,
        angularDamping: 0.1,
      })
      const row = Math.floor(i / perRow)
      const col = i % perRow
      const inRow = Math.min(perRow, count - row * perRow)
      body.position.set((col - (inRow - 1) / 2) * SIZE * 1.4, 2 + row * 1.3, bounds.zBottom - SIZE - row * 0.3)
      body.quaternion.setFromEuler(Math.random() * 7, Math.random() * 7, Math.random() * 7)
      const speed = 6 + Math.random() * 6
      body.velocity.set((Math.random() - 0.5) * 6, 2 + Math.random() * 4, -speed)
      body.angularVelocity.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30)
      world.addBody(body)
      return body
    })

    const frames: number[][][] = []
    for (let f = 0; f < 60 * 8; f++) {
      world.step(STEP)
      frames.push(bodies.map((b) => [b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]))
      if (f > 30 && bodies.every((b) => b.sleepState === CANNON.Body.SLEEPING)) break
    }
    return frames
  }

  /** Valore della faccia in alto per un orientamento. */
  const topValue = (q: THREE.Quaternion) => {
    let best = 0
    let bestY = -2
    NORMALS.forEach((n, i) => {
      const y = n.clone().applyQuaternion(q).y
      if (y > bestY) {
        bestY = y
        best = i
      }
    })
    return FACE_VALUES[best]
  }

  // --- Riproduzione ---------------------------------------------------------------
  let raf = 0
  let finish: (() => void) | null = null

  const play = (count: number, wanted: number[] | null): { values: number[]; done: Promise<void> } => {
    cancelAnimationFrame(raf)
    finish?.()
    setCount(count)
    const frames = simulate(count)
    const last = frames[frames.length - 1]
    const results = last.map((d) => topValue(new THREE.Quaternion(d[3], d[4], d[5], d[6])))
    // Per far uscire i numeri voluti giro il disegno del dado dentro il suo gruppo:
    // la faccia voluta prende il posto di quella che la fisica ha messo in alto.
    meshes.forEach((mesh, i) => {
      mesh.quaternion.identity()
      if (wanted) mesh.quaternion.setFromUnitVectors(normalOf(wanted[i]), normalOf(results[i]))
    })

    const done = new Promise<void>((resolve) => {
      const start = performance.now()
      const done = () => {
        finish = null
        resolve()
      }
      finish = done
      const tick = (now: number) => {
        // (il tempo di requestAnimationFrame può essere di poco precedente a `start`)
        const f = Math.max(0, Math.min(frames.length - 1, Math.floor((now - start) / 1000 / STEP)))
        frames[f].forEach((d, i) => {
          const group = meshes[i].parent!
          group.position.set(d[0], d[1], d[2])
          group.quaternion.set(d[3], d[4], d[5], d[6])
        })
        render()
        if (f < frames.length - 1) raf = requestAnimationFrame(tick)
        else done()
      }
      raf = requestAnimationFrame(tick)
    })
    return { values: wanted ?? results, done }
  }

  const place = (values: number[]) => {
    cancelAnimationFrame(raf)
    finish?.()
    setCount(values.length)
    meshes.forEach((mesh, i) => {
      mesh.quaternion.identity()
      const group = mesh.parent!
      group.position.set((i - (values.length - 1) / 2) * SIZE * 1.5, SIZE / 2, 0)
      // Faccia voluta in alto, con una piccola rotazione a caso per non sembrare in fila.
      group.quaternion
        .setFromAxisAngle(UP, (Math.random() - 0.5) * 0.6)
        .multiply(new THREE.Quaternion().setFromUnitVectors(normalOf(values[i]), UP))
    })
    render()
  }

  resize()

  return {
    roll: (count) => play(count, null),
    show: (values) => play(values.length, values).done,
    place,
    dispose: () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      renderer.dispose()
      geometry.dispose()
      materials.forEach((m) => {
        m.map?.dispose()
        m.dispose()
      })
      renderer.domElement.remove()
    },
  }
}
