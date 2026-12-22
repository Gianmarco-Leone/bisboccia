import { GAMES, TEST_GAME, type Game } from '../games.ts'
import { escapeHtml, render } from '../util.ts'
import { loadClient } from '../session.ts'
import { openGame } from './host.ts'
import { rejoinGame, showJoin } from './join.ts'

export function showHome(): void {
  history.replaceState(null, '', location.pathname)
  const playing = loadClient()

  const app = render(`
    <main class="page">
      <header class="hero">
        <h1>Bisboccia</h1>
        <p class="tagline">La festa è pronta, mancano solo i giocatori.</p>
      </header>

      ${
        playing
          ? `<div class="rejoin">
              <span>Sei in una partita (codice <strong>${playing.code}</strong>)</span>
              <button id="rejoin" class="btn btn-small" type="button">Rientra</button>
            </div>`
          : ''
      }

      <div class="toolbar">
        <input id="search" class="input" type="search" placeholder="Cerca un gioco…" autocomplete="off">
        <button id="random" class="btn btn-secondary" type="button">🎲 Casuale</button>
      </div>

      <section id="cards" class="cards"></section>
      <p id="no-results" class="muted center" hidden>Nessun gioco trovato.</p>

      <form id="join-form" class="join-row">
        <label for="code">Hai un codice?</label>
        <input id="code" class="input input-code input-small" inputmode="numeric" pattern="\\d{4}" maxlength="4"
          placeholder="1234" autocomplete="off">
        <button class="btn btn-small" type="submit">Entra</button>
      </form>

      <footer class="helper">
        <button id="test" class="link" type="button">${TEST_GAME.emoji} ${escapeHtml(TEST_GAME.title)}</button>
      </footer>
    </main>
  `)

  const cards = app.querySelector<HTMLElement>('#cards')!
  const search = app.querySelector<HTMLInputElement>('#search')!
  const noResults = app.querySelector<HTMLElement>('#no-results')!

  const drawCards = () => {
    const q = search.value.trim().toLocaleLowerCase('it')
    const list = GAMES.filter((g) => `${g.title} ${g.description}`.toLocaleLowerCase('it').includes(q))
      // prima i giochi pronti, poi quelli in arrivo (l'ordine di src/games.ts resta dentro ai due gruppi)
      .sort((a, b) => Number(b.ready) - Number(a.ready))
    cards.innerHTML = list.map(cardHtml).join('')
    noResults.hidden = list.length > 0
  }
  drawCards()
  search.addEventListener('input', drawCards)

  cards.addEventListener('click', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-game]')
    const game = GAMES.find((g) => g.id === card?.dataset.game)
    if (game?.ready) openGame(game)
  })

  // "Casuale" sceglie solo tra i giochi pronti; se non ce ne sono resta disattivato.
  const randomBtn = app.querySelector<HTMLButtonElement>('#random')!
  const ready = GAMES.filter((g) => g.ready)
  randomBtn.disabled = ready.length === 0
  if (ready.length === 0) randomBtn.title = 'Ancora nessun gioco disponibile'
  randomBtn.addEventListener('click', () => {
    openGame(ready[Math.floor(Math.random() * ready.length)])
  })

  app.querySelector('#test')!.addEventListener('click', () => openGame(TEST_GAME))
  app.querySelector('#rejoin')?.addEventListener('click', () => rejoinGame(playing!.code, playing!.name))

  const codeInput = app.querySelector<HTMLInputElement>('#code')!
  codeInput.addEventListener('input', () => {
    codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 4)
  })
  app.querySelector('#join-form')!.addEventListener('submit', (e) => {
    e.preventDefault()
    if (codeInput.value.length === 4) showJoin(codeInput.value)
    else codeInput.focus()
  })
}

function cardHtml(g: Game): string {
  return `
    <button class="card" type="button" data-game="${g.id}" style="--game-color: ${g.color}" ${g.ready ? '' : 'disabled'}>
      <span class="card-emoji" aria-hidden="true">${g.emoji}</span>
      <span class="card-title">${escapeHtml(g.title)}</span>
      <span class="card-desc">${escapeHtml(g.description)}</span>
      <span class="card-players">👥 ${g.minPlayers}–${g.maxPlayers} giocatori</span>
      ${g.ready ? '' : '<span class="card-soon"><span>Prossimamente</span></span>'}
    </button>
  `
}
