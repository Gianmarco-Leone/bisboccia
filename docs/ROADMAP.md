# Bisboccia — roadmap

Cose da fare, prossimi passi e idee. Le decisioni già prese sono in
[`CLAUDE.md`](../CLAUDE.md). Quando una voce è fatta si spunta; quando una
domanda trova risposta, la decisione si sposta in CLAUDE.md.

## Limiti noti

### Con i dati mobili (4G/5G) spesso non si entra in partita

- **Effetto**: un telefono collegato solo con i dati mobili spesso non riesce a
  entrare nella partita (dopo qualche secondo compare un messaggio di errore).
  In Wi-Fi funziona. Verificato il 2026-12-14 (PC in Wi-Fi, telefono in 5G).
- **Causa**: gli operatori mobili mettono i telefoni dietro una rete condivisa
  (CGNAT) che blocca il collegamento diretto tra dispositivi. In questi casi
  WebRTC ha bisogno di un server ponte (TURN) che rigiri i messaggi. Il TURN
  gratuito di PeerJS, ancora presente nella sua configurazione di default, è
  stato chiuso a fine 2023
  ([issue PeerJS #1182](https://github.com/peers/peerjs/issues/1182)).
- **Per ora**: si gioca con tutti i dispositivi in Wi-Fi (scritto anche nel
  README). Decisione del 2026-12-14: niente TURN per il momento.
- **Soluzione futura**: aggiungere un TURN gratuito nella configurazione
  `iceServers` di PeerJS (`src/net.ts`). Opzione preferita:
  [Metered Open Relay](https://metered.ca/tools/openrelay/) (account gratuito
  senza carta di credito, 20 GB al mese, ampiamente sufficienti per i nostri
  messaggi). Alternativa: [ExpressTURN](https://www.expressturn.com/docs/peerjs)
  (1 TB al mese). Le credenziali andrebbero in variabili d'ambiente (Vercel e
  `.env.local` non versionato); restano comunque visibili nel browser, quindi
  il rischio è che qualcuno consumi la quota, non che arrivino addebiti.

## Fatto

- [x] Scheletro Vite + TypeScript vanilla, CLAUDE.md, README.md
- [x] Home con card dei giochi, ricerca e bottone "Casuale"
- [x] Connessione PeerJS: creazione partita, codice a 4 cifre, QR, ingresso, rientro
- [x] Sala d'attesa e gioco "Prova connessione"
- [x] Sviluppo locale con Docker
- [x] Prima revisione della grafica
- [x] Test di collegamento telefono ↔ Mac in locale (2026-12-14)

## Adesso

- [x] Configurare il progetto su Vercel
- [x] Provare il sito pubblico da PC e telefono (funziona in Wi-Fi; in 5G no, manca un TURN)

## Prossimi passi

- [ ] Scegliere il primo gioco vero e definirne le regole
      (file di regole in `docs/giochi/<gioco>.md`)
- [ ] La partita sopravvive al refresh della pagina dell'host: stesso codice,
      stato salvato nel browser, i giocatori rientrano da soli. Non urgente:
      prima di lasciare la pagina c'è già un avviso.

## Idee

- Server TURN gratuito per far entrare anche chi è in 4G/5G (vedi
  "Limiti noti").

## Domande aperte sui giochi

### Tombola

- I numeri li estrae l'host premendo un bottone o escono da soli ogni tot secondi?
- Le vincite (ambo, terna, quaterna, cinquina, tombola) vanno verificate
  automaticamente o si dichiarano a voce?
- Numero massimo di cartelle per giocatore.
- Audio: voce sintetica del browser (gratis, qualità variabile) o file audio
  registrati? Quale elenco della smorfia/tombola romana usare?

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
