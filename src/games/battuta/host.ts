// Battuta finale, lato host: tiene mazzi, mani e turni e manda lo stato a tutti.
// Se l'host gioca vede la stessa schermata dei telefoni; altrimenti il suo schermo fa da tabellone.

import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { ANSWERS, PHRASES } from './cards.ts'
import {
  answersHtml,
  phraseHtml,
  playerView,
  shuffle,
  standingsHtml,
  waitingHtml,
  type Mine,
  type Phase,
  type PublicState,
  type Settings,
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
  /** Chi è in partita, nell'ordine in cui si siede. */
  seats: string[]
  hands: Record<string, number[]>
  deck: number[]
  discard: number[]
  /** Frasi non ancora uscite (anche nelle partite precedenti). */
  phrases: number[]
  phrase: number
  judge: string
  /** Carta giocata da ognuno in questo turno (resta in mano finché il giudice non sceglie). */
  played: Record<string, number>
  /** Ordine casuale delle risposte mostrate al giudice. */
  order: string[]
  winner: string | null
  champion: string | null
  late: string[]
}

const blank = (): Game => ({
  phase: 'setup',
  round: 0,
  seats: [],
  hands: {},
  deck: [],
  discard: [],
  phrases: [],
  phrase: 0,
  judge: '',
  played: {},
  order: [],
  winner: null,
  champion: null,
  late: [],
})

export function hostBattuta(host: Host, hostName: string, el: HTMLElement): void {
  const settings: Settings = { hostPlays: true, hand: 5 }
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

  /** Chi deve rispondere in questo turno. */
  const answerers = () => g.seats.filter((n) => n !== g.judge && connected(n) && !g.late.includes(n) && g.hands[n]?.length)

  // --- Mazzi -----------------------------------------------------------------

  const drawAnswer = (): number | undefined => {
    if (!g.deck.length) {
      g.deck = shuffle(g.discard)
      g.discard = []
    }
    return g.deck.pop()
  }

  const drawPhrase = (): number => {
    if (!g.phrases.length) g.phrases = shuffle(PHRASES.map((_, i) => i))
    return g.phrases.pop()!
  }

  const deal = (name: string) => {
    g.hands[name] = []
    for (let i = 0; i < settings.hand; i++) {
      const c = drawAnswer()
      if (c !== undefined) g.hands[name].push(c)
    }
  }

  // --- Partita ---------------------------------------------------------------

  const startGame = () => {
    const phrases = g.phrases
    g = { ...blank(), phrases }
    g.deck = shuffle(ANSWERS.map((_, i) => i))
    g.seats = shuffle(candidates())
    g.seats.forEach(deal)
    g.judge = g.seats[0] // le sedie sono mescolate: il primo giudice è a caso
    newRound()
  }

  const newRound = () => {
    g.round++
    g.phrase = drawPhrase()
    g.played = {}
    g.order = []
    g.winner = null
    g.late = []
    g.phase = 'choosing'
    fixJudge()
    sync()
  }

  /** Se il giudice si è scollegato, il turno passa al giocatore dopo (che riprende la sua carta). */
  const fixJudge = () => {
    if (connected(g.judge) || !g.seats.length) return
    const start = Math.max(0, g.seats.indexOf(g.judge))
    for (let k = 1; k <= g.seats.length; k++) {
      const name = g.seats[(start + k) % g.seats.length]
      if (!connected(name)) continue
      g.judge = name
      delete g.played[name]
      g.order = g.order.filter((n) => n !== name)
      if (g.phase === 'judging' && !g.order.length) g.phase = 'choosing'
      return
    }
  }

  /**
   * Quando hanno scelto tutti, si passa alle risposte (il giudice non può anticipare).
   * Chi è scollegato o è entrato a turno iniziato non si aspetta.
   */
  const maybeReveal = () => {
    const who = answerers()
    if (g.phase === 'choosing' && who.length && who.every((n) => n in g.played)) reveal()
  }

  const reveal = () => {
    if (g.phase !== 'choosing' || !Object.keys(g.played).length) return
    g.order = shuffle(Object.keys(g.played))
    g.phase = 'judging'
    sync()
  }

  /** Il giudice sceglie: chi vince scarta, gli altri cambiano la carta giocata con una nuova. */
  const pick = (i: number) => {
    const winner = g.order[i]
    if (g.phase !== 'judging' || !winner) return
    for (const name of g.order) {
      const card = g.played[name]
      g.hands[name] = (g.hands[name] ?? []).filter((c) => c !== card)
      g.discard.push(card)
      if (name !== winner) {
        const c = drawAnswer()
        if (c !== undefined) g.hands[name].push(c)
      }
    }
    g.winner = winner
    if (!g.hands[winner].length) {
      g.champion = winner
      g.phase = 'ended'
      sync()
      celebrate(`🏆 ${escapeHtml(winner)} vince la partita!`, true)
    } else {
      g.phase = 'result'
      sync()
      celebrate(`🎉 Vince il turno ${escapeHtml(winner)}!`)
    }
  }

  const next = () => {
    if (g.phase !== 'result' || !g.winner) return
    g.judge = g.winner
    newRound()
  }

  // --- Stato -----------------------------------------------------------------

  const publicState = (): PublicState => {
    const seats = g.phase === 'setup' ? candidates() : g.seats
    const revealed = g.phase === 'result' || g.phase === 'ended'
    return {
      phase: g.phase,
      round: g.round,
      hand: settings.hand,
      judge: g.judge,
      phrase: PHRASES[g.phrase] ?? '',
      answers:
        g.phase === 'setup' || g.phase === 'choosing'
          ? []
          : g.order.map((name) => ({ text: ANSWERS[g.played[name]], name: revealed ? name : null, win: revealed && name === g.winner })),
      players: seats.map((name) => ({
        name,
        cards: g.hands[name]?.length ?? 0,
        connected: connected(name),
        played: name in g.played,
        late: g.late.includes(name),
      })),
      winner: g.winner,
      champion: g.champion,
    }
  }

  const mineOf = (name: string): Mine => ({
    hand: (g.hands[name] ?? []).map((id) => ({ id, text: ANSWERS[id] })),
    played: g.played[name] ?? null,
  })

  const sync = () => {
    const s = publicState()
    for (const p of others()) host.sendGameTo(p.name, { t: 'state', s, mine: mineOf(p.name) } satisfies ToClient)
    host.gameState = { settings, g }
    host.save()
    draw(s)
  }

  // --- Messaggi --------------------------------------------------------------

  const handle = (from: string, msg: ToHost) => {
    if (msg.t === 'play') {
      if (g.phase !== 'choosing' || from === g.judge || g.late.includes(from) || from in g.played) return
      if (!g.hands[from]?.includes(msg.card)) return
      g.played[from] = msg.card
      sync()
      maybeReveal()
    } else if (msg.t === 'pick' && from === g.judge) pick(Number(msg.i))
    else if (msg.t === 'next' && (from === g.winner || from === hostName)) next()
  }

  host.onGameMessage = (from, data) => handle(from, data as ToHost)

  host.onJoin = (name) => {
    // Chi arriva a partita iniziata riceve le carte e gioca dal turno dopo.
    if (g.phase !== 'setup' && g.phase !== 'ended' && !g.hands[name]) {
      g.seats.push(name)
      deal(name)
      if (g.phase !== 'result') g.late.push(name)
    }
    sync()
  }

  host.onPlayers = () => {
    if (g.phase === 'choosing' || g.phase === 'judging') fixJudge()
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

  const bindHost = (root: HTMLElement) => {
    root.querySelector('#again')?.addEventListener('click', startGame)
    root.querySelector('#config')?.addEventListener('click', () => {
      g.phase = 'setup'
      sync()
    })
    root.querySelector('#host-next')?.addEventListener('click', next)
  }

  const drawSetup = (s: PublicState) => {
    const count = candidates().length
    el.innerHTML = `
      <div class="narrow">
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <label class="check"><input id="hostPlays" type="checkbox" ${settings.hostPlays ? 'checked' : ''}> Gioco anch'io da questo schermo</label>
          <p class="muted">${settings.hostPlays ? 'Frase, risposte e risultato compaiono sugli schermi di tutti.' : 'Questo schermo fa da tabellone: meglio un PC o una TV.'}</p>
          <label>Carte a testa
            <select id="hand" class="input">
              ${[3, 5, 7].map((n) => `<option value="${n}" ${settings.hand === n ? 'selected' : ''}>${n} carte</option>`).join('')}
            </select>
          </label>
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
    el.querySelector<HTMLSelectElement>('#hand')!.onchange = (e) => {
      settings.hand = Number((e.target as HTMLSelectElement).value) as Settings['hand']
      sync()
    }
    el.querySelector('#go')!.addEventListener('click', startGame)
  }

  /** L'host gioca: stessa schermata dei telefoni, con i comandi della partita. */
  const drawPlayer = (s: PublicState) => {
    let html = ''
    if (s.phase === 'result' && s.winner !== hostName && !connected(s.winner ?? '')) {
      html = `<button id="host-next" class="btn btn-secondary btn-wide" type="button">Pesca la prossima frase</button>`
    }
    if (s.phase === 'ended') html = endButtons()
    playerView(
      el,
      s,
      mineOf(hostName),
      hostName,
      ui,
      { play: (card) => handle(hostName, { t: 'play', card }), pick: (i) => handle(hostName, { t: 'pick', i }), next },
      { html, bind: bindHost },
    )
  }

  /** L'host non gioca: tabellone per lo schermo grande. */
  const drawBoard = (s: PublicState) => {
    let main = ''
    if (s.phase === 'choosing') {
      main = `
        <div class="bf-phrase bf-phrase-big">${phraseHtml(s.phrase)}</div>
        <p class="center bf-big">Scegliete dal telefono la carta che completa la frase.</p>
        ${waitingHtml(s)}
        <p class="center muted">Le risposte compaiono quando hanno scelto tutti.</p>`
    } else if (s.phase === 'judging') {
      main = `
        <p class="center bf-big">⚖️ ${escapeHtml(s.judge)} sceglie dal telefono la più divertente…</p>
        ${answersHtml(s, { anim: ui.fresh })}`
    } else if (s.phase === 'result') {
      main = `
        <p class="center bf-big">🎉 Vince il turno <strong>${escapeHtml(s.winner ?? '')}</strong>: scarta la carta e fa il giudice.</p>
        ${answersHtml(s)}
        <div class="row center bf-host-actions">
          <button id="host-next" class="btn" type="button">Prossima frase</button>
        </div>`
    } else {
      main = `
        <h2 class="center">🏆 ${escapeHtml(s.champion ?? '')} ha finito le carte e vince!</h2>
        ${answersHtml(s)}
        ${endButtons()}`
    }
    ui.fresh = false
    el.innerHTML = `
      <div class="bf-board">
        <section class="bf-main">
          <div class="bf-round">Turno ${s.round} · Giudice: <strong>${escapeHtml(s.judge)}</strong></div>
          ${main}
        </section>
        <aside class="bf-side">
          <h3>Carte rimaste</h3>
          ${standingsHtml(s)}
        </aside>
      </div>`
    bindHost(el)
  }

  sync()
}
