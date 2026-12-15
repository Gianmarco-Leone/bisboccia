// Disegna e indovina, lato host: lo schermo grande. Tiene turni, timer e punti,
// mostra il disegno in tempo reale, le lettere che escono e la classifica.

import type { Host } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { WORDS } from './words.ts'
import {
  clearCanvas,
  drawLine,
  hintHtml,
  normalize,
  scoresHtml,
  type Line,
  type Phase,
  type PublicState,
  type Settings,
  type ToClient,
  type ToHost,
} from './shared.ts'

/** Secondi per scegliere la parola (poi si prende la prima). */
const CHOOSE_SECONDS = 15
/** Secondi in cui si vede la parola a fine turno. */
const REVEAL_SECONDS = 6
/** Punti a chi disegna per ogni giocatore che indovina. */
const DRAWER_POINTS = 25

/** Stato salvato per riprendere la partita dopo un refresh. */
interface Saved {
  settings: Settings
  phase: Phase
  round: number
  order: string[]
  turnIdx: number
  scores: Record<string, number>
  used: string[]
}

export function hostDisegna(host: Host, el: HTMLElement): void {
  const settings: Settings = { seconds: 60, rounds: 2 }
  let phase: Phase = 'setup'
  let round = 0
  let order: string[] = [] // chi disegna in questo giro, in ordine
  let turnIdx = -1
  let turn = 0
  let drawer = ''
  let word = ''
  let choices: string[] = []
  let left = 0
  let revealed: number[] = [] // posizioni delle lettere già mostrate
  let scores: Record<string, number> = {}
  let used = new Set<string>()
  const guessed = new Map<string, number>() // chi ha indovinato in questo turno → punti
  let feed: { name: string; text: string; ok: boolean }[] = []

  // Partita ripresa dopo un refresh: si riparte dal turno interrotto, dopo "Riprendi".
  const saved = host.gameState as Saved | undefined
  if (saved) {
    Object.assign(settings, saved.settings)
    ;({ round, order, turnIdx } = saved)
    scores = saved.scores
    used = new Set(saved.used)
    if (saved.phase === 'ended' || saved.phase === 'setup') phase = saved.phase
    else {
      phase = 'paused'
      if (saved.phase === 'choosing' || saved.phase === 'drawing') turnIdx-- // il turno interrotto si rifà da capo
    }
  }

  const connected = (name: string) => host.playerList.some((p) => p.name === name && p.connected)

  // --- Stato ---------------------------------------------------------------

  const hint = () => [...word].map((ch, i) => (ch === ' ' ? ' ' : revealed.includes(i) || phase === 'reveal' ? ch : '_')).join('')

  const publicState = (): PublicState => ({
    phase,
    round,
    rounds: settings.rounds,
    turn,
    drawer,
    hint: phase === 'drawing' || phase === 'reveal' ? hint() : '',
    word: phase === 'reveal' ? word : '',
    left,
    scores: Object.entries(scores)
      .map(([name, score]) => ({
        name,
        score,
        connected: connected(name),
        // chi disegna prende punti per ogni giocatore che indovina
        gained: name === drawer && guessed.size ? guessed.size * DRAWER_POINTS : (guessed.get(name) ?? null),
      }))
      .sort((a, b) => b.score - a.score),
  })

  const sync = () => {
    const s = publicState()
    for (const p of host.playerList) {
      const msg: ToClient = { t: 'state', s }
      if (p.name === drawer && phase === 'choosing') msg.choices = choices
      if (p.name === drawer && phase === 'drawing') msg.word = word
      host.sendGameTo(p.name, msg)
    }
    host.gameState = { settings, phase, round, order, turnIdx, scores, used: [...used] } satisfies Saved
    host.save()
    update(s)
  }

  // --- Turni ---------------------------------------------------------------

  const startGame = () => {
    scores = {}
    for (const p of host.playerList) scores[p.name] = 0
    used = new Set()
    round = 1
    order = host.playerList.filter((p) => p.connected).map((p) => p.name)
    turnIdx = -1
    nextTurn()
  }

  const nextTurn = () => {
    guessed.clear()
    feed = []
    word = ''
    turnIdx++
    while (turnIdx < order.length && !connected(order[turnIdx])) turnIdx++ // chi non c'è salta il turno
    if (turnIdx >= order.length) {
      if (round >= settings.rounds) {
        phase = 'ended'
        drawer = ''
        return sync()
      }
      round++
      order = host.playerList.filter((p) => p.connected).map((p) => p.name)
      turnIdx = -1
      if (order.length === 0) {
        phase = 'paused'
        return sync()
      }
      return nextTurn()
    }
    turn++
    drawer = order[turnIdx]
    const free = WORDS.filter((w) => !used.has(w))
    choices = []
    while (choices.length < 3 && free.length) choices.push(free.splice(Math.floor(Math.random() * free.length), 1)[0])
    phase = 'choosing'
    left = CHOOSE_SECONDS
    sync()
  }

  const choose = (i: number) => {
    if (phase !== 'choosing') return
    word = choices[i] ?? choices[0]
    used.add(word)
    revealed = []
    phase = 'drawing'
    left = settings.seconds
    clearCanvas(ctx())
    sync()
  }

  const endTurn = () => {
    phase = 'reveal'
    left = REVEAL_SECONDS
    sync()
  }

  /**
   * Lettere, in ordine casuale: la prima a metà tempo, le altre a intervalli uguali
   * (tempo rimasto / lettere rimaste). L'ultima coinciderebbe con la fine del turno,
   * quindi durante il turno ne escono tutte tranne una.
   */
  const revealLetters = () => {
    const letters = [...word].map((ch, i) => (ch === ' ' ? -1 : i)).filter((i) => i >= 0)
    const half = settings.seconds / 2
    const elapsed = settings.seconds - left
    if (letters.length < 2 || elapsed < half) return
    const step = half / (letters.length - 1)
    const target = Math.min(letters.length - 1, 1 + Math.floor((elapsed - half) / step))
    while (revealed.length < target) {
      const hidden = letters.filter((i) => !revealed.includes(i))
      revealed.push(hidden[Math.floor(Math.random() * hidden.length)])
    }
  }

  const tick = () => {
    if (phase === 'choosing' || phase === 'drawing' || phase === 'reveal') left--
    if (phase === 'choosing' && left <= 0) return choose(0)
    if (phase === 'drawing') {
      if (left <= 0) return endTurn()
      revealLetters()
    }
    if (phase === 'reveal' && left <= 0) return nextTurn()
    if (phase === 'choosing' || phase === 'drawing' || phase === 'reveal') sync()
  }
  const timer = window.setInterval(tick, 1000)
  window.addEventListener('pagehide', () => clearInterval(timer))

  const guess = (name: string, text: string) => {
    if (phase !== 'drawing' || name === drawer || guessed.has(name)) return
    if (normalize(text) !== normalize(word)) {
      feed.push({ name, text: text.slice(0, 30), ok: false })
      host.sendGameTo(name, { t: 'guess-ko' } satisfies ToClient)
      return sync()
    }
    // Più presto si indovina e meno lettere sono uscite, più punti si prendono.
    const points = Math.max(20, Math.round(20 + (80 * left) / settings.seconds) - 10 * revealed.length)
    guessed.set(name, points)
    scores[name] = (scores[name] ?? 0) + points
    scores[drawer] = (scores[drawer] ?? 0) + DRAWER_POINTS
    feed.push({ name, text: '', ok: true })
    // Se hanno indovinato tutti, il turno finisce subito.
    const guessers = host.playerList.filter((p) => p.connected && p.name !== drawer)
    if (guessers.every((p) => guessed.has(p.name))) return endTurn()
    sync()
  }

  // --- Messaggi dai telefoni -----------------------------------------------

  host.onGameMessage = (from, data) => {
    const msg = data as ToHost
    if (msg.t === 'guess' && typeof msg.text === 'string') guess(from, msg.text)
    if (from !== drawer) return
    if (msg.t === 'choose') choose(Number(msg.i))
    else if (msg.t === 'line' && phase === 'drawing' && Array.isArray(msg.line?.p)) drawLine(ctx(), msg.line as Line)
    else if (msg.t === 'clear' && phase === 'drawing') clearCanvas(ctx())
  }
  host.onJoin = (name) => {
    scores[name] ??= 0 // chi entra a partita iniziata parte da 0 e disegna dal giro dopo
    sync()
  }
  host.onPlayers = () => {
    // Se chi disegna se ne va, il turno finisce.
    if ((phase === 'choosing' || phase === 'drawing') && !connected(drawer)) {
      if (phase === 'choosing') return nextTurn()
      return endTurn()
    }
    update(publicState())
  }

  // --- Disegno dello schermo -----------------------------------------------

  /** Schermata costruita (si ricostruisce solo quando cambia tipo, così la tela resta). */
  let screen = ''
  const ctx = () => el.querySelector<HTMLCanvasElement>('#canvas')!.getContext('2d')!

  const update = (s: PublicState) => {
    const kind = s.phase === 'setup' ? 'setup' : s.phase === 'ended' ? 'ended' : 'play'
    if (kind !== screen || kind !== 'play') build(kind, s)
    if (kind === 'play') updatePlay(s)
  }

  const build = (kind: string, s: PublicState) => {
    screen = kind
    if (kind === 'setup') return buildSetup()
    if (kind === 'ended') return buildEnded(s)
    el.innerHTML = `
      <div class="dr-layout">
        <section class="dr-main">
          <div class="dr-top">
            <div id="info" class="dr-info"></div>
            <div id="hint"></div>
            <div id="timer" class="dr-timer"></div>
          </div>
          <div class="dr-board">
            <canvas id="canvas" width="1200" height="900"></canvas>
            <div id="cover" class="dr-cover"></div>
          </div>
        </section>
        <aside class="dr-side">
          <h2>Classifica</h2>
          <div id="scores"></div>
          <ul id="feed" class="dr-feed"></ul>
        </aside>
      </div>
    `
    clearCanvas(ctx())
  }

  const updatePlay = (s: PublicState) => {
    el.querySelector('#info')!.innerHTML =
      s.phase === 'paused' ? 'In pausa' : `Giro ${s.round} di ${s.rounds} · disegna <strong>${escapeHtml(s.drawer)}</strong>`
    el.querySelector('#hint')!.innerHTML = s.hint ? hintHtml(s.hint) : ''
    el.querySelector('#timer')!.textContent = s.phase === 'drawing' ? String(s.left) : ''
    el.querySelector('#timer')!.classList.toggle('hurry', s.phase === 'drawing' && s.left <= 10)
    el.querySelector('#scores')!.innerHTML = scoresHtml(s)
    el.querySelector('#feed')!.innerHTML = feed
      .slice(-8)
      .map((f) =>
        f.ok
          ? `<li class="ok">🎉 <strong>${escapeHtml(f.name)}</strong> ha indovinato!</li>`
          : `<li><strong>${escapeHtml(f.name)}</strong>: ${escapeHtml(f.text)}</li>`,
      )
      .join('')

    // Avvisi sopra la tela: scelta della parola, parola svelata, pausa.
    const cover = el.querySelector<HTMLElement>('#cover')!
    cover.classList.toggle('light', s.phase === 'reveal') // a fine turno il disegno si vede ancora
    if (s.phase === 'choosing') cover.innerHTML = `<p>✏️ <strong>${escapeHtml(s.drawer)}</strong> sta scegliendo cosa disegnare…</p>`
    else if (s.phase === 'reveal')
      cover.innerHTML = `<p>La parola era</p><p class="dr-word">${escapeHtml(s.word)}</p>`
    else if (s.phase === 'paused')
      cover.innerHTML = `<p>Partita in pausa: aspettate che i telefoni si ricolleghino.</p>
        <button id="resume" class="btn" type="button">Riprendi</button>`
    else cover.innerHTML = ''
    cover.hidden = cover.innerHTML === ''
    cover.querySelector('#resume')?.addEventListener('click', nextTurn)
  }

  const buildSetup = () => {
    const players = host.playerList
    el.innerHTML = `
      <div class="narrow">
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <label>Tempo per disegnare
            <select id="seconds" class="input">
              ${[45, 60, 90, 120].map((n) => `<option value="${n}" ${settings.seconds === n ? 'selected' : ''}>${n} secondi</option>`).join('')}
            </select>
          </label>
          <label>Giri (in ogni giro disegnano tutti una volta)
            <select id="rounds" class="input">
              ${[1, 2, 3].map((n) => `<option value="${n}" ${settings.rounds === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </label>
        </div>
        <h2>Giocatori</h2>
        ${
          players.length
            ? `<ul class="players">${players.map((p) => `<li class="${p.connected ? '' : 'offline'}"><span>${escapeHtml(p.name)}</span></li>`).join('')}</ul>`
            : '<p class="muted">Nessun giocatore: fai entrare qualcuno con il codice.</p>'
        }
        <button id="go" class="btn btn-wide" type="button" ${players.filter((p) => p.connected).length < 2 ? 'disabled' : ''}>Inizia</button>
        ${players.filter((p) => p.connected).length < 2 ? '<p class="muted center">Servono almeno 2 giocatori.</p>' : ''}
      </div>
    `
    el.querySelector<HTMLSelectElement>('#seconds')!.onchange = (e) => {
      settings.seconds = Number((e.target as HTMLSelectElement).value)
    }
    el.querySelector<HTMLSelectElement>('#rounds')!.onchange = (e) => {
      settings.rounds = Number((e.target as HTMLSelectElement).value)
    }
    el.querySelector('#go')!.addEventListener('click', startGame)
  }

  const buildEnded = (s: PublicState) => {
    const medals = ['🥇', '🥈', '🥉']
    el.innerHTML = `
      <div class="narrow center">
        <h2>Classifica finale</h2>
        <ol class="dr-podium">${s.scores
          .map((p, i) => `<li><span>${medals[i] ?? `${i + 1}.`} ${escapeHtml(p.name)}</span><strong>${p.score}</strong></li>`)
          .join('')}</ol>
        <div class="row center">
          <button id="again" class="btn" type="button">Rigioca</button>
          <button id="config" class="btn btn-secondary" type="button">Cambia impostazioni</button>
        </div>
      </div>
    `
    el.querySelector('#again')!.addEventListener('click', startGame)
    el.querySelector('#config')!.addEventListener('click', () => {
      phase = 'setup'
      sync()
    })
  }

  sync()
}
