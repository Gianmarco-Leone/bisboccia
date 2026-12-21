// Cornice comune dei giochi: barra in alto con nome del gioco, codice e uscita.
// Ogni gioco disegna il proprio contenuto dentro #game.

import QRCode from 'qrcode'
import type { Game } from '../games.ts'
import type { Client, Host } from '../net.ts'
import { clearClient, clearHost } from '../session.ts'
import { bindShare, shareHtml } from '../share.ts'
import { escapeHtml, goHome, joinUrl, render } from '../util.ts'
import { clientProva, hostProva } from './prova.ts'
import { clientDisegna } from './disegna/client.ts'
import { hostDisegna } from './disegna/host.ts'
import { clientDadi } from './dadi/client.ts'
import { hostDadi } from './dadi/host.ts'
import { clientBattuta } from './battuta/client.ts'
import { hostBattuta } from './battuta/host.ts'
import { clientBasket } from './basket/client.ts'
import { hostBasket } from './basket/host.ts'
import { clientMimo } from './mimo/client.ts'
import { hostMimo } from './mimo/host.ts'
import { clientVietate } from './vietate/client.ts'
import { hostVietate } from './vietate/host.ts'
import { clientProbabile } from './probabile/client.ts'
import { hostProbabile } from './probabile/host.ts'
import { clientSinco } from './sinco/client.ts'
import { hostSinco } from './sinco/host.ts'
import { clientQuiz } from './quiz/client.ts'
import { hostQuiz } from './quiz/host.ts'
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
      <button id="show-code" class="chip" type="button">Codice ${host.code} ▾</button>
      <button id="exit" class="link" type="button">Chiudi partita</button>
    </div>
    <main id="game" class="page"></main>
  `)

  // Menu del codice: QR, codice e link da condividere (la Tombola lo nasconde dal primo numero estratto).
  app.querySelector('#show-code')!.addEventListener('click', async (e) => {
    e.stopPropagation()
    if (document.querySelector('.share-pop')) return document.querySelector('.share-pop')!.remove()
    const qr = await QRCode.toDataURL(joinUrl(host.code), { margin: 1, width: 480 })
    const pop = document.createElement('div')
    pop.className = 'share-pop'
    pop.innerHTML = `
      <img class="qr" src="${qr}" alt="QR code per entrare nella partita">
      <div class="code">${host.code}</div>
      ${shareHtml(host.code)}
    `
    bindShare(pop)
    document.body.append(pop)
    // Si chiude toccando fuori.
    const close = (ev: Event) => {
      if (pop.contains(ev.target as Node)) return
      pop.remove()
      document.removeEventListener('click', close)
    }
    document.addEventListener('click', close)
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
    case 'disegna':
      hostDisegna(host, el)
      break
    case 'sinco':
      hostSinco(host, hostName ?? 'Tabellone', el)
      break
    case 'dadi':
      hostDadi(host, hostName ?? 'Host', el)
      break
    case 'quiz':
      hostQuiz(host, el)
      break
    case 'basket':
      hostBasket(host, hostName ?? 'Host', el)
      break
    case 'battuta':
      hostBattuta(host, hostName ?? 'Host', el)
      break
    case 'mimo':
      hostMimo(host, hostName ?? 'Host', el)
      break
    case 'vietate':
      hostVietate(host, hostName ?? 'Host', el)
      break
    case 'probabile':
      hostProbabile(host, hostName ?? 'Host', el)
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
    case 'disegna':
      return clientDisegna(client, el)
    case 'sinco':
      return clientSinco(client, el)
    case 'dadi':
      return clientDadi(client, el)
    case 'quiz':
      return clientQuiz(client, el)
    case 'basket':
      return clientBasket(client, el)
    case 'battuta':
      return clientBattuta(client, el)
    case 'mimo':
      return clientMimo(client, el)
    case 'vietate':
      return clientVietate(client, el)
    case 'probabile':
      return clientProbabile(client, el)
    default:
      return () => {}
  }
}
