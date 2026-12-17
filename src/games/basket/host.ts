// Basket, lato host.
// "Con gli altri": lo schermo grande fa solo da tabellone (impostazioni, 3-2-1, tempo,
// classifica in diretta, podio); ognuno tira dal proprio telefono.
// "Da solo": si gioca su questo dispositivo, senza codice né giocatori.

import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import type { Court } from './court.ts'
import { playRound, type LocalRound } from './play.ts'
import {
  COUNTDOWN,
  DEFAULT_SETTINGS,
  KINDS,
  SECONDS,
  hudHtml,
  loadCourt,
  newSeed,
  podiumHtml,
  scoresHtml,
  settingsLabel,
  totalShots,
  winners,
  type Kind,
  type Phase,
  type PlayerScore,
  type PublicState,
  type Settings,
  type ToClient,
  type ToHost,
} from './shared.ts'

/** Secondi in cui, finito il tempo, contano ancora le palle già in volo. */
const GRACE = 2

/** Stato salvato per riprendere la partita dopo un refresh. */
interface Saved {
  mode: string
  settings: Settings
  phase: Phase
  seed: number
  round: number
  /** Quando finisce il 3-2-1 (ms). */
  startAt: number
  scores: Record<string, { score: number; shots: number }>
  playing: string[]
}

export function hostBasket(host: Host, el: HTMLElement): void {
  const saved = host.gameState as Partial<Saved> | undefined
  if (saved?.mode === 'solo') return hostSolo(host, el, saved.settings ?? DEFAULT_SETTINGS)

  const settings: Settings = { ...DEFAULT_SETTINGS, ...saved?.settings }
  let phase: Phase = saved?.phase ?? 'setup'
  let seed = saved?.seed ?? newSeed()
  let round = saved?.round ?? 0
  let startAt = saved?.startAt ?? 0
  let scores: Record<string, { score: number; shots: number }> = saved?.scores ?? {}
  let playing = new Set(saved?.playing ?? [])
  /** Chi ha appena segnato: la sua riga si accende per un attimo. */
  const flash = new Map<string, number>()

  const connected = (name: string) => host.playerList.some((p) => p.name === name && p.connected)
  const total = () => totalShots(settings.kind)
  const endAt = () => startAt + SECONDS * 1000

  const left = (): number => {
    const now = Date.now()
    if (phase === 'countdown') return Math.max(1, Math.ceil((startAt - now) / 1000))
    if (phase === 'play' && settings.kind === 'tempo') return Math.max(0, Math.ceil((endAt() - now) / 1000))
    return 0
  }

  const publicState = (): PublicState => {
    const names = new Set([...playing, ...host.playerList.map((p) => p.name)])
    const players: PlayerScore[] = [...names]
      .map((name) => ({
        name,
        score: scores[name]?.score ?? 0,
        shots: scores[name]?.shots ?? 0,
        connected: connected(name),
        playing: playing.has(name),
      }))
      .sort((a, b) => b.score - a.score || a.shots - b.shots)
    return { phase, settings: { ...settings }, seed, round, left: left(), players }
  }

  const sync = () => {
    const s = publicState()
    host.sendGame({ t: 'state', s } satisfies ToClient)
    host.gameState = { mode: 'gruppo', settings, phase, seed, round, startAt, scores, playing: [...playing] } satisfies Saved
    host.save()
    draw(s)
  }

  // --- Partita -------------------------------------------------------------

  const startGame = () => {
    const online = host.playerList.filter((p) => p.connected).map((p) => p.name)
    if (!online.length) return
    playing = new Set(online)
    scores = Object.fromEntries(online.map((n) => [n, { score: 0, shots: 0 }]))
    seed = newSeed()
    round++
    startAt = Date.now() + COUNTDOWN * 1000
    phase = 'countdown'
    flash.clear()
    sync()
  }

  const end = () => {
    if (phase === 'ended') return
    phase = 'ended'
    sync()
    const won = winners(publicState())
    if (won.length) celebrate(`🏆 ${won.length > 1 ? 'Vincono' : 'Vince'} ${won.map(escapeHtml).join(' e ')}!`, true)
  }

  /** Partita a tiri: finisce quando tutti quelli collegati hanno fatto i loro tiri. */
  const allDone = () => {
    const active = [...playing].filter(connected)
    return active.length > 0 && active.every((n) => (scores[n]?.shots ?? 0) >= total())
  }

  let lastLeft = -1
  const tick = () => {
    const now = Date.now()
    if (phase === 'countdown' && now >= startAt) {
      phase = 'play'
      lastLeft = -1
    }
    if (phase === 'play' && settings.kind === 'tempo' && now >= endAt() + GRACE * 1000) return end()
    if (phase === 'countdown' || phase === 'play') {
      // Ai telefoni si manda solo quando cambia il numero; lo schermo si ridisegna sempre
      // (così la riga di chi ha segnato si spegne in tempo).
      const l = left()
      if (l !== lastLeft) {
        lastLeft = l
        sync()
      } else draw(publicState())
    }
  }
  const timer = window.setInterval(tick, 250)
  window.addEventListener('pagehide', () => clearInterval(timer))

  // --- Messaggi dai telefoni -----------------------------------------------

  host.onGameMessage = (from, data) => {
    const msg = data as ToHost
    if (msg?.t !== 'shot' || phase !== 'play' || msg.round !== round || !playing.has(from)) return
    const rec = (scores[from] ??= { score: 0, shots: 0 })
    const n = Number(msg.n)
    if (!(n > rec.shots)) return // tiro già contato
    if (settings.kind === 'tempo' && Date.now() > endAt() + GRACE * 1000) return
    if (total() && rec.shots >= total()) return
    rec.shots = total() ? Math.min(n, total()) : n
    if (msg.made) {
      rec.score++
      flash.set(from, Date.now())
    }
    if (total() && allDone()) return end()
    sync()
  }
  host.onJoin = () => sync()
  host.onPlayers = () => {
    if (phase === 'play' && total() && allDone()) return end()
    if (phase === 'setup') return sync()
    draw(publicState())
  }

  // --- Disegno dello schermo -----------------------------------------------

  let screen = ''

  const draw = (s: PublicState) => {
    const kind = s.phase === 'countdown' || s.phase === 'play' ? 'play' : s.phase
    if (s.phase === 'setup') {
      screen = kind
      return buildSetup()
    }
    if (kind !== screen) {
      screen = kind
      if (kind === 'ended') return buildEnded(s)
      buildPlay()
    }
    if (kind === 'play') refreshPlay(s)
  }

  const buildSetup = () => {
    const players = host.playerList
    const online = players.filter((p) => p.connected)
    el.innerHTML = `
      <div class="narrow">
        <h2>Impostazioni</h2>
        ${settingsHtml(settings)}
        <h2>Giocatori</h2>
        ${
          players.length
            ? `<ul class="players">${players.map((p) => `<li class="${p.connected ? '' : 'offline'}"><span>${escapeHtml(p.name)}</span></li>`).join('')}</ul>`
            : '<p class="muted">Nessun giocatore: fai entrare qualcuno con il codice.</p>'
        }
        <p class="muted">Mentre aspettate, sui telefoni ci si può allenare: i tiri non contano.</p>
        <button id="go" class="btn btn-wide" type="button" ${online.length ? '' : 'disabled'}>Inizia</button>
        ${online.length ? '' : '<p class="muted center">Serve almeno un giocatore: fallo entrare con il codice.</p>'}
      </div>
    `
    bindSettings(el, settings)
    el.querySelector('#go')!.addEventListener('click', startGame)
  }

  const buildPlay = () => {
    el.innerHTML = `
      <div class="narrow bk-board">
        <div class="dr-top">
          <div class="dr-info">🏀 ${settingsLabel(settings)}</div>
          <div id="timer" class="dr-timer"></div>
        </div>
        <div id="big" class="bk-big"></div>
        <div id="scores"></div>
        <button id="stop" class="btn btn-secondary btn-wide" type="button">Termina partita</button>
      </div>
    `
    el.querySelector('#stop')!.addEventListener('click', () => {
      if (confirm('Terminare la partita adesso? Vale la classifica di questo momento.')) end()
    })
  }

  const refreshPlay = (s: PublicState) => {
    const timer = el.querySelector<HTMLElement>('#timer')!
    const bigEl = el.querySelector<HTMLElement>('#big')!
    const tempo = s.settings.kind === 'tempo'
    timer.textContent = s.phase === 'play' && tempo ? String(s.left) : ''
    timer.classList.toggle('hurry', s.phase === 'play' && tempo && s.left <= 10)
    if (s.phase === 'countdown') bigEl.innerHTML = `<span class="bk-count">${s.left}</span>`
    else if (tempo && s.left <= 0) bigEl.innerHTML = '<p>⏰ Tempo scaduto!</p>'
    else if (!tempo) bigEl.innerHTML = '<p class="muted">Vince chi fa più canestri con i suoi tiri.</p>'
    else bigEl.innerHTML = ''
    const now = Date.now()
    const lit = new Set([...flash].filter(([, t]) => now - t < 1500).map(([n]) => n))
    el.querySelector('#scores')!.innerHTML = scoresHtml(s, { flash: lit })
  }

  const buildEnded = (s: PublicState) => {
    const won = winners(s)
    el.innerHTML = `
      <div class="narrow center">
        <h2>Classifica finale</h2>
        <p>${won.length ? `${won.length > 1 ? 'Vincono' : 'Vince'} <strong>${won.map(escapeHtml).join(' e ')}</strong>!` : 'Nessun canestro questa volta!'}</p>
        ${podiumHtml(s)}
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

  // Ripresa dopo un refresh: fasi e tempi si ricalcolano dall'ora di inizio.
  if (phase === 'countdown' || phase === 'play') tick()
  sync()
}

// --- Impostazioni (comuni a "Con gli altri" e "Da solo") -----------------------

function settingsHtml(s: Settings): string {
  return `
    <div class="tb-settings">
      <label>Difficoltà
        <select id="hard" class="input">
          <option value="0" ${s.hard ? '' : 'selected'}>Facile: canestro fermo</option>
          <option value="1" ${s.hard ? 'selected' : ''}>Difficile: il canestro si muove</option>
        </select>
      </label>
      <label>Partita
        <select id="kind" class="input">
          ${KINDS.map((k) => `<option value="${k.id}" ${s.kind === k.id ? 'selected' : ''}>${k.label}</option>`).join('')}
        </select>
      </label>
    </div>
    <p class="muted bk-note">${settingsNote(s)}</p>`
}

function settingsNote(s: Settings): string {
  return `A ogni tiro cambiano distanza e angolo del canestro. ${
    s.kind === 'tempo'
      ? 'A tempo: dopo un canestro il tiro cambia, dopo un errore si riprova dalla stessa posizione.'
      : 'A tiri: ogni tiro da una posizione nuova, che entri o no.'
  }`
}

function bindSettings(el: HTMLElement, s: Settings, onChange?: () => void): void {
  el.querySelector<HTMLSelectElement>('#hard')!.onchange = (e) => {
    s.hard = (e.target as HTMLSelectElement).value === '1'
    onChange?.()
  }
  el.querySelector<HTMLSelectElement>('#kind')!.onchange = (e) => {
    s.kind = (e.target as HTMLSelectElement).value as Kind
    el.querySelector('.bk-note')!.textContent = settingsNote(s)
    onChange?.()
  }
}

// --- Da solo ---------------------------------------------------------------------

const RECORD_KEY = 'bisboccia-basket-record'

function records(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(RECORD_KEY) ?? '{}')
  } catch {
    return {}
  }
}

const recordKey = (s: Settings) => `${s.hard ? 'difficile' : 'facile'}-${s.kind}`

function hostSolo(host: Host, el: HTMLElement, initial: Settings): void {
  const settings: Settings = { ...DEFAULT_SETTINGS, ...initial }
  host.canJoin = () => 'Questa partita è da soli: non si può entrare.'
  document.querySelector<HTMLElement>('#show-code')!.hidden = true

  let court: Court | null = null
  let local: LocalRound | null = null
  let phase: Phase = 'setup'
  let startAt = 0
  let timer = 0

  const save = () => {
    host.gameState = { mode: 'solo', settings }
    host.save()
  }

  const showSetup = () => {
    phase = 'setup'
    clearInterval(timer)
    court?.destroy()
    court = null
    const rec = records()[recordKey(settings)]
    el.innerHTML = `
      <div class="narrow">
        <h2>Impostazioni</h2>
        ${settingsHtml(settings)}
        <p id="record" class="center">${rec ? `🏆 Il tuo record con queste impostazioni: <strong>${rec}</strong>` : ''}</p>
        <button id="go" class="btn btn-wide" type="button">Inizia</button>
      </div>
    `
    bindSettings(el, settings, () => {
      save()
      const r = records()[recordKey(settings)]
      el.querySelector('#record')!.innerHTML = r ? `🏆 Il tuo record con queste impostazioni: <strong>${r}</strong>` : ''
    })
    el.querySelector('#go')!.addEventListener('click', start)
  }

  const start = async () => {
    el.innerHTML = `
      <div class="bk-layout">
        <div id="hud" class="bk-hud"></div>
        <div class="bk-court"></div>
        <div id="below" class="bk-below center"></div>
      </div>
    `
    const m = await loadCourt()
    court = m.createCourt(el.querySelector<HTMLElement>('.bk-court')!)
    local = playRound(court, settings, Date.now() % 1e9, { score: 0, shots: 0 }, () => refresh())
    phase = 'countdown'
    startAt = Date.now() + 3000
    timer = window.setInterval(refresh, 250)
    refresh()
  }

  const left = () => {
    if (phase === 'countdown') return Math.max(1, Math.ceil((startAt - Date.now()) / 1000))
    return Math.max(0, Math.ceil((startAt + SECONDS * 1000 - Date.now()) / 1000))
  }

  const refresh = () => {
    if (!court || !local) return
    const now = Date.now()
    if (phase === 'countdown' && now >= startAt) phase = 'play'
    const tempo = settings.kind === 'tempo'
    if (phase === 'play' && ((tempo && now >= startAt + (SECONDS + GRACE) * 1000) || local.done)) return finish()
    const hud = el.querySelector<HTMLElement>('#hud')!
    hud.innerHTML = hudHtml(local.score, settings, local.shots, tempo && phase === 'play' ? left() : tempo ? SECONDS : null)
    if (phase === 'countdown') {
      court.enabled = false
      court.overlay(String(left()), 'Preparati!')
    } else {
      const timeUp = tempo && left() <= 0
      court.enabled = !timeUp
      court.overlay(timeUp ? 'Tempo scaduto!' : null)
    }
  }

  const finish = () => {
    if (phase === 'ended' || !court || !local) return
    phase = 'ended'
    clearInterval(timer)
    court.enabled = false
    const score = local.score
    const all = records()
    const key = recordKey(settings)
    const best = score > 0 && score > (all[key] ?? 0)
    if (best) {
      all[key] = score
      localStorage.setItem(RECORD_KEY, JSON.stringify(all))
    }
    const total = totalShots(settings.kind)
    court.overlay('Fine!', `${score === 1 ? '1 canestro' : `${score} canestri`}${total ? ` su ${total}` : ''}`)
    if (best) celebrate('🏆 Nuovo record!', true)
    el.querySelector('#below')!.innerHTML = `
      <p>${best ? '🏆 Nuovo record!' : `Record: <strong>${all[key] ?? 0}</strong>`}</p>
      <div class="row center">
        <button id="again" class="btn" type="button">Rigioca</button>
        <button id="config" class="btn btn-secondary" type="button">Cambia impostazioni</button>
      </div>`
    el.querySelector('#again')!.addEventListener('click', () => {
      court?.destroy()
      start()
    })
    el.querySelector('#config')!.addEventListener('click', showSetup)
  }

  window.addEventListener('pagehide', () => clearInterval(timer))
  save()
  showSetup()
}
