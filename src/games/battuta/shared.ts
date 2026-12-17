// Battuta finale: tipi dei messaggi e schermata del giocatore, condivisa tra i telefoni
// e l'host quando gioca anche lui.

import { escapeHtml } from '../../util.ts'

export type Phase = 'setup' | 'choosing' | 'judging' | 'result' | 'ended'

export interface Settings {
  /** Chi ha creato la partita gioca anche lui (altrimenti il suo schermo fa da tabellone). */
  hostPlays: boolean
  /** Carte a testa all'inizio. */
  hand: 3 | 5 | 7
}

export interface PlayerRow {
  name: string
  cards: number
  connected: boolean
  /** Ha già giocato la sua carta in questo turno. */
  played: boolean
  /** Entrato a turno iniziato: gioca dal turno dopo. */
  late: boolean
}

export interface Answer {
  text: string
  /** Di chi è (solo dopo la scelta del giudice). */
  name: string | null
  win: boolean
}

/** Stato della partita che l'host manda a tutti. */
export interface PublicState {
  phase: Phase
  round: number
  hand: number
  judge: string
  phrase: string
  /** Risposte anonime in ordine casuale (judging) o con i nomi (result, ended). */
  answers: Answer[]
  players: PlayerRow[]
  /** Chi ha vinto il turno. */
  winner: string | null
  /** Chi ha finito le carte e vinto la partita. */
  champion: string | null
}

/** Le carte di un giocatore. */
export interface Mine {
  hand: { id: number; text: string }[]
  played: number | null
}

export type ToClient = { t: 'state'; s: PublicState; mine: Mine }

/** play: gioca una carta; pick: il giudice sceglie; next: nuova frase. */
export type ToHost = { t: 'play'; card: number } | { t: 'pick'; i: number } | { t: 'next' }

/** Mescola un elenco (Fisher-Yates), restituendone una copia. */
export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** La frase con lo spazio vuoto, oppure riempita con una risposta. */
export function phraseHtml(phrase: string, fill: string | null = null): string {
  const i = phrase.indexOf('_')
  let text = fill ?? ''
  // A inizio frase (o dopo un punto) la risposta comincia con la maiuscola.
  if (fill && /(^|[.?!«]\s*)$/.test(phrase.slice(0, i))) text = text.charAt(0).toLocaleUpperCase('it') + text.slice(1)
  const blank = fill ? `<span class="bf-blank filled">${escapeHtml(text)}</span>` : '<span class="bf-blank">……</span>'
  return escapeHtml(phrase.slice(0, i)) + blank + escapeHtml(phrase.slice(i + 1))
}

/** Carte rimaste a ognuno (dalla meno carte alla più). */
export function standingsHtml(s: PublicState, me = ''): string {
  const rows = [...s.players].sort((a, b) => a.cards - b.cards)
  return `<ol class="dr-scores bf-standings">${rows
    .map((p) => {
      const tag =
        s.phase === 'setup' || s.phase === 'ended'
          ? ''
          : p.name === s.judge
            ? ' <small class="bf-tag">giudice</small>'
            : p.late
              ? ' <small class="bf-tag">dal prossimo turno</small>'
              : s.phase === 'choosing' && p.played
                ? ' <small>✓</small>'
                : ''
      return `<li class="${p.connected ? '' : 'offline'} ${p.name === me ? 'qz-me' : ''} ${p.name === s.champion ? 'guessed' : ''}">
        <span>${escapeHtml(p.name)}${tag}</span>${s.phase === 'setup' ? '' : `<strong>🃏 ${p.cards}</strong>`}</li>`
    })
    .join('')}</ol>`
}

/** Le risposte del turno, già dentro la frase. Per il giudice sono bottoni. */
export function answersHtml(s: PublicState, opts: { buttons?: boolean; sel?: number | null; anim?: boolean } = {}): string {
  return `<div class="bf-answers ${opts.anim ? 'bf-anim' : ''}">${s.answers
    .map((a, i) => {
      const tag = opts.buttons ? 'button' : 'div'
      const cls = `bf-answer ${a.win ? 'win' : ''} ${opts.sel === i ? 'sel' : ''}`
      return `<${tag} class="${cls}" data-i="${i}" style="--i:${i}" ${opts.buttons ? 'type="button"' : ''}>
        <span>${phraseHtml(s.phrase, a.text)}</span>
        ${a.name ? `<small>${a.win ? '🏆 ' : ''}${escapeHtml(a.name)}</small>` : ''}
      </${tag}>`
    })
    .join('')}</div>`
}

/** Chi ha già scelto e chi manca, durante la scelta delle carte. */
export function waitingHtml(s: PublicState): string {
  const who = s.players.filter((p) => p.name !== s.judge && !p.late && (p.connected || p.played))
  return `<div class="row center bf-waiting">${who
    .map((p) => `<span class="chip ${p.played ? 'qz-done' : ''}">${p.played ? '✓' : '…'} ${escapeHtml(p.name)}</span>`)
    .join('')}</div>`
}

/** Scelta in corso sul dispositivo: carta (in scelta) o risposta (giudice). */
export interface Ui {
  sel: number | null
  /** Prima volta che si disegna questa fase: le risposte compaiono una alla volta. */
  fresh: boolean
}

export interface Actions {
  play: (card: number) => void
  pick: (i: number) => void
  next: () => void
}

/**
 * Schermata del giocatore: frase, carte in mano, risposte, risultato.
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
  const isJudge = s.judge === me
  const row = s.players.find((p) => p.name === me)
  const late = !!row?.late
  const canPlay = s.phase === 'choosing' && !isJudge && !late && mine.played === null
  const textOf = (id: number | null) => mine.hand.find((c) => c.id === id)?.text ?? null
  const scroll = window.scrollY
  const anim = ui.fresh && s.phase === 'judging'
  ui.fresh = false

  let top = ''
  if (s.phase === 'choosing') {
    const fill = isJudge ? null : (textOf(mine.played) ?? (canPlay ? textOf(ui.sel) : null))
    top = `
      <div class="bf-phrase">${phraseHtml(s.phrase, fill)}</div>
      ${
        isJudge
          ? `<p class="center bf-big">⚖️ Sei il giudice! Aspetta che gli altri scelgano una carta.</p>
             <p class="center muted">Le risposte compaiono quando hanno scelto tutti.</p>
             ${waitingHtml(s)}`
          : late
            ? '<p class="center muted">Sei entrato a turno iniziato: giochi dal prossimo turno.</p>'
            : mine.played !== null
              ? `<p class="center">Fatto! Aspettiamo gli altri.</p>${waitingHtml(s)}`
              : `<p class="center bf-big">Scegli la carta che completa meglio la frase</p>
                 ${ui.sel !== null && textOf(ui.sel) ? '<button id="play" class="btn btn-wide" type="button">Gioca questa carta</button>' : ''}`
      }`
  } else if (s.phase === 'judging') {
    top = isJudge
      ? `<p class="center bf-big">⚖️ Quale ti fa ridere di più? Tocca la risposta.</p>
         ${answersHtml(s, { buttons: true, sel: ui.sel, anim })}
         ${ui.sel !== null ? '<button id="pick" class="btn btn-wide" type="button">Scelgo questa</button>' : ''}`
      : `<p class="center bf-big">${escapeHtml(s.judge)} sta scegliendo la più divertente…</p>${answersHtml(s, { anim })}`
  } else if (s.phase === 'result') {
    const iWon = s.winner === me
    top = `
      <p class="center bf-big">${iWon ? '🥳 Hai vinto il turno! Scarti la carta.' : `🎉 Vince il turno <strong>${escapeHtml(s.winner ?? '')}</strong>`}</p>
      ${answersHtml(s)}
      ${
        iWon
          ? '<p class="center">Ora sei tu il giudice.</p><button id="next" class="btn btn-wide" type="button">Pesca la frase</button>'
          : `<p class="center muted">Aspettiamo che ${escapeHtml(s.winner ?? '')} peschi la prossima frase.</p>`
      }`
  } else if (s.phase === 'ended') {
    top = `
      <h2 class="center">🏆 ${s.champion === me ? 'Hai finito le carte: hai vinto!' : `${escapeHtml(s.champion ?? '')} ha finito le carte e vince!`}</h2>
      ${s.answers.length ? answersHtml(s) : ''}`
  }

  el.innerHTML = `
    <div class="narrow bf-play">
      <div class="bf-round">Turno ${s.round} · Giudice: <strong>${escapeHtml(s.judge)}</strong></div>
      ${top}
      ${extra.html}
      ${
        mine.hand.length
          ? `<h3>Le tue carte (${mine.hand.length})</h3>
             <div class="bf-hand">${mine.hand
               .map((c) => {
                 const cls = `bf-card ${ui.sel === c.id && canPlay ? 'sel' : ''} ${mine.played === c.id ? 'played' : ''}`
                 return `<button type="button" class="${cls}" data-id="${c.id}" ${canPlay ? '' : 'disabled'}>${escapeHtml(c.text)}</button>`
               })
               .join('')}</div>`
          : ''
      }
      <h3>Carte rimaste</h3>
      ${standingsHtml(s, me)}
    </div>`
  window.scrollTo(0, scroll)

  el.querySelectorAll<HTMLButtonElement>('.bf-card').forEach((b) =>
    b.addEventListener('click', () => {
      ui.sel = Number(b.dataset.id)
      playerView(el, s, mine, me, ui, act, extra)
    }),
  )
  el.querySelectorAll<HTMLButtonElement>('button.bf-answer').forEach((b) =>
    b.addEventListener('click', () => {
      ui.sel = Number(b.dataset.i)
      playerView(el, s, mine, me, ui, act, extra)
    }),
  )
  el.querySelector('#play')?.addEventListener('click', () => ui.sel !== null && act.play(ui.sel))
  el.querySelector('#pick')?.addEventListener('click', () => ui.sel !== null && act.pick(ui.sel))
  el.querySelector('#next')?.addEventListener('click', act.next)
  extra.bind(el)
}
