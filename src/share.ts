// Bottone "Condividi link": apre un piccolo menu con Copia link, WhatsApp, Email e,
// sui telefoni, "Altre app…" (il menu di condivisione del telefono).

import { joinUrl } from './util.ts'

/** Il menu di condivisione del telefono esiste solo su alcuni browser e in https. */
const canShare = typeof navigator.share === 'function'
const TEXT = 'Entra nella partita di Bisboccia!'

export function shareHtml(code: string): string {
  const url = joinUrl(code)
  const message = encodeURIComponent(`${TEXT} ${url}`)
  return `
    <div class="share" data-url="${url}">
      <button class="btn btn-secondary btn-small share-btn" type="button" aria-expanded="false">📎 Condividi link</button>
      <div class="share-menu" hidden>
        <button class="share-item" data-action="copy" type="button">📋 Copia link</button>
        <a class="share-item" href="https://wa.me/?text=${message}" target="_blank" rel="noopener">💬 WhatsApp</a>
        <a class="share-item" href="mailto:?subject=${encodeURIComponent('Bisboccia')}&body=${message}">✉️ Email</a>
        ${canShare ? '<button class="share-item" data-action="more" type="button">📤 Altre app…</button>' : ''}
      </div>
    </div>`
}

/** Collega i bottoni "Condividi link" presenti dentro `root`. */
export function bindShare(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('.share').forEach((box) => {
    const url = box.dataset.url!
    const btn = box.querySelector<HTMLButtonElement>('.share-btn')!
    const menu = box.querySelector<HTMLElement>('.share-menu')!
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      menu.hidden = !menu.hidden
      btn.setAttribute('aria-expanded', String(!menu.hidden))
    })
    box.querySelector('[data-action="copy"]')!.addEventListener('click', async (e) => {
      e.stopPropagation()
      await copy(url)
      ;(e.target as HTMLElement).textContent = '✅ Link copiato'
      setTimeout(() => ((e.target as HTMLElement).textContent = '📋 Copia link'), 2000)
    })
    box.querySelector('[data-action="more"]')?.addEventListener('click', (e) => {
      e.stopPropagation()
      navigator.share({ title: 'Bisboccia', text: TEXT, url }).catch(() => {})
    })
  })
}

// Toccando fuori, i menu aperti si chiudono.
document.addEventListener('click', () => {
  document.querySelectorAll<HTMLElement>('.share-menu').forEach((m) => (m.hidden = true))
})

async function copy(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Senza https gli appunti moderni non ci sono: uso il metodo vecchio.
    const area = document.createElement('textarea')
    area.value = text
    document.body.append(area)
    area.select()
    document.execCommand('copy')
    area.remove()
  }
}
