// Finestre dello stesso browser: condividono i dati salvati (nome, partita), quindi si parlano
// per sapere chi sta già giocando ed evitare di entrare due volte come la stessa persona.

export interface PlayingWindow {
  code: string
  name: string
}

type WindowMessage = { type: 'who' } | ({ type: 'me' } & PlayingWindow)

/** Quanto aspettare le risposte delle altre finestre. */
const ANSWER_MS = 200

const channel = 'BroadcastChannel' in window ? new BroadcastChannel('bisboccia-finestre') : null
let mine: PlayingWindow | null = null

channel?.addEventListener('message', (e: MessageEvent<WindowMessage>) => {
  if (e.data.type === 'who' && mine) channel.postMessage({ type: 'me', ...mine } satisfies WindowMessage)
})

/** Dice alle altre finestre in quale partita sta giocando questa (null = nessuna). */
export function setPlaying(playing: PlayingWindow | null): void {
  mine = playing
}

/** Nomi già usati nella partita `code` da altre finestre aperte di questo browser. */
export async function namesInOtherWindows(code: string): Promise<string[]> {
  if (!channel) return []
  const names: string[] = []
  const onAnswer = (e: MessageEvent<WindowMessage>) => {
    if (e.data.type === 'me' && e.data.code === code) names.push(e.data.name)
  }
  channel.addEventListener('message', onAnswer)
  channel.postMessage({ type: 'who' } satisfies WindowMessage)
  await new Promise((r) => setTimeout(r, ANSWER_MS))
  channel.removeEventListener('message', onAnswer)
  return names
}
