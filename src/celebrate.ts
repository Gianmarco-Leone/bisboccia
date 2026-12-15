// Festa a schermo: coriandoli, festoni ed emoji che cadono, con una scritta grande.
// Solo CSS e qualche elemento HTML, niente librerie.

const EMOJIS = ['🎉', '🎊', '🥳', '⭐', '🍾', '🎈']
const COLORS = ['#e03131', '#f59f00', '#2f9e44', '#1c7ed6', '#ae3ec9', '#f06595']

/** Mostra la festa per qualche secondo. `big` = più coriandoli (es. per la tombola). */
export function celebrate(text: string, big = false): void {
  document.querySelector('.party')?.remove()
  const party = document.createElement('div')
  party.className = 'party'
  party.setAttribute('aria-live', 'polite')

  const pieces: string[] = []
  const count = big ? 90 : 45
  for (let i = 0; i < count; i++) {
    const left = Math.random() * 100
    const delay = Math.random() * 1.2
    const duration = 2.2 + Math.random() * 1.8
    const drift = Math.round((Math.random() - 0.5) * 160)
    const style = `left:${left}%;animation-delay:${delay}s;animation-duration:${duration}s;--drift:${drift}px`
    if (i % 4 === 0) {
      pieces.push(`<span class="party-emoji" style="${style}">${EMOJIS[i % EMOJIS.length]}</span>`)
    } else {
      // coriandoli e strisce di festone
      const ribbon = i % 3 === 0
      pieces.push(
        `<span class="party-bit ${ribbon ? 'ribbon' : ''}" style="${style};background:${COLORS[i % COLORS.length]}"></span>`,
      )
    }
  }
  party.innerHTML = `${pieces.join('')}<div class="party-text">${text}</div>`
  document.body.append(party)
  setTimeout(() => party.remove(), big ? 6000 : 4500)
}
