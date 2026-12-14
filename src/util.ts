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

const guard = (e: BeforeUnloadEvent) => e.preventDefault()

/** Chiede conferma prima di chiudere o ricaricare la pagina (es. l'host durante una partita). */
export function setLeaveGuard(on: boolean): void {
  // In sviluppo Vite ricarica la pagina da solo a ogni modifica: niente conferma.
  if (import.meta.env.DEV) return
  if (on) window.addEventListener('beforeunload', guard)
  else window.removeEventListener('beforeunload', guard)
}

/** Torna alla home ricaricando la pagina, così si riparte da uno stato pulito. */
export function goHome(): void {
  setLeaveGuard(false)
  location.href = location.pathname
}
