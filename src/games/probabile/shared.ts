// Chi è più probabile che…: tipi dei messaggi e schermata del giocatore, condivisa tra i telefoni
// e l'host quando gioca anche lui. Usa anche gli stili di Battuta finale (bf-*) e la classifica di Disegna (dr-scores).

import { escapeHtml } from '../../util.ts'

/** setup: impostazioni; voting: si vota; result: voti del turno; ended: classifica e titoli. */
export type Phase = 'setup' | 'voting' | 'result' | 'ended'

export interface Settings {
  /** Chi ha creato la partita gioca anche lui (altrimenti il suo schermo fa da tabellone). */
  hostPlays: boolean
  /** Frasi per partita. */
  rounds: 10 | 15 | 20
  /** Voto palese: nei risultati si vede anche chi ha votato chi. */
  open: boolean
}

export interface PlayerRow {
  name: string
  score: number
  connected: boolean
  /** Ha già votato in questo turno. */
  voted: boolean
  /** Entrato a turno iniziato: vota dal turno dopo (ma può essere votato subito). */
  late: boolean
}

export interface ResultRow {
  name: string
  votes: number
  /** Chi l'ha votato (solo con il voto palese). */
  by: string[]
}

export interface Title {
  name: string
  phrase: string
  votes: number
}

/** Stato della partita che l'host manda a tutti. */
export interface PublicState {
  phase: Phase
  round: number
  rounds: number
  open: boolean
  phrase: string
  players: PlayerRow[]
  /** Chi si può votare in questo turno. */
  targets: string[]
  /** Voti del turno, dal più votato (result, ended). */
  result: ResultRow[]
  /** I più votati del turno (più di uno se pari). */
  top: string[]
  /** Per ognuno, la frase in cui ha preso più voti (ended). */
  titles: Title[]
}

/** Il voto del giocatore in questo turno. */
export type ToClient = { t: 'state'; s: PublicState; mine: string | null }

/** vote: voto per qualcuno; next: prossima frase (solo l'host). */
export type ToHost = { t: 'vote'; name: string } | { t: 'next' }

/** Mescola un elenco (Fisher-Yates), restituendone una copia. */
export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Chi ha più punti (più di uno se pari). */
export function champions(s: PublicState): string[] {
  const best = Math.max(0, ...s.players.map((p) => p.score))
  return best > 0 ? s.players.filter((p) => p.score === best).map((p) => p.name) : []
}

/** "A", "A e B", "A, B e C". */
export function namesList(names: string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}

/** La frase sulla carta, con la domanda davanti. */
export function phraseHtml(s: PublicState, big = false): string {
  return `<div class="bf-phrase pb-phrase ${big ? 'bf-phrase-big' : ''}">
    <small>Chi è più probabile che…</small>
    <span>${escapeHtml(s.phrase)}?</span>
  </div>`
}

/** Classifica (punti), dal primo all'ultimo. */
export function standingsHtml(s: PublicState, me = ''): string {
  const rows = [...s.players].sort((a, b) => b.score - a.score)
  const win = s.phase === 'ended' ? champions(s) : []
  return `<ol class="dr-scores">${rows
    .map((p) => {
      const tag =
        s.phase === 'voting' ? (p.late ? ' <small class="bf-tag">dal prossimo turno</small>' : p.voted ? ' <small>✓</small>' : '') : ''
      return `<li class="${p.connected ? '' : 'offline'} ${p.name === me ? 'qz-me' : ''} ${win.includes(p.name) ? 'guessed' : ''}">
        <span>${escapeHtml(p.name)}${tag}</span>${s.phase === 'setup' ? '' : `<strong>${p.score}</strong>`}</li>`
    })
    .join('')}</ol>`
}

/** Chi ha già votato e chi manca. */
export function waitingHtml(s: PublicState): string {
  const who = s.players.filter((p) => !p.late && (p.connected || p.voted))
  return `<div class="row center bf-waiting">${who
    .map((p) => `<span class="chip ${p.voted ? 'qz-done' : ''}">${p.voted ? '✓' : '…'} ${escapeHtml(p.name)}</span>`)
    .join('')}</div>`
}

/** Voti del turno: una barra per ognuno che ha preso almeno un voto. */
export function resultHtml(s: PublicState, mine: string | null = null): string {
  const max = Math.max(1, ...s.result.map((r) => r.votes))
  return `<div class="pb-result">${s.result
    .map((r, i) => {
      const top = s.top.includes(r.name)
      return `<div class="pb-bar ${top ? 'top' : ''}" style="--i:${i}; --w:${(r.votes / max) * 100}%">
        <div class="pb-bar-head">
          <span>${top ? '👉 ' : ''}${escapeHtml(r.name)}${r.name === mine ? ' <small class="bf-tag">(il tuo voto)</small>' : ''}</span>
          <strong>${r.votes} ${r.votes === 1 ? 'voto' : 'voti'}</strong>
        </div>
        <div class="pb-bar-track"><div class="pb-bar-fill"></div></div>
        ${r.by.length ? `<small class="pb-by">da ${escapeHtml(namesList(r.by))}</small>` : ''}
      </div>`
    })
    .join('')}</div>`
}

/** Titolo del turno: il più votato. */
export function topLine(s: PublicState): string {
  if (!s.top.length) return 'Nessun voto in questo turno.'
  const who = `<strong>${escapeHtml(namesList(s.top))}</strong>`
  return s.top.length > 1 ? `👉 Pari merito: ${who}!` : `👉 È ${who}!`
}

/** Titoli della serata: per ognuno la frase in cui ha preso più voti. */
export function titlesHtml(s: PublicState): string {
  if (!s.titles.length) return ''
  return `<h3>Titoli della serata</h3>
    <ul class="pb-titles">${s.titles
      .map(
        (t) => `<li><strong>${escapeHtml(t.name)}</strong>: più probabile che… ${escapeHtml(t.phrase)}
          <small>(${t.votes} ${t.votes === 1 ? 'voto' : 'voti'})</small></li>`,
      )
      .join('')}</ul>`
}

/** Fine partita: vincitori, classifica e titoli. */
export function endHtml(s: PublicState, me = ''): string {
  const w = champions(s)
  const head = !w.length
    ? 'Partita finita!'
    : w.includes(me) && w.length === 1
      ? '🏆 Hai capito il gruppo meglio di tutti!'
      : w.length > 1
        ? `🏆 Pari merito: ${escapeHtml(namesList(w))}`
        : `🏆 Vince ${escapeHtml(w[0])}!`
  return `<h2 class="center">${head}</h2>
    <p class="center muted">Un punto ogni volta che si è votato il più votato.</p>
    ${standingsHtml(s, me)}
    ${titlesHtml(s)}`
}

/** Scelta in corso sul dispositivo (prima di confermare il voto). */
export interface Ui {
  sel: string | null
  /** Prima volta che si disegnano i risultati: le barre crescono. */
  fresh: boolean
}

/**
 * Schermata del giocatore: frase, nomi da votare, risultati.
 * `extra` = bottoni in più (es. per l'host che gioca), con la funzione che li collega.
 */
export function playerView(
  el: HTMLElement,
  s: PublicState,
  mine: string | null,
  me: string,
  ui: Ui,
  vote: (name: string) => void,
  extra: { html: string; bind: (el: HTMLElement) => void } = { html: '', bind: () => {} },
): void {
  const late = !!s.players.find((p) => p.name === me)?.late
  const scroll = window.scrollY
  const anim = ui.fresh
  ui.fresh = false

  let main = ''
  if (s.phase === 'voting') {
    if (late) main = '<p class="center muted">Sei entrato a turno iniziato: voti dal prossimo turno.</p>'
    else if (mine !== null)
      main = `<p class="center bf-big">Hai votato <strong>${escapeHtml(mine)}</strong>. Aspettiamo gli altri.</p>${waitingHtml(s)}`
    else
      main = `<p class="center bf-big">Tocca il nome di chi è più probabile</p>
        <div class="pb-names">${s.targets
          .map(
            (n) =>
              `<button type="button" class="pb-name ${ui.sel === n ? 'sel' : ''}" data-name="${escapeHtml(n)}">${escapeHtml(n)}${n === me ? ' <small>(tu)</small>' : ''}</button>`,
          )
          .join('')}</div>
        ${ui.sel !== null ? `<button id="vote" class="btn btn-wide" type="button">Voto ${escapeHtml(ui.sel)}</button>` : ''}`
  } else if (s.phase === 'result') {
    main = `<p class="center bf-big">${topLine(s)}</p>
      <div class="${anim ? 'pb-anim' : ''}">${resultHtml(s, mine)}</div>
      <p class="center muted">${
        s.top.length ? (mine && s.top.includes(mine) ? '🥳 Hai votato il più votato: +1 punto!' : 'Nessun punto per te in questo turno.') : ''
      }</p>`
  }

  el.innerHTML =
    s.phase === 'ended'
      ? `<div class="narrow">${endHtml(s, me)}${extra.html}</div>`
      : `<div class="narrow">
          <div class="bf-round">Frase ${s.round} di ${s.rounds}</div>
          ${phraseHtml(s)}
          ${main}
          ${extra.html}
          <h3>Punti</h3>
          ${standingsHtml(s, me)}
        </div>`
  window.scrollTo(0, scroll)

  el.querySelectorAll<HTMLButtonElement>('.pb-name').forEach((b) =>
    b.addEventListener('click', () => {
      ui.sel = b.dataset.name ?? null
      playerView(el, s, mine, me, ui, vote, extra)
    }),
  )
  el.querySelector('#vote')?.addEventListener('click', () => ui.sel !== null && vote(ui.sel))
  extra.bind(el)
}
