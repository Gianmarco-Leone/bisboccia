// Tombola, lato giocatore: scelta delle cartelle, segnatura, dichiarazione delle vincite.

import { celebrate } from '../../celebrate.ts'
import type { Client } from '../../net.ts'
import { escapeHtml, nope } from '../../util.ts'
import { PRIZES, TOMBOLA } from './data.ts'
import {
  cardHtml,
  lastNumberHtml,
  prizeHtml,
  tieOpen,
  type NumberedCard,
  type PublicState,
  type ToClient,
  type ToHost,
} from './shared.ts'

export function clientTombola(client: Client, el: HTMLElement): (data: unknown) => void {
  const key = `bisboccia-tombola-${client.code}-${client.name}`
  const saved = JSON.parse(localStorage.getItem(key) ?? '{}') as { count?: number; manual?: boolean; marks?: number[] }

  let state: PublicState | null = null
  let cards: NumberedCard[] | null = null
  let manual = saved.manual ?? false
  let marks = new Set<number>(saved.marks ?? [])
  let count = saved.count ?? 1
  /** Griglia "Scegli tu" aperta. */
  let choosing = false
  let message = ''
  let lastWins = 0
  let lastNames = 0

  const save = () => localStorage.setItem(key, JSON.stringify({ count, manual, marks: [...marks] }))
  const send = (msg: ToHost) => client.sendGame(msg)
  const mine = () => state?.assigned[client.name] ?? []
  const onMyCards = (n: number) => !!cards?.some((c) => c.card.flat().includes(n))

  /** Numeri segnati: in automatico tutti quelli usciti, in manuale quelli toccati. */
  const marked = () => (manual ? marks : new Set(state?.drawn ?? []))

  const draw = () => {
    if (!state) {
      el.innerHTML = '<p class="center muted">Un attimo…</p>'
      return
    }
    if (state.phase === 'setup' || !cards) return drawChoose()

    // Subito dopo una vincita (prima del numero successivo) si può dichiarare la stessa a pari merito.
    const last = state.wins[state.wins.length - 1]
    const claimLabel =
      tieOpen(state) && last && !last.names.includes(client.name)
        ? state.prize >= 0
          ? `${PRIZES[state.prize]}! (o ${PRIZES[last.prize].toLowerCase()} anch'io)`
          : `${PRIZES[last.prize]} anch'io!`
        : state.prize >= 0
          ? `${PRIZES[state.prize]}!`
          : ''
    el.innerHTML = `
      <div class="narrow">
        ${lastNumberHtml(state)}
        ${prizeHtml(state)}
        <label class="check tb-mode"><input id="auto" type="checkbox" ${manual ? '' : 'checked'}> Segna i numeri da solo</label>
        <div class="tb-cards">${cards.map((c) => cardHtml(c.card, marked(), c.n, manual)).join('')}</div>
        ${message ? `<p class="toast">${message}</p>` : ''}
        ${state.phase === 'ended' && !claimLabel ? '<h2 class="center">Partita finita!</h2><p class="center muted">Aspettiamo il tabellone.</p>' : ''}
      </div>
      ${claimLabel ? `<div class="tb-claim"><button id="claim" class="btn btn-wide" type="button">${claimLabel}</button></div>` : ''}
    `
    el.querySelector<HTMLInputElement>('#auto')!.addEventListener('change', (e) => {
      manual = !(e.target as HTMLInputElement).checked
      // Passando a manuale parto dai numeri già usciti, così posso correggere.
      if (manual) marks = new Set(state!.drawn.filter(onMyCards))
      save()
      draw()
    })
    el.querySelectorAll<HTMLButtonElement>('.tb-cell[data-n]').forEach((cell) =>
      cell.addEventListener('click', () => {
        const n = Number(cell.dataset.n)
        if (marks.has(n)) marks.delete(n)
        else if (state!.drawn.includes(n)) marks.add(n)
        else return nope(cell) // si segnano solo i numeri già usciti
        save()
        // Lo stesso numero può comparire in più cartelle: aggiorno tutte le caselle.
        el.querySelectorAll(`.tb-cell[data-n="${n}"]`).forEach((c) => c.classList.toggle('marked', marks.has(n)))
      }),
    )
    el.querySelector('#claim')?.addEventListener('click', () => {
      message = ''
      send({ t: 'claim', marks: [...marked()] })
    })
  }

  /** Scelta delle cartelle: quante (a caso) oppure "Scegli tu" dalla griglia 1-90. */
  const drawChoose = () => {
    const s = state!
    const playing = s.phase !== 'setup'
    const myNumbers = mine()
    const takenBy = new Map<number, string>()
    for (const [name, list] of Object.entries(s.assigned)) if (name !== client.name) list.forEach((n) => takenBy.set(n, name))

    el.innerHTML = `
      <div class="narrow center">
        <h2>Quante cartelle vuoi?</h2>
        <div class="tb-count">
          ${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" class="tb-count-btn ${n === count ? 'selected' : ''}" data-count="${n}">${n}</button>`).join('')}
        </div>
        <p>${myNumbers.length ? `Le tue cartelle: <strong>${myNumbers.join(', ')}</strong>` : '<span class="muted">Ancora nessuna cartella</span>'}</p>
        <button id="toggle" class="btn btn-secondary" type="button">${choosing ? 'Chiudi' : 'Scegli tu i numeri delle cartelle'}</button>
        ${
          choosing
            ? `<p class="muted">Tocca le cartelle che vuoi (massimo 6). Quelle grigie sono già prese.</p>
               <div class="tb-picker">${Array.from({ length: 90 }, (_, i) => i + 1)
                 .map((n) => {
                   const other = takenBy.get(n)
                   const cls = myNumbers.includes(n) ? 'mine' : other ? 'taken' : ''
                   return `<button type="button" class="tb-pick ${cls}" data-pick="${n}" ${other ? `disabled title="Presa da ${escapeHtml(other)}"` : ''}>${n}</button>`
                 })
                 .join('')}</div>`
            : ''
        }
        ${
          playing
            ? '<button id="join" class="btn btn-wide tb-join" type="button">Entra in gioco</button>'
            : '<p class="muted">Puoi cambiare idea finché il tabellone non inizia a estrarre.</p>'
        }
      </div>
    `
    // In fase di preparazione ogni scelta viene mandata subito, così il tabellone la vede
    // e le cartelle prese risultano occupate per gli altri.
    const pick = (numbers: number[]) => {
      save()
      if (!playing) send({ t: 'pick', count, numbers })
    }

    el.querySelectorAll<HTMLButtonElement>('[data-count]').forEach((b) =>
      b.addEventListener('click', () => {
        count = Number(b.dataset.count)
        pick([])
        drawChoose()
      }),
    )
    el.querySelector('#toggle')!.addEventListener('click', () => {
      choosing = !choosing
      drawChoose()
    })
    el.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((b) =>
      b.addEventListener('click', () => {
        const n = Number(b.dataset.pick)
        let list = mine()
        if (list.includes(n)) {
          if (list.length === 1) return // almeno una cartella
          list = list.filter((x) => x !== n)
        } else {
          if (list.length >= 6) return
          list = [...list, n]
        }
        count = list.length
        if (playing) {
          // Durante la partita (ingresso tardivo) la scelta parte solo con "Entra in gioco".
          s.assigned[client.name] = list
          save()
          drawChoose()
        } else pick(list)
      }),
    )
    el.querySelector('#join')?.addEventListener('click', () => send({ t: 'pick', count, numbers: mine() }))
  }

  return (data) => {
    const msg = data as ToClient
    if (msg.t === 'claim-ko') {
      message = msg.msg
      draw()
      return
    }
    const first = state === null
    const newGame = !!state && state.drawn.length > 0 && msg.s.drawn.length === 0
    const cardsChanged = JSON.stringify(cards) !== JSON.stringify(msg.cards)
    // Nuove cartelle o nuova partita: i segni vecchi non servono più. (Al primo messaggio,
    // cioè quando rientro dopo una disconnessione, tengo invece i segni salvati.)
    if (!first && (newGame || (cardsChanged && msg.cards))) {
      const onNew = (n: number) => !!msg.cards?.some((c) => c.card.flat().includes(n))
      marks = new Set(manual ? msg.s.drawn.filter(onNew) : [])
      save()
    }
    if (!first && msg.s.drawn.length !== state!.drawn.length) message = ''

    // Annuncio delle nuove vincite.
    const w = msg.s.wins[msg.s.wins.length - 1]
    if (!first && w && (msg.s.wins.length !== lastWins || w.names.length !== lastNames)) {
      message = `🎉 ${PRIZES[w.prize]} per ${escapeHtml(w.names.join(', '))}!`
      // La festa: più grande se ho vinto io o se è tombola.
      const mine = w.names.includes(client.name)
      celebrate(mine ? `🥳 Hai fatto ${PRIZES[w.prize].toLowerCase()}!` : `🎉 ${PRIZES[w.prize]} per ${escapeHtml(w.names.join(', '))}!`, mine || w.prize >= TOMBOLA)
    }
    lastWins = msg.s.wins.length
    lastNames = w?.names.length ?? 0

    // Durante l'ingresso tardivo tengo la mia scelta locale finché non premo "Entra in gioco".
    const localPick = state && msg.s.phase !== 'setup' && !msg.cards ? state.assigned[client.name] : undefined
    state = msg.s
    if (localPick) state.assigned[client.name] = localPick
    cards = msg.cards

    // In preparazione, se il tabellone non ha ancora le mie cartelle, mando la mia scelta.
    if (msg.s.phase === 'setup' && !msg.s.assigned[client.name]?.length) send({ t: 'pick', count, numbers: [] })
    draw()
  }
}
