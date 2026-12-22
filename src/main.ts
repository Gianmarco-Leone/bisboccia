import './style.css'
import { loadClient, loadHost } from './session.ts'
import { HOST_URL, resumeHost } from './screens/host.ts'
import { showHome } from './screens/home.ts'
import { rejoinGame, showJoin } from './screens/join.ts'

const params = new URLSearchParams(location.search)
const code = params.get('code')
const hostSession = loadHost()
const clientSession = loadClient()

if (location.search === HOST_URL && hostSession) {
  // Refresh dell'host: la partita riprende da sola con lo stesso codice.
  resumeHost(hostSession)
} else if (code && /^\d{4}$/.test(code)) {
  // Arrivo dal QR code (es. /?code=1234). Se ero già in questa partita rientro subito.
  if (clientSession?.code === code) rejoinGame(code, clientSession.name)
  else showJoin(code)
} else {
  showHome()
}

// "Indietro" e "avanti" del browser: ricarico la pagina, così le connessioni aperte si
// chiudono e la partita salvata si riprende dalla home o con il refresh.
window.addEventListener('popstate', () => location.reload())
