import { GAMES, type Game } from '../games.ts'
import { escapeHtml, render } from '../util.ts'
import { showHostSetup } from './host.ts'
import { showJoin } from './join.ts'

export function showHome(): void {
  history.replaceState(null, '', location.pathname)

  const app = render(`
    <main class="page">
      <header class="hero">
        <h1>Bisboccia</h1>
        <p class="tagline">Un telefono a testa, un gioco per tutti.<br>Si gioca insieme, si ride insieme (e qualcuno bara).</p>
      </header>

      <div class="toolbar">
        <input id="search" class="input" type="search" placeholder="Cerca un gioco…" autocomplete="off">
        <button id="random" class="btn btn-secondary" type="button">🎲 Casuale</button>
      </div>

      <section id="cards" class="cards"></section>
      <p id="no-results" class="muted center" hidden>Nessun gioco trovato.</p>

      <section class="join-box">
        <h2>Ti hanno dato un codice?</h2>
        <form id="join-form" class="row">
          <input id="code" class="input input-code" inputmode="numeric" pattern="\\d{4}" maxlength="4"
            placeholder="1234" aria-label="Codice della partita" autocomplete="off">
          <button class="btn" type="submit">Entra</button>
        </form>
      </section>
    </main>
  `)

  const cards = app.querySelector<HTMLElement>('#cards')!
  const search = app.querySelector<HTMLInputElement>('#search')!
  const noResults = app.querySelector<HTMLElement>('#no-results')!

  const drawCards = () => {
    const q = search.value.trim().toLocaleLowerCase('it')
    const list = GAMES.filter((g) => `${g.title} ${g.description}`.toLocaleLowerCase('it').includes(q))
    cards.innerHTML = list.map(cardHtml).join('')
    noResults.hidden = list.length > 0
  }
  drawCards()
  search.addEventListener('input', drawCards)

  cards.addEventListener('click', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-game]')
    const game = GAMES.find((g) => g.id === card?.dataset.game)
    if (game?.ready) showHostSetup(game)
  })

  app.querySelector('#random')!.addEventListener('click', () => {
    const ready = GAMES.filter((g) => g.ready)
    showHostSetup(ready[Math.floor(Math.random() * ready.length)])
  })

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
    <button class="card" type="button" data-game="${g.id}" ${g.ready ? '' : 'disabled'}>
      <span class="card-emoji" aria-hidden="true">${g.emoji}</span>
      <span class="card-title">${escapeHtml(g.title)}</span>
      <span class="card-desc">${escapeHtml(g.description)}</span>
      ${g.ready ? '' : '<span class="badge">In arrivo</span>'}
    </button>
  `
}
