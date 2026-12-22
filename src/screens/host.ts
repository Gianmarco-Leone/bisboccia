import QRCode from 'qrcode'
import { findGame, type Game } from '../games.ts'
import { connectionProblem, Host } from '../net.ts'
import { clearHost, loadHost, type HostSession } from '../session.ts'
import { cleanName, escapeHtml, goHome, joinUrl, render, saveName, savedName } from '../util.ts'
import { hostGame } from '../games/index.ts'
import { bindShare, shareHtml } from '../share.ts'
import { setPlaying } from '../windows.ts'
import { showHome } from './home.ts'
import { playersHtml } from './players.ts'

/** Indirizzo della pagina dell'host: ricaricandola la partita riprende da sola. */
export const HOST_URL = '?partita=host'

/**
 * Apertura di un gioco dalla home. Se su questo dispositivo c'è già una partita dello
 * stesso gioco chiede se continuarla; se è di un altro gioco la cancella.
 */
export function openGame(game: Game): void {
  const session = loadHost()
  if (!session || session.gameId !== game.id) {
    clearHost()
    showHostSetup(game)
    return
  }

  const el = document.createElement('div')
  el.className = 'overlay'
  el.innerHTML = `
    <div class="overlay-box center">
      <h2>${game.emoji} Partita in corso</h2>
      <p>C'è una partita di ${escapeHtml(game.title)} in corso (codice <strong>${session.code}</strong>). Continuarla?</p>
      <div class="row center">
        <button id="new" class="btn btn-secondary" type="button">Nuova partita</button>
        <button id="continue" class="btn" type="button">Continua</button>
      </div>
    </div>
  `
  el.querySelector('#continue')!.addEventListener('click', () => {
    el.remove()
    history.pushState(null, '', HOST_URL)
    resumeHost(session)
  })
  el.querySelector('#new')!.addEventListener('click', () => {
    el.remove()
    clearHost()
    showHostSetup(game)
  })
  document.body.append(el)
}

/** Primo passo dell'host: se il gioco lo prevede chiede il nome, poi apre la partita. */
function showHostSetup(game: Game): void {
  if (!game.hostPlays) {
    newGame(game, null)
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
    newGame(game, name)
  })
}

async function newGame(game: Game, hostName: string | null): Promise<void> {
  render(`
    <main class="page narrow center">
      <h1>${game.emoji} ${escapeHtml(game.title)}</h1>
      <p class="muted">Sto creando la partita…</p>
    </main>
  `)

  const host = new Host(game, hostName)
  try {
    await host.open()
  } catch (err) {
    host.close()
    const app = render(`
      <main class="page narrow center">
        <h1>Ops!</h1>
        <p>Non riesco a creare la partita. ${connectionProblem(err)}</p>
        <button class="btn" type="button">Torna alla home</button>
      </main>
    `)
    app.querySelector('button')!.addEventListener('click', showHome)
    return
  }
  // Con "indietro" si torna alla home; ricaricando, la partita riprende.
  history.pushState(null, '', HOST_URL)
  enter(host)
}

/** Riapre la partita salvata con lo stesso codice: i giocatori rientrano da soli. */
export async function resumeHost(session: HostSession): Promise<void> {
  const game = findGame(session.gameId)
  if (!game) {
    clearHost()
    showHome()
    return
  }
  render(`
    <main class="page narrow center">
      <h1>${game.emoji} ${escapeHtml(game.title)}</h1>
      <p class="muted">Riapro la partita ${session.code}…</p>
    </main>
  `)

  const host = new Host(game, session.hostName)
  host.restore(session.players)
  host.started = session.started
  host.gameState = session.game
  try {
    await host.open(session.code)
  } catch (err) {
    host.close()
    const app = render(`
      <main class="page narrow center">
        <h1>Ops!</h1>
        <p>Non riesco a riaprire la partita ${session.code}. ${connectionProblem(err)}</p>
        <div class="row center">
          <button id="home" class="btn btn-secondary" type="button">Torna alla home</button>
          <button id="retry" class="btn" type="button">Riprova</button>
        </div>
      </main>
    `)
    app.querySelector('#retry')!.addEventListener('click', () => resumeHost(session))
    app.querySelector('#home')!.addEventListener('click', goHome)
    return
  }
  enter(host)
}

function enter(host: Host): void {
  setPlaying({ code: host.code, name: host.hostName ?? '' })
  if (host.started) hostGame(host)
  else showLobby(host)
}

/** Sala d'attesa: codice, QR e giocatori che entrano. */
async function showLobby(host: Host): Promise<void> {
  const game = host.game
  const qr = await QRCode.toDataURL(joinUrl(host.code), { margin: 1, width: 480 })
  const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

  const app = render(`
    <main class="page narrow center">
      <h1>${game.emoji} ${escapeHtml(game.title)}</h1>
      ${
        game.modes
          ? `<div class="modes">${game.modes
              .map(
                (m, i) => `<label class="mode"><input type="radio" name="mode" value="${m.id}" ${i === 0 ? 'checked' : ''}>
                  <span><strong>${m.label}</strong><small>${m.hint}</small></span></label>`,
              )
              .join('')}</div>`
          : ''
      }
      <div id="invite">
      <p>Invita i giocatori mandando il link:</p>
      ${shareHtml(host.code)}
      <details class="join-box">
        <summary>🔢 Codice e QR per entrare</summary>
        <p>Inquadra il QR oppure vai su <strong>${escapeHtml(location.host)}</strong> e scrivi il codice:</p>
        <div class="code">${host.code}</div>
        <img class="qr" src="${qr}" alt="QR code per entrare nella partita">
      </details>
      ${
        isLocalhost
          ? `<p class="warning">Stai usando <code>localhost</code>: dal telefono questo QR non funziona.
             Apri il sito dall'indirizzo IP del computer, <code>http://&lt;IP_MACCHINA&gt;:5210</code> (vedi il README).</p>`
          : ''
      }
      <h2>Giocatori</h2>
      <div id="players"></div>
      <p id="min" class="muted"></p>
      </div>
      <div class="row center">
        <button id="cancel" class="btn btn-secondary" type="button">Annulla</button>
        <button id="start" class="btn" type="button">Inizia</button>
      </div>
    </main>
  `)

  bindShare(app)
  const playersEl = app.querySelector<HTMLElement>('#players')!
  const startBtn = app.querySelector<HTMLButtonElement>('#start')!
  const minEl = app.querySelector<HTMLElement>('#min')!

  // Modalità (solo alcuni giochi): "da soli" nasconde inviti e giocatori.
  const mode = () => app.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.value
  const isSolo = () => !!game.modes?.find((m) => m.id === mode())?.solo

  host.onPlayers = (players) => {
    playersEl.innerHTML = playersHtml(players)
    // Da soli non servono altri giocatori.
    const enough = isSolo() || players.length >= game.minPlayers
    startBtn.disabled = !enough
    minEl.textContent = enough ? '' : `Servono almeno ${game.minPlayers} giocatori.`
  }
  host.onPlayers(host.playerList)

  app.querySelector('#cancel')!.addEventListener('click', () => {
    if (!confirm('Vuoi chiudere la partita?')) return
    clearHost()
    host.close()
    goHome()
  })

  const showMode = () => {
    app.querySelector<HTMLElement>('#invite')!.hidden = isSolo()
    host.onPlayers(host.playerList)
  }
  app.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', showMode))
  showMode()

  startBtn.addEventListener('click', () => {
    // La modalità scelta è il primo stato del gioco.
    if (mode()) host.gameState = { mode: mode() }
    host.start()
    hostGame(host)
  })
}
