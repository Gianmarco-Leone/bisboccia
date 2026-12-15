// Voce del browser (Web Speech API): gratuita, già presente nei dispositivi.
// Si usa la voce italiana predefinita del browser.

const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string, interrupt = false): void {
  if (!supported) return
  if (interrupt) speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'it-IT'
  speechSynthesis.speak(u)
}

export function stopSpeaking(): void {
  if (supported) speechSynthesis.cancel()
}

/** Su iPhone la voce funziona solo se la prima frase parte da un tocco dell'utente. */
export function unlockSpeech(): void {
  if (!supported || unlocked) return
  unlocked = true
  speechSynthesis.speak(new SpeechSynthesisUtterance(''))
}
let unlocked = false
