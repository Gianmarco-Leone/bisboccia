// Quiz a squadre, lato giocatore: domanda e 4 risposte da toccare, poi il risultato
// e la classifica. Tutto il resto lo decide lo schermo grande.

import { celebrate } from '../../celebrate.ts'
import type { Client } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { answersHtml, scoresHtml, teamLabel, winners, type PublicState, type ToClient, type ToHost } from './shared.ts'

export function clientQuiz(client: Client, el: HTMLElement): (data: unknown) => void {
  let s: PublicState | null = null
  let mine: number | null = null
  /** Schermata costruita: si ricostruisce solo quando cambia (così i bottoni restano cliccabili). */
  let screen = ''
  let celebrated = false

  const send = (msg: ToHost) => client.sendGame(msg)
  const me = () => s?.players.find((p) => p.name === client.name)

  const update = () => {
    const st = s!
    const kind = `${st.phase}-${st.index}-${mine !== null}`
    if (kind !== screen) {
      screen = kind
      build()
    }
    refresh()
  }

  const build = () => {
    const st = s!
    if (st.phase === 'question' || st.phase === 'reveal') {
      el.innerHTML = `
        <div class="narrow">
          <div class="dr-top">
            <span class="dr-info">Domanda ${st.index} di ${st.total} · ${escapeHtml(st.category)}</span>
            <div id="left" class="dr-timer"></div>
          </div>
          <h2 class="qz-question">${escapeHtml(st.question)}</h2>
          ${answersHtml(st, { buttons: st.phase === 'question' && mine === null, mine })}
          <div id="result" class="center"></div>
          <div id="scores"></div>
        </div>`
      el.querySelectorAll<HTMLButtonElement>('button.qz-answer').forEach((b) =>
        b.addEventListener('click', () => {
          if (mine !== null) return
          mine = Number(b.dataset.i)
          send({ t: 'answer', i: mine })
          update() // la risposta si blocca subito, senza aspettare lo schermo grande
        }),
      )
    } else {
      el.innerHTML = `
        <div class="narrow center">
          <div id="status"></div>
          <div id="scores"></div>
        </div>`
    }
  }

  const refresh = () => {
    const st = s!
    const set = (id: string, html: string) => {
      const node = el.querySelector(`#${id}`)
      if (node) node.innerHTML = html
    }
    const left = el.querySelector('#left')
    if (left) {
      left.textContent = st.phase === 'question' ? String(st.left) : ''
      left.classList.toggle('hurry', st.phase === 'question' && st.left <= 5)
    }
    // Durante la domanda il telefono mostra solo domanda e risposte.
    set('scores', st.phase === 'setup' || st.phase === 'question' ? '' : scoresHtml(st, client.name))

    const p = me()
    const team = p?.team != null ? `<p>Sei nei <strong>${teamLabel(p.team)}</strong></p>` : ''
    if (st.phase === 'question') {
      set('result', mine !== null ? '<p class="muted">Risposta inviata! Aspetta gli altri…</p>' : '')
    } else if (st.phase === 'reveal') {
      const right = escapeHtml(st.answers[st.correct] ?? '')
      set(
        'result',
        mine === null
          ? `<p>⏰ Tempo scaduto! La risposta giusta era <strong>${right}</strong>.</p>`
          : mine === st.correct
            ? `<p class="dr-ok qz-big">🎉 Giusto! +${p?.gained ?? 0} punti</p>`
            : `<p>❌ Sbagliato! La risposta giusta era <strong>${right}</strong>.</p>`,
      )
    }

    const status: Record<string, string> = {
      setup: `<h2>Ciao ${escapeHtml(client.name)}!</h2>${team}<p>Aspettiamo che lo schermo grande inizi la partita.</p>`,
      paused: '<p>Un attimo: la partita sta per riprendere.</p>',
      ended: `<h2>Partita finita!</h2><p>${st.teams.length ? 'Vincono i' : 'Vince'} <strong>${winners(st).map(escapeHtml).join(' e ')}</strong>!</p>`,
    }
    set('status', status[st.phase] ?? '')

    // Festa sul telefono di chi ha vinto (da solo o con la squadra).
    if (st.phase === 'ended' && !celebrated) {
      celebrated = true
      const won = winners(st)
      const mineLabel = p?.team != null ? teamLabel(p.team) : client.name
      if (won.includes(mineLabel)) celebrate(p?.team != null ? '🏆 Ha vinto la tua squadra!' : '🏆 Hai vinto!', true)
    }
    if (st.phase !== 'ended') celebrated = false
  }

  return (data) => {
    const msg = data as ToClient
    if (msg.t !== 'state') return
    // Nuova domanda: la risposta data alla precedente non conta più.
    if (s && (msg.s.index !== s.index || msg.s.phase === 'setup' || msg.s.phase === 'paused')) mine = null
    s = msg.s
    if (msg.mine !== null) mine = msg.mine
    update()
  }
}
