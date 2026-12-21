// Basket: la schermata di chi tira (campo, riga in alto, classifica finale sotto il campo).
// La usano il telefono del giocatore e l'host che gioca "Con gli altri" dal suo schermo.

import { celebrate } from '../../celebrate.ts'
import { escapeHtml } from '../../util.ts'
import type { Court } from './court.ts'
import { playRound, practice, type LocalRound } from './play.ts'
import { hudHtml, loadCourt, podiumHtml, totalShots, winners, type PublicState, type ToHost } from './shared.ts'

export interface PlayerOptions {
  /** Manda l'esito di un tiro della partita. */
  send: (msg: ToHost) => void
  /** È l'host: niente "aspettiamo lo schermo grande" e niente festa (la fa già l'host). */
  isHost?: boolean
  /** Pezzi in più sopra e sotto il campo (comandi dell'host), ridisegnati solo quando cambiano. */
  top?: (s: PublicState | null) => string
  bottom?: (s: PublicState | null) => string
  /** Collega i bottoni dei pezzi in più, dopo che sono stati ridisegnati. */
  bind?: (el: HTMLElement) => void
}

/** Disegna la schermata in `el` e restituisce la funzione da chiamare a ogni nuovo stato. */
export function playerView(el: HTMLElement, name: string, opts: PlayerOptions): (s: PublicState | null) => void {
  let s: PublicState | null = null
  let court: Court | null = null
  /** Partita che si sta giocando su questo dispositivo (numero e conteggi). */
  let round = -1
  let local: LocalRound | null = null
  /** Cosa fa ora il campo: allenamento o partita. */
  let mode: 'practice' | 'round' | '' = ''
  let celebrated = -1

  el.innerHTML = `
    <div class="bk-layout">
      <div id="bk-top" class="bk-below"></div>
      <div id="hud" class="bk-hud"></div>
      <div class="bk-court"></div>
      <div id="below" class="bk-below center"></div>
      <div id="bk-bottom" class="bk-below"></div>
    </div>
  `
  const hud = el.querySelector<HTMLElement>('#hud')!
  const below = el.querySelector<HTMLElement>('#below')!
  const top = el.querySelector<HTMLElement>('#bk-top')!
  const bottom = el.querySelector<HTMLElement>('#bk-bottom')!
  loadCourt().then((m) => {
    if (!el.contains(top)) return // la schermata è già stata cambiata
    court = m.createCourt(el.querySelector<HTMLElement>('.bk-court')!)
    update()
  })

  const me = () => s?.players.find((p) => p.name === name)

  const startPractice = () => {
    if (mode === 'practice' || !court) return
    mode = 'practice'
    practice(court, s?.settings.hard)
  }

  /** Ridisegna i pezzi in più solo se sono cambiati (così i bottoni non spariscono sotto il dito). */
  const extras = () => {
    let changed = false
    for (const [box, html] of [
      [top, opts.top?.(s) ?? ''],
      [bottom, opts.bottom?.(s) ?? ''],
    ] as const) {
      if (box.dataset.html === html) continue
      box.dataset.html = html
      box.innerHTML = html
      changed = true
    }
    if (changed) opts.bind?.(el)
  }

  const update = () => {
    extras()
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
          : opts.isHost
            ? ''
            : `<p>Ciao <strong>${escapeHtml(name)}</strong>! Aspettiamo che lo schermo grande inizi la partita.</p>`
      if (st?.phase === 'ended') below.innerHTML += `<h2>Classifica</h2>${podiumHtml(st)}`
      return
    }

    // Partita: si parte da quello che sa l'host (utile se si rientra).
    if (round !== st.round || !local) {
      round = st.round
      mode = 'round'
      const start = st.phase === 'countdown' ? { score: 0, shots: 0 } : { score: p!.score, shots: p!.shots }
      const thisRound = round
      local = playRound(court, st.settings, st.seed, start, (made, r) => {
        opts.send({ t: 'shot', n: r.shots, made, round: thisRound })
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
        ${opts.isHost ? '' : '<p class="muted">Aspettiamo lo schermo grande per la prossima partita.</p>'}`
      if (!opts.isHost && celebrated !== st.round && won.includes(name)) celebrate('🏆 Hai vinto!', true)
      celebrated = st.round
    }
  }

  return (next) => {
    // Si torna alle impostazioni: la partita finita non conta più.
    if (next?.phase === 'setup' && s?.phase !== 'setup') {
      local = null
      round = -1
      mode = ''
    }
    s = next
    update()
  }
}
