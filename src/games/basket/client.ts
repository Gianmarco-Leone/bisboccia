// Basket, lato giocatore: il campo sul telefono. Si tira con il dito; ogni tiro va
// all'host, che tiene tempo e classifica. Prima della partita ci si allena.

import type { Client } from '../../net.ts'
import { playerView } from './player.ts'
import type { ToClient } from './shared.ts'

export function clientBasket(client: Client, el: HTMLElement): (data: unknown) => void {
  const show = playerView(el, client.name, { send: (msg) => client.sendGame(msg) })
  show(null)
  return (data) => {
    const msg = data as ToClient
    if (msg.t === 'state') show(msg.s)
  }
}
