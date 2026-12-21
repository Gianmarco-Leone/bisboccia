// Quiz a squadre, lato host: lo schermo grande. Sceglie le domande, tiene il tempo,
// calcola i punti (singoli e squadre) e mostra domanda, risposte e classifica.

import { celebrate } from '../../celebrate.ts'
import type { Host } from '../../net.ts'
import { escapeHtml } from '../../util.ts'
import { CATEGORIES, type Question } from './questions.ts'
import {
  TEAMS,
  answersHtml,
  scoresHtml,
  shuffle,
  teamLabel,
  winners,
  type Mode,
  type Phase,
  type PublicState,
  type Settings,
  type ToClient,
  type ToHost,
} from './shared.ts'

/** Secondi in cui si vede la risposta giusta prima della domanda successiva. */
const REVEAL_SECONDS = 8

/** Stato salvato per riprendere la partita dopo un refresh. */
interface Saved {
  mode: Mode
  settings: Settings
  phase: Phase
  teams: Record<string, number>
  scores: Record<string, number>
  /** Domande della partita ("categoria:numero") e quella a cui si è arrivati. */
  picked: string[]
  qIdx: number
  /** Domande già uscite (anche nelle partite precedenti), per non ripeterle. */
  used: string[]
}

const findQuestion = (id: string): { q: Question; cat: string } => {
  const [catId, n] = id.split(':')
  const cat = CATEGORIES.find((c) => c.id === catId) ?? CATEGORIES[0]
  return { q: cat.questions[Number(n)] ?? cat.questions[0], cat: `${cat.emoji} ${cat.name}` }
}

export function hostQuiz(host: Host, el: HTMLElement): void {
  const saved = host.gameState as (Partial<Saved> & { mode?: string }) | undefined
  const mode: Mode = saved?.mode === 'squadre' ? 'squadre' : 'singoli'
  const settings: Settings = { categories: CATEGORIES.map((c) => c.id), count: 15, seconds: 20, teams: 2 }
  let phase: Phase = 'setup'
  let teams: Record<string, number> = {}
  let scores: Record<string, number> = {}
  let picked: string[] = []
  let qIdx = 0
  let used = new Set<string>()
  // Domanda in corso
  let order: number[] = [0, 1, 2, 3] // order[posizione] = risposta (0 = la giusta)
  let startedAt = 0
  let left = 0
  let next = -1
  const answers = new Map<string, { i: number; points: number }>()
  let gained: Record<string, number> = {}

  // Partita ripresa dopo un refresh: si riparte in pausa, la domanda interrotta si rifà.
  if (saved?.phase) {
    Object.assign(settings, saved.settings)
    teams = saved.teams ?? {}
    scores = saved.scores ?? {}
    picked = saved.picked ?? []
    qIdx = saved.qIdx ?? 0
    used = new Set(saved.used ?? [])
    if (saved.phase === 'setup' || saved.phase === 'ended') phase = saved.phase
    else {
      if (saved.phase === 'reveal') qIdx++ // i punti di quella domanda sono già contati
      phase = 'paused'
    }
  }

  const connected = (name: string) => host.playerList.some((p) => p.name === name && p.connected)

  // --- Squadre -------------------------------------------------------------

  const teamSize = (t: number) => host.playerList.filter((p) => teams[p.name] === t).length

  /** Mette un giocatore nella squadra più piccola, se non ne ha già una. */
  const ensureTeam = (name: string) => {
    if (mode !== 'squadre') return
    const t = teams[name]
    if (t !== undefined && t < settings.teams) return
    let best = 0
    for (let i = 1; i < settings.teams; i++) if (teamSize(i) < teamSize(best)) best = i
    teams[name] = best
  }

  const shuffleTeams = () => {
    teams = {}
    shuffle(host.playerList.map((p) => p.name)).forEach((name, i) => (teams[name] = i % settings.teams))
  }

  // --- Stato ---------------------------------------------------------------

  const current = () => (qIdx < picked.length ? findQuestion(picked[qIdx]) : null)

  const publicState = (): PublicState => {
    const showQ = phase === 'question' || phase === 'reveal'
    const cur = showQ ? current() : null
    const reveal = phase === 'reveal'
    const names = new Set([...Object.keys(scores), ...host.playerList.map((p) => p.name)])
    const players = [...names]
      .map((name) => ({
        name,
        score: scores[name] ?? 0,
        connected: connected(name),
        team: mode === 'squadre' ? (teams[name] ?? null) : null,
        answered: answers.has(name),
        gained: reveal ? (gained[name] ?? 0) : null,
      }))
      .sort((a, b) => b.score - a.score)
    const teamScores =
      mode === 'squadre'
        ? TEAMS.slice(0, settings.teams)
            .map((_, t) => {
              const members = players.filter((p) => p.team === t)
              const avg = members.length ? Math.round(members.reduce((sum, p) => sum + p.score, 0) / members.length) : 0
              return { team: t, score: avg, members: members.map((p) => p.name) }
            })
            .filter((t) => t.members.length)
            .sort((a, b) => b.score - a.score)
        : []
    return {
      phase,
      mode,
      index: qIdx + 1,
      total: picked.length,
      category: cur?.cat ?? '',
      question: cur?.q[0] ?? '',
      answers: cur ? order.map((a) => cur.q[a + 1]) : [],
      left,
      correct: reveal ? order.indexOf(0) : -1,
      picks: reveal ? Object.fromEntries([...answers].map(([n, a]) => [n, a.i])) : {},
      next,
      players,
      teams: teamScores,
    }
  }

  const sync = () => {
    const s = publicState()
    for (const p of host.playerList) {
      host.sendGameTo(p.name, { t: 'state', s, mine: answers.get(p.name)?.i ?? null } satisfies ToClient)
    }
    host.gameState = { mode, settings, phase, teams, scores, picked, qIdx, used: [...used] } satisfies Saved
    host.save()
    update(s)
  }

  // --- Partita -------------------------------------------------------------

  /** Sceglie le domande tra le categorie scelte, senza ripetere quelle già uscite. */
  const pickQuestions = () => {
    const all = CATEGORIES.filter((c) => settings.categories.includes(c.id)).flatMap((c) => c.questions.map((_, i) => `${c.id}:${i}`))
    let free = all.filter((id) => !used.has(id))
    if (free.length < settings.count) {
      // Finite le domande nuove: si ricomincia da capo con queste categorie.
      for (const id of all) used.delete(id)
      free = all
    }
    picked = shuffle(free).slice(0, settings.count)
    for (const id of picked) used.add(id)
  }

  const startGame = () => {
    scores = {}
    for (const p of host.playerList) {
      scores[p.name] = 0
      ensureTeam(p.name)
    }
    pickQuestions()
    qIdx = 0
    ask()
  }

  const ask = () => {
    answers.clear()
    gained = {}
    if (qIdx >= picked.length) return end()
    order = shuffle([0, 1, 2, 3])
    startedAt = Date.now()
    left = settings.seconds
    next = -1
    phase = 'question'
    sync()
  }

  const reveal = () => {
    for (const [name, a] of answers) {
      gained[name] = a.points
      scores[name] = (scores[name] ?? 0) + a.points
    }
    phase = 'reveal'
    left = 0
    next = REVEAL_SECONDS
    sync()
  }

  const advance = () => {
    qIdx++
    ask()
  }

  const end = () => {
    phase = 'ended'
    next = -1
    sync()
    const s = publicState()
    const names = winners(s).map(escapeHtml).join(' e ')
    celebrate(s.teams.length ? `🏆 Vincono i ${names}!` : `🏆 Vince ${names}!`, true)
  }

  const answer = (name: string, i: number) => {
    if (phase !== 'question' || answers.has(name) || !(i >= 0 && i < 4)) return
    scores[name] ??= 0
    const elapsed = (Date.now() - startedAt) / (settings.seconds * 1000)
    const points = order[i] === 0 ? Math.max(50, Math.min(100, Math.round(100 - 50 * elapsed))) : 0
    answers.set(name, { i, points })
    if (allAnswered()) return reveal()
    sync()
  }

  const allAnswered = () => {
    const online = host.playerList.filter((p) => p.connected)
    return online.length > 0 && online.every((p) => answers.has(p.name))
  }

  const tick = () => {
    if (phase === 'question') {
      left = Math.max(0, Math.ceil((startedAt + settings.seconds * 1000 - Date.now()) / 1000))
      if (left <= 0) return reveal()
      sync()
    } else if (phase === 'reveal' && next > 0) {
      next--
      if (next <= 0) return advance()
      sync()
    }
  }
  const timer = window.setInterval(tick, 1000)
  window.addEventListener('pagehide', () => clearInterval(timer))

  // --- Messaggi dai telefoni -----------------------------------------------

  host.onGameMessage = (from, data) => {
    const msg = data as ToHost
    if (msg?.t === 'answer') answer(from, Number(msg.i))
  }
  host.onJoin = (name) => {
    // Chi entra a partita iniziata parte da 0 e, a squadre, va nella squadra più piccola.
    if (phase !== 'setup') scores[name] ??= 0
    ensureTeam(name)
    sync()
  }
  host.onPlayers = () => {
    if (phase === 'question' && allAnswered()) return reveal()
    if (phase === 'setup') return sync() // i telefoni vedono subito la loro squadra
    update(publicState())
  }

  // --- Disegno dello schermo -----------------------------------------------

  /** Schermata costruita: si ricostruisce solo quando cambia, così i bottoni restano cliccabili. */
  let screen = ''

  const update = (s: PublicState) => {
    const kind = s.phase === 'question' || s.phase === 'reveal' ? `${s.phase}-${s.index}` : s.phase
    if (s.phase === 'setup') {
      screen = kind
      return buildSetup() // si ricostruisce sempre: squadre e giocatori cambiano
    }
    if (kind !== screen) {
      screen = kind
      if (s.phase === 'ended') return buildEnded(s)
      buildPlay(s)
    }
    if (s.phase === 'question' || s.phase === 'reveal' || s.phase === 'paused') refreshPlay(s)
  }

  const buildPlay = (s: PublicState) => {
    el.innerHTML = `
      <div class="qz-layout">
        <section class="qz-main">
          ${
            s.phase === 'paused'
              ? `<div class="narrow center qz-pause">
                  <h2>Partita in pausa</h2>
                  <p>Aspettate che i telefoni si ricolleghino, poi premete “Riprendi”.</p>
                  <button id="resume" class="btn" type="button">Riprendi</button>
                </div>`
              : `<div class="dr-top">
                  <div class="dr-info">Domanda ${s.index} di ${s.total} · ${escapeHtml(s.category)}</div>
                  <div id="timer" class="dr-timer"></div>
                </div>
                <h2 class="qz-question">${escapeHtml(s.question)}</h2>
                ${answersHtml(s, { names: true })}
                <div id="status" class="qz-status"></div>
                ${
                  s.phase === 'reveal'
                    ? `<div class="row center">
                        <button id="hold" class="btn btn-secondary" type="button">Pausa</button>
                        <button id="next" class="btn" type="button">Avanti</button>
                      </div>`
                    : ''
                }`
          }
        </section>
        <aside class="qz-side">
          <h2>Classifica</h2>
          <div id="scores"></div>
        </aside>
      </div>
    `
    el.querySelector('#resume')?.addEventListener('click', ask)
    el.querySelector('#next')?.addEventListener('click', advance)
    el.querySelector('#hold')?.addEventListener('click', () => {
      next = next > 0 ? -1 : REVEAL_SECONDS
      sync()
    })
  }

  const refreshPlay = (s: PublicState) => {
    const timerEl = el.querySelector<HTMLElement>('#timer')
    if (timerEl) {
      timerEl.textContent = s.phase === 'question' ? String(s.left) : ''
      timerEl.classList.toggle('hurry', s.phase === 'question' && s.left <= 5)
    }
    const status = el.querySelector<HTMLElement>('#status')
    if (status) {
      const online = s.players.filter((p) => p.connected)
      if (s.phase === 'question') {
        status.innerHTML = `<p>Hanno risposto <strong>${online.filter((p) => p.answered).length} di ${online.length}</strong></p>
          <div class="qz-who">${online
            .map((p) => `<span class="chip ${p.answered ? 'qz-done' : ''}">${p.answered ? '✓ ' : ''}${escapeHtml(p.name)}</span>`)
            .join('')}</div>`
      } else {
        const last = s.index >= s.total
        status.innerHTML = `<p class="muted">${
          s.next > 0 ? `${last ? 'Classifica finale' : 'Prossima domanda'} tra ${s.next}…` : 'Conto alla rovescia fermo.'
        }</p>`
      }
    }
    const hold = el.querySelector('#hold')
    if (hold) hold.textContent = s.next > 0 ? 'Pausa' : 'Riparti'
    el.querySelector('#scores')!.innerHTML = scoresHtml(s)
  }

  const buildSetup = () => {
    const players = host.playerList
    const online = players.filter((p) => p.connected)
    const byTeam = (t: number) => players.filter((p) => teams[p.name] === t)
    let problem = ''
    if (!online.length) problem = 'Serve almeno un giocatore: fallo entrare con il codice.'
    else if (!settings.categories.length) problem = 'Scegli almeno una categoria.'
    else if (mode === 'squadre' && TEAMS.slice(0, settings.teams).some((_, t) => byTeam(t).length === 0))
      problem = 'Ogni squadra deve avere almeno un giocatore.'

    el.innerHTML = `
      <div class="narrow">
        <h2>Impostazioni</h2>
        <div class="tb-settings">
          <div>Categorie
            <div class="qz-cats">${CATEGORIES.map(
              (c) => `<label class="qz-cat"><input type="checkbox" value="${c.id}" ${settings.categories.includes(c.id) ? 'checked' : ''}>
                <span>${c.emoji} ${c.name}</span></label>`,
            ).join('')}</div>
          </div>
          <label>Domande per partita
            <select id="count" class="input">
              ${[10, 15, 20].map((n) => `<option value="${n}" ${settings.count === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </label>
          <label>Tempo per rispondere
            <select id="seconds" class="input">
              ${[15, 20, 30].map((n) => `<option value="${n}" ${settings.seconds === n ? 'selected' : ''}>${n} secondi</option>`).join('')}
            </select>
          </label>
          ${
            mode === 'squadre'
              ? `<label>Squadre
                  <select id="teams" class="input">
                    ${[2, 3, 4].map((n) => `<option value="${n}" ${settings.teams === n ? 'selected' : ''}>${n}</option>`).join('')}
                  </select>
                </label>`
              : ''
          }
        </div>
        ${
          mode === 'squadre'
            ? `<h2>Squadre</h2>
              <p class="muted">Tocca un nome per spostarlo nella squadra dopo.</p>
              <div class="qz-setup-teams">${TEAMS.slice(0, settings.teams)
                .map(
                  (_, t) => `<div class="qz-setup-team qz-team-${t}">
                    <h3>${teamLabel(t)}</h3>
                    ${byTeam(t)
                      .map((p) => `<button class="chip ${p.connected ? '' : 'offline'}" data-move="${escapeHtml(p.name)}" type="button">${escapeHtml(p.name)}</button>`)
                      .join('') || '<span class="muted">nessuno</span>'}
                  </div>`,
                )
                .join('')}</div>
              <button id="reshuffle" class="btn btn-secondary btn-wide reshuffle" type="button">🔀 Rimescola</button>`
            : `<h2>Giocatori</h2>
              ${
                players.length
                  ? `<ul class="players">${players.map((p) => `<li class="${p.connected ? '' : 'offline'}"><span>${escapeHtml(p.name)}</span></li>`).join('')}</ul>`
                  : '<p class="muted">Nessun giocatore: fai entrare qualcuno con il codice.</p>'
              }`
        }
        <button id="go" class="btn btn-wide" type="button" ${problem ? 'disabled' : ''}>Inizia</button>
        ${problem ? `<p class="muted center">${problem}</p>` : ''}
      </div>
    `
    el.querySelectorAll<HTMLInputElement>('.qz-cat input').forEach((box) =>
      box.addEventListener('change', () => {
        settings.categories = [...el.querySelectorAll<HTMLInputElement>('.qz-cat input:checked')].map((b) => b.value)
        buildSetup()
      }),
    )
    el.querySelector<HTMLSelectElement>('#count')!.onchange = (e) => {
      settings.count = Number((e.target as HTMLSelectElement).value)
    }
    el.querySelector<HTMLSelectElement>('#seconds')!.onchange = (e) => {
      settings.seconds = Number((e.target as HTMLSelectElement).value)
    }
    const teamsSel = el.querySelector<HTMLSelectElement>('#teams')
    if (teamsSel)
      teamsSel.onchange = () => {
        settings.teams = Number(teamsSel.value)
        shuffleTeams()
        sync()
      }
    el.querySelector('#reshuffle')?.addEventListener('click', () => {
      shuffleTeams()
      sync()
    })
    el.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((b) =>
      b.addEventListener('click', () => {
        const name = b.dataset.move!
        teams[name] = ((teams[name] ?? 0) + 1) % settings.teams
        sync()
      }),
    )
    el.querySelector('#go')!.addEventListener('click', startGame)
  }

  const buildEnded = (s: PublicState) => {
    const medals = ['🥇', '🥈', '🥉']
    const podium = (rows: { label: string; score: number }[]) =>
      `<ol class="dr-podium">${rows
        .map((r, i) => `<li><span>${medals[i] ?? `${i + 1}.`} ${r.label}</span><strong>${r.score}</strong></li>`)
        .join('')}</ol>`
    el.innerHTML = `
      <div class="narrow center">
        <h2>Classifica finale</h2>
        ${s.teams.length ? podium(s.teams.map((t) => ({ label: teamLabel(t.team), score: t.score }))) + '<h2>Giocatori</h2>' : ''}
        ${podium(
          s.players.map((p) => ({ label: `${p.team !== null ? TEAMS[p.team].emoji + ' ' : ''}${escapeHtml(p.name)}`, score: p.score })),
        )}
        <div class="row center">
          <button id="again" class="btn" type="button">Rigioca</button>
          <button id="config" class="btn btn-secondary" type="button">Cambia impostazioni</button>
        </div>
      </div>
    `
    el.querySelector('#again')!.addEventListener('click', startGame)
    el.querySelector('#config')!.addEventListener('click', () => {
      phase = 'setup'
      sync()
    })
  }

  if (phase === 'setup' && mode === 'squadre' && !Object.keys(teams).length) shuffleTeams()
  for (const p of host.playerList) ensureTeam(p.name)
  sync()
}
