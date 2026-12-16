# Bisboccia — roadmap

Cose da fare, prossimi passi e idee. Le decisioni già prese sono in
[`CLAUDE.md`](../CLAUDE.md). Quando una voce è fatta si spunta; quando una
domanda trova risposta, la decisione si sposta in CLAUDE.md.

## Limiti noti

### Con i dati mobili (4G/5G) spesso non si entra in partita

- **Effetto**: un telefono collegato solo con i dati mobili spesso non riesce a
  entrare nella partita (dopo qualche secondo compare un messaggio di errore).
  In Wi-Fi funziona. Verificato il 2026-12-14 (PC in Wi-Fi, telefono in 5G).
- **Causa**: molti operatori mobili usano un NAT restrittivo (CGNAT) che
  blocca il collegamento diretto tra dispositivi. Lo STUN da solo in quei casi
  non basta: serve un server ponte (TURN). Dipende
  dall'operatore e dalla rete di entrambi i lati, per questo ad alcuni funziona
  anche in 4G/5G. Il TURN gratuito di PeerJS è stato chiuso a fine 2023
  ([issue PeerJS #1182](https://github.com/peers/peerjs/issues/1182)); Google
  non offre un TURN pubblico.
- **Decisione (2026-12-16)**: si usa **Cloudflare Realtime TURN** con una piccola
  funzione Vercel `/api/turn` che tiene segreta la chiave e dà credenziali
  temporanee (dettagli e servizi scartati in CLAUDE.md → "Decisioni prese").
  Piano B se servisse: Metered.
- **In pausa**: piano completo, codice e guida in `docs/task/turn-cloudflare.md`
  (non versionato). Per riprendere basta dire "lavora docs/task/turn-cloudflare.md".

## Fatto

- [x] Scheletro Vite + TypeScript vanilla, CLAUDE.md, README.md
- [x] Home con card dei giochi, ricerca e bottone "Casuale"
- [x] Connessione PeerJS: creazione partita, codice a 4 cifre, QR, ingresso, rientro
- [x] Sala d'attesa e gioco "Prova connessione"
- [x] Sviluppo locale con Docker
- [x] Prima revisione della grafica
- [x] Test di collegamento telefono ↔ Mac in locale (2026-12-14)

## Adesso

- [x] Provare la Tombola con più dispositivi (2026-12-15)
- [x] Configurare il progetto su Vercel
- [x] Provare il sito pubblico da PC e telefono (funziona in Wi-Fi; in 5G no, manca un TURN)

## Prossimi passi

- [x] **Tombola**: regole (`docs/giochi/tombola.md`) e prima versione
- [x] Tombola: prova di Gianmarco con più dispositivi e correzioni (completata il 2026-12-15)
- [ ] Tombola: rivedere le "frasi per famiglie"
- [x] **Disegna e indovina**: regole (`docs/giochi/disegna.md`) e prima versione
- [x] Disegna e indovina: prova di Gianmarco con più dispositivi, anche su Vercel (completata il 2026-12-15)
- [ ] **TURN** (in pausa): seguire `docs/task/turn-cloudflare.md`
- [ ] Gli altri giochi, uno alla volta
- [x] **Dadi 3D**: regole (`docs/giochi/dadi.md`) e prima versione
- [x] Dadi: prova di Gianmarco con più dispositivi (completata il 2026-12-16)
- [x] **Sinco**: regole (`docs/giochi/sinco.md`) e prima versione
- [x] Sinco: prova di Gianmarco con più dispositivi (completata il 2026-12-15)
- [x] Link da condividere e numero di giocatori sulle card
- [x] La partita sopravvive al refresh e all'"indietro" (host e giocatori)
- [x] Tombola: tabellone in una pagina, ingresso solo fino al primo numero,
      voce che dice solo il numero o anche la frase

## Idee

- (vuoto per ora)

## Domande aperte sui giochi

### Indovina la canzone

- Verificare che l'API di iTunes funzioni dal browser (CORS) e su Vercel.
- Chi sceglie i brani: categorie già pronte (anni, generi) o l'host scrive un
  artista/tema?
- L'audio suona solo sul dispositivo host o su tutti?
- La risposta si dice a voce (l'host giudica) o si scrive/sceglie sul telefono?

### Undercover

- Conferma delle regole e numero di undercover/Mr. White in base ai giocatori.
- Votazione sul telefono o a voce? Elenco di coppie di parole in italiano da
  preparare.
