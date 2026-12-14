import QRCode from 'qrcode'
import type { Game } from '../games.ts'
import { Host } from '../net.ts'
import { cleanName, escapeHtml, goHome, render, saveName, savedName, setLeaveGuard } from '../util.ts'
import { hostGame } from '../games/index.ts'
import { showHome } from './home.ts'
import { playersHtml } from './players.ts'

/** Primo passo dell'host: se il gioco lo prevede chiede il nome, poi apre la partita. */
export function showHostSetup(game: Game): void {
  if (!game.hostPlays) {
    openLobby(game, null)
    return
  }

  const app = render(`
    <main class="page narrow">
      <button class="link back" type="button">← Indietro</button>
      <h1>${game.emoji} ${escapeHtml(game.title)}</h1>
      <form class="stack">
        <label for="name">Come ti chiami?</label>
        <input id="name" class="input" maxlength="20" autocomplete="off" value="${escapeHtml(savedName())}" required>
        <button class="btn" type="submit">Crea la partita</button>
      </form>
    </main>
  `)
  app.querySelector('.back')!.addEventListener('click', showHome)
  const input = app.querySelector<HTMLInputElement>('#name')!
  input.focus()
  app.querySelector('form')!.addEventListener('submit', (e) => {
    e.preventDefault()
    const name = cleanName(input.value)
    if (!name) return input.focus()
    saveName(name)
    openLobby(game, name)
  })
}

async function openLobby(game: Game, hostName: string | null): Promise<void> {
  render(`
    <main class="page narrow center">
      <h1>${game.emoji} ${escapeHtml(game.title)}</h1>
      <p class="muted">Sto creando la partita…</p>
    </main>
  `)

  const host = new Host(game, hostName)
  try {
    await host.open()
  } catch {
    host.close()
    const app = render(`
      <main class="page narrow center">
        <h1>Ops!</h1>
        <p>Non riesco a creare la partita. Controlla la connessione a internet e riprova.</p>
        <button class="btn" type="button">Torna alla home</button>
      </main>
    `)
    app.querySelector('button')!.addEventListener('click', showHome)
    return
  }

  // Avviso prima di chiudere o ricaricare: la partita vive solo su questo dispositivo.
  setLeaveGuard(true)

  const joinUrl = `${location.origin}${location.pathname}?code=${host.code}`
  const qr = await QRCode.toDataURL(joinUrl, { margin: 1, width: 480 })
  const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

  const app = render(`
    <main class="page narrow center">
      <h1>${game.emoji} ${escapeHtml(game.title)}</h1>
      <p>Per entrare, inquadra il QR o vai su <strong>${escapeHtml(location.host)}</strong> e scrivi il codice:</p>
      <div class="code">${host.code}</div>
      <img class="qr" src="${qr}" alt="QR code per entrare nella partita">
      ${
        isLocalhost
          ? `<p class="warning">Stai usando <code>localhost</code>: dal telefono questo QR non funziona.
             Apri il sito dall'indirizzo IP del computer (es. <code>http://192.168.1.10:5210</code>), vedi il README.</p>`
          : ''
      }
      <h2>Giocatori</h2>
      <div id="players"></div>
      <p id="min" class="muted"></p>
      <div class="row center">
        <button id="cancel" class="btn btn-secondary" type="button">Annulla</button>
        <button id="start" class="btn" type="button">Inizia</button>
      </div>
    </main>
  `)

  const playersEl = app.querySelector<HTMLElement>('#players')!
  const startBtn = app.querySelector<HTMLButtonElement>('#start')!
  const minEl = app.querySelector<HTMLElement>('#min')!

  host.onPlayers = (players) => {
    playersEl.innerHTML = playersHtml(players)
    const enough = players.length >= game.minPlayers
    startBtn.disabled = !enough
    minEl.textContent = enough ? '' : `Servono almeno ${game.minPlayers} giocatori.`
  }
  host.onPlayers(host.playerList)

  app.querySelector('#cancel')!.addEventListener('click', () => {
    if (!confirm('Vuoi chiudere la partita?')) return
    host.close()
    goHome()
  })

  startBtn.addEventListener('click', () => {
    host.start()
    hostGame(host, hostName, joinUrl)
  })
}
