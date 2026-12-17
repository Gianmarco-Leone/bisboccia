// Battuta finale, lato giocatore: la schermata è in shared.ts (la usa anche l'host quando gioca).

import { celebrate } from '../../celebrate.ts'
import type { Client } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { playerView, type Mine, type PublicState, type ToClient, type ToHost, type Ui } from './shared.ts'

export function clientBattuta(client: Client, el: HTMLElement): (data: unknown) => void {
  const ui: Ui = { sel: null, fresh: true }
  let screen = ''
  let first = true

  const send = (msg: ToHost) => client.sendGame(msg)

  const draw = (s: PublicState, mine: Mine) => {
    if (s.phase === 'setup') {
      el.innerHTML = `
        <div class="narrow center">
          <h2>🤭 Battuta finale</h2>
          <p>Aspettiamo che inizi la partita: riceverai ${s.hand} carte.</p>
          <p class="muted">A ogni turno un giudice legge una frase con i puntini. Tu scegli la carta più divertente
          per completarla: se vince scarti la carta. Vince chi finisce per primo le carte!</p>
        </div>`
      return
    }
    playerView(el, s, mine, client.name, ui, {
      play: (card) => send({ t: 'play', card }),
      pick: (i) => send({ t: 'pick', i }),
      next: () => send({ t: 'next' }),
    })
  }

  return (data) => {
    const msg = data as ToClient
    if (msg.t !== 'state') return
    const s = msg.s
    const kind = `${s.phase}-${s.round}`
    if (kind !== screen) {
      // Festa quando qualcuno vince (non quando si rientra a partita già finita).
      if (!first && s.phase === 'result') {
        celebrate(s.winner === client.name ? '🥳 Hai vinto il turno!' : `🎉 Vince il turno ${escapeHtml(s.winner ?? '')}!`)
      }
      if (!first && s.phase === 'ended') {
        celebrate(s.champion === client.name ? '🏆 Hai vinto la partita!' : `🏆 ${escapeHtml(s.champion ?? '')} vince la partita!`, true)
      }
      screen = kind
      ui.sel = null
      ui.fresh = true
    }
    first = false
    draw(s, msg.mine)
  }
}
