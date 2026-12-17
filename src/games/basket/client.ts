// Basket, lato giocatore: il campo sul telefono. Si tira con il dito; ogni tiro va
// allo schermo grande, che tiene tempo e classifica. Prima della partita ci si allena.

import { celebrate } from '../../celebrate.ts'
import type { Client } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import type { Court } from './court.ts'
import { playRound, practice, type LocalRound } from './play.ts'
import {
  hudHtml,
  loadCourt,
  podiumHtml,
  totalShots,
  winners,
  type PublicState,
  type ToClient,
  type ToHost,
} from './shared.ts'

export function clientBasket(client: Client, el: HTMLElement): (data: unknown) => void {
  let s: PublicState | null = null
  let court: Court | null = null
  /** Partita che si sta giocando su questo telefono (numero e conteggi). */
  let round = -1
  let local: LocalRound | null = null
  /** Cosa fa ora il campo: allenamento, partita o fermo. */
  let mode: 'practice' | 'round' | 'idle' | '' = ''
  let celebrated = -1

  el.innerHTML = `
    <div class="bk-layout">
      <div id="hud" class="bk-hud"></div>
      <div class="bk-court"></div>
      <div id="below" class="bk-below center"></div>
    </div>
  `
  const hud = el.querySelector<HTMLElement>('#hud')!
  const below = el.querySelector<HTMLElement>('#below')!
  loadCourt().then((m) => {
    court = m.createCourt(el.querySelector<HTMLElement>('.bk-court')!)
    update()
  })

  const me = () => s?.players.find((p) => p.name === client.name)

  const startPractice = () => {
    if (mode === 'practice' || !court) return
    mode = 'practice'
    practice(court, s?.settings.hard)
  }

  const update = () => {
    if (!court) return
    const st = s
    const p = me()
    const playing = !!st && st.phase !== 'setup' && !!p?.playing

    // Allenamento prima della partita (e per chi aspetta la prossima).
    if (!st || !playing) {
      startPractice()
      court.enabled = true
      court.overlay(null)
      hud.innerHTML = '<span class="bk-hud-item">🏋️ Allenamento: i tiri non contano</span>'
      below.innerHTML =
        st && st.phase !== 'setup' && st.phase !== 'ended'
          ? '<p>La partita è già iniziata: giochi dalla prossima.</p>'
          : `<p>Ciao <strong>${escapeHtml(client.name)}</strong>! Aspettiamo che lo schermo grande inizi la partita.</p>`
      if (st?.phase === 'ended') below.innerHTML += `<h2>Classifica</h2>${podiumHtml(st)}`
      return
    }

    // Partita: si parte da quello che sa lo schermo grande (utile se si rientra).
    if (round !== st.round || !local) {
      round = st.round
      mode = 'round'
      const start = st.phase === 'countdown' ? { score: 0, shots: 0 } : { score: p!.score, shots: p!.shots }
      local = playRound(court, st.settings, st.seed, start, (made, r) => {
        client.sendGame({ t: 'shot', n: r.shots, made, round } satisfies ToHost)
        update()
      })
    }

    const total = totalShots(st.settings.kind)
    hud.innerHTML = hudHtml(local.score, st.settings, local.shots, st.settings.kind === 'tempo' ? st.left : null)
    below.innerHTML = ''

    if (st.phase === 'countdown') {
      court.enabled = false
      court.overlay(String(st.left), 'Preparati!')
    } else if (st.phase === 'play') {
      const timeUp = st.settings.kind === 'tempo' && st.left <= 0
      court.enabled = !timeUp && !local.done
      if (timeUp) court.overlay('Tempo scaduto!')
      else if (local.done) court.overlay('Fatto!', `${local.score} canestri su ${total}. Aspettiamo gli altri…`)
      else court.overlay(null)
    } else {
      court.enabled = false
      const won = winners(st)
      court.overlay('Fine!', `${local.score === 1 ? '1 canestro' : `${local.score} canestri`} · la classifica è qui sotto ⬇`)
      below.innerHTML = `
        <p>${won.length ? `${won.length > 1 ? 'Vincono' : 'Vince'} <strong>${won.map(escapeHtml).join(' e ')}</strong>!` : 'Nessun canestro questa volta!'}</p>
        <h2>Classifica</h2>
        ${podiumHtml(st)}
        <p class="muted">Aspettiamo lo schermo grande per la prossima partita.</p>`
      if (celebrated !== st.round && won.includes(client.name)) celebrate('🏆 Hai vinto!', true)
      celebrated = st.round
    }
  }

  return (data) => {
    const msg = data as ToClient
    if (msg.t !== 'state') return
    // Si torna alle impostazioni: la partita finita non conta più.
    if (msg.s.phase === 'setup' && s?.phase !== 'setup') {
      local = null
      round = -1
      mode = ''
    }
    s = msg.s
    update()
  }
}
