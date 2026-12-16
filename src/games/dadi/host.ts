// Dadi, lato host. "Da solo": si lancia solo qui e si vede l'elenco dei lanci.
// "Con gli altri": ognuno lancia dal suo telefono, l'host tiene il giro e i totali
// e mostra a tutti i lanci degli altri.

import type { Host } from '../../net.ts'
import type { DiceTable } from './dice3d.ts'
import {
  controlsHtml,
  loadTable,
  randomDice,
  resultHtml,
  resumeShake,
  roundHtml,
  saveCount,
  savedCount,
  setShake,
  validRoll,
  type PublicState,
  type Roll,
  type ToClient,
  type ToHost,
} from './shared.ts'

export function hostDadi(host: Host, hostName: string, el: HTMLElement): void {
  const saved = host.gameState as { mode?: string; state?: PublicState } | undefined
  const solo = saved?.mode !== 'gruppo'
  const state: PublicState = saved?.state ?? { round: {}, totals: {}, last: null, log: [] }
  let count = savedCount()
  let rolling = false
  let table: DiceTable | null = null
  /** Lancio scritto nel pannello: si aggiorna quando i dadi si fermano, per non rovinare la sorpresa. */
  let shown: Roll | null = state.last

  host.canJoin = () => (solo ? 'Questa partita è da soli: non si può entrare.' : null)
  document.querySelector<HTMLElement>('#show-code')!.hidden = solo

  el.innerHTML = `
    <div class="dd-layout">
      <div class="dd-table"></div>
      <div class="dd-panel"></div>
    </div>
  `
  const panel = el.querySelector<HTMLElement>('.dd-panel')!
  loadTable(el.querySelector<HTMLElement>('.dd-table')!).then((t) => {
    table = t
    t.place(state.last?.values ?? randomDice(count))
  })

  const names = () => [hostName, ...host.playerList.filter((p) => !p.isHost).map((p) => p.name)]
  const sendTo = (name: string) => host.sendGameTo(name, { t: 'state', s: state, names: names() } satisfies ToClient)
  const sync = () => {
    for (const p of host.playerList) if (!p.isHost) sendTo(p.name)
    host.gameState = { mode: solo ? 'solo' : 'gruppo', state }
    host.save()
  }

  /** Registra un lancio e lo manda a tutti. */
  const record = (name: string, values: number[]): Roll => {
    const roll = { name, values, id: (state.last?.id ?? 0) + 1 }
    state.last = roll
    state.round[name] = values
    state.totals[name] = (state.totals[name] ?? 0) + values.reduce((a, b) => a + b, 0)
    if (solo) state.log = [roll, ...state.log].slice(0, 200)
    sync()
    return roll
  }

  const rollMine = () => {
    if (!table || rolling) return
    rolling = true
    draw()
    const r = table.roll(count)
    const roll = record(hostName, r.values)
    r.done.then(() => {
      rolling = false
      shown = roll
      draw()
    })
  }

  host.onGameMessage = (from, data) => {
    const msg = data as ToHost
    if (msg.t !== 'roll' || solo || !validRoll(msg.values)) return
    const roll = record(from, msg.values)
    if (!table) return draw()
    rolling = false // un lancio in arrivo interrompe l'animazione in corso
    table.show(msg.values).then(() => {
      if (state.last?.id !== roll.id) return
      shown = roll
      draw()
    })
  }
  host.onJoin = (name) => sendTo(name)
  host.onPlayers = () => draw()

  const draw = () => {
    panel.innerHTML = `
      ${resultHtml(shown, hostName)}
      ${controlsHtml(count, rolling)}
      ${
        solo
          ? `<h2>Lanci <small class="muted">${state.log.length}</small></h2>
             ${
               state.log.length
                 ? `<ol class="dd-log" reversed>${state.log
                     .filter((r) => !rolling || r.id !== state.last?.id)
                     .map((r) => `<li><strong>${r.values.reduce((a, b) => a + b, 0)}</strong> <small>${r.values.length > 1 ? r.values.join(' + ') : ''}</small></li>`)
                     .join('')}</ol>`
                 : '<p class="muted">Ancora nessun lancio.</p>'
             }
             <button id="reset" class="btn btn-secondary btn-wide" type="button">Azzera</button>`
          : `<h2>Giro</h2>
             ${roundHtml(state, names(), shown?.name)}
             <div class="row center">
               <button id="round" class="btn" type="button">Nuovo giro</button>
               <button id="totals" class="btn btn-secondary" type="button">Azzera totali</button>
             </div>`
      }
    `
    panel.querySelectorAll<HTMLButtonElement>('[data-count]').forEach((b) =>
      b.addEventListener('click', () => {
        if (rolling) return
        count = Number(b.dataset.count)
        saveCount(count)
        table?.place(randomDice(count))
        draw()
      }),
    )
    panel.querySelector('#roll')!.addEventListener('click', rollMine)
    panel.querySelector<HTMLInputElement>('#shake')?.addEventListener('change', async (e) => {
      const on = await setShake((e.target as HTMLInputElement).checked, rollMine)
      ;(e.target as HTMLInputElement).checked = on
    })
    panel.querySelector('#reset')?.addEventListener('click', () => {
      if (!confirm('Cancellare tutti i lanci?')) return
      Object.assign(state, { round: {}, totals: {}, last: null, log: [] })
      shown = null
      sync()
      draw()
    })
    panel.querySelector('#round')?.addEventListener('click', () => {
      state.round = {}
      sync()
      draw()
    })
    panel.querySelector('#totals')?.addEventListener('click', () => {
      if (!confirm('Azzerare i totali di tutti?')) return
      state.totals = {}
      sync()
      draw()
    })
  }

  resumeShake(rollMine)
  sync()
  draw()
}
