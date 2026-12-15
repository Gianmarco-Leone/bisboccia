import type { PlayerInfo } from '../net.ts'
import { escapeHtml } from '../util.ts'

export function playersHtml(players: PlayerInfo[]): string {
  if (players.length === 0) return '<p class="muted">Ancora nessuno… manda il link o fai inquadrare il QR!</p>'
  return `<ul class="players">${players
    .map(
      (p) => `<li class="${p.connected ? '' : 'offline'}">
        <span>${escapeHtml(p.name)}${p.isHost ? ' <small>(host)</small>' : ''}</span>
        ${p.connected ? '' : '<small>disconnesso</small>'}
      </li>`,
    )
    .join('')}</ul>`
}
