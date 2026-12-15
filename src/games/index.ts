// Cornice comune dei giochi: barra in alto con nome del gioco, codice e uscita.
// Ogni gioco disegna il proprio contenuto dentro #game.

import QRCode from 'qrcode'
import type { Game } from '../games.ts'
import type { Client, Host } from '../net.ts'
import { clearClient, clearHost } from '../session.ts'
import { escapeHtml, goHome, joinUrl, render } from '../util.ts'
import { clientProva, hostProva } from './prova.ts'
import { clientTombola } from './tombola/client.ts'
import { hostTombola } from './tombola/host.ts'

/** Mostra il gioco sull'host. */
export function hostGame(host: Host): void {
  const game = host.game
  const hostName = host.hostName
  const app = render(`
    <div class="topbar">
      <button id="back" class="topbar-back" type="button">← Home</button>
      <span>${game.emoji} ${escapeHtml(game.title)}</span>
      <button id="show-code" class="chip" type="button">Codice ${host.code}</button>
      <button id="exit" class="link" type="button">Chiudi partita</button>
    </div>
    <main id="game" class="page"></main>
  `)

  // Il codice resta a portata di mano (la Tombola lo nasconde dal primo numero estratto).
  app.querySelector('#show-code')!.addEventListener('click', async () => {
    const qr = await QRCode.toDataURL(joinUrl(host.code), { margin: 1, width: 480 })
    const el = document.createElement('div')
    el.className = 'overlay'
    el.innerHTML = `
      <div class="overlay-box center">
        <p>Codice della partita</p>
        <div class="code">${host.code}</div>
        <img class="qr" src="${qr}" alt="QR code per entrare nella partita">
        <button class="btn" type="button">Chiudi</button>
      </div>
    `
    el.addEventListener('click', (e) => {
      if (e.target === el || (e.target as HTMLElement).matches('button')) el.remove()
    })
    document.body.append(el)
  })

  // "Home" lascia la partita salvata: si riprende riaprendo lo stesso gioco.
  app.querySelector('#back')!.addEventListener('click', () => {
    if (!confirm('Torni alla home? La partita resta salvata: per riprenderla riapri lo stesso gioco.')) return
    goHome()
  })

  app.querySelector('#exit')!.addEventListener('click', () => {
    if (!confirm('Vuoi chiudere la partita per tutti?')) return
    clearHost()
    host.close()
    goHome()
  })

  const el = app.querySelector<HTMLElement>('#game')!
  switch (game.id) {
    case 'prova':
      hostProva(host, hostName, el)
      break
    case 'tombola':
      hostTombola(host, hostName ?? 'Tabellone', el)
      break
  }
}

/** Mostra il gioco su un giocatore. Restituisce la funzione che riceve i messaggi di gioco dall'host. */
export function clientGame(game: Game, client: Client, name: string): (data: unknown) => void {
  const app = render(`
    <div class="topbar">
      <button id="back" class="topbar-back" type="button">← Home</button>
      <span>${game.emoji} ${escapeHtml(game.title)}</span>
      <span class="chip">${escapeHtml(name)}</span>
      <button id="exit" class="link" type="button">Esci</button>
    </div>
    <main id="game" class="page"></main>
  `)
  // "Home" lascia la partita salvata: in home c'è "Rientra".
  app.querySelector('#back')!.addEventListener('click', goHome)
  app.querySelector('#exit')!.addEventListener('click', () => {
    if (!confirm('Vuoi uscire dalla partita?')) return
    clearClient()
    client.close()
    goHome()
  })

  const el = app.querySelector<HTMLElement>('#game')!
  switch (game.id) {
    case 'prova':
      return clientProva(client, el)
    case 'tombola':
      return clientTombola(client, el)
    default:
      return () => {}
  }
}
