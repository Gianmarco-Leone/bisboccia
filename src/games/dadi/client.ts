// Dadi, lato giocatore: lancia dal proprio telefono e vede i lanci degli altri.

import type { Client } from '../../net.ts'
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
  type PublicState,
  type Roll,
  type ToClient,
  type ToHost,
} from './shared.ts'

export function clientDadi(client: Client, el: HTMLElement): (data: unknown) => void {
  let state: PublicState | null = null
  let names: string[] = []
  let count = savedCount()
  let rolling = false
  let table: DiceTable | null = null
  /** Lancio scritto nel pannello: si aggiorna quando i dadi si fermano. */
  let shown: Roll | null = null
  let lastId = -1

  el.innerHTML = `
    <div class="dd-layout">
      <div class="dd-table"></div>
      <div class="dd-panel"></div>
    </div>
  `
  const panel = el.querySelector<HTMLElement>('.dd-panel')!
  loadTable(el.querySelector<HTMLElement>('.dd-table')!).then((t) => {
    table = t
    t.place(shown?.values ?? randomDice(count))
  })

  const rollMine = () => {
    if (!table || rolling) return
    rolling = true
    draw()
    const r = table.roll(count)
    client.sendGame({ t: 'roll', values: r.values } satisfies ToHost)
    r.done.then(() => {
      rolling = false
      shown = { name: client.name, values: r.values, id: lastId }
      draw()
    })
  }

  const draw = () => {
    panel.innerHTML = `
      ${resultHtml(shown, client.name)}
      ${controlsHtml(count, rolling)}
      ${state ? `<h2>Giro</h2>${roundHtml(state, names, shown?.name)}` : ''}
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
  }

  resumeShake(rollMine)
  draw()

  return (data) => {
    const msg = data as ToClient
    if (msg.t !== 'state') return
    const first = state === null
    state = msg.s
    names = msg.names
    const last = msg.s.last
    if (!last || last.id === lastId) {
      if (!last) shown = null
      lastId = last?.id ?? -1
      if (!rolling) draw()
      return
    }
    lastId = last.id
    if (first || last.name === client.name || !table) {
      // Al rientro mostro i dadi fermi; il mio lancio l'ho già visto rotolare.
      if (first) {
        shown = last
        table?.place(last.values)
      }
      if (!rolling) draw()
      return
    }
    // Lancio di un altro: lo faccio rotolare anche qui, poi aggiorno le scritte.
    rolling = false
    table.show(last.values).then(() => {
      if (lastId !== last.id) return
      shown = last
      draw()
    })
  }
}
