// Mimo, lato host: tiene turni, parole, tempo e punti e manda lo stato a tutti.
// Se l'host gioca vede la stessa schermata dei telefoni; altrimenti il suo schermo fa da tabellone.

import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { CATEGORIES } from './words.ts'
import {
  clueHtml,
  mimerLabel,
  outcomeHtml,
  playerView,
  podiumHtml,
  RESULT_SECONDS,
  scoresHtml,
  shuffle,
  TEAMS,
  teamLabel,
  tick,
  timerHtml,
  winners,
  type Mine,
  type Mode,
  type Outcome,
  type Phase,
  type PublicState,
  type Settings,
  type ToClient,
  type ToHost,
  type Ui,
} from './shared.ts'

/** Giocatori minimi per iniziare. */
const MIN = 3
/** Se chi deve mimare resta scollegato così a lungo prima del "Via!", il turno salta. */
const AWAY_MS = 20000

/** Stato della partita (salvato per riprenderla dopo un refresh). */
interface Game {
  phase: Phase
  round: number
  /** Chi è in partita, nell'ordine in cui si siede. */
  seats: string[]
  /** Chi mima in questo giro, in ordine, e a che punto siamo. */
  queue: string[]
  turn: number
  mimer: string
  cat: string
  word: string
  /** La parola è già stata cambiata in questo turno. */
  changed: boolean
  /** Fine del tempo e inizio del turno dopo (ora del dispositivo, in millisecondi). */
  endsAt: number
  nextAt: number
  outcome: Outcome | null
  guesser: string | null
  scores: Record<string, number>
  teamScores: number[]
  /** Parole già uscite (restano tra una partita e l'altra). */
  used: string[]
}

const blank = (): Game => ({
  phase: 'setup',
  round: 0,
  seats: [],
  queue: [],
  turn: 0,
  mimer: '',
  cat: '',
  word: '',
  changed: false,
  endsAt: 0,
  nextAt: 0,
  outcome: null,
  guesser: null,
  scores: {},
  teamScores: [],
  used: [],
})

interface Saved {
  mode?: Mode
  settings?: Settings
  teams?: Record<string, number>
  g?: Game
}

export function hostMimo(host: Host, hostName: string, el: HTMLElement): void {
  const saved = host.gameState as Saved | undefined
  const mode: Mode = saved?.mode === 'squadre' ? 'squadre' : 'singoli'
  const settings: Settings = { hostPlays: true, seconds: 90, rounds: 2, categories: CATEGORIES.map((c) => c.id), teams: 2 }
  let teams: Record<string, number> = {}
  let g = blank()
  if (saved?.settings) Object.assign(settings, saved.settings)
  if (saved?.teams) teams = saved.teams
  if (saved?.g) g = { ...blank(), ...saved.g }
  const ui: Ui = { picking: false }
  let screen = ''
  /** Da quando chi deve mimare risulta scollegato (0 = collegato). */
  let awaySince = 0

  // --- Giocatori -------------------------------------------------------------

  const others = () => host.playerList.filter((p) => !p.isHost)
  /** Chi giocherebbe se la partita partisse adesso. */
  const candidates = () => [...(settings.hostPlays ? [hostName] : []), ...others().filter((p) => p.connected).map((p) => p.name)]
  const connected = (name: string) => (name === hostName ? settings.hostPlays : host.playerList.some((p) => p.name === name && p.connected))
  const hostIn = () => settings.hostPlays && (g.phase === 'setup' || g.seats.includes(hostName))

  // --- Squadre ---------------------------------------------------------------

  const teamOf = (name: string) => (mode === 'squadre' ? (teams[name] ?? null) : null)
  const teamSize = (t: number, names: string[]) => names.filter((n) => teams[n] === t).length

  /** Mette un giocatore nella squadra più piccola, se non ne ha già una. */
  const ensureTeam = (name: string, names: string[]) => {
    if (mode !== 'squadre') return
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

  // --- Parole ----------------------------------------------------------------

  const pickWord = () => {
    const cats = CATEGORIES.filter((c) => settings.categories.includes(c.id))
    let pool = cats.flatMap((c) => c.words.map((w) => ({ cat: c.id, word: w }))).filter((x) => !g.used.includes(x.word))
    if (!pool.length) {
      // Uscite tutte: si ricomincia (togliendo dal conto solo queste categorie).
      const words = new Set(cats.flatMap((c) => c.words))
      g.used = g.used.filter((w) => !words.has(w))
      pool = cats.flatMap((c) => c.words.map((w) => ({ cat: c.id, word: w })))
    }
    const pick = pool[Math.floor(Math.random() * pool.length)]
    g.cat = pick.cat
    g.word = pick.word
    g.used.push(pick.word)
  }

  // --- Turni -----------------------------------------------------------------

  /** Chi mima in questo giro: chi è collegato, a squadre alternando le squadre. */
  const buildQueue = (): string[] => {
    const live = g.seats.filter(connected)
    if (mode !== 'squadre') return live
    const groups = TEAMS.slice(0, settings.teams).map((_, t) => live.filter((n) => teams[n] === t))
    const out: string[] = []
    for (let i = 0; out.length < live.length; i++) for (const grp of groups) if (grp[i]) out.push(grp[i])
    return out
  }

  const startGame = () => {
    const used = g.used
    g = { ...blank(), used }
    g.seats = shuffle(candidates())
    if (mode === 'squadre') g.seats.forEach((n) => ensureTeam(n, g.seats))
    g.seats.forEach((n) => (g.scores[n] = 0))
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
    g.mimer = g.queue[g.turn]
    g.changed = false
    g.outcome = null
    g.guesser = null
    g.phase = 'ready'
    awaySince = 0
    pickWord()
    sync()
  }

  const endTurn = (outcome: Outcome, guesser: string | null = null) => {
    if (g.phase !== 'acting') return
    g.outcome = outcome
    g.guesser = guesser
    if (outcome === 'guessed') {
      const t = teamOf(g.mimer)
      if (t !== null) g.teamScores[t] = (g.teamScores[t] ?? 0) + 2
      else if (guesser) {
        g.scores[guesser] = (g.scores[guesser] ?? 0) + 2
        g.scores[g.mimer] = (g.scores[g.mimer] ?? 0) + 1
      }
    }
    g.phase = 'result'
    g.nextAt = Date.now() + RESULT_SECONDS * 1000
    sync()
    if (outcome === 'guessed') {
      const t = teamOf(g.mimer)
      celebrate(t !== null ? `🎉 Indovinato! +2 ai ${teamLabel(t)}` : `🎉 ${escapeHtml(guesser ?? '')} ha indovinato!`)
    }
  }

  const endGame = () => {
    g.phase = 'ended'
    sync()
    const w = winners(publicState())
    celebrate(w.length > 1 ? `🏆 Pari merito: ${w.join(', ')}` : `🏆 ${mode === 'squadre' ? 'Vincono i' : 'Vince'} ${w[0]}!`, true)
  }

  // --- Tempo -----------------------------------------------------------------

  const left = () => Math.max(0, Math.ceil((g.endsAt - Date.now()) / 1000))

  setInterval(() => {
    if (!el.isConnected) return
    if (g.phase === 'acting') {
      if (left() <= 0) endTurn('timeout')
      else sync()
    } else if (g.phase === 'result') {
      if (Date.now() >= g.nextAt) nextTurn()
      else sync()
    } else if (g.phase === 'ready') {
      // Chi deve mimare è sparito prima del "Via!": dopo un po' tocca al prossimo.
      if (connected(g.mimer)) awaySince = 0
      else if (!awaySince) awaySince = Date.now()
      else if (Date.now() - awaySince > AWAY_MS) nextTurn()
    }
  }, 1000)

  // --- Stato -----------------------------------------------------------------

  const publicState = (): PublicState => {
    const names = g.phase === 'setup' ? candidates() : g.seats
    const cat = CATEGORIES.find((c) => c.id === g.cat)
    const players = names.map((name) => ({ name, score: g.scores[name] ?? 0, connected: connected(name), team: teamOf(name) }))
    return {
      phase: g.phase,
      mode,
      round: Math.min(g.round, settings.rounds),
      rounds: settings.rounds,
      mimer: g.mimer,
      mimerTeam: g.phase === 'setup' ? null : teamOf(g.mimer),
      category: cat?.name ?? '',
      categoryEmoji: cat?.emoji ?? '',
      wordCount: g.word ? g.word.split(/\s+/).length : 0,
      word: g.phase === 'result' ? g.word : null,
      left: g.phase === 'acting' ? left() : settings.seconds,
      seconds: settings.seconds,
      outcome: g.outcome,
      guesser: g.guesser,
      next: g.phase === 'result' ? Math.max(0, Math.ceil((g.nextAt - Date.now()) / 1000)) : 0,
      players,
      teams:
        mode === 'squadre'
          ? TEAMS.slice(0, settings.teams)
              .map((_, t) => ({ team: t, score: g.teamScores[t] ?? 0, members: names.filter((n) => teams[n] === t) }))
              .sort((a, b) => (g.phase === 'setup' ? a.team - b.team : b.score - a.score))
          : [],
    }
  }

  const mineOf = (name: string): Mine =>
    name === g.mimer && (g.phase === 'ready' || g.phase === 'acting') ? { word: g.word, canChange: g.phase === 'ready' && !g.changed } : { word: null, canChange: false }

  const sync = () => {
    const s = publicState()
    for (const p of others()) host.sendGameTo(p.name, { t: 'state', s, mine: mineOf(p.name) } satisfies ToClient)
    host.gameState = { mode, settings, teams, g } satisfies Saved
    host.save()
    draw(s)
  }

  // --- Messaggi --------------------------------------------------------------

  const handle = (from: string, msg: ToHost) => {
    if (from !== g.mimer) return
    if (msg.t === 'change' && g.phase === 'ready' && !g.changed) {
      pickWord() // la parola scartata resta tra quelle uscite
      g.changed = true
      sync()
    } else if (msg.t === 'go' && g.phase === 'ready') {
      g.phase = 'acting'
      g.endsAt = Date.now() + settings.seconds * 1000
      sync()
    } else if (msg.t === 'guessed' && g.phase === 'acting') {
      if (teamOf(g.mimer) !== null) endTurn('guessed')
      else if (msg.who && msg.who !== g.mimer && g.seats.includes(msg.who)) endTurn('guessed', msg.who)
    } else if (msg.t === 'pass' && g.phase === 'acting') endTurn('pass')
  }

  host.onGameMessage = (from, data) => handle(from, data as ToHost)

  host.onJoin = (name) => {
    // Chi arriva a partita iniziata parte da 0, indovina subito e mima dal giro dopo.
    if (g.phase !== 'setup' && g.phase !== 'ended' && !g.seats.includes(name)) {
      g.seats.push(name)
      g.scores[name] = 0
    }
    ensureTeam(name, g.phase === 'setup' ? candidates() : g.seats)
    sync()
  }

  host.onPlayers = () => {
    if (g.phase === 'setup') for (const n of candidates()) ensureTeam(n, candidates())
    sync()
  }

  // --- Disegno ---------------------------------------------------------------

  const draw = (s: PublicState) => {
    const kind = `${s.phase}-${s.round}-${s.mimer}`
    if (kind !== screen) {
      screen = kind
      ui.picking = false
      el.dataset.mmKey = ''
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

  /** Se chi mima si è scollegato, l'host può passare subito al prossimo. */
  const skipButton = (s: PublicState) =>
    (s.phase === 'ready' || s.phase === 'acting') && !connected(s.mimer)
      ? `<p class="center muted">${escapeHtml(s.mimer)} si è scollegato.</p>
         <div class="row center"><button id="skip" class="btn btn-secondary" type="button">⏭️ Salta il turno</button></div>`
      : ''

  const bindHost = (root: HTMLElement) => {
    root.querySelector('#again')?.addEventListener('click', startGame)
    root.querySelector('#config')?.addEventListener('click', () => {
      g.phase = 'setup'
      sync()
    })
    root.querySelector('#skip')?.addEventListener('click', () => {
      if (g.phase === 'ready' || g.phase === 'acting') nextTurn()
    })
  }

  const drawSetup = () => {
    const names = candidates()
    const byTeam = (t: number) => names.filter((n) => teams[n] === t)
    let problem = ''
    if (names.length < MIN) problem = `Servono almeno ${MIN} giocatori: fai entrare qualcuno con il codice.`
    else if (!settings.categories.length) problem = 'Scegli almeno una categoria.'
    else if (mode === 'squadre' && TEAMS.slice(0, settings.teams).some((_, t) => byTeam(t).length < 2))
      problem = 'Ogni squadra deve avere almeno 2 giocatori: uno mima e l\'altro indovina.'

    el.dataset.mmKey = ''
    el.innerHTML = `
      <div class="narrow">
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <label class="check"><input id="hostPlays" type="checkbox" ${settings.hostPlays ? 'checked' : ''}> Gioco anch'io da questo schermo</label>
          <p class="muted">${settings.hostPlays ? 'Timer e punti compaiono sugli schermi di tutti.' : 'Questo schermo fa da tabellone con timer e punti: meglio un PC o una TV.'}</p>
          <label>Tempo per mimare
            <select id="seconds" class="input">
              ${[60, 90, 120].map((n) => `<option value="${n}" ${settings.seconds === n ? 'selected' : ''}>${n} secondi</option>`).join('')}
            </select>
          </label>
          <label>Giri (in ogni giro mimano tutti una volta)
            <select id="rounds" class="input">
              ${[1, 2, 3].map((n) => `<option value="${n}" ${settings.rounds === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </label>
          ${
            mode === 'squadre'
              ? `<label>Squadre
                  <select id="teams" class="input">
                    ${[2, 3, 4].map((n) => `<option value="${n}" ${settings.teams === n ? 'selected' : ''}>${n}</option>`).join('')}
                  </select>
                </label>`
              : ''
          }
          <div>Categorie
            <div class="qz-cats">${CATEGORIES.map(
              (c) => `<label class="qz-cat"><input type="checkbox" value="${c.id}" ${settings.categories.includes(c.id) ? 'checked' : ''}>
                <span>${c.emoji} ${c.name}</span></label>`,
            ).join('')}</div>
          </div>
        </div>
        ${
          mode === 'squadre'
            ? `<h2>Squadre</h2>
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
              <button id="reshuffle" class="btn btn-secondary btn-wide reshuffle" type="button">🔀 Rimescola</button>`
            : `<h2>Giocatori</h2>
              ${
                names.length
                  ? `<ul class="players">${names.map((n) => `<li><span>${escapeHtml(n)}</span></li>`).join('')}</ul>`
                  : '<p class="muted">Nessun giocatore: fai entrare qualcuno con il codice.</p>'
              }`
        }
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
    const teamsSel = el.querySelector<HTMLSelectElement>('#teams')
    if (teamsSel)
      teamsSel.onchange = () => {
        settings.teams = Number(teamsSel.value)
        shuffleTeams()
        sync()
      }
    el.querySelectorAll<HTMLInputElement>('.qz-cat input').forEach((box) =>
      box.addEventListener('change', () => {
        settings.categories = [...el.querySelectorAll<HTMLInputElement>('.qz-cat input:checked')].map((b) => b.value)
        sync()
      }),
    )
    el.querySelector('#reshuffle')?.addEventListener('click', () => {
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
    const html = s.phase === 'ended' ? endButtons() : s.mimer === hostName ? '' : skipButton(s)
    playerView(el, s, mineOf(hostName), hostName, ui, { send: (msg) => handle(hostName, msg) }, { html, bind: bindHost })
  }

  /** L'host non gioca: tabellone per lo schermo grande. */
  const drawBoard = (s: PublicState) => {
    const key = JSON.stringify(['b', s.phase, s.round, s.mimer, s.outcome, s.players, s.teams, connected(s.mimer)])
    if (tick(el, s, key)) return
    let main = ''
    if (s.phase === 'ready') {
      main = `
        <p class="center mm-big">🎭 Tocca a ${mimerLabel(s)}</p>
        ${clueHtml(s)}
        <p class="center muted">Sta guardando la parola sul telefono: quando preme "Via!" parte il tempo.</p>`
    } else if (s.phase === 'acting') {
      main = `
        <p class="center mm-big">🎭 Mima ${mimerLabel(s)}</p>
        <div class="mm-board-timer">${timerHtml(s)}</div>
        ${clueHtml(s)}
        <p class="center mm-big">${s.mimerTeam !== null ? `🗣️ Indovinano i ${teamLabel(s.mimerTeam)}!` : '🗣️ Indovinate a voce!'}</p>`
    } else if (s.phase === 'result') {
      main = `<div class="center">${outcomeHtml(s)}</div>`
    } else {
      const w = winners(s)
      main = `
        <div class="center">
          <h2>🏆 ${w.length > 1 ? `Pari merito: ${w.join(', ')}` : `${s.teams.length ? 'Vincono i' : 'Vince'} ${w[0]}!`}</h2>
          ${podiumHtml(s)}
        </div>
        ${endButtons()}`
    }
    el.innerHTML = `
      <div class="bf-board mm-board">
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
  }

  if (g.phase === 'setup') {
    if (mode === 'squadre' && !Object.keys(teams).length) shuffleTeams()
    for (const n of candidates()) ensureTeam(n, candidates())
  }
  sync()
}
