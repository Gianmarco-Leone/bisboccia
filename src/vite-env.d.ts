/// <reference types="vite/client" />

// Variabili d'ambiente usate dal sito (vedi .env.example).
interface ImportMetaEnv {
  /** Porta del server PeerJS locale: la imposta docker-compose.yml, solo in sviluppo. */
  readonly VITE_PEER_PORT?: string
  readonly VITE_TURN_URLS?: string
  readonly VITE_TURN_USERNAME?: string
  readonly VITE_TURN_CREDENTIAL?: string
}
