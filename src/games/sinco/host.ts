// Sinco, lato host: il tabellone. Tiene lo stato della partita, estrae le carte,
// controlla le vincite e manda lo stato a tutti. Se l'host gioca, mostra anche la sua cartella.

import QRCode from 'qrcode'
import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { bindShare, shareHtml } from '../../share.ts'
import { escapeHtml, joinUrl } from '../../util.ts'
import { speak, stopSpeaking, unlockSpeech } from '../../voice.ts'
import { CARTELLE, CARTELLE_COUNT, PRIZES, SINCO, cardName, hasPrize, type CardId } from './data.ts'
import {
  boardHtml,
  cartellaHtml,
  lastCardHtml,
  colorsHtml,
  prizesHtml,
  setPrizeColors,
  tieOpen,
  type PublicState,
  type Settings,
  type ToClient,
  type ToHost,
} from './shared.ts'

export function hostSinco(host: Host, hostName: string, el: HTMLElement): void {
  const settings: Settings = { hostPlays: true, auto: false, interval: 8, ties: 'all', audio: true, autoWins: false }
  const state: PublicState = { phase: 'setup', drawn: [], wins: [], ties: 'all', assigned: {} }

  // Partita ripresa dopo un refresh: riparto dallo stato salvato, con l'estrazione automatica ferma.
  const saved = host.gameState as { settings: Settings; state: PublicState } | undefined
  if (saved) {
    Object.assign(settings, saved.settings, { auto: false })
    Object.assign(state, saved.state)
  }

  let timer = 0
  let notice = ''
  /** L'estrazione automatica è stata messa in pausa da una vincita. */
  let paused = false

  // Si entra solo fino alla prima carta estratta; chi era già in partita può sempre rientrare.
  const entryOpen = () => state.phase === 'setup' || state.drawn.length === 0
  host.canJoin = () => {
    if (!entryOpen()) return 'La partita è già iniziata: non si può più entrare.'
    if (Object.keys(state.assigned).length >= CARTELLE_COUNT) return 'Le 10 cartelle sono già tutte prese.'
    return null
  }
  let qr = ''
  QRCode.toDataURL(joinUrl(host.code), { margin: 1, width: 480 }).then((url) => {
    qr = url
    draw()
  })

  // --- Cartelle -------------------------------------------------------------

  /** Chi gioca: i giocatori collegati e, se gioca, l'host. */
  const playing = () => [...(settings.hostPlays ? [hostName] : []), ...host.playerList.filter((p) => !p.isHost).map((p) => p.name)]

  const freeCartella = (): number | undefined => {
    const taken = new Set(Object.values(state.assigned))
    const free = Array.from({ length: CARTELLE_COUNT }, (_, i) => i + 1).filter((n) => !taken.has(n))
    return free[Math.floor(Math.random() * free.length)]
  }

  /** Dà una cartella libera a chi non ce l'ha (e la toglie all'host se non gioca). */
  const assignAll = () => {
    if (!settings.hostPlays) delete state.assigned[hostName]
    if (!entryOpen()) return
    for (const name of playing()) {
      if (state.assigned[name]) continue
      const n = freeCartella()
      if (n) state.assigned[name] = n
    }
  }

  const cartellaOf = (name: string) => (state.assigned[name] ? CARTELLE[state.assigned[name] - 1] : undefined)

  // --- Invio dello stato ----------------------------------------------------

  const sendTo = (name: string) => host.sendGameTo(name, { t: 'state', s: state } satisfies ToClient)
  const sync = () => {
    state.ties = settings.ties
    assignAll()
    for (const p of host.playerList) if (!p.isHost) sendTo(p.name)
    host.gameState = { settings, state }
    host.save()
    draw()
  }

  // --- Azioni ---------------------------------------------------------------

  const start = () => {
    Object.assign(state, { phase: 'playing', drawn: [], wins: [] })
    notice = ''
    paused = false
    sync()
  }

  const extract = () => {
    if (state.phase !== 'playing') return
    const left = Array.from({ length: 40 }, (_, i) => i).filter((c) => !state.drawn.includes(c))
    const c = left[Math.floor(Math.random() * left.length)]
    state.drawn.push(c)
    notice = ''
    paused = false
    say(cardName(c), true)
    if (state.drawn.length === 40) {
      state.phase = 'ended'
      setAuto(false)
    }
    sync()
    checkAutoWins()
    scheduleAuto()
  }

  const setAuto = (on: boolean) => {
    settings.auto = on
    scheduleAuto()
  }
  const scheduleAuto = () => {
    clearTimeout(timer)
    if (settings.auto && state.phase === 'playing') timer = window.setTimeout(extract, settings.interval * 1000)
  }

  const winOf = (prize: number) => state.wins.find((w) => w.prize === prize)

  /**
   * Controlla una vincita dichiarata: assegna tutte le vincite ancora libere che il giocatore ha
   * (e i pari merito sulla stessa carta). Restituisce un messaggio di errore, o null se ha vinto qualcosa.
   */
  const claim = (name: string, marks: CardId[]): string | null => {
    const mine = cartellaOf(name)
    if (!mine) return 'Non hai una cartella.'
    const out = new Set(state.drawn)
    const valid = new Set(marks.filter((c) => out.has(c)))
    const gained: number[] = []
    let takenBy = ''
    PRIZES.forEach((_, prize) => {
      if (!hasPrize(mine, prize, valid)) return
      const win = winOf(prize)
      if (!win) {
        if (state.phase !== 'playing') return
        state.wins.push({ prize, names: [name], draw: state.drawn.length })
        gained.push(prize)
      } else if (win.draw === state.drawn.length && !win.names.includes(name)) {
        // Pari merito: stessa carta, nessuna carta estratta nel frattempo.
        if (settings.ties === 'all') {
          win.names.push(name)
          gained.push(prize)
        } else takenBy = `${PRIZES[prize]} è già stato vinto da ${win.names[0]}.`
      }
    })
    if (gained.length === 0) return takenBy || 'Non hai ancora nessuna vincita libera: controlla le carte segnate.'
    afterWin(gained, name)
    return null
  }

  /** "Vincite automatiche": dopo ogni estrazione controlla le cartelle di tutti. */
  const checkAutoWins = () => {
    if (!settings.autoWins || state.phase !== 'playing') return
    const out = new Set(state.drawn)
    const gained: number[] = []
    const names = new Set<string>()
    PRIZES.forEach((_, prize) => {
      if (winOf(prize)) return
      const winners = Object.keys(state.assigned).filter((name) => hasPrize(cartellaOf(name)!, prize, out))
      if (winners.length === 0) return
      // Con "Solo il primo" e più vincitori sulla stessa carta, ne estraggo uno a caso.
      const chosen = settings.ties === 'all' ? winners : [winners[Math.floor(Math.random() * winners.length)]]
      state.wins.push({ prize, names: chosen, draw: state.drawn.length })
      gained.push(prize)
      chosen.forEach((n) => names.add(n))
    })
    if (gained.length) afterWin(gained, [...names].join(', '))
  }

  /** Dopo una vincita: il sinco chiude la partita, l'estrazione automatica va in pausa, festa. */
  const afterWin = (prizes: number[], who: string) => {
    if (winOf(SINCO)) state.phase = 'ended'
    if (settings.auto) {
      setAuto(false)
      paused = state.phase === 'playing'
    }
    const what = prizes.map((p) => PRIZES[p]).join(' e ')
    say(`${what} per ${who}!`, false)
    notice = `🎉 ${what} per ${escapeHtml(who)}!${paused ? ' Estrazione automatica in pausa: riattivala quando volete.' : ''}`
    sync()
    celebrate(`🎉 ${what} per ${escapeHtml(who)}!`, prizes.includes(SINCO))
  }

  // --- Messaggi dai giocatori ----------------------------------------------

  host.onGameMessage = (from, data) => {
    const msg = data as ToHost
    if (msg.t === 'change' && state.phase === 'setup') {
      const old = state.assigned[from]
      const n = freeCartella()
      if (n) state.assigned[from] = n
      else if (old) return
      sync()
    } else if (msg.t === 'claim' && Array.isArray(msg.marks)) {
      const error = claim(from, msg.marks.map(Number))
      if (error) host.sendGameTo(from, { t: 'claim-ko', msg: error } satisfies ToClient)
    }
  }
  host.onJoin = () => sync()
  host.onPlayers = () => draw()

  // --- Disegno --------------------------------------------------------------

  const draw = () => {
    if (state.phase === 'setup') drawSetup()
    else drawGame()
    document.querySelector<HTMLElement>('#show-code')!.hidden = !entryOpen()
    if (!entryOpen()) document.querySelector('.share-pop')?.remove()
    bindShare(el)
  }

  /** Codice e QR per entrare, finché si può. */
  const joinHtml = () =>
    entryOpen()
      ? `<div class="tb-entry">
          ${qr ? `<img class="tb-entry-qr" src="${qr}" alt="QR code per entrare nella partita">` : ''}
          <div>
            <p>Codice per entrare</p>
            <div class="code">${host.code}</div>
            <p class="muted">fino alla prima carta estratta</p>
          </div>
        </div>`
      : ''

  const playersHtml = () => {
    const rows = playing().map((name) => {
      const p = host.playerList.find((x) => x.name === name)
      const n = state.assigned[name]
      return `<li class="${p && !p.isHost && !p.connected ? 'offline' : ''}"><span>${escapeHtml(name)}</span><small>${n ? `cartella ${n}` : 'nessuna cartella libera'}</small></li>`
    })
    return rows.length ? `<ul class="players">${rows.join('')}</ul>` : ''
  }

  const drawSetup = () => {
    const others = host.playerList.filter((p) => !p.isHost).length
    el.innerHTML = `
      <div class="narrow">
        ${joinHtml()}
        ${shareHtml(host.code) /* in partita il link è nel menu "Codice" in alto */}
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <label class="check"><input id="hostPlays" type="checkbox" ${settings.hostPlays ? 'checked' : ''}> Gioco anch'io con una cartella su questo schermo</label>
          <label>Più vincitori sulla stessa carta
            <select id="ties" class="input">
              <option value="all" ${settings.ties === 'all' ? 'selected' : ''}>Vincono tutti</option>
              <option value="first" ${settings.ties === 'first' ? 'selected' : ''}>Vince solo il primo</option>
            </select>
          </label>
          <label class="check"><input id="audio" type="checkbox" ${settings.audio ? 'checked' : ''}> Voce che chiama le carte</label>
          <label class="check"><input id="autoWins" type="checkbox" ${settings.autoWins ? 'checked' : ''}> Vincite automatiche (il tabellone controlla da solo le cartelle)</label>
        </div>
        <h2>Giocatori</h2>
        ${playersHtml()}
        ${others ? '' : '<p class="muted">Nessun altro giocatore: fai entrare qualcuno con il codice.</p>'}
        <p class="muted">Ognuno riceve una cartella a caso tra le 10 (massimo 10 giocatori).</p>
        <button id="go" class="btn btn-wide" type="button">Inizia a estrarre</button>
      </div>
    `
    el.querySelector<HTMLSelectElement>('#ties')!.onchange = (e) => {
      settings.ties = (e.target as HTMLSelectElement).value as Settings['ties']
      sync()
    }
    for (const key of ['hostPlays', 'audio', 'autoWins'] as const) {
      el.querySelector<HTMLInputElement>(`#${key}`)!.onchange = (e) => {
        settings[key] = (e.target as HTMLInputElement).checked
        sync()
      }
    }
    el.querySelector('#go')!.addEventListener('click', () => {
      unlockSpeech()
      start()
    })
  }

  const drawGame = () => {
    const isPlaying = state.phase === 'playing'
    const mine = settings.hostPlays ? state.assigned[hostName] : undefined
    const canClaim = !!mine && (isPlaying || tieOpen(state))
    el.innerHTML = `
      <div class="tb-layout sc-layout">
        <section class="tb-side">
         <div class="tb-group">
          ${lastCardHtml(state)}
          ${
            isPlaying
              ? `<div class="tb-controls">
                  <button id="extract" class="btn btn-wide" type="button">Estrai</button>
                  <label class="check"><input id="auto" type="checkbox" ${settings.auto ? 'checked' : ''}> Automatica ogni</label>
                  <select id="interval" class="input input-inline">
                    ${[5, 8, 12].map((s) => `<option value="${s}" ${settings.interval === s ? 'selected' : ''}>${s} s</option>`).join('')}
                  </select>
                  <label class="check"><input id="audio" type="checkbox" ${settings.audio ? 'checked' : ''}> Voce</label>
                  <label class="check"><input id="autoWins" type="checkbox" ${settings.autoWins ? 'checked' : ''}> Vincite automatiche</label>
                </div>`
              : ''
          }
         </div>
         <div class="tb-group">
          ${joinHtml()}
          ${notice ? `<p class="warning">${notice}</p>` : ''}
          ${prizesHtml(state)}
          ${
            canClaim
              ? `<button id="claim" class="btn btn-secondary btn-wide" type="button">Ho vinto!</button>
                 <p id="claim-msg" class="muted center"></p>`
              : ''
          }
          ${
            !isPlaying
              ? `<div class="tb-end">
                  <h2>Partita finita!</h2>
                  <div class="row center">
                    <button id="again" class="btn" type="button">Rigioca</button>
                    <button id="config" class="btn btn-secondary" type="button">Cambia configurazione</button>
                  </div>
                </div>`
              : ''
          }
         </div>
        </section>
        <section class="sc-main ${mine ? 'with-cartella' : ''}">
          ${boardHtml(state.drawn)}
          ${mine ? `<div>${cartellaHtml(mine, new Set(state.drawn), false)}${colorsHtml()}</div>` : ''}
        </section>
      </div>
    `
    el.querySelector('#extract')?.addEventListener('click', () => {
      unlockSpeech()
      extract()
    })
    el.querySelector<HTMLInputElement>('#auto')?.addEventListener('change', (e) => {
      unlockSpeech()
      notice = ''
      paused = false
      setAuto((e.target as HTMLInputElement).checked)
      draw()
    })
    el.querySelector<HTMLSelectElement>('#interval')?.addEventListener('change', (e) => {
      settings.interval = Number((e.target as HTMLSelectElement).value) as Settings['interval']
      host.save()
      scheduleAuto()
    })
    el.querySelector<HTMLInputElement>('#audio')?.addEventListener('change', (e) => {
      settings.audio = (e.target as HTMLInputElement).checked
      host.save()
      if (!settings.audio) stopSpeaking()
    })
    el.querySelector<HTMLInputElement>('#autoWins')?.addEventListener('change', (e) => {
      settings.autoWins = (e.target as HTMLInputElement).checked
      host.save()
      // Appena attivate controllo subito: magari qualcuno ha già vinto.
      checkAutoWins()
    })
    el.querySelector('#claim')?.addEventListener('click', () => {
      // La cartella dell'host si segna da sola: vale tutto quello che è uscito.
      const error = claim(hostName, state.drawn)
      if (error) el.querySelector('#claim-msg')!.textContent = error
    })
    el.querySelector<HTMLInputElement>('#colors')?.addEventListener('change', (e) => {
      setPrizeColors((e.target as HTMLInputElement).checked)
      draw()
    })
    el.querySelector('#again')?.addEventListener('click', () => start())
    el.querySelector('#config')?.addEventListener('click', () => {
      state.phase = 'setup'
      sync()
    })
  }

  const say = (text: string, interrupt: boolean) => {
    if (settings.audio) speak(text, interrupt)
  }

  sync()
}
