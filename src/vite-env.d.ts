/// <reference types="vite/client" />

// Variabili d'ambiente usate dal sito (vedi .env.example).
interface ImportMetaEnv {
  readonly VITE_TURN_URLS?: string
  readonly VITE_TURN_USERNAME?: string
  readonly VITE_TURN_CREDENTIAL?: string
}
