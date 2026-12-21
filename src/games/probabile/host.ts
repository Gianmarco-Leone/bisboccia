// Chi è più probabile che…, lato host: frasi, voti e punti, e manda lo stato a tutti.
// Se l'host gioca vede la stessa schermata dei telefoni; altrimenti il suo schermo fa da tabellone.

import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { PHRASES } from './phrases.ts'
import {
  champions,
  endHtml,
  namesList,
  phraseHtml,
  playerView,
  resultHtml,
  shuffle,
  standingsHtml,
  topLine,
  waitingHtml,
  type Phase,
  type PublicState,
  type ResultRow,
  type Settings,
  type Title,
  type ToClient,
  type ToHost,
  type Ui,
} from './shared.ts'

/** Giocatori minimi per iniziare. */
const MIN = 3

/** Stato della partita (salvato per riprenderla dopo un refresh). */
interface Game {
  phase: Phase
  round: number
  /** Chi è in partita. */
  seats: string[]
  scores: Record<string, number>
  /** Frasi non ancora uscite (anche nelle partite precedenti). */
  phrases: number[]
  phrase: number
  /** Voto di ognuno in questo turno: chi vota → chi è votato. */
  votes: Record<string, string>
  /** Voti presi da ognuno in ogni turno, per i titoli finali. */
  history: { phrase: number; counts: Record<string, number> }[]
  top: string[]
  late: string[]
}

const blank = (): Game => ({
  phase: 'setup',
  round: 0,
  seats: [],
  scores: {},
  phrases: [],
  phrase: 0,
  votes: {},
  history: [],
  top: [],
  late: [],
})

export function hostProbabile(host: Host, hostName: string, el: HTMLElement): void {
  const settings: Settings = { hostPlays: true, rounds: 10, open: false }
  let g = blank()
  const saved = host.gameState as { settings?: Settings; g?: Game } | undefined
  if (saved?.g) {
    Object.assign(settings, saved.settings)
    g = { ...blank(), ...saved.g }
  }
  const ui: Ui = { sel: null, fresh: true }
  let screen = ''

  // --- Giocatori -------------------------------------------------------------

  const others = () => host.playerList.filter((p) => !p.isHost)
  /** Chi giocherebbe se la partita partisse adesso. */
  const candidates = () => [...(settings.hostPlays ? [hostName] : []), ...others().filter((p) => p.connected).map((p) => p.name)]
  const connected = (name: string) => (name === hostName ? settings.hostPlays : host.playerList.some((p) => p.name === name && p.connected))

  /** Chi deve votare in questo turno (chi è scollegato non si aspetta). */
  const voters = () => g.seats.filter((n) => connected(n) && !g.late.includes(n))
  /** Chi si può votare: chi è collegato, più chi ha già preso voti. */
  const targets = () => g.seats.filter((n) => connected(n) || Object.values(g.votes).includes(n))

  // --- Partita ---------------------------------------------------------------

  const drawPhrase = (): number => {
    if (!g.phrases.length) g.phrases = shuffle(PHRASES.map((_, i) => i))
    return g.phrases.pop()!
  }

  const startGame = () => {
    const phrases = g.phrases
    g = { ...blank(), phrases }
    g.seats = candidates()
    for (const n of g.seats) g.scores[n] = 0
    newRound()
  }

  const newRound = () => {
    g.round++
    g.phrase = drawPhrase()
    g.votes = {}
    g.top = []
    g.late = []
    g.phase = 'voting'
    sync()
  }

  /** Quando hanno votato tutti si passa ai risultati. */
  const maybeReveal = () => {
    const who = voters()
    if (g.phase === 'voting' && who.length && who.every((n) => n in g.votes)) reveal()
  }

  /** Conta i voti: un punto a chi ha votato il più votato (o uno dei più votati, se pari). */
  const reveal = () => {
    if (g.phase !== 'voting' || !Object.keys(g.votes).length) return
    const counts: Record<string, number> = {}
    for (const t of Object.values(g.votes)) counts[t] = (counts[t] ?? 0) + 1
    const best = Math.max(...Object.values(counts))
    g.top = Object.keys(counts).filter((n) => counts[n] === best)
    for (const [voter, t] of Object.entries(g.votes)) if (g.top.includes(t)) g.scores[voter] = (g.scores[voter] ?? 0) + 1
    g.history.push({ phrase: g.phrase, counts })
    g.phase = 'result'
    sync()
    celebrate(g.top.length > 1 ? `👉 Pari merito: ${escapeHtml(namesList(g.top))}!` : `👉 È ${escapeHtml(g.top[0])}!`)
  }

  const next = () => {
    if (g.phase !== 'result') return
    if (g.round < settings.rounds) return newRound()
    g.phase = 'ended'
    sync()
    const w = champions(publicState())
    if (w.length) celebrate(w.length > 1 ? `🏆 Pari merito: ${escapeHtml(namesList(w))}` : `🏆 Vince ${escapeHtml(w[0])}!`, true)
  }

  // --- Stato -----------------------------------------------------------------

  const resultRows = (): ResultRow[] => {
    if (g.phase !== 'result' && g.phase !== 'ended') return []
    const last = g.history[g.history.length - 1]
    if (!last) return []
    return Object.entries(last.counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, votes]) => ({
        name,
        votes,
        by: settings.open ? Object.keys(g.votes).filter((v) => g.votes[v] === name) : [],
      }))
  }

  /** Per ognuno, la frase in cui ha preso più voti (a pari voti la più recente). */
  const titles = (): Title[] => {
    const out: Title[] = []
    for (const name of g.seats) {
      let best: Title | null = null
      for (const h of g.history) {
        const v = h.counts[name] ?? 0
        if (v > 0 && (!best || v >= best.votes)) best = { name, phrase: PHRASES[h.phrase], votes: v }
      }
      if (best) out.push(best)
    }
    return out.sort((a, b) => b.votes - a.votes)
  }

  const publicState = (): PublicState => {
    const seats = g.phase === 'setup' ? candidates() : g.seats
    return {
      phase: g.phase,
      round: g.round,
      rounds: settings.rounds,
      open: settings.open,
      phrase: PHRASES[g.phrase] ?? '',
      players: seats.map((name) => ({
        name,
        score: g.scores[name] ?? 0,
        connected: connected(name),
        voted: name in g.votes,
        late: g.late.includes(name),
      })),
      targets: g.phase === 'voting' ? targets() : [],
      result: resultRows(),
      top: g.top,
      titles: g.phase === 'ended' ? titles() : [],
    }
  }

  const sync = () => {
    const s = publicState()
    for (const p of others()) host.sendGameTo(p.name, { t: 'state', s, mine: g.votes[p.name] ?? null } satisfies ToClient)
    host.gameState = { settings, g }
    host.save()
    draw(s)
  }

  // --- Messaggi --------------------------------------------------------------

  const handle = (from: string, msg: ToHost) => {
    if (msg.t === 'vote') {
      if (g.phase !== 'voting' || g.late.includes(from) || from in g.votes || !g.seats.includes(from)) return
      if (!g.seats.includes(msg.name)) return
      g.votes[from] = msg.name
      sync()
      maybeReveal()
    } else if (msg.t === 'next' && from === hostName) next()
  }

  host.onGameMessage = (from, data) => handle(from, data as ToHost)

  host.onJoin = (name) => {
    // Chi arriva a partita iniziata può essere votato subito e vota dal turno dopo.
    if (g.phase !== 'setup' && g.phase !== 'ended' && !g.seats.includes(name)) {
      g.seats.push(name)
      g.scores[name] = 0
      if (g.phase === 'voting') g.late.push(name)
    }
    sync()
  }

  host.onPlayers = () => {
    sync()
    maybeReveal()
  }

  // --- Disegno ---------------------------------------------------------------

  const draw = (s: PublicState) => {
    // La scelta sul dispositivo vale solo per il turno e la fase in cui è stata fatta.
    const kind = `${s.phase}-${s.round}`
    if (kind !== screen) {
      screen = kind
      ui.sel = null
      ui.fresh = true
    }
    if (s.phase === 'setup') drawSetup(s)
    else if (settings.hostPlays && g.seats.includes(hostName)) drawPlayer(s)
    else drawBoard(s)
  }

  const endButtons = () =>
    `<div class="row center bf-host-actions">
      <button id="again" class="btn" type="button">Rigioca</button>
      <button id="config" class="btn btn-secondary" type="button">Cambia impostazioni</button>
    </div>`

  /** Comandi di chi ospita: "Mostra risultati" durante il voto, "Prossima frase" dopo. */
  const hostButtons = (s: PublicState) => {
    if (s.phase === 'voting' && Object.keys(g.votes).length) {
      return `<div class="row center bf-host-actions">
        <button id="host-reveal" class="btn btn-secondary" type="button">Mostra risultati senza aspettare</button>
      </div>`
    }
    if (s.phase === 'result') {
      return `<div class="row center bf-host-actions">
        <button id="host-next" class="btn" type="button">${s.round < s.rounds ? 'Prossima frase' : 'Classifica finale'}</button>
      </div>`
    }
    if (s.phase === 'ended') return endButtons()
    return ''
  }

  const bindHost = (root: HTMLElement) => {
    root.querySelector('#again')?.addEventListener('click', startGame)
    root.querySelector('#config')?.addEventListener('click', () => {
      g.phase = 'setup'
      sync()
    })
    root.querySelector('#host-next')?.addEventListener('click', next)
    root.querySelector('#host-reveal')?.addEventListener('click', () => {
      if (confirm('Mostro i risultati senza aspettare chi non ha ancora votato?')) reveal()
    })
  }

  const drawSetup = (s: PublicState) => {
    const count = candidates().length
    el.innerHTML = `
      <div class="narrow">
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <label class="check"><input id="hostPlays" type="checkbox" ${settings.hostPlays ? 'checked' : ''}> Gioco anch'io da questo schermo</label>
          <p class="muted">${settings.hostPlays ? 'Frase e risultati compaiono sugli schermi di tutti.' : 'Questo schermo fa da tabellone: meglio un PC o una TV.'}</p>
          <label>Frasi per partita
            <select id="rounds" class="input">
              ${[10, 15, 20].map((n) => `<option value="${n}" ${settings.rounds === n ? 'selected' : ''}>${n} frasi</option>`).join('')}
            </select>
          </label>
          <label class="check"><input id="open" type="checkbox" ${settings.open ? 'checked' : ''}> Voto palese</label>
          <p class="muted">${settings.open ? 'Nei risultati si vede anche chi ha votato chi.' : 'Voto segreto: nei risultati si vede solo quanti voti ha preso ognuno.'}</p>
        </div>
        <h2>Giocatori</h2>
        ${standingsHtml(s, settings.hostPlays ? hostName : '')}
        ${count < MIN ? `<p class="muted">Servono almeno ${MIN} giocatori: fai entrare qualcuno con il codice.</p>` : ''}
        <button id="go" class="btn btn-wide" type="button" ${count < MIN ? 'disabled' : ''}>Inizia la partita</button>
      </div>`
    el.querySelector<HTMLInputElement>('#hostPlays')!.onchange = (e) => {
      settings.hostPlays = (e.target as HTMLInputElement).checked
      sync()
    }
    el.querySelector<HTMLSelectElement>('#rounds')!.onchange = (e) => {
      settings.rounds = Number((e.target as HTMLSelectElement).value) as Settings['rounds']
      sync()
    }
    el.querySelector<HTMLInputElement>('#open')!.onchange = (e) => {
      settings.open = (e.target as HTMLInputElement).checked
      sync()
    }
    el.querySelector('#go')!.addEventListener('click', startGame)
  }

  /** L'host gioca: stessa schermata dei telefoni, con i comandi della partita. */
  const drawPlayer = (s: PublicState) => {
    playerView(el, s, g.votes[hostName] ?? null, hostName, ui, (name) => handle(hostName, { t: 'vote', name }), {
      html: hostButtons(s),
      bind: bindHost,
    })
  }

  /** L'host non gioca: tabellone per lo schermo grande. */
  const drawBoard = (s: PublicState) => {
    let main = ''
    if (s.phase === 'voting') {
      main = `
        ${phraseHtml(s, true)}
        <p class="center bf-big">Votate dal telefono chi è più probabile.</p>
        ${waitingHtml(s)}`
    } else if (s.phase === 'result') {
      main = `
        ${phraseHtml(s, true)}
        <p class="center pb-top">${topLine(s)}</p>
        <div class="${ui.fresh ? 'pb-anim' : ''}">${resultHtml(s)}</div>`
    } else {
      main = endHtml(s)
    }
    ui.fresh = false
    el.innerHTML =
      s.phase === 'ended'
        ? `<div class="narrow">${main}${hostButtons(s)}</div>`
        : `<div class="bf-board">
            <section class="bf-main">
              <div class="bf-round">Frase ${s.round} di ${s.rounds}</div>
              ${main}
              ${hostButtons(s)}
            </section>
            <aside class="bf-side">
              <h3>Punti</h3>
              ${standingsHtml(s)}
            </aside>
          </div>`
    bindHost(el)
  }

  sync()
}
