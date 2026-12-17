// Mimo, lato giocatore: la schermata è in shared.ts (la usa anche l'host quando gioca).

import { celebrate } from '../../celebrate.ts'
import type { Client } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { playerView, teamLabel, winners, type ToClient, type ToHost, type Ui } from './shared.ts'

export function clientMimo(client: Client, el: HTMLElement): (data: unknown) => void {
  const ui: Ui = { picking: false }
  let screen = ''
  let first = true

  const send = (msg: ToHost) => client.sendGame(msg)

  return (data) => {
    const msg = data as ToClient
    if (msg.t !== 'state') return
    const s = msg.s
    const kind = `${s.phase}-${s.round}-${s.mimer}`
    if (kind !== screen) {
      // Festa quando si indovina o finisce la partita (non quando si rientra).
      if (!first && s.phase === 'result' && s.outcome === 'guessed') {
        celebrate(
          s.mimerTeam !== null
            ? `🎉 Indovinato! +2 ai ${teamLabel(s.mimerTeam)}`
            : s.guesser === client.name
              ? '🥳 Hai indovinato!'
              : `🎉 ${escapeHtml(s.guesser ?? '')} ha indovinato!`,
        )
      }
      if (!first && s.phase === 'ended') {
        const w = winners(s)
        celebrate(w.length > 1 ? `🏆 Pari merito: ${w.join(', ')}` : `🏆 ${s.teams.length ? 'Vincono i' : 'Vince'} ${w[0]}!`, true)
      }
      screen = kind
      ui.picking = false
      el.dataset.mmKey = ''
    }
    first = false
    playerView(el, s, msg.mine, client.name, ui, { send })
  }
}
