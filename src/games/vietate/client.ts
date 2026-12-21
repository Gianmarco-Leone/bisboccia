// Parole vietate, lato giocatore: la schermata è in shared.ts (la usa anche l'host quando gioca).

import { celebrate } from '../../celebrate.ts'
import type { Client } from '../../net.ts'
import { buzzer, playerView, winners, winnersText, type ToClient, type ToHost } from './shared.ts'

export function clientVietate(client: Client, el: HTMLElement): (data: unknown) => void {
  let screen = ''
  let first = true
  let buzzes = 0

  const send = (msg: ToHost) => client.sendGame(msg)

  return (data) => {
    const msg = data as ToClient
    if (msg.t !== 'state') return
    const s = msg.s
    // Cicalino su tutti i telefoni (non quando si rientra in partita).
    if (!first && s.buzzes > buzzes) buzzer()
    buzzes = s.buzzes
    const kind = `${s.phase}-${s.round}-${s.speaker}`
    if (kind !== screen) {
      if (!first && s.phase === 'ended') celebrate(`🏆 ${winnersText(winners(s))}`, true)
      screen = kind
      el.dataset.pvKey = ''
    }
    first = false
    playerView(el, s, msg.mine, client.name, { send })
  }
}
