// Sinco, lato giocatore: la propria cartella, segnatura delle carte, "Ho vinto!".

import { celebrate } from '../../celebrate.ts'
import type { Client } from '../../net.ts'
import { escapeHtml, nope } from '../../util.ts'
import { CARTELLE, PRIZES, SINCO, type CardId } from './data.ts'
import { cartellaHtml, colorsHtml, lastCardHtml, prizesHtml, setPrizeColors, tieOpen, type PublicState, type ToClient, type ToHost } from './shared.ts'

export function clientSinco(client: Client, el: HTMLElement): (data: unknown) => void {
  const key = `bisboccia-sinco-${client.code}-${client.name}`
  const saved = JSON.parse(localStorage.getItem(key) ?? '{}') as { manual?: boolean; marks?: CardId[] }

  let state: PublicState | null = null
  let manual = saved.manual ?? false
  let marks = new Set<CardId>(saved.marks ?? [])
  let message = ''
  /** Quanti nomi in tutto nelle vincite: se cambia, c'è una vincita nuova da festeggiare. */
  let lastWinCount = -1

  const save = () => localStorage.setItem(key, JSON.stringify({ manual, marks: [...marks] }))
  const send = (msg: ToHost) => client.sendGame(msg)
  const myNumber = () => state?.assigned[client.name]
  const onMine = (c: CardId) => !!myNumber() && CARTELLE[myNumber()! - 1].includes(c)

  /** Carte segnate: in automatico tutte quelle uscite, in manuale quelle toccate. */
  const marked = () => (manual ? marks : new Set(state?.drawn ?? []))

  const draw = () => {
    if (!state) {
      el.innerHTML = '<p class="center muted">Un attimo…</p>'
      return
    }
    const n = myNumber()
    if (!n) {
      el.innerHTML = '<p class="center muted">Le 10 cartelle sono già tutte prese: aspetta la prossima partita.</p>'
      return
    }
    if (state.phase === 'setup') {
      el.innerHTML = `
        <div class="narrow center">
          <h2>La tua cartella</h2>
          ${cartellaHtml(n, new Set(), false)}
          ${colorsHtml()}
          <button id="change" class="btn btn-secondary" type="button">Cambia cartella</button>
          <p class="muted">Aspettiamo che il tabellone inizi a estrarre.</p>
        </div>
      `
      el.querySelector('#change')!.addEventListener('click', () => send({ t: 'change' }))
      bindColors()
      return
    }

    const canClaim = state.phase === 'playing' || tieOpen(state)
    // Ultima carta e cartella stanno in uno schermo; opzioni e vincite sotto.
    // Ridisegnando tengo la posizione della pagina, così non torna in cima a ogni carta.
    const scroll = window.scrollY
    el.innerHTML = `
      <div class="narrow sc-play">
        ${lastCardHtml(state)}
        ${cartellaHtml(n, marked(), manual)}
        ${!canClaim && message ? `<p class="toast">${message}</p>` : ''}
        ${state.phase === 'ended' && !canClaim ? '<h2 class="center">Partita finita!</h2><p class="center muted">Aspettiamo il tabellone.</p>' : ''}
        <div class="sc-options">
          <label class="check"><input id="auto" type="checkbox" ${manual ? '' : 'checked'}> Segna le carte da solo</label>
          ${colorsHtml()}
        </div>
        ${prizesHtml(state)}
      </div>
      ${
        canClaim
          ? `<div class="tb-claim">${message ? `<p class="toast">${message}</p>` : ''}<button id="claim" class="btn btn-wide" type="button">Ho vinto!</button></div>`
          : ''
      }
    `
    window.scrollTo(0, scroll)
    el.querySelector<HTMLInputElement>('#auto')!.addEventListener('change', (e) => {
      manual = !(e.target as HTMLInputElement).checked
      // Passando a manuale parto dalle carte già uscite, così posso correggere.
      if (manual) marks = new Set(state!.drawn.filter(onMine))
      save()
      draw()
    })
    el.querySelectorAll<HTMLButtonElement>('.sc-cell[data-c]').forEach((cell) =>
      cell.addEventListener('click', () => {
        const c = Number(cell.dataset.c)
        if (marks.has(c)) marks.delete(c)
        else if (state!.drawn.includes(c)) marks.add(c)
        else return nope(cell) // si segnano solo le carte già uscite
        save()
        cell.classList.toggle('marked', marks.has(c))
      }),
    )
    bindColors()
    el.querySelector('#claim')?.addEventListener('click', () => {
      message = ''
      send({ t: 'claim', marks: [...marked()] })
    })
  }

  const bindColors = () =>
    el.querySelector<HTMLInputElement>('#colors')!.addEventListener('change', (e) => {
      setPrizeColors((e.target as HTMLInputElement).checked)
      draw()
    })

  return (data) => {
    const msg = data as ToClient
    if (msg.t === 'claim-ko') {
      message = escapeHtml(msg.msg)
      draw()
      return
    }
    const first = state === null
    // Nuova partita o cartella cambiata: i segni vecchi non servono più. (Al primo messaggio,
    // cioè quando rientro dopo una disconnessione, tengo invece i segni salvati.)
    const newGame = !!state && state.drawn.length > 0 && msg.s.drawn.length === 0
    const changed = !!state && state.assigned[client.name] !== msg.s.assigned[client.name]
    if (!first && (newGame || changed)) {
      marks = new Set()
      save()
    }
    if (!first && msg.s.drawn.length !== state!.drawn.length) message = ''

    // Annuncio delle nuove vincite (tutte quelle dell'ultima carta).
    const winCount = msg.s.wins.reduce((sum, w) => sum + w.names.length, 0)
    if (!first && lastWinCount >= 0 && winCount > lastWinCount) {
      const fresh = msg.s.wins.filter((w) => w.draw === msg.s.drawn.length)
      const text = fresh.map((w) => `${PRIZES[w.prize]} per ${w.names.join(', ')}`).join(' · ')
      const mine = fresh.filter((w) => w.names.includes(client.name)).map((w) => PRIZES[w.prize])
      message = `🎉 ${escapeHtml(text)}!`
      celebrate(
        mine.length ? `🥳 Hai fatto ${mine.join(' e ')}!` : `🎉 ${escapeHtml(text)}!`,
        mine.length > 0 || fresh.some((w) => w.prize === SINCO),
      )
    }
    lastWinCount = winCount
    state = msg.s
    draw()
  }
}
