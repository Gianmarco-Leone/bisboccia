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
  blocca il collegamento diretto tra dispositivi. Lo STUN di Google, che usiamo
  già, in quei casi non basta: serve un server ponte (TURN). Dipende
  dall'operatore e dalla rete di entrambi i lati, per questo ad alcuni funziona
  anche in 4G/5G. Il TURN gratuito di PeerJS è stato chiuso a fine 2023
  ([issue PeerJS #1182](https://github.com/peers/peerjs/issues/1182)); Google
  non offre un TURN pubblico.
- **Per ora**: si gioca con tutti i dispositivi in Wi-Fi. Il tema TURN è
  rimandato (decisione del 2026-12-14), non è tra le cose da fare.
- **Già pronto nel codice**: `src/net.ts` legge un server TURN dalle variabili
  d'ambiente `VITE_TURN_URLS`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`
  (modello in `.env.example`). Senza variabili si usa solo lo STUN, come ora.
- **Opzione consigliata quando si riprende**: piano Free di
  [Metered](https://metered.ca/pricing): senza carta di credito, 500 MB al mese
  con tetto (superato il tetto smette di funzionare fino al mese dopo, nessun
  addebito); per i nostri messaggi bastano per moltissime partite. Basta creare
  la credenziale e mettere i tre valori in `.env.local` e su Vercel.
- **Scartato: Cloudflare TURN**: le credenziali vanno generate da un server
  nostro (che non abbiamo) e oltre la soglia gratuita addebita.
- **Alternativa**: [ExpressTURN](https://www.expressturn.com/docs/peerjs)
  (piano gratuito da 1 TB al mese, servizio meno conosciuto).

## Fatto

- [x] Scheletro Vite + TypeScript vanilla, CLAUDE.md, README.md
- [x] Home con card dei giochi, ricerca e bottone "Casuale"
- [x] Connessione PeerJS: creazione partita, codice a 4 cifre, QR, ingresso, rientro
- [x] Sala d'attesa e gioco "Prova connessione"
- [x] Sviluppo locale con Docker
- [x] Prima revisione della grafica
- [x] Test di collegamento telefono ↔ Mac in locale (2026-12-14)

## Adesso

- [ ] Provare la Tombola con più dispositivi
- [x] Configurare il progetto su Vercel
- [x] Provare il sito pubblico da PC e telefono (funziona in Wi-Fi; in 5G no, manca un TURN)

## Prossimi passi

- [x] **Tombola**: regole (`docs/giochi/tombola.md`) e prima versione
- [ ] Tombola: prova di Gianmarco con più dispositivi e correzioni
- [ ] Tombola: rivedere le "frasi per famiglie"
- [x] **Disegna e indovina**: regole (`docs/giochi/disegna.md`) e prima versione
- [ ] Disegna e indovina: prova di Gianmarco con più dispositivi e correzioni
- [ ] Gli altri giochi, uno alla volta
- [ ] **Dadi 3D**: simulatore di dadi da lanciare, utile anche per altri giochi
      da tavolo. Da discutere insieme come farlo.
- [ ] **Sinco**: gioco napoletano delle feste con le carte napoletane e il
      tabellone 5×5. Regole da concordare.
- [x] Link da condividere e numero di giocatori sulle card
- [x] La partita sopravvive al refresh e all'"indietro" (host e giocatori)
- [x] Tombola: tabellone in una pagina, ingresso solo fino al primo numero,
      voce che dice solo il numero o anche la frase

## Idee

- (vuoto per ora)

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
