// Tombola, lato host: il tabellone. Tiene lo stato della partita, estrae i numeri,
// controlla le vincite e manda lo stato a tutti i giocatori.

import QRCode from 'qrcode'
import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { bindShare, shareHtml } from '../../share.ts'
import { escapeHtml, joinUrl } from '../../util.ts'
import { speak, stopSpeaking, unlockSpeech } from '../../voice.ts'
import { DEFAULT_SEED, PRIZES, TOMBOLA, frase, generateDeck, hasPrize, randomSeed, tabelloneCards, type Card } from './data.ts'
import {
  assignedHtml,
  lastNumberHtml,
  prizeHtml,
  tabelloneHtml,
  tieOpen,
  type PublicState,
  type Settings,
  type ToClient,
  type ToHost,
} from './shared.ts'

/** `hostName`: nome di chi fa il tabellone (gioca con le 6 cartelle del tabellone). */
export function hostTombola(host: Host, hostName: string, el: HTMLElement): void {
  const settings: Settings = { auto: false, interval: 5, ties: 'all', tombolino: false, family: false, audio: true, phrases: true, autoWins: false }
  const state: PublicState = { phase: 'setup', drawn: [], phrase: '', prize: 0, wins: [], ties: 'all', assigned: {} }
  const tabellone = tabelloneCards()

  // Partita ripresa dopo un refresh: riparto dallo stato salvato, con l'estrazione automatica ferma.
  const saved = host.gameState as { settings: Settings; state: PublicState } | undefined
  if (saved) {
    Object.assign(settings, saved.settings, { auto: false })
    Object.assign(state, saved.state)
  }

  // Mazzo di 90 cartelle numerate. "Genera nuove cartelle" cambia il seme, che resta
  // salvato su questo dispositivo per le partite successive.
  const SEED_KEY = 'bisboccia-tombola-seme'
  let deck = generateDeck(localStorage.getItem(SEED_KEY) ?? DEFAULT_SEED)

  /** Cartelle di un giocatore (o del tabellone), oppure undefined se non le ha ancora. */
  const cardsOf = (name: string): Card[] | undefined =>
    name === hostName ? tabellone : state.assigned[name]?.map((n) => deck[n - 1])
  let timer = 0
  let notice = ''
  /** L'estrazione automatica è stata messa in pausa da una vincita. */
  let paused = false

  const lastPrize = () => (settings.tombolino ? TOMBOLA + 1 : TOMBOLA)

  // Si entra solo fino al primo numero estratto; chi era già in partita può sempre rientrare.
  const entryOpen = () => state.phase === 'setup' || state.drawn.length === 0
  host.canJoin = () => (entryOpen() ? null : 'La partita è già iniziata: non si può più entrare.')
  let qr = ''
  QRCode.toDataURL(joinUrl(host.code), { margin: 1, width: 480 }).then((url) => {
    qr = url
    draw()
  })

  // --- Invio dello stato ----------------------------------------------------

  const sendTo = (name: string) => {
    const mine = state.phase === 'setup' ? undefined : state.assigned[name]
    const cards = mine?.map((n) => ({ n, card: deck[n - 1] })) ?? null
    host.sendGameTo(name, { t: 'state', s: state, cards } satisfies ToClient)
  }
  const sync = () => {
    state.ties = settings.ties
    for (const p of host.playerList) if (!p.isHost) sendTo(p.name)
    host.gameState = { settings, state }
    host.save()
    draw()
  }

  // --- Azioni ---------------------------------------------------------------

  const start = () => {
    Object.assign(state, { phase: 'playing', drawn: [], phrase: '', prize: 0, wins: [] })
    notice = ''
    paused = false
    sync()
  }

  const extract = () => {
    if (state.phase !== 'playing') return
    const left = Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !state.drawn.includes(n))
    const n = left[Math.floor(Math.random() * left.length)]
    state.drawn.push(n)
    state.phrase = frase(n, settings.family)
    notice = ''
    paused = false
    say(settings.phrases ? `${n}. ${state.phrase}` : String(n), true)
    if (state.drawn.length === 90) {
      state.phase = 'ended'
      setAuto(false)
    }
    sync()
    checkAutoWins()
    scheduleAuto()
  }

  const setAuto = (on: boolean) => {
    settings.auto = on
    clearTimeout(timer)
    scheduleAuto()
  }
  const scheduleAuto = () => {
    clearTimeout(timer)
    if (settings.auto && state.phase === 'playing') timer = window.setTimeout(extract, settings.interval * 1000)
  }

  /**
   * Testo del bottone del tabellone. Se il tabellone ha fatto a pari merito la vincita
   * appena assegnata a un altro, propone quella (è ciò che `claim` registrerebbe),
   * non la successiva ancora in palio.
   */
  const claimLabel = (): string => {
    const last = state.wins[state.wins.length - 1]
    const out = new Set(state.drawn)
    const wonTombola = state.wins.some((w) => w.prize === TOMBOLA && w.names.includes(hostName))
    const tie =
      tieOpen(state) &&
      !!last &&
      !last.names.includes(hostName) &&
      (last.prize !== TOMBOLA + 1 || !wonTombola) &&
      tabellone.some((card) => hasPrize(card, last.prize, out))
    if ((tie || state.prize < 0) && last) return `Dichiara ${PRIZES[last.prize].toLowerCase()} (pari merito) sul tabellone`
    return `Dichiara ${PRIZES[state.prize].toLowerCase()} sul tabellone`
  }

  /** Controlla una vincita dichiarata. Restituisce un messaggio di errore, o null se è valida. */
  const claim = (name: string, marks: number[]): string | null => {
    const mine = cardsOf(name)
    if (!mine) return 'Non hai ancora le cartelle.'
    const out = new Set(state.drawn)
    const valid = new Set(marks.filter((n) => out.has(n)))
    const wonTombola = state.wins.some((w) => w.prize === TOMBOLA && w.names.includes(name))
    const has = (prize: number) =>
      (prize !== TOMBOLA + 1 || !wonTombola) && mine.some((card) => hasPrize(card, prize, valid))

    // Pari merito: stessa vincita appena assegnata, nessun numero estratto nel frattempo.
    const last = state.wins[state.wins.length - 1]
    if (tieOpen(state) && last && !last.names.includes(name) && has(last.prize)) {
      last.names.push(name)
      announce(last.prize, name)
      return null
    }

    if (state.phase !== 'playing' || state.prize < 0) return 'Non ci sono più vincite da dichiarare.'
    const prize = state.prize
    if (!has(prize)) {
      if (last && last.draw === state.drawn.length && settings.ties === 'first' && has(last.prize)) {
        return `${PRIZES[last.prize]} è già stato vinto da ${last.names[0]}.`
      }
      return prize === TOMBOLA + 1 && wonTombola
        ? 'Hai già fatto tombola: il tombolino è per gli altri.'
        : `Non hai ancora fatto ${PRIZES[prize].toLowerCase()}.`
    }

    award(prize, [name])
    return null
  }

  /** Assegna la vincita in palio e passa alla successiva. */
  const award = (prize: number, names: string[]) => {
    state.wins.push({ prize, names, draw: state.drawn.length })
    state.prize = prize + 1 > lastPrize() ? -1 : prize + 1
    if (state.prize < 0) state.phase = 'ended'
    if (settings.auto) {
      setAuto(false)
      paused = true
    }
    announce(prize, names.join(', '))
  }

  /** "Vincite automatiche": dopo ogni estrazione controlla le cartelle di tutti. */
  const checkAutoWins = () => {
    if (!settings.autoWins || state.phase !== 'playing' || state.prize < 0) return
    const prize = state.prize
    const out = new Set(state.drawn)
    const tombolaWinners = state.wins.find((w) => w.prize === TOMBOLA)?.names ?? []
    const winners = [hostName, ...Object.keys(state.assigned)]
      .filter((name) => prize !== TOMBOLA + 1 || !tombolaWinners.includes(name))
      .filter((name) => cardsOf(name)?.some((card) => hasPrize(card, prize, out)))
    if (winners.length === 0) return
    // Con "Solo il primo" e più vincitori sullo stesso numero, ne estraggo uno a caso.
    award(prize, settings.ties === 'all' ? winners : [winners[Math.floor(Math.random() * winners.length)]])
  }

  const announce = (prize: number, name: string) => {
    say(`${PRIZES[prize]} per ${name}!`, false)
    notice = `🎉 ${PRIZES[prize]} per ${name}!${paused ? ' Estrazione automatica in pausa: riattivala quando volete.' : ''}`
    sync()
    celebrate(`🎉 ${PRIZES[prize]} per ${escapeHtml(name)}!`, prize >= TOMBOLA)
  }

  /**
   * Assegna le cartelle a un giocatore. Le cartelle già prese da altri non si possono avere.
   * Senza `wanted` tiene quelle che ha già e completa a caso fino a `count`.
   */
  const assign = (name: string, count: number, wanted: number[]) => {
    const takenByOthers = new Set(
      Object.entries(state.assigned)
        .filter(([other]) => other !== name)
        .flatMap(([, list]) => list),
    )
    const free = (n: number) => Number.isInteger(n) && n >= 1 && n <= 90 && !takenByOthers.has(n)
    let list = [...new Set(wanted)].filter(free).slice(0, 6)
    if (list.length === 0) {
      const n = Math.max(1, Math.min(6, Math.round(count) || 1))
      list = (state.assigned[name] ?? []).filter(free).slice(0, n)
      const others = Array.from({ length: 90 }, (_, i) => i + 1).filter((x) => free(x) && !list.includes(x))
      while (list.length < n && others.length) list.push(others.splice(Math.floor(Math.random() * others.length), 1)[0])
    }
    state.assigned[name] = list.sort((a, b) => a - b)
  }

  // --- Messaggi dai giocatori ----------------------------------------------

  host.onGameMessage = (from, data) => {
    const msg = data as ToHost
    if (msg.t === 'pick') {
      // Durante la partita si possono solo prendere le cartelle (chi entra tardi), non cambiarle.
      if (state.phase !== 'setup' && state.assigned[from]?.length) return
      assign(from, Number(msg.count), Array.isArray(msg.numbers) ? msg.numbers.map(Number) : [])
      sync()
    } else if (msg.t === 'claim' && Array.isArray(msg.marks)) {
      const error = claim(from, msg.marks.map(Number))
      if (error) host.sendGameTo(from, { t: 'claim-ko', msg: error } satisfies ToClient)
    }
  }
  host.onJoin = (name) => sendTo(name)
  host.onPlayers = () => draw()

  // --- Disegno --------------------------------------------------------------

  const draw = () => {
    if (state.phase === 'setup') drawSetup()
    else drawGame()
    document.querySelector<HTMLElement>('#show-code')!.hidden = !entryOpen()
    if (!entryOpen()) document.querySelector('.share-pop')?.remove()
    bindShare(el)
    // La tendina con codice e QR resta come l'ha lasciata l'host anche quando la pagina si ridisegna.
    el.querySelector<HTMLDetailsElement>('.tb-entry-box')?.addEventListener('toggle', (e) => {
      entryShown = (e.target as HTMLDetailsElement).open
    })
  }

  /** La tendina con codice e QR è chiusa all'inizio. */
  let entryShown = false

  /** Finché si può entrare: bottone "Condividi link" e, sotto, la tendina con codice e QR. */
  const joinHtml = () =>
    entryOpen()
      ? `<div class="tb-join-box">
          ${shareHtml(host.code) /* dopo il primo numero il link non serve più */}
          <details class="tb-entry-box" ${entryShown ? 'open' : ''}>
            <summary>🔢 Codice e QR</summary>
            <div class="tb-entry">
              ${qr ? `<img class="tb-entry-qr" src="${qr}" alt="QR code per entrare nella partita">` : ''}
              <div>
                <div class="code">${host.code}</div>
                <p class="muted">fino al primo numero estratto</p>
              </div>
            </div>
          </details>
        </div>`
      : ''

  const drawSetup = () => {
    const players = host.playerList.filter((p) => !p.isHost)
    el.innerHTML = `
      <div class="narrow">
        ${joinHtml()}
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <label>Più vincitori sullo stesso numero
            <select id="ties" class="input">
              <option value="all" ${settings.ties === 'all' ? 'selected' : ''}>Vincono tutti</option>
              <option value="first" ${settings.ties === 'first' ? 'selected' : ''}>Vince solo il primo</option>
            </select>
          </label>
          <label class="check"><input id="tombolino" type="checkbox" ${settings.tombolino ? 'checked' : ''}> Tombolino (seconda tombola)</label>
          <label class="check"><input id="family" type="checkbox" ${settings.family ? 'checked' : ''}> Frasi per famiglie</label>
          <label class="check"><input id="audio" type="checkbox" ${settings.audio ? 'checked' : ''}> Voce che chiama i numeri</label>
          <label class="check"><input id="phrases" type="checkbox" ${settings.phrases ? 'checked' : ''}> La voce dice anche le frasi</label>
          <label class="check"><input id="autoWins" type="checkbox" ${settings.autoWins ? 'checked' : ''}> Vincite automatiche (il tabellone controlla da solo le cartelle)</label>
        </div>
        <h2>Giocatori</h2>
        ${
          players.length
            ? `<ul class="players"><li><span>${escapeHtml(hostName)}</span><small>tabellone</small></li>${players
                .map(
                  (p) => `<li class="${p.connected ? '' : 'offline'}"><span>${escapeHtml(p.name)}</span>
                    <small>${state.assigned[p.name]?.length ? `cartell${state.assigned[p.name].length === 1 ? 'a' : 'e'} ${state.assigned[p.name].join(', ')}` : 'sta scegliendo…'}</small></li>`,
                )
                .join('')}</ul>`
            : `<ul class="players"><li><span>${escapeHtml(hostName)}</span><small>tabellone</small></li></ul>
               <p class="muted">Nessun altro giocatore: fai entrare qualcuno con il codice.</p>`
        }
        <button id="go" class="btn btn-wide" type="button">Inizia a estrarre</button>
        <p class="center"><button id="regen" class="link" type="button">Genera nuove cartelle</button></p>
      </div>
    `
    el.querySelector<HTMLSelectElement>('#ties')!.onchange = (e) => {
      settings.ties = (e.target as HTMLSelectElement).value as Settings['ties']
      sync()
    }
    for (const key of ['tombolino', 'family', 'audio', 'phrases', 'autoWins'] as const) {
      el.querySelector<HTMLInputElement>(`#${key}`)!.onchange = (e) => {
        settings[key] = (e.target as HTMLInputElement).checked
        sync()
      }
    }
    el.querySelector('#go')!.addEventListener('click', () => {
      unlockSpeech()
      start()
    })
    el.querySelector('#regen')!.addEventListener('click', () => {
      if (!confirm('Generare 90 cartelle nuove? Le cartelle con lo stesso numero avranno numeri diversi da prima.')) return
      const seed = randomSeed()
      localStorage.setItem(SEED_KEY, seed)
      deck = generateDeck(seed)
      sync()
    })
  }

  const drawGame = () => {
    const playing = state.phase === 'playing'
    el.innerHTML = `
      <div class="tb-layout">
        <section class="tb-side">
         <div class="tb-group">
          ${lastNumberHtml(state)}
          ${
            playing
              ? `<div class="tb-controls">
                  <button id="extract" class="btn btn-wide" type="button">Estrai</button>
                  <label class="check"><input id="auto" type="checkbox" ${settings.auto ? 'checked' : ''}> Automatica ogni</label>
                  <select id="interval" class="input input-inline">
                    ${[5, 8, 12].map((s) => `<option value="${s}" ${settings.interval === s ? 'selected' : ''}>${s} s</option>`).join('')}
                  </select>
                  <label class="check"><input id="audio" type="checkbox" ${settings.audio ? 'checked' : ''}> Voce</label>
                  <label class="check"><input id="phrases" type="checkbox" ${settings.phrases ? 'checked' : ''}> Dice le frasi</label>
                  <label class="check"><input id="autoWins" type="checkbox" ${settings.autoWins ? 'checked' : ''}> Vincite automatiche</label>
                </div>`
              : ''
          }
         </div>
         <div class="tb-group">
          ${joinHtml()}
          ${notice ? `<p class="warning">${notice}</p>` : ''}
          ${prizeHtml(state)}
          ${assignedHtml(state)}
          ${
            playing || tieOpen(state)
              ? `<button id="claim" class="btn btn-secondary btn-wide" type="button">${claimLabel()}</button>
                 <p id="claim-msg" class="muted center"></p>`
              : ''
          }
          ${
            !playing
              ? `<div class="tb-end">
                  <h2>Partita finita!</h2>
                  <div class="row center">
                    <button id="again" class="btn" type="button">Rigioca uguale</button>
                    <button id="config" class="btn btn-secondary" type="button">Cambia configurazione</button>
                  </div>
                </div>`
              : ''
          }
         </div>
        </section>
        <section>${tabelloneHtml(state.drawn)}</section>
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
    el.querySelector<HTMLInputElement>('#phrases')?.addEventListener('change', (e) => {
      settings.phrases = (e.target as HTMLInputElement).checked
      host.save()
    })
    el.querySelector('#claim')?.addEventListener('click', () => {
      const error = claim(hostName, state.drawn)
      if (error) el.querySelector('#claim-msg')!.textContent = error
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
