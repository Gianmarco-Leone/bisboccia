// Mimo: tipi dei messaggi e schermata del giocatore, condivisa tra i telefoni
// e l'host quando gioca anche lui. Timer e classifica usano gli stili di Disegna (dr-timer, dr-scores).

import { escapeHtml } from '../../util.ts'

/**
 * setup: impostazioni; ready: chi mima vede la parola e preme "Via!";
 * acting: si mima, il tempo scorre; result: si vede la parola; ended: classifica finale.
 */
export type Phase = 'setup' | 'ready' | 'acting' | 'result' | 'ended'
export type Mode = 'singoli' | 'squadre'
export type Outcome = 'guessed' | 'timeout' | 'pass'

export interface Settings {
  /** Chi ha creato la partita gioca anche lui (altrimenti il suo schermo fa da tabellone). */
  hostPlays: boolean
  seconds: 60 | 90 | 120
  rounds: 1 | 2 | 3
  /** Categorie scelte (id di CATEGORIES). */
  categories: string[]
  /** Numero di squadre (solo in modalità squadre). */
  teams: number
}

export const TEAMS = [
  { emoji: '🔴', name: 'Rossi' },
  { emoji: '🔵', name: 'Blu' },
  { emoji: '🟢', name: 'Verdi' },
  { emoji: '🟡', name: 'Gialli' },
]

export const teamLabel = (t: number) => `${TEAMS[t].emoji} ${TEAMS[t].name}`

/** Secondi in cui si vede la parola prima del turno dopo. */
export const RESULT_SECONDS = 6

export interface PlayerRow {
  name: string
  score: number
  connected: boolean
  /** Squadra (indice di TEAMS), null se si gioca ognuno per sé. */
  team: number | null
}

export interface TeamRow {
  team: number
  score: number
  members: string[]
}

/** Stato della partita che l'host manda a tutti (ogni secondo mentre si mima). */
export interface PublicState {
  phase: Phase
  mode: Mode
  /** Giro in corso (da 1) e giri totali. */
  round: number
  rounds: number
  mimer: string
  /** Squadra di chi mima (null se ognuno per sé). */
  mimerTeam: number | null
  category: string
  categoryEmoji: string
  /** Quante parole ha la parola da mimare. */
  wordCount: number
  /** La parola: solo a fine turno (result) per tutti. */
  word: string | null
  left: number
  seconds: number
  outcome: Outcome | null
  /** Chi ha indovinato (ognuno per sé). */
  guesser: string | null
  /** Secondi al turno dopo, a fine turno. */
  next: number
  players: PlayerRow[]
  teams: TeamRow[]
}

/** Solo per chi mima: la parola e se può ancora cambiarla. */
export interface Mine {
  word: string | null
  canChange: boolean
}

export type ToClient = { t: 'state'; s: PublicState; mine: Mine }

/** change: cambia parola; go: "Via!"; guessed: indovinato (con chi, se ognuno per sé); pass: passo. */
export type ToHost = { t: 'change' } | { t: 'go' } | { t: 'guessed'; who: string | null } | { t: 'pass' }

/** Mescola un elenco (Fisher-Yates), restituendone una copia. */
export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const plural = (n: number) => (n === 1 ? '1 parola' : `${n} parole`)

/** Indizio per tutti: categoria e numero di parole. */
export function clueHtml(s: PublicState): string {
  return `<div class="mm-clue">${s.categoryEmoji} ${escapeHtml(s.category)} · <strong>${plural(s.wordCount)}</strong></div>`
}

const nextText = (s: PublicState) => (s.phase === 'result' && s.next > 0 ? `Prossimo turno tra ${s.next}…` : '')

/**
 * Aggiorna solo timer e conto alla rovescia, senza ridisegnare (così i bottoni restano
 * toccabili). Restituisce false se la schermata va ridisegnata da capo.
 */
export function tick(el: HTMLElement, s: PublicState, key: string): boolean {
  if (el.dataset.mmKey !== key) {
    el.dataset.mmKey = key
    return false
  }
  el.querySelectorAll<HTMLElement>('.mm-timer').forEach((t) => {
    t.textContent = s.phase === 'acting' ? String(s.left) : ''
    t.classList.toggle('hurry', s.phase === 'acting' && s.left <= 10)
  })
  el.querySelectorAll<HTMLElement>('.mm-next').forEach((n) => (n.textContent = nextText(s)))
  return true
}

export const timerHtml = (s: PublicState) =>
  `<div class="dr-timer mm-timer ${s.phase === 'acting' && s.left <= 10 ? 'hurry' : ''}">${s.phase === 'acting' ? s.left : ''}</div>`

/** Chi mima, con la squadra se si gioca a squadre. */
export const mimerLabel = (s: PublicState) =>
  `<strong>${escapeHtml(s.mimer)}</strong>${s.mimerTeam !== null ? ` (${teamLabel(s.mimerTeam)})` : ''}`

/** Come è finito il turno. */
export function outcomeHtml(s: PublicState, me = ''): string {
  const word = `<div class="mm-word">${escapeHtml(s.word ?? '')}</div>`
  let text = ''
  if (s.outcome === 'guessed') {
    if (s.mimerTeam !== null) text = `🎉 Indovinato! +2 ai ${teamLabel(s.mimerTeam)}`
    else
      text = `🎉 ${s.guesser === me ? 'Hai indovinato' : `<strong>${escapeHtml(s.guesser ?? '')}</strong> ha indovinato`}! +2 a ${
        s.guesser === me ? 'te' : escapeHtml(s.guesser ?? '')
      }, +1 a ${s.mimer === me ? 'te' : escapeHtml(s.mimer)}`
  } else if (s.outcome === 'timeout') text = '⏰ Tempo scaduto: nessun punto.'
  else text = `🙈 ${s.mimer === me ? 'Hai passato' : `${escapeHtml(s.mimer)} ha passato`}: nessun punto.`
  return `<p class="muted">La parola era</p>${word}<p class="mm-big">${text}</p><p class="muted mm-next">${nextText(s)}</p>`
}

/** Classifica: squadre (se ci sono) oppure giocatori. */
export function scoresHtml(s: PublicState, me = ''): string {
  const tag = (name: string) =>
    s.phase !== 'setup' && s.phase !== 'ended' && name === s.mimer ? ' <small class="bf-tag">mima</small>' : ''
  if (s.teams.length) {
    return `<ol class="dr-scores qz-teams">${s.teams
      .map(
        (t) => `<li class="${t.team === s.mimerTeam && s.phase !== 'setup' ? 'guessed' : ''}">
          <span>${teamLabel(t.team)}<small class="mm-members">${t.members
            .map((n) => {
              const p = s.players.find((x) => x.name === n)
              return `<span class="${p?.connected ? '' : 'offline'} ${n === me ? 'qz-me' : ''}">${escapeHtml(n)}${tag(n)}</span>`
            })
            .join('')}</small></span>
          ${s.phase === 'setup' ? '' : `<strong>${t.score}</strong>`}
        </li>`,
      )
      .join('')}</ol>`
  }
  const rows = [...s.players].sort((a, b) => b.score - a.score)
  return `<ol class="dr-scores">${rows
    .map(
      (p) => `<li class="${p.connected ? '' : 'offline'} ${p.name === me ? 'qz-me' : ''}">
        <span>${escapeHtml(p.name)}${tag(p.name)}</span>${s.phase === 'setup' ? '' : `<strong>${p.score}</strong>`}</li>`,
    )
    .join('')}</ol>`
}

/** Classifica finale con il podio. */
export function podiumHtml(s: PublicState): string {
  const medals = ['🥇', '🥈', '🥉']
  const rows = s.teams.length
    ? s.teams.map((t) => ({ label: teamLabel(t.team), score: t.score }))
    : [...s.players].sort((a, b) => b.score - a.score).map((p) => ({ label: escapeHtml(p.name), score: p.score }))
  return `<ol class="dr-podium">${rows
    .map((r, i) => `<li><span>${medals[i] ?? `${i + 1}.`} ${r.label}</span><strong>${r.score}</strong></li>`)
    .join('')}</ol>`
}

/** Vincitori (anche a pari merito). */
export function winners(s: PublicState): string[] {
  if (s.teams.length) {
    const top = Math.max(...s.teams.map((t) => t.score))
    return s.teams.filter((t) => t.score === top).map((t) => teamLabel(t.team))
  }
  const top = Math.max(...s.players.map((p) => p.score))
  return s.players.filter((p) => p.score === top).map((p) => escapeHtml(p.name))
}

// --- Schermo sempre acceso per chi mima --------------------------------------

let lock: { release: () => Promise<void> } | null = null

/**
 * Mentre si mima il telefono resta appoggiato: senza questo lo schermo si spegne e
 * la connessione cade. Dove il browser non lo permette non fa niente.
 */
export function keepAwake(on: boolean): void {
  const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
  if (on && !lock && nav.wakeLock) {
    nav.wakeLock
      .request('screen')
      .then((l) => (lock = l))
      .catch(() => {})
  } else if (!on && lock) {
    lock.release().catch(() => {})
    lock = null
  }
}

// --- Schermata del giocatore -----------------------------------------------------

/** Scelta in corso sul dispositivo: dopo "Indovinato!" si sceglie chi ha indovinato. */
export interface Ui {
  picking: boolean
}

export interface Actions {
  send: (msg: ToHost) => void
}

/**
 * Schermata del giocatore (telefono, o host che gioca).
 * `extra` = bottoni in più (es. per l'host che gioca), con la funzione che li collega.
 */
export function playerView(
  el: HTMLElement,
  s: PublicState,
  mine: Mine,
  me: string,
  ui: Ui,
  act: Actions,
  extra: { html: string; bind: (el: HTMLElement) => void } = { html: '', bind: () => {} },
): void {
  const iMime = s.mimer === me
  const myTeam = s.players.find((p) => p.name === me)?.team ?? null
  keepAwake(iMime && (s.phase === 'ready' || s.phase === 'acting'))
  if (!(iMime && s.phase === 'acting')) ui.picking = false
  const key = JSON.stringify(['p', s.phase, s.round, s.mimer, s.wordCount, s.outcome, s.players, s.teams, mine, ui.picking, extra.html])
  if (tick(el, s, key)) return

  let main = ''
  if (s.phase === 'setup') {
    main = `
      <div class="center">
        <h2>🎭 Mimo</h2>
        <p>Aspettiamo che inizi la partita.</p>
        ${myTeam !== null ? `<p class="mm-big">Sei nei <strong>${teamLabel(myTeam)}</strong></p>` : ''}
        <p class="muted">A turno qualcuno riceve una parola sul telefono e la mima senza parlare;
        gli altri indovinano a voce. Chi mima tocca "Indovinato!" quando qualcuno ci arriva.</p>
      </div>`
  } else if (s.phase === 'ready') {
    main = iMime
      ? `
        <p class="center mm-big">🎭 Tocca a te! Devi mimare:</p>
        ${clueHtml(s)}
        <div class="mm-word mm-secret">${escapeHtml(mine.word ?? '')}</div>
        <p class="center muted">Non farla vedere a nessuno! Quando sei pronto premi "Via!" e appoggia il telefono.</p>
        <div class="row center">
          ${mine.canChange ? '<button id="change" class="btn btn-secondary" type="button">🔄 Cambia parola</button>' : ''}
          <button id="go" class="btn" type="button">▶️ Via!</button>
        </div>`
      : `
        <p class="center mm-big">🎭 Sta per mimare ${mimerLabel(s)}</p>
        ${clueHtml(s)}
        <p class="center muted">${
          s.mimerTeam === null || s.mimerTeam === myTeam ? 'Preparati a indovinare a voce!' : 'Questo turno indovina l\'altra squadra: tu guarda e basta.'
        }</p>`
  } else if (s.phase === 'acting') {
    if (iMime && ui.picking) {
      const names = s.players.filter((p) => p.name !== me)
      main = `
        <p class="center mm-big">Chi ha indovinato?</p>
        <div class="mm-pick">${names
          .map((p) => `<button class="btn btn-secondary" type="button" data-who="${escapeHtml(p.name)}">${escapeHtml(p.name)}</button>`)
          .join('')}</div>
        <button id="back" class="btn btn-secondary btn-wide" type="button">← Indietro, non ha indovinato nessuno</button>`
    } else if (iMime) {
      main = `
        <div class="mm-acting">${timerHtml(s)}${clueHtml(s)}</div>
        <div class="mm-word mm-secret">${escapeHtml(mine.word ?? '')}</div>
        <p class="center muted">Mima senza parlare!</p>
        <button id="guessed" class="btn btn-wide mm-ok" type="button">✅ Indovinato!</button>
        <button id="pass" class="btn btn-secondary btn-wide" type="button">🙈 Passo</button>`
    } else {
      const guessing = s.mimerTeam === null || s.mimerTeam === myTeam
      main = `
        <p class="center mm-big">🎭 Mima ${mimerLabel(s)}</p>
        <div class="mm-acting">${timerHtml(s)}${clueHtml(s)}</div>
        <p class="center mm-big">${guessing ? '🗣️ Indovina a voce!' : '👀 Indovina l\'altra squadra: guarda e ridi.'}</p>`
    }
  } else if (s.phase === 'result') {
    main = `<div class="center">${outcomeHtml(s, me)}</div>`
  } else {
    const w = winners(s)
    main = `
      <div class="center">
        <h2>🏆 ${w.length > 1 ? `Pari merito: ${w.join(', ')}` : `${s.teams.length ? 'Vincono i' : 'Vince'} ${w[0]}!`}</h2>
        ${podiumHtml(s)}
      </div>`
  }

  el.innerHTML = `
    <div class="narrow mm-play">
      ${s.phase === 'setup' ? '' : `<div class="bf-round">Giro ${s.round} di ${s.rounds}</div>`}
      ${main}
      ${extra.html}
      ${s.phase === 'ended' ? '' : `<h3>${s.phase === 'setup' ? 'Giocatori' : 'Punti'}</h3>${scoresHtml(s, me)}`}
    </div>`

  el.querySelector('#change')?.addEventListener('click', () => act.send({ t: 'change' }))
  el.querySelector('#go')?.addEventListener('click', () => act.send({ t: 'go' }))
  el.querySelector('#guessed')?.addEventListener('click', () => {
    // A squadre i punti vanno alla squadra: non serve sapere chi ha indovinato.
    if (s.mimerTeam !== null) return act.send({ t: 'guessed', who: null })
    ui.picking = true
    playerView(el, s, mine, me, ui, act, extra)
  })
  el.querySelector('#back')?.addEventListener('click', () => {
    ui.picking = false
    playerView(el, s, mine, me, ui, act, extra)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-who]').forEach((b) =>
    b.addEventListener('click', () => {
      ui.picking = false
      act.send({ t: 'guessed', who: b.dataset.who! })
    }),
  )
  el.querySelector('#pass')?.addEventListener('click', () => {
    if (confirm('Passi? Il turno finisce senza punti.')) act.send({ t: 'pass' })
  })
  extra.bind(el)
}
