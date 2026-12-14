# Bisboccia — contesto e decisioni

Questo file è la memoria del progetto. Va letto a inizio di ogni sessione e
aggiornato ogni volta che si prende una decisione.

## Cos'è

Bisboccia è un'app di giochi di gruppo peer-to-peer che gira nel browser.
Un dispositivo (l'host) apre il sito, sceglie un gioco e mostra un codice a
4 cifre e un QR code; gli altri entrano dal proprio telefono, tablet o PC.
Pensata per giocare con amici e parenti, anche poco tecnologici.

Descrizione GitHub: "Giochi di gruppo peer-to-peer nel browser: l'host crea la
partita, gli altri entrano con un codice o un QR."

## Regole di lavoro

- Si procede uno step alla volta e si discutono le decisioni prima di scrivere
  codice.
- **Non dedurre: chiedere sempre prima.**
- **Niente overengineering**: cose semplici e funzionanti. I framework si usano
  solo se servono davvero.
- Questo file traccia tutte le decisioni e la lista delle cose da fare.
- README.md contiene installazione, comandi e come si gioca. Va tenuto pulito.
- Si risponde e si scrive in italiano (testi dell'interfaccia compresi).
- **Commit e push li fa Gianmarco.** Claude, finite le modifiche, propone il
  messaggio di commit; Gianmarco controlla i file e committa.
- Messaggi di commit **brevi, di una sola riga**, in italiano.
- Prima di pubblicare su Vercel si prova tutto in locale (anche la grafica).
- **Solo servizi e librerie gratuiti, affidabili e legali al 100%.** Niente
  abbonamenti, account a pagamento o servizi che in futuro potrebbero chiedere
  soldi; niente provider dubbi. Ogni nuovo servizio esterno va proposto e
  approvato prima di usarlo, e registrato nella tabella qui sotto.

## Servizi esterni usati

| Servizio | A cosa serve | Costo e condizioni |
|----------|--------------|--------------------|
| GitHub | Codice | Piano gratuito. |
| Docker Desktop + immagine ufficiale `node:22-alpine` | Sviluppo locale | Docker Desktop è gratuito per uso personale e piccole aziende (sotto 250 dipendenti e 10 milioni di fatturato); l'immagine ufficiale è gratuita. |
| Vercel (piano Hobby) | Hosting del sito statico | Gratuito, senza carta di credito, per uso personale non commerciale. Se si superano i limiti il progetto viene messo in pausa, non addebitato. |
| Server di segnalazione pubblico PeerJS (`0.peerjs.com`) | Far "trovare" i dispositivi all'inizio | Gratuito, senza account, gestito dal progetto open source PeerJS. Nessuna garanzia di funzionamento continuo. |
| STUN Google (`stun.l.google.com`) e TURN PeerJS | Collegare i dispositivi attraverso i router | Gratuiti, configurati di default da PeerJS. |
| Librerie npm `peerjs`, `qrcode`, `vite`, `typescript` | Codice | Open source (MIT / Apache-2.0). |
| API di ricerca iTunes (non ancora usata) | Anteprime per "Indovina la canzone" | Gratuita e senza chiave. Da verificare: i termini Apple la pensano per promuovere i contenuti dello store, prima di usarla controlliamo che l'uso in un gioco sia consentito. |

## Struttura del codice

```
src/
  main.ts            avvio: home, oppure ingresso diretto se l'URL ha ?code=1234
  games.ts           elenco dei giochi (titolo, emoji, descrizione, giocatori min/max)
  net.ts             connessione PeerJS: classi Host e Client, messaggi, ping
  util.ts            piccole funzioni comuni (render, nome salvato, uscita)
  style.css          tutto lo stile
  screens/           home, creazione partita e sala d'attesa (host), ingresso (giocatori)
  games/index.ts     cornice comune dei giochi (barra in alto, uscita)
  games/<gioco>.ts   un file per gioco, con la parte host e la parte giocatore
```

Messaggi host → giocatore: `welcome`, `rejected`, `players`, `started`,
`game`, `ping`. Giocatore → host: `join`, `game`, `ping`. Il contenuto di
`game` lo decide ogni gioco.

## Decisioni prese

| Data | Decisione |
|------|-----------|
| 2026-12-14 | Nome dell'app: **Bisboccia**. È un'app di giochi di gruppo, non un'app natalizia. |
| 2026-12-14 | Sito completamente statico, nessun server/backend nostro. Hosting su Vercel, codice su GitHub (`Gianmarco-Leone/bisboccia`). |
| 2026-12-14 | Stack: Vite + TypeScript **vanilla**, senza framework UI. |
| 2026-12-14 | Connessione P2P via WebRTC con PeerJS e il suo server di segnalazione pubblico. Gli ID PeerJS usano un prefisso univoco del progetto. |
| 2026-12-14 | Topologia a stella: l'host è il punto di riferimento e tiene lo stato di gioco. |
| 2026-12-14 | Si entra in partita con un codice a 4 cifre oppure scansionando un QR code. |
| 2026-12-14 | Dispositivi supportati: telefono (uso principale), tablet e PC, sia per l'host che per i giocatori. |
| 2026-12-14 | Home: titolo, breve descrizione simpatica, barra di ricerca, bottone "Casuale" (con icona random) che apre un gioco a caso, e i giochi come card (icona, titolo, breve descrizione). |
| 2026-12-14 | Numero di giocatori: minimo 1 (solo nei giochi che lo permettono, utile per i test), massimo definito per ogni gioco con un tetto generale di 12 (per ora). |
| 2026-12-14 | Il ruolo dell'host dipende dal gioco: nella Tombola è il tabellone ed è un giocatore a tutti gli effetti; in Indovina la canzone fa da schermo (brano, chi ha indovinato, punteggi a lato). |
| 2026-12-14 | Flusso: scelta del gioco, sala d'attesa con codice + QR e lista dei giocatori, ognuno inserisce il proprio nome, l'host preme "Inizia". |
| 2026-12-14 | Si può entrare anche a partita iniziata: in Tombola, Quiz, Chi è più probabile e Disegna e indovina si entra subito (nella Tombola i numeri già usciti vengono segnati in automatico, nei giochi a punti si parte da zero); in Undercover si aspetta il round successivo. |
| 2026-12-14 | Chi perde la connessione e rientra con lo stesso nome ritrova il proprio stato (cartelle, punti). |
| 2026-12-14 | Ambiente di sviluppo: **Docker** (Gianmarco non vuole Node sul Mac). Solo `docker-compose.yml` con il servizio `bisboccia` su `node:22-alpine`, senza Dockerfile; cartella montata in `/app` e `node_modules` in un volume anonimo; Vite sulla porta **5210** (5173 e 5203 sono usate da altri progetti, evitare le 51xx). Produzione: Vercel. |
| 2026-12-14 | Test dal telefono: si apre il sito anche sul Mac da `http://<IP del Mac>:5210` (non `localhost`), così il QR punta all'indirizzo giusto. |
| 2026-12-14 | Il QR contiene l'indirizzo del sito con il codice (es. `/?code=1234`): si legge con la fotocamera del telefono, l'app non deve accedere alla fotocamera. |
| 2026-12-14 | Vercel: produzione dal branch `main`, un'anteprima automatica per ogni branch o pull request. |
| 2026-12-14 | Dipendenze: solo `peerjs` e `qrcode` (QR generato in locale). |
| 2026-12-14 | Icone dei giochi: emoji, niente immagini. I giochi non ancora pronti si vedono nella home con l'etichetta "In arrivo" e non si possono aprire; "Casuale" sceglie solo tra quelli pronti. |
| 2026-12-14 | Descrizione della home: "La festa è pronta, mancano solo i giocatori." (per il momento). |
| 2026-12-14 | "Prova connessione" non è una card: è un piccolo link di servizio in fondo alla home. "Casuale" è disattivato finché non c'è almeno un gioco pronto. |
| 2026-12-14 | Ingresso con codice nella home: una riga compatta "Hai un codice? [1234] Entra". |
| 2026-12-14 | Tutti i colori dell'app sono variabili CSS nel blocco "Palette" in cima a `src/style.css`. |
| 2026-12-14 | Ogni gioco ha un proprio colore (`color` in `src/games.ts`) usato per una leggera ombra sotto la card quando il gioco è attivo: Tombola rosso, Indovina la canzone viola, Undercover blu, Quiz verde acqua, Chi è più probabile arancio, Disegna e indovina rosa. |
| 2026-12-14 | ID PeerJS dell'host: `bisboccia-q7m2x9-<codice>`. Se il codice è già occupato sul server pubblico l'host ne prova un altro (fino a 10 tentativi). |
| 2026-12-14 | Il giocatore è riconosciuto dal nome (senza distinzione tra maiuscole e minuscole) più un identificativo del dispositivo salvato nel browser. Stesso nome da un altro dispositivo mentre il primo è collegato: rifiutato. |
| 2026-12-14 | Host e giocatori si scambiano un "ping" ogni 4 secondi; dopo 15 secondi di silenzio la connessione è considerata persa. Il giocatore si ricollega da solo (ogni 3 secondi e quando il telefono si riaccende). |
| 2026-12-14 | Durante la partita l'host può rimostrare codice e QR dalla barra in alto. Chiudere o ricaricare la pagina dell'host chiede conferma, perché la partita vive solo lì. |
| 2026-12-14 | Gioco temporaneo "Prova connessione" per verificare il collegamento tra dispositivi; si toglie quando arriva il primo gioco vero. |
| 2026-12-14 | Si provano tutti e tre i giochi proposti da Claude: Quiz a squadre, Chi è più probabile che…, Disegna e indovina. |

## Giochi

### Confermati (regole da definire nel dettaglio)

- **Tombola**: l'host è il tabellone. Ogni giocatore sceglie da 1 a n cartelle.
  Segnatura delle caselle automatica o manuale, idealmente scelta da ogni
  dispositivo (altrimenti un'unica impostazione per tutti). Con l'audio attivo
  si sente il numero e la frase della tombola romana (es. "il morto che parla").
- **Indovina la canzone**: parte un'anteprima di un brano (API di ricerca
  iTunes, anteprime di 30 secondi, senza chiavi); chi la riconosce preme il
  buzzer per fermarla e dice il titolo.
- **Undercover**: tutti hanno una parola, l'undercover ne ha una simile, uno ha
  la carta "Mr. White" senza parola.

### Proposti da Claude (da provare)

- **Quiz a squadre**: domande a risposta multipla sul telefono, punti a chi
  risponde giusto e più veloce.
- **Chi è più probabile che…**: esce una frase e tutti votano qualcuno del
  gruppo.
- **Disegna e indovina**: uno disegna sul telefono, il disegno compare sugli
  altri schermi, chi indovina prende punti.

## Domande aperte

Generali:
- Prefisso degli ID PeerJS e gestione del caso (raro) in cui un codice a 4 cifre
  è già occupato sul server pubblico.

Tombola:
- I numeri li estrae l'host premendo un bottone o escono da soli ogni tot secondi?
- Le vincite (ambo, terna, quaterna, cinquina, tombola) vanno verificate
  automaticamente o si dichiarano a voce?
- Numero massimo di cartelle per giocatore.
- Audio: voce sintetica del browser (gratis, qualità variabile) o file audio
  registrati? Quale elenco della smorfia/tombola romana usare?

Indovina la canzone:
- Verificare che l'API di iTunes funzioni dal browser (CORS) e su Vercel.
- Chi sceglie i brani: categorie già pronte (anni, generi) o l'host scrive un
  artista/tema?
- L'audio suona solo sul dispositivo host o su tutti?
- La risposta si dice a voce (l'host giudica) o si scrive/sceglie sul telefono?

Undercover:
- Conferma delle regole e numero di undercover/Mr. White in base ai giocatori.
- Votazione sul telefono o a voce? Elenco di coppie di parole in italiano da
  preparare.

## Da fare

Sequenza concordata il 2026-12-14:

- [x] Scheletro Vite + TypeScript vanilla, CLAUDE.md, README.md
- [x] Home con card dei giochi, ricerca e bottone "Casuale"
- [x] Connessione PeerJS: creazione partita, codice a 4 cifre, QR, ingresso, rientro
- [x] Sala d'attesa e gioco "Prova connessione"
- [x] Sviluppo locale con Docker
- [x] Primi commit, divisi per parti (li fa Gianmarco)
- [x] Revisione della grafica con Gianmarco (prima tornata)
- [ ] Test di collegamento telefono ↔ Mac in locale
- [ ] Commit e push della parte grafica
- [ ] Configurare il progetto su Vercel
- [ ] Provare il sito pubblico da PC e la connessione con il telefono
- [ ] Scegliere il primo gioco vero e definirne le regole
