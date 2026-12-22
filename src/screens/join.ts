import { findGame } from '../games.ts'
import { Client, connectionProblem, retryDelay, type HostMessage, type PlayerInfo } from '../net.ts'
import { clearClient, saveClient } from '../session.ts'
import { cleanName, escapeHtml, goHome, render, sameName, saveName, savedName } from '../util.ts'
import { clientGame } from '../games/index.ts'
import { namesInOtherWindows, setPlaying } from '../windows.ts'
import { playersHtml } from './players.ts'

/** Schermata di ingresso: il giocatore scrive (o conferma) codice e nome. */
export function showJoin(code: string, error = ''): void {
  setUrl(code)

  const app = render(`
    <main class="page narrow">
      <button class="link back" type="button">← Home</button>
      <h1>Entra in partita</h1>
      ${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
      <p id="other-window" class="muted" hidden>In un’altra finestra di questo browser stai già giocando: qui scrivi un nome diverso.</p>
      <form class="stack">
        <label for="code">Codice</label>
        <input id="code" class="input input-code" inputmode="numeric" maxlength="4" value="${code}" required>
        <label for="name">Come ti chiami?</label>
        <input id="name" class="input" maxlength="20" autocomplete="off" value="${escapeHtml(savedName())}" required>
        <button class="btn" type="submit">Entra</button>
      </form>
    </main>
  `)
  app.querySelector('.back')!.addEventListener('click', goHome)
  const codeInput = app.querySelector<HTMLInputElement>('#code')!
  const nameInput = app.querySelector<HTMLInputElement>('#name')!
  ;(nameInput.value ? nameInput : codeInput).focus()

  // Il nome proposto è quello salvato nel browser: se lo sta già usando un'altra finestra lo tolgo.
  const checkName = async () => {
    const suggested = nameInput.value
    const names = await namesInOtherWindows(codeInput.value)
    if (!names.length) return
    app.querySelector<HTMLElement>('#other-window')!.hidden = false
    if (nameInput.value !== suggested || !names.some((n) => sameName(n, suggested))) return
    nameInput.value = ''
    nameInput.focus()
  }
  checkName()

  codeInput.addEventListener('input', () => {
    codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 4)
    if (codeInput.value.length === 4) checkName()
  })
  app.querySelector('form')!.addEventListener('submit', (e) => {
    e.preventDefault()
    const name = cleanName(nameInput.value)
    if (codeInput.value.length !== 4) return codeInput.focus()
    if (!name) return nameInput.focus()
    saveName(name)
    joinGame(codeInput.value, name)
  })
}

/** Mette il codice nell'indirizzo: ricaricando si rientra, con "indietro" si torna alla home. */
function setUrl(code: string): void {
  const url = `${location.pathname}?code=${code}`
  if (location.search === `?code=${code}`) history.replaceState(null, '', url)
  else history.pushState(null, '', url)
}

/**
 * Rientra nella partita salvata. Se quel giocatore è già in un'altra finestra aperta di
 * questo browser, chiede un nome nuovo invece di rubargli il posto.
 */
export async function rejoinGame(code: string, name: string): Promise<void> {
  const names = await namesInOtherWindows(code)
  if (names.some((n) => sameName(n, name))) showJoin(code)
  else joinGame(code, name)
}

/** Entra (o rientra) nella partita con questo codice e questo nome. */
export async function joinGame(code: string, name: string): Promise<void> {
  setUrl(code)
  render(`
    <main class="page narrow center">
      <h1>Mi collego…</h1>
      <p class="muted">Partita ${code}</p>
    </main>
  `)

  const client = new Client(code, name)
  let players: PlayerInfo[] = []
  let onGameData: ((data: unknown) => void) | null = null
  let gameId = ''

  client.onMessage = (msg: HostMessage) => {
    switch (msg.type) {
      case 'rejected':
        clearClient()
        client.close()
        setPlaying(null)
        hideLost()
        showJoin(code, msg.reason)
        break
      case 'replaced':
        client.close()
        setPlaying(null)
        hideLost()
        showReplaced(code, name)
        break
      case 'welcome':
        gameId = msg.gameId
        saveClient({ code, name })
        setPlaying({ code, name })
        hideLost()
        // Se sono rientrato e il gioco è già aperto non ridisegno lo schermo.
        if (msg.started) {
          if (!onGameData) onGameData = startGame()
        } else {
          onGameData = null
          showWaiting()
        }
        break
      case 'players':
        players = msg.players
        document.querySelector('#players')?.replaceChildren(...htmlToNodes(playersHtml(players)))
        break
      case 'started':
        onGameData = startGame()
        break
      case 'game':
        onGameData?.(msg.data)
        break
    }
  }

  const startGame = () => {
    const game = findGame(gameId)
    if (!game) {
      client.close()
      showJoin(code, 'Questo gioco non è disponibile in questa versione del sito. Ricarica la pagina.')
      return null
    }
    return clientGame(game, client, name)
  }

  const showWaiting = () => {
    const game = findGame(gameId)
    const app = render(`
      <main class="page narrow center">
        <h1>${game ? `${game.emoji} ${escapeHtml(game.title)}` : 'Partita ' + code}</h1>
        <p>Ciao <strong>${escapeHtml(name)}</strong>, ci sei! Aspettiamo che la partita inizi.</p>
        <h2>Giocatori</h2>
        <div id="players">${playersHtml(players)}</div>
        <button class="link" type="button">Esci</button>
      </main>
    `)
    app.querySelector('.link')!.addEventListener('click', () => {
      clearClient()
      client.close()
      goHome()
    })
  }

  // Connessione persa: riprovo da solo (aspettando sempre di più), e subito quando il telefono si riaccende.
  let retrying = false
  let attempt = 0
  let retryTimer = 0
  const retry = async () => {
    if (retrying) return
    retrying = true
    clearTimeout(retryTimer) // un solo tentativo in attesa, anche se premo "Riprova"
    try {
      await client.connect()
      attempt = 0
    } catch {
      retryTimer = window.setTimeout(() => {
        if (document.querySelector('#lost')) retry()
      }, retryDelay(attempt++, 3000))
    } finally {
      retrying = false
    }
  }
  client.onLost = () => {
    showLost(retry)
    retry()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && document.querySelector('#lost')) retry()
  })

  try {
    await client.connect()
  } catch (err) {
    const notFound = (err as Error).message === 'not-found'
    if (notFound) clearClient()
    showJoin(
      code,
      notFound
        ? 'Partita non trovata. Controlla il codice: la partita deve essere ancora aperta sul dispositivo di chi l’ha creata.'
        : `Non riesco a collegarmi. ${connectionProblem(err)}`,
    )
  }
}

function showLost(retry: () => void): void {
  if (document.querySelector('#lost')) return
  const el = document.createElement('div')
  el.id = 'lost'
  el.className = 'overlay'
  el.innerHTML = `
    <div class="overlay-box center">
      <h2>Connessione persa</h2>
      <p>Sto provando a ricollegarmi…</p>
      <button class="btn" type="button">Riprova</button>
      <button class="link" type="button">Esci</button>
    </div>
  `
  el.querySelector('.btn')!.addEventListener('click', retry)
  el.querySelector('.link')!.addEventListener('click', () => {
    clearClient()
    goHome()
  })
  document.body.append(el)
}

/** Lo stesso giocatore è entrato da un'altra finestra: qui mi fermo, senza ricollegarmi da solo. */
function showReplaced(code: string, name: string): void {
  const el = document.createElement('div')
  el.className = 'overlay'
  el.innerHTML = `
    <div class="overlay-box center">
      <h2>Partita aperta altrove</h2>
      <p>${escapeHtml(name)} sta giocando in un’altra finestra.</p>
      <button class="btn" type="button">Gioca qui</button>
      <button class="link" type="button">Torna alla home</button>
    </div>
  `
  el.querySelector('.btn')!.addEventListener('click', () => {
    el.remove()
    joinGame(code, name)
  })
  el.querySelector('.link')!.addEventListener('click', goHome)
  document.body.append(el)
}

function hideLost(): void {
  document.querySelector('#lost')?.remove()
}

function htmlToNodes(html: string): Node[] {
  const t = document.createElement('template')
  t.innerHTML = html
  return [...t.content.childNodes]
}
