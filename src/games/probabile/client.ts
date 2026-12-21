// Chi è più probabile che…, lato giocatore: la schermata è in shared.ts (la usa anche l'host quando gioca).

import { celebrate } from '../../celebrate.ts'
import type { Client } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { champions, namesList, playerView, type ToClient, type ToHost, type Ui } from './shared.ts'

export function clientProbabile(client: Client, el: HTMLElement): (data: unknown) => void {
  const ui: Ui = { sel: null, fresh: true }
  let screen = ''
  let first = true

  const send = (msg: ToHost) => client.sendGame(msg)

  return (data) => {
    const msg = data as ToClient
    if (msg.t !== 'state') return
    const s = msg.s
    const kind = `${s.phase}-${s.round}`
    if (kind !== screen) {
      // Festa ai risultati e a fine partita (non quando si rientra).
      if (!first && s.phase === 'result' && s.top.length) {
        celebrate(s.top.length > 1 ? `👉 Pari merito: ${escapeHtml(namesList(s.top))}!` : `👉 È ${escapeHtml(s.top[0])}!`)
      }
      if (!first && s.phase === 'ended') {
        const w = champions(s)
        if (w.length) celebrate(w.length > 1 ? `🏆 Pari merito: ${escapeHtml(namesList(w))}` : `🏆 Vince ${escapeHtml(w[0])}!`, true)
      }
      screen = kind
      ui.sel = null
      ui.fresh = true
    }
    first = false

    if (s.phase === 'setup') {
      el.innerHTML = `
        <div class="narrow center">
          <h2>👉 Chi è più probabile che…</h2>
          <p>Aspettiamo che inizi la partita.</p>
          <p class="muted">A ogni turno esce una frase: tocca il nome di chi, secondo te, è più probabile che lo faccia
          (anche te stesso). Prendi un punto se voti chi prende più voti!</p>
        </div>`
      return
    }
    playerView(el, s, msg.mine, client.name, ui, (name) => send({ t: 'vote', name }))
  }
}
