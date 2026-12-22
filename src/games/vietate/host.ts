// Parole vietate, lato host: tiene squadre, turni, carte, tempo e punti e manda lo stato a tutti.
// Se l'host gioca vede la stessa schermata dei telefoni; altrimenti il suo schermo fa da tabellone
// (senza mai mostrare la carta, perché lo guardano anche i compagni di chi spiega).

import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { CARDS, type Card } from './cards.ts'
import {
  animateReel,
  buzzer,
  lastHtml,
  PASSES,
  playerView,
  rollHtml,
  SPIN_MS,
  spinText,
  podiumHtml,
  RESULT_SECONDS,
  scoresHtml,
  shuffle,
  speakerLabel,
  summaryHtml,
  TEAMS,
  teamLabel,
  tick,
  timerHtml,
  turnHtml,
  winners,
  winnersText,
  type LogRow,
  type Mine,
  type Phase,
  type PublicState,
  type Settings,
  type Spin,
  type ToClient,
  type ToHost,
} from './shared.ts'

/** Giocatori minimi per iniziare (2 squadre da 2). */
const MIN = 4
/** Se chi deve spiegare resta scollegato così a lungo prima del "Via!", il turno salta. */
const AWAY_MS = 20000

/** Stato della partita (salvato per riprenderla dopo un refresh). */
interface Game {
  phase: Phase
  round: number
  /** Chi è in partita, nell'ordine in cui si siede. */
  seats: string[]
  /** Chi spiega in questo giro, in ordine, e a che punto siamo. */
  queue: string[]
  turn: number
  speaker: string
  card: Card | null
  /** Lancio del turno e quando finisce di scorrere (ora del dispositivo). */
  spin: Spin
  spinResult: 'normal' | 'double'
  spinAt: number
  passes: number
  log: LogRow[]
  /** Fine del tempo e inizio del turno dopo (ora del dispositivo, in millisecondi). */
  endsAt: number
  nextAt: number
  teamScores: number[]
  buzzes: number
  /** Carte già uscite (restano tra una partita e l'altra). */
  used: string[]
}

const blank = (): Game => ({
  phase: 'setup',
  round: 0,
  seats: [],
  queue: [],
  turn: 0,
  speaker: '',
  card: null,
  spin: 'none',
  spinResult: 'normal',
  spinAt: 0,
  passes: PASSES,
  log: [],
  endsAt: 0,
  nextAt: 0,
  teamScores: [],
  buzzes: 0,
  used: [],
})

interface Saved {
  settings?: Settings
  teams?: Record<string, number>
  g?: Game
}

export function hostVietate(host: Host, hostName: string, el: HTMLElement): void {
  const saved = host.gameState as Saved | undefined
  const settings: Settings = { hostPlays: true, seconds: 60, rounds: 2, teams: 2 }
  let teams: Record<string, number> = {}
  let g = blank()
  if (saved?.settings) Object.assign(settings, saved.settings)
  if (saved?.teams) teams = saved.teams
  if (saved?.g) g = { ...blank(), ...saved.g }
  let screen = ''
  /** Da quando chi deve spiegare risulta scollegato (0 = collegato). */
  let awaySince = 0

  // --- Giocatori -------------------------------------------------------------

  const others = () => host.playerList.filter((p) => !p.isHost)
  /** Chi giocherebbe se la partita partisse adesso. */
  const candidates = () => [...(settings.hostPlays ? [hostName] : []), ...others().filter((p) => p.connected).map((p) => p.name)]
  const connected = (name: string) => (name === hostName ? settings.hostPlays : host.playerList.some((p) => p.name === name && p.connected))
  const hostIn = () => settings.hostPlays && (g.phase === 'setup' || g.seats.includes(hostName))

  // --- Squadre ---------------------------------------------------------------

  const teamOf = (name: string) => teams[name] ?? 0
  const teamSize = (t: number, names: string[]) => names.filter((n) => teams[n] === t).length

  /** Mette un giocatore nella squadra più piccola, se non ne ha già una. */
  const ensureTeam = (name: string, names: string[]) => {
    const t = teams[name]
    if (t !== undefined && t < settings.teams) return
    let best = 0
    for (let i = 1; i < settings.teams; i++) if (teamSize(i, names) < teamSize(best, names)) best = i
    teams[name] = best
  }

  const shuffleTeams = () => {
    teams = {}
    shuffle(candidates()).forEach((name, i) => (teams[name] = i % settings.teams))
  }

  // --- Carte -----------------------------------------------------------------

  const drawCard = () => {
    let pool = CARDS.filter((c) => !g.used.includes(c.word))
    if (!pool.length) {
      // Uscite tutte: si ricomincia il mazzo.
      g.used = []
      pool = CARDS
    }
    g.card = pool[Math.floor(Math.random() * pool.length)]
    g.used.push(g.card.word)
  }

  // --- Turni -----------------------------------------------------------------

  /** Chi spiega in questo giro: chi è collegato, alternando le squadre. */
  const buildQueue = (): string[] => {
    const live = g.seats.filter(connected)
    const groups = TEAMS.slice(0, settings.teams).map((_, t) => live.filter((n) => teams[n] === t))
    const out: string[] = []
    for (let i = 0; out.length < live.length; i++) for (const grp of groups) if (grp[i]) out.push(grp[i])
    return out
  }

  const startGame = () => {
    const used = g.used
    g = { ...blank(), used }
    g.seats = shuffle(candidates())
    g.seats.forEach((n) => ensureTeam(n, g.seats))
    g.teamScores = TEAMS.slice(0, settings.teams).map(() => 0)
    g.round = 1
    g.queue = buildQueue()
    g.turn = -1
    nextTurn()
  }

  const nextTurn = () => {
    g.turn++
    // Si saltano gli scollegati; finito il giro se ne comincia un altro.
    for (let guard = 0; guard < 2; guard++) {
      while (g.turn < g.queue.length && !connected(g.queue[g.turn])) g.turn++
      if (g.turn < g.queue.length) break
      g.round++
      if (g.round > settings.rounds) return endGame()
      g.queue = buildQueue()
      g.turn = 0
    }
    if (g.turn >= g.queue.length) return endGame()
    g.speaker = g.queue[g.turn]
    g.card = null
    g.spin = 'none'
    g.passes = PASSES
    g.log = []
    g.phase = 'ready'
    awaySince = 0
    sync()
  }

  /** Chiude la carta in corso e passa alla prossima. */
  const closeCard = (row: LogRow, points: number) => {
    const t = teamOf(g.speaker)
    g.teamScores[t] = (g.teamScores[t] ?? 0) + points
    g.log.push(row)
    drawCard()
    sync()
  }

  const endTurn = () => {
    if (g.phase !== 'playing') return
    if (g.card) g.log.push({ word: g.card.word, outcome: 'time' })
    g.card = null
    g.phase = 'result'
    g.nextAt = Date.now() + RESULT_SECONDS * 1000
    sync()
  }

  const endGame = () => {
    g.phase = 'ended'
    sync()
    celebrate(`🏆 ${winnersText(winners(publicState()))}`, true)
  }

  // --- Tempo -----------------------------------------------------------------

  /** Durata del turno: il doppio se il lancio ha detto "Tempo doppio". */
  const turnSeconds = () => (g.spin === 'double' ? settings.seconds * 2 : settings.seconds)

  /** Fine del lancio: le parole si fermano sul risultato. */
  const stopSpin = () => {
    if (g.phase !== 'ready' || g.spin !== 'spinning') return
    g.spin = g.spinResult
    sync()
  }

  const left = () => Math.max(0, Math.ceil((g.endsAt - Date.now()) / 1000))

  setInterval(() => {
    if (!el.isConnected) return
    if (g.phase === 'playing') {
      if (left() <= 0) endTurn()
      else sync()
    } else if (g.phase === 'result') {
      if (Date.now() >= g.nextAt) nextTurn()
      else sync()
    } else if (g.phase === 'ready') {
      if (g.spin === 'spinning' && Date.now() >= g.spinAt) stopSpin()
      // Chi deve spiegare è sparito prima del "Via!": dopo un po' tocca al prossimo.
      if (connected(g.speaker)) awaySince = 0
      else if (!awaySince) awaySince = Date.now()
      else if (Date.now() - awaySince > AWAY_MS) nextTurn()
    }
  }, 1000)

  // --- Stato -----------------------------------------------------------------

  const publicState = (): PublicState => {
    const names = g.phase === 'setup' ? candidates() : g.seats
    return {
      phase: g.phase,
      round: Math.min(g.round, settings.rounds),
      rounds: settings.rounds,
      speaker: g.speaker,
      speakerTeam: teamOf(g.speaker),
      spin: g.spin,
      left: g.phase === 'playing' ? left() : turnSeconds(),
      seconds: turnSeconds(),
      next: g.phase === 'result' ? Math.max(0, Math.ceil((g.nextAt - Date.now()) / 1000)) : 0,
      log: g.log,
      buzzes: g.buzzes,
      players: names.map((name) => ({ name, connected: connected(name), team: teamOf(name) })),
      teams: TEAMS.slice(0, settings.teams)
        .map((_, t) => ({ team: t, score: g.teamScores[t] ?? 0, members: names.filter((n) => teams[n] === t) }))
        .sort((a, b) => (g.phase === 'setup' ? a.team - b.team : b.score - a.score)),
    }
  }

  /** La carta la vedono chi spiega e le squadre avversarie, mai i compagni di chi spiega. */
  const mineOf = (name: string): Mine => {
    const sees = g.phase === 'playing' && g.card && (name === g.speaker || teamOf(name) !== teamOf(g.speaker))
    return { card: sees ? g.card : null, passes: name === g.speaker ? g.passes : 0 }
  }

  const sync = () => {
    const s = publicState()
    for (const p of others()) host.sendGameTo(p.name, { t: 'state', s, mine: mineOf(p.name) } satisfies ToClient)
    host.gameState = { settings, teams, g } satisfies Saved
    host.save()
    draw(s)
  }

  // --- Messaggi --------------------------------------------------------------

  const handle = (from: string, msg: ToHost) => {
    if (msg.t === 'spin') {
      // Metà e metà: turno standard o a tempo doppio. Il risultato lo decide l'host.
      if (from !== g.speaker || g.phase !== 'ready' || g.spin !== 'none') return
      g.spin = 'spinning'
      g.spinResult = Math.random() < 0.5 ? 'double' : 'normal'
      g.spinAt = Date.now() + SPIN_MS
      setTimeout(stopSpin, SPIN_MS)
      sync()
      return
    }
    if (msg.t === 'go') {
      // "Via!" solo dopo il lancio, quando le parole si sono fermate.
      if (from !== g.speaker || g.phase !== 'ready' || (g.spin !== 'normal' && g.spin !== 'double')) return
      g.phase = 'playing'
      g.endsAt = Date.now() + turnSeconds() * 1000
      g.passes = PASSES
      g.log = []
      drawCard()
      sync()
      return
    }
    // Il messaggio vale solo per la carta in corso (un secondo tocco arriva tardi e si ignora).
    if (g.phase !== 'playing' || !g.card || msg.word !== g.card.word) return
    const word = g.card.word
    if (msg.t === 'ok' && from === g.speaker) closeCard({ word, outcome: 'ok' }, 1)
    else if (msg.t === 'pass' && from === g.speaker && g.passes > 0) {
      g.passes--
      closeCard({ word, outcome: 'pass' }, 0)
    } else if (msg.t === 'buzz' && g.seats.includes(from) && teamOf(from) !== teamOf(g.speaker)) {
      g.buzzes++
      closeCard({ word, outcome: 'buzz', by: from }, -1)
      buzzer()
    }
  }

  host.onGameMessage = (from, data) => handle(from, data as ToHost)

  host.onJoin = (name) => {
    // Chi arriva a partita iniziata va nella squadra più piccola e spiega dal giro dopo.
    if (g.phase !== 'setup' && g.phase !== 'ended' && !g.seats.includes(name)) g.seats.push(name)
    ensureTeam(name, g.phase === 'setup' ? candidates() : g.seats)
    sync()
  }

  host.onPlayers = () => {
    if (g.phase === 'setup') for (const n of candidates()) ensureTeam(n, candidates())
    sync()
  }

  // --- Disegno ---------------------------------------------------------------

  const draw = (s: PublicState) => {
    const kind = `${s.phase}-${s.round}-${s.speaker}`
    if (kind !== screen) {
      screen = kind
      el.dataset.pvKey = ''
    }
    if (s.phase === 'setup') drawSetup()
    else if (hostIn()) drawPlayer(s)
    else drawBoard(s)
  }

  const endButtons = () =>
    `<div class="row center bf-host-actions">
      <button id="again" class="btn" type="button">Rigioca</button>
      <button id="config" class="btn btn-secondary" type="button">Cambia impostazioni</button>
    </div>`

  /** Se chi spiega si è scollegato, l'host può passare subito al prossimo. */
  const skipButton = (s: PublicState) =>
    (s.phase === 'ready' || s.phase === 'playing') && !connected(s.speaker)
      ? `<p class="center muted">${escapeHtml(s.speaker)} si è scollegato.</p>
         <div class="row center"><button id="skip" class="btn btn-secondary" type="button">⏭️ Salta il turno</button></div>`
      : ''

  const bindHost = (root: HTMLElement) => {
    root.querySelector('#again')?.addEventListener('click', startGame)
    root.querySelector('#config')?.addEventListener('click', () => {
      g.phase = 'setup'
      sync()
    })
    root.querySelector('#skip')?.addEventListener('click', () => {
      if (g.phase === 'ready' || g.phase === 'playing') nextTurn()
    })
  }

  const drawSetup = () => {
    const names = candidates()
    const byTeam = (t: number) => names.filter((n) => teams[n] === t)
    let problem = ''
    if (names.length < MIN) problem = `Servono almeno ${MIN} giocatori: fai entrare qualcuno con il codice.`
    else if (TEAMS.slice(0, settings.teams).some((_, t) => byTeam(t).length < 2))
      problem = 'Ogni squadra deve avere almeno 2 giocatori: uno spiega e l\'altro indovina.'

    el.dataset.pvKey = ''
    el.innerHTML = `
      <div class="narrow">
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <label class="check"><input id="hostPlays" type="checkbox" ${settings.hostPlays ? 'checked' : ''}> Gioco anch'io da questo schermo</label>
          <p class="muted">${
            settings.hostPlays
              ? 'Timer e punti compaiono sugli schermi di tutti.'
              : 'Questo schermo fa da tabellone con timer e punti (la carta non si vede): meglio un PC o una TV.'
          }</p>
          <label>Tempo per spiegare
            <select id="seconds" class="input">
              ${[45, 60, 90].map((n) => `<option value="${n}" ${settings.seconds === n ? 'selected' : ''}>${n} secondi</option>`).join('')}
            </select>
          </label>
          <label>Giri (in ogni giro spiegano tutti una volta)
            <select id="rounds" class="input">
              ${[1, 2, 3].map((n) => `<option value="${n}" ${settings.rounds === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </label>
          <label>Squadre
            <select id="teams" class="input">
              ${[2, 3, 4].map((n) => `<option value="${n}" ${settings.teams === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </label>
        </div>
        <h2>Squadre</h2>
        <p class="muted">Tocca un nome per spostarlo nella squadra dopo.</p>
        <div class="qz-setup-teams">${TEAMS.slice(0, settings.teams)
          .map(
            (_, t) => `<div class="qz-setup-team">
              <h3>${teamLabel(t)}</h3>
              ${byTeam(t)
                .map((n) => `<button class="chip" data-move="${escapeHtml(n)}" type="button">${escapeHtml(n)}</button>`)
                .join('') || '<span class="muted">nessuno</span>'}
            </div>`,
          )
          .join('')}</div>
        <button id="reshuffle" class="btn btn-secondary btn-wide reshuffle" type="button">🔀 Rimescola</button>
        <button id="go" class="btn btn-wide" type="button" ${problem ? 'disabled' : ''}>Inizia la partita</button>
        ${problem ? `<p class="muted center">${problem}</p>` : ''}
      </div>`

    el.querySelector<HTMLInputElement>('#hostPlays')!.onchange = (e) => {
      settings.hostPlays = (e.target as HTMLInputElement).checked
      if (settings.hostPlays) ensureTeam(hostName, candidates())
      sync()
    }
    el.querySelector<HTMLSelectElement>('#seconds')!.onchange = (e) => {
      settings.seconds = Number((e.target as HTMLSelectElement).value) as Settings['seconds']
      sync()
    }
    el.querySelector<HTMLSelectElement>('#rounds')!.onchange = (e) => {
      settings.rounds = Number((e.target as HTMLSelectElement).value) as Settings['rounds']
      sync()
    }
    el.querySelector<HTMLSelectElement>('#teams')!.onchange = (e) => {
      settings.teams = Number((e.target as HTMLSelectElement).value)
      shuffleTeams()
      sync()
    }
    el.querySelector('#reshuffle')!.addEventListener('click', () => {
      shuffleTeams()
      sync()
    })
    el.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((b) =>
      b.addEventListener('click', () => {
        const name = b.dataset.move!
        teams[name] = ((teams[name] ?? 0) + 1) % settings.teams
        sync()
      }),
    )
    el.querySelector('#go')!.addEventListener('click', startGame)
  }

  /** L'host gioca: stessa schermata dei telefoni, con i comandi della partita. */
  const drawPlayer = (s: PublicState) => {
    const html = s.phase === 'ended' ? endButtons() : s.speaker === hostName ? '' : skipButton(s)
    playerView(el, s, mineOf(hostName), hostName, { send: (msg) => handle(hostName, msg) }, { html, bind: bindHost })
  }

  /** L'host non gioca: tabellone per lo schermo grande, senza la carta. */
  const drawBoard = (s: PublicState) => {
    const key = JSON.stringify(['b', s.phase, s.round, s.speaker, s.spin, s.log.length, s.players, s.teams, connected(s.speaker)])
    if (tick(el, s, key)) return
    let main = ''
    if (s.phase === 'ready') {
      main = `
        <p class="center mm-big">🗣️ Tocca a ${speakerLabel(s)}</p>
        ${rollHtml(s, false)}
        <p class="center mm-big">${spinText(s)}</p>
        <p class="center muted">${s.spin === 'none' ? 'Prima lancia dal telefono: turno standard o a tempo doppio.' : 'Quando preme "Via!" sul telefono parte il tempo.'}</p>`
    } else if (s.phase === 'playing') {
      main = `
        <p class="center mm-big">🗣️ Spiega ${speakerLabel(s)}</p>
        <div class="mm-board-timer">${timerHtml(s)}</div>
        ${turnHtml(s)}
        <p class="center mm-big">Indovinano i ${teamLabel(s.speakerTeam)}, le altre squadre controllano!</p>
        ${lastHtml(s)}`
    } else if (s.phase === 'result') {
      main = `<div class="center">${summaryHtml(s)}</div>`
    } else {
      main = `
        <div class="center">
          <h2>🏆 ${winnersText(winners(s))}</h2>
          ${podiumHtml(s)}
        </div>
        ${endButtons()}`
    }
    el.innerHTML = `
      <div class="bf-board mm-board pv-board">
        <section class="bf-main">
          <div class="bf-round">Giro ${s.round} di ${s.rounds}</div>
          ${main}
          ${skipButton(s)}
        </section>
        <aside class="bf-side">
          <h3>Punti</h3>
          ${scoresHtml(s)}
        </aside>
      </div>`
    bindHost(el)
    animateReel(el)
  }

  if (g.phase === 'setup') {
    if (!Object.keys(teams).length) shuffleTeams()
    for (const n of candidates()) ensureTeam(n, candidates())
  }
  sync()
}
