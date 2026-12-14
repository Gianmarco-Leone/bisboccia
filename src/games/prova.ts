// "Prova connessione": ognuno preme un bottone e tutti gli schermi mostrano chi ha salutato.
// Serve solo a verificare che i dispositivi si parlino. Verrà tolto col primo gioco vero.

import type { Client, Host, PlayerInfo } from '../net.ts'
import { escapeHtml } from '../util.ts'

const EMOJIS = ['👋', '🎉', '🥳', '🎄', '🍾', '😂']

interface State {
  players: PlayerInfo[]
  counts: Record<string, number>
  last: { name: string; emoji: string } | null
  /** Numero totale di pressioni: cambia solo quando qualcuno preme. */
  seq: number
}

function layout(el: HTMLElement, canPress: boolean, onPress: (emoji: string) => void): (s: State) => void {
  el.innerHTML = `
    <div class="narrow center">
      <p>${canPress ? 'Premi un bottone: tutti gli altri schermi lo vedranno.' : 'Qui vedi i saluti di tutti i giocatori.'}</p>
      <div id="flash" class="flash">…</div>
      ${canPress ? `<div class="emoji-grid">${EMOJIS.map((e) => `<button class="emoji-btn" type="button">${e}</button>`).join('')}</div>` : ''}
      <h2>Giocatori</h2>
      <ul id="scores" class="players"></ul>
    </div>
  `
  el.querySelectorAll<HTMLButtonElement>('.emoji-btn').forEach((b) =>
    b.addEventListener('click', () => onPress(b.textContent!)),
  )
  const flash = el.querySelector<HTMLElement>('#flash')!
  const scores = el.querySelector<HTMLElement>('#scores')!
  let lastSeq = 0

  return (s) => {
    if (s.last && s.seq !== lastSeq) {
      flash.textContent = `${s.last.emoji} ${s.last.name}`
      flash.classList.remove('pop')
      void flash.offsetWidth // riavvia l'animazione
      flash.classList.add('pop')
    }
    lastSeq = s.seq
    scores.innerHTML = s.players
      .map(
        (p) => `<li class="${p.connected ? '' : 'offline'}">
          <span>${escapeHtml(p.name)}${p.connected ? '' : ' <small>(disconnesso)</small>'}</span>
          <strong>${s.counts[p.name] ?? 0}</strong>
        </li>`,
      )
      .join('')
  }
}

export function hostProva(host: Host, hostName: string | null, el: HTMLElement): void {
  const state: State = { players: host.playerList, counts: {}, last: null, seq: 0 }

  const press = (name: string, emoji: string) => {
    state.counts[name] = (state.counts[name] ?? 0) + 1
    state.last = { name, emoji }
    state.seq++
    update()
  }
  const draw = layout(el, hostName !== null, (emoji) => press(hostName!, emoji))
  const update = () => {
    draw(state)
    host.sendGame(state)
  }

  host.onGameMessage = (from, data) => {
    const emoji = String((data as { emoji?: string }).emoji)
    if (EMOJIS.includes(emoji)) press(from, emoji)
  }
  host.onPlayers = (players) => {
    state.players = players
    update()
  }
  // Chi entra a partita iniziata (o rientra) riceve subito lo stato attuale.
  host.onJoin = (name) => host.sendGameTo(name, state)

  update()
}

export function clientProva(client: Client, el: HTMLElement): (data: unknown) => void {
  const draw = layout(el, true, (emoji) => client.sendGame({ emoji }))
  return (data) => draw(data as State)
}
