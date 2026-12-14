# Bisboccia — roadmap

Cose da fare, prossimi passi e idee. Le decisioni già prese sono in
[`CLAUDE.md`](../CLAUDE.md). Quando una voce è fatta si spunta; quando una
domanda trova risposta, la decisione si sposta in CLAUDE.md.

## Fatto

- [x] Scheletro Vite + TypeScript vanilla, CLAUDE.md, README.md
- [x] Home con card dei giochi, ricerca e bottone "Casuale"
- [x] Connessione PeerJS: creazione partita, codice a 4 cifre, QR, ingresso, rientro
- [x] Sala d'attesa e gioco "Prova connessione"
- [x] Sviluppo locale con Docker
- [x] Prima revisione della grafica
- [x] Test di collegamento telefono ↔ Mac in locale (2026-12-14)

## Adesso

- [ ] Configurare il progetto su Vercel
- [ ] Provare il sito pubblico da PC e la connessione con il telefono

## Prossimi passi

- [ ] Scegliere il primo gioco vero e definirne le regole
      (file di regole in `docs/giochi/<gioco>.md`)
- [ ] La partita sopravvive al refresh della pagina dell'host: stesso codice,
      stato salvato nel browser, i giocatori rientrano da soli. Non urgente:
      prima di lasciare la pagina c'è già un avviso.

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
