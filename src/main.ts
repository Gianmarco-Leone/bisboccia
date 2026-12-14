import './style.css'
import { showHome } from './screens/home.ts'
import { showJoin } from './screens/join.ts'

// Se si arriva dal QR code (es. /?code=1234) si va dritti all'ingresso in partita.
const code = new URLSearchParams(location.search).get('code')
if (code && /^\d{4}$/.test(code)) showJoin(code)
else showHome()
