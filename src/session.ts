// Partita salvata sul dispositivo, per riprenderla dopo un refresh o un "indietro".
// Vale 6 ore: dopo si considera finita.

const HOST_KEY = 'bisboccia-partita-host'
const CLIENT_KEY = 'bisboccia-partita'
const MAX_AGE_MS = 6 * 60 * 60 * 1000

/** Partita aperta da questo dispositivo (host). */
export interface HostSession {
  gameId: string
  code: string
  hostName: string | null
  /** Giocatori (escluso l'host), per riconoscerli quando rientrano. */
  players: { name: string; deviceId: string }[]
  started: boolean
  /** Stato del gioco, deciso da ogni gioco. */
  game?: unknown
}

/** Partita in cui questo dispositivo è entrato come giocatore. */
export interface ClientSession {
  code: string
  name: string
}

function load<T>(key: string, storage: Storage = localStorage): T | null {
  try {
    const saved = JSON.parse(storage.getItem(key) ?? 'null') as { time: number; data: T } | null
    if (saved && Date.now() - saved.time < MAX_AGE_MS) return saved.data
  } catch {
    // Dato rovinato: lo ignoro.
  }
  storage.removeItem(key)
  return null
}

function save(key: string, data: unknown, storage: Storage = localStorage): void {
  storage.setItem(key, JSON.stringify({ time: Date.now(), data }))
}

export const loadHost = () => load<HostSession>(HOST_KEY)
export const saveHost = (s: HostSession) => save(HOST_KEY, s)
export const clearHost = () => localStorage.removeItem(HOST_KEY)

// Il giocatore è salvato due volte: in sessionStorage per questa finestra (così più finestre
// dello stesso browser restano giocatori diversi anche dopo un refresh) e in localStorage per
// rientrare anche dopo aver chiuso la finestra.
export const loadClient = () =>
  load<ClientSession>(CLIENT_KEY, sessionStorage) ?? load<ClientSession>(CLIENT_KEY)
export const saveClient = (s: ClientSession) => {
  save(CLIENT_KEY, s, sessionStorage)
  save(CLIENT_KEY, s)
}
export const clearClient = () => {
  sessionStorage.removeItem(CLIENT_KEY)
  localStorage.removeItem(CLIENT_KEY)
}
