// Basket, lato host.
// "Con gli altri": ognuno tira dal proprio telefono. L'host sceglie se giocare anche lui
// (campo sul suo schermo, con classifica e comandi sotto) o se fare solo da tabellone
// (impostazioni, 3-2-1, tempo, classifica in diretta, podio).
// "Da solo": si gioca su questo dispositivo, senza codice né giocatori.

import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import type { Court } from './court.ts'
import { playRound, type LocalRound } from './play.ts'
import { playerView } from './player.ts'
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
  /** L'host gioca anche lui dal suo schermo. */
  hostPlays: boolean
}

export function hostBasket(host: Host, hostName: string, el: HTMLElement): void {
  const saved = host.gameState as Partial<Saved> | undefined
  if (saved?.mode === 'solo') return hostSolo(host, el, saved.settings ?? DEFAULT_SETTINGS)

  const settings: Settings = { ...DEFAULT_SETTINGS, ...saved?.settings }
  let phase: Phase = saved?.phase ?? 'setup'
  let seed = saved?.seed ?? newSeed()
  let round = saved?.round ?? 0
  let startAt = saved?.startAt ?? 0
  let scores: Record<string, { score: number; shots: number }> = saved?.scores ?? {}
  let playing = new Set(saved?.playing ?? [])
  let hostPlays = saved?.hostPlays ?? true
  /** Chi ha appena segnato: la sua riga si accende per un attimo. */
  const flash = new Map<string, number>()

  const connected = (name: string) => host.playerList.some((p) => p.name === name && p.connected)
  /** I giocatori entrati con il codice (l'host è a parte). */
  const others = () => host.playerList.filter((p) => !p.isHost)
  /** Chi giocherebbe se la partita partisse adesso. */
  const candidates = () => [...(hostPlays ? [hostName] : []), ...others().filter((p) => p.connected).map((p) => p.name)]
  const total = () => totalShots(settings.kind)
  const endAt = () => startAt + SECONDS * 1000

  const left = (): number => {
    const now = Date.now()
    if (phase === 'countdown') return Math.max(1, Math.ceil((startAt - now) / 1000))
    if (phase === 'play' && settings.kind === 'tempo') return Math.max(0, Math.ceil((endAt() - now) / 1000))
    return 0
  }

  const publicState = (): PublicState => {
    const names = new Set([...playing, ...(hostPlays ? [hostName] : []), ...others().map((p) => p.name)])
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
    host.gameState = { mode: 'gruppo', settings, phase, seed, round, startAt, scores, playing: [...playing], hostPlays } satisfies Saved
    host.save()
    draw(s)
  }

  // --- Partita -------------------------------------------------------------

  const startGame = () => {
    const online = candidates()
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

  /** Un tiro della partita, da un telefono o dall'host che gioca. */
  const onShot = (from: string, msg: ToHost) => {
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
  host.onGameMessage = (from, data) => {
    if (from !== hostName) onShot(from, data as ToHost)
  }
  host.onJoin = () => sync()
  host.onPlayers = () => {
    if (phase === 'play' && total() && allDone()) return end()
    if (phase === 'setup') return sync()
    draw(publicState())
  }

  // --- Disegno dello schermo -----------------------------------------------

  let screen = ''
  /** Schermata dell'host che gioca (campo e comandi), finché resta quella. */
  let showMine: ((s: PublicState) => void) | null = null

  const draw = (s: PublicState) => {
    if (hostPlays) {
      if (screen !== 'mine' || !showMine) {
        screen = 'mine'
        showMine = playerView(el, hostName, {
          send: (msg) => onShot(hostName, msg),
          isHost: true,
          top: (st) => (st?.phase === 'setup' ? setupHtml() : ''),
          bottom: (st) => (st ? mineBottomHtml(st) : ''),
          bind: bindMine,
        })
      }
      return showMine(s)
    }
    showMine = null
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

  /** Impostazioni, giocatori e "Inizia" (uguali per tabellone e host che gioca). */
  const setupHtml = () => {
    const players = others()
    const ready = candidates().length > 0
    return `
      <div class="narrow">
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <label class="check"><input id="hostPlays" type="checkbox" ${hostPlays ? 'checked' : ''}> Gioco anch'io da questo schermo</label>
          <p class="muted">${hostPlays ? 'Tiri anche tu: il campo è qui sotto, la classifica sotto il campo.' : 'Questo schermo fa da tabellone con tempo e classifica: meglio un PC o una TV.'}</p>
        </div>
        ${settingsHtml(settings)}
        <h2>Giocatori</h2>
        ${
          players.length || hostPlays
            ? `<ul class="players">${hostPlays ? `<li><span>${escapeHtml(hostName)} (tu)</span></li>` : ''}${players.map((p) => `<li class="${p.connected ? '' : 'offline'}"><span>${escapeHtml(p.name)}</span></li>`).join('')}</ul>`
            : '<p class="muted">Nessun giocatore: fai entrare qualcuno con il codice.</p>'
        }
        <p class="muted">${hostPlays ? 'Mentre aspettate ci si può allenare, qui sotto e sui telefoni: i tiri non contano.' : 'Mentre aspettate, sui telefoni ci si può allenare: i tiri non contano.'}</p>
        <button id="go" class="btn btn-wide" type="button" ${ready ? '' : 'disabled'}>Inizia</button>
        ${ready ? '' : '<p class="muted center">Serve almeno un giocatore: fallo entrare con il codice.</p>'}
      </div>
    `
  }

  const bindSetup = () => {
    bindSettings(el, settings)
    el.querySelector<HTMLInputElement>('#hostPlays')!.onchange = (e) => {
      hostPlays = (e.target as HTMLInputElement).checked
      screen = ''
      sync()
    }
    el.querySelector('#go')!.addEventListener('click', startGame)
  }

  const buildSetup = () => {
    el.innerHTML = setupHtml()
    bindSetup()
  }

  /** Sotto il campo dell'host che gioca: classifica in diretta e comandi. */
  const mineBottomHtml = (s: PublicState): string => {
    if (s.phase === 'countdown' || s.phase === 'play') {
      const now = Date.now()
      const lit = new Set([...flash].filter(([, t]) => now - t < 1500).map(([n]) => n))
      return `
        <h2>Classifica</h2>
        ${scoresHtml(s, { me: hostName, flash: lit })}
        <button id="stop" class="btn btn-secondary btn-wide" type="button">Termina partita</button>`
    }
    if (s.phase === 'ended')
      return `
        <div class="row center">
          <button id="again" class="btn" type="button">Rigioca</button>
          <button id="config" class="btn btn-secondary" type="button">Cambia impostazioni</button>
        </div>`
    return ''
  }

  const bindMine = () => {
    if (el.querySelector('#hostPlays')) bindSetup()
    bindEndControls()
  }

  /** "Termina partita", "Rigioca" e "Cambia impostazioni", dove ci sono. */
  const bindEndControls = () => {
    el.querySelector('#stop')?.addEventListener('click', () => {
      if (confirm('Terminare la partita adesso? Vale la classifica di questo momento.')) end()
    })
    el.querySelector('#again')?.addEventListener('click', startGame)
    el.querySelector('#config')?.addEventListener('click', () => {
      phase = 'setup'
      sync()
    })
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
    bindEndControls()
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
    bindEndControls()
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
