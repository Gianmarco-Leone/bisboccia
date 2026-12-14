export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

export function render(html: string): HTMLElement {
  const app = document.querySelector<HTMLElement>('#app')!
  app.innerHTML = html
  window.scrollTo(0, 0)
  return app
}

const NAME_KEY = 'bisboccia-nome'

export function savedName(): string {
  return localStorage.getItem(NAME_KEY) ?? ''
}

export function saveName(name: string): void {
  localStorage.setItem(NAME_KEY, name)
}

/** Pulisce il nome: niente spazi ai lati, massimo 20 caratteri. */
export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').slice(0, 20)
}

/** Indirizzo per entrare in una partita (anche dentro il QR code). */
export function joinUrl(code: string): string {
  return `${location.origin}${location.pathname}?code=${code}`
}

/** Torna alla home ricaricando la pagina, così si riparte da uno stato pulito. */
export function goHome(): void {
  location.href = location.pathname
}
