// Voce del browser (Web Speech API): gratuita, già presente nei dispositivi.
// La qualità dipende dalle voci installate: scegliamo la migliore voce italiana
// disponibile, e chi vuole può sceglierne un'altra (la scelta resta salvata).

const VOICE_KEY = 'bisboccia-voce'
const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Voci italiane disponibili su questo dispositivo, dalla migliore alla peggiore. */
export function italianVoices(): SpeechSynthesisVoice[] {
  if (!supported) return []
  return speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('it'))
    .sort((a, b) => quality(b) - quality(a))
}

/** Punteggio "a occhio" dal nome: le voci Premium/Enhanced/Google sono molto più naturali. */
function quality(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase()
  let score = 0
  if (/premium|natural|neural/.test(name)) score += 4
  if (/enhanced|migliorat|siri/.test(name)) score += 3
  if (/google/.test(name)) score += 2
  if (/federica|alice|luca|paola|emma/.test(name)) score += 1
  if (/compact|eloquence|espeak/.test(name)) score -= 2
  return score
}

/** La voce scelta (se ancora disponibile), altrimenti la migliore. */
export function currentVoice(): SpeechSynthesisVoice | undefined {
  const voices = italianVoices()
  const saved = localStorage.getItem(VOICE_KEY)
  return voices.find((v) => v.voiceURI === saved) ?? voices[0]
}

export function chooseVoice(voiceURI: string): void {
  localStorage.setItem(VOICE_KEY, voiceURI)
}

/** Le voci arrivano in ritardo su alcuni browser: chiama `fn` quando sono pronte. */
export function onVoicesReady(fn: () => void): void {
  if (!supported) return
  if (speechSynthesis.getVoices().length) fn()
  speechSynthesis.addEventListener('voiceschanged', fn)
}

export function speak(text: string, interrupt = false): void {
  if (!supported) return
  if (interrupt) speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'it-IT'
  u.rate = 0.92 // un filo più lenta: più chiara e meno "macchinetta"
  const voice = currentVoice()
  if (voice) u.voice = voice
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
