# Bisboccia

Giochi di gruppo peer-to-peer nel browser: l'host crea la partita, gli altri
entrano con un codice o un QR.

Non serve installare app né creare account: basta aprire il sito sul telefono,
sul tablet o sul PC.

## Come si gioca

1. Una persona (l'host) apre il sito e sceglie un gioco.
2. Sullo schermo dell'host compaiono un codice a 4 cifre, un QR code e il
   bottone "📎 Condividi link" (Copia link, WhatsApp, Email e, sui telefoni,
   le altre app).
3. Gli altri aprono il sito sul proprio dispositivo e inseriscono il codice,
   inquadrano il QR con la fotocamera oppure aprono il link.
   Durante la partita codice, QR e link sono nel menu "Codice" in alto.
4. Quando ci sono tutti, l'host fa partire la partita.

I dispositivi si parlano direttamente tra loro (WebRTC): non c'è un server che
tiene i dati della partita.

Se un telefono perde la connessione (per esempio perché lo schermo si spegne)
si ricollega da solo; rientrando con lo stesso nome si ritrova il proprio posto.

La partita è salvata sul dispositivo per 6 ore. Se l'host ricarica la pagina,
la partita riprende da sola con lo stesso codice e i telefoni si ricollegano.
Se l'host torna alla home con "indietro" e riapre lo stesso gioco, gli viene
chiesto se continuare la partita. Un giocatore che torna alla home trova il
bottone "Rientra".

### Giochi

- **Tombola**: chi crea la partita fa da tabellone (meglio su un PC o un
  tablet), gli altri scelgono da 1 a 6 cartelle sul telefono, a caso o scegliendo
  il numero (le cartelle sono numerate da 1 a 90). Il tabellone
  estrae i numeri (a mano o in automatico ogni 5, 8 o 12 secondi) e una voce
  li chiama con le frasi della tombola romana. Si entra fino al primo numero
  estratto: codice e QR restano sullo schermo del tabellone fino ad allora. Ognuno può segnare i numeri da
  solo o lasciarli segnare in automatico; quando fai ambo, terna, quaterna,
  cinquina o tombola premi il bottone in basso e il gioco controlla. Regole
  complete in [`docs/giochi/tombola.md`](docs/giochi/tombola.md).

  La voce è quella italiana predefinita del browser del tabellone. Durante la
  partita si può scegliere se dice solo il numero o anche la frase.
- **Disegna e indovina**: chi crea la partita fa da schermo grande (meglio un
  PC o una TV) e non gioca. A turno un giocatore sceglie una parola e la
  disegna sul telefono; il disegno compare in tempo reale sullo schermo grande
  e gli altri scrivono la risposta sul proprio telefono. Da metà tempo
  escono le lettere della parola, in ordine casuale; più presto indovini, più punti prendi, e chi disegna
  prende punti per ogni giocatore che indovina. Regole complete in
  [`docs/giochi/disegna.md`](docs/giochi/disegna.md).
- **Sinco**: il gioco napoletano delle feste con le carte napoletane. Da 2 a
  10 giocatori, una cartella 5×5 a testa (10 cartelle fisse, assegnate a caso).
  Chi crea la partita estrae le carte e può scegliere se giocare anche lui con
  una cartella sul suo schermo. Si vincono Centro, Angoli, Rombo, Poker e
  Sinco (un lato o una diagonale completi), che chiude la partita. Le poste si
  gestiscono fuori dall'app. Regole complete in
  [`docs/giochi/sinco.md`](docs/giochi/sinco.md).
- **Dadi**: dadi 3D che rotolano davvero (con la fisica), da 1 a 6 a ogni
  lancio, per qualsiasi gioco da tavolo. Nella sala d'attesa si sceglie "Da
  solo" (si lancia su un dispositivo e si vede l'elenco dei lanci) oppure "Con
  gli altri": ognuno lancia dal proprio telefono, i dadi rotolano su tutti gli
  schermi e si vede la tabella del giro, con il totale di ognuno. Sui telefoni
  si può tirare scuotendo il telefono. Regole complete in
  [`docs/giochi/dadi.md`](docs/giochi/dadi.md).
- **Quiz a squadre**: chi crea la partita fa da schermo grande (meglio un PC
  o una TV) e non gioca. Nella sala d'attesa si sceglie "Ognuno per sé" o "A
  squadre" (da 2 a 4, formate a caso; l'host può rimescolarle o spostare un
  giocatore). Domanda e 4 risposte compaiono sullo schermo grande e sul
  telefono: chi risponde giusto prende da 100 a 50 punti, di più se è veloce;
  a squadre conta la media dei punti dei giocatori. Si scelgono le categorie
  (Natale, Cultura generale, Geografia, Storia, Scienza e natura, Cinema e TV,
  Musica, Sport, Cibo e cucina), il numero di domande e il tempo. Regole
  complete in [`docs/giochi/quiz.md`](docs/giochi/quiz.md).
- **Basket**: canestro in 3D; si tira trascinando il dito verso l'alto sul
  telefono. Nella sala d'attesa si sceglie "Con gli altri" (ognuno tira dal
  proprio telefono, tutti insieme; chi ospita gioca anche lui dal suo schermo,
  oppure toglie la spunta "Gioco anch'io" e il suo schermo fa da tabellone con
  tempo e classifica) oppure "Da solo" (si gioca su un dispositivo e si tiene
  il record). Difficoltà Facile (canestro fermo) o Difficile (il canestro si
  muove); partita a tempo (60 secondi) o a tiri (10 o 15). A ogni tiro
  cambiano distanza e angolo del canestro, uguali per tutti. Regole complete
  in [`docs/giochi/basket.md`](docs/giochi/basket.md).
- **Battuta finale** (da 3 a 10): ognuno ha 5 carte (oppure 3 o 7) con
  pezzi di frase. A turno un giudice pesca una frase con i puntini, gli altri
  scelgono dal telefono la carta che la completa meglio e il giudice sceglie
  la più divertente: chi l'ha giocata scarta la carta e fa il giudice dopo.
  Vince chi finisce per primo le carte. Chi crea la partita sceglie se giocare
  o se usare il suo schermo come tabellone. Regole complete in
  [`docs/giochi/battuta.md`](docs/giochi/battuta.md).
- **Mimo** (da 3 a 12): a turno uno vede una parola o un titolo sul telefono
  (film e cartoni, mestieri, animali, azioni e sport, oggetti, Natale) e la
  mima senza parlare; gli altri vedono solo la categoria e quante parole sono,
  e indovinano a voce. Chi mima preme "Via!" per far partire il tempo (60, 90
  o 120 secondi), può cambiare parola una volta e, quando qualcuno indovina,
  preme "Indovinato!" e tocca il suo nome: 2 punti a chi indovina e 1 a chi
  mima. Si gioca ognuno per sé o a squadre; chi crea la partita sceglie se
  giocare o fare da tabellone. Regole complete in
  [`docs/giochi/mimo.md`](docs/giochi/mimo.md).
- **Parole vietate** (da 4 a 12, a squadre): a turno uno spiega alla sua
  squadra la parola che vede sul telefono senza dire le 5 parole vietate
  scritte sotto. Le squadre avversarie vedono la stessa carta e premono
  "📢 Vietata!" se ne sentono una (−1). Un punto per ogni parola indovinata,
  fino a 3 "Passo" per turno, 60 secondi (oppure 45 o 90). Chi crea la partita
  sceglie se giocare o fare da tabellone. Regole complete in
  [`docs/giochi/vietate.md`](docs/giochi/vietate.md).
- **Chi è più probabile che…**: esce una frase (es. "…si addormenti durante il
  film di Natale?") e ognuno vota dal telefono chi del gruppo è più probabile,
  anche sé stesso. Un punto a chi vota il più votato; alla fine classifica e
  "titoli della serata". Voto segreto o palese, 10, 15 o 20 frasi; chi crea la
  partita sceglie se giocare o fare da tabellone. Regole complete in
  [`docs/giochi/probabile.md`](docs/giochi/probabile.md).
- **Prova connessione** (link in fondo alla home): ognuno preme un'emoji e
  tutti gli schermi la vedono. Serve a controllare che i dispositivi siano
  collegati.

In arrivo: Undercover.

## Sviluppo in locale (Docker)

In locale tutto gira in Docker: un container per il sito (porta 5210) e uno
per il server PeerJS di prova (porta 5211). Sul Mac non serve installare
Node.js. In produzione il sito è su Vercel (vedi sotto).

### Configurazione iniziale (una volta sola)

1. Installa [Docker Desktop](https://www.docker.com/products/docker-desktop/)
   e aprilo: deve restare acceso mentre lavori (icona della balena nella barra
   in alto).
2. Clona il progetto:

   ```bash
   git clone https://github.com/Gianmarco-Leone/bisboccia.git
   cd bisboccia
   ```

3. Avvia il container:

   ```bash
   docker compose up
   ```

   La prima volta Docker scarica l'immagine di Node e il container installa
   le dipendenze: ci vuole qualche minuto. Quando nei log compare
   `Local: http://localhost:5210/` il sito è pronto.
4. Apri [http://localhost:5210](http://localhost:5210).

In locale i dispositivi si trovano tramite il server PeerJS del container
`bisboccia-peerjs`, così puoi fare tutte le prove che vuoi. Il sito pubblicato
usa invece il server pubblico di PeerJS.

### Sviluppo di tutti i giorni

1. Apri Docker Desktop e, nella cartella del progetto, avvia:

   ```bash
   docker compose up -d     # -d = in background, il terminale resta libero
   ```

2. Apri [http://localhost:5210](http://localhost:5210) e modifica i file con
   il tuo editor. **Non serve rilanciare nessuna build**:
   - le modifiche al CSS compaiono subito, senza ricaricare la pagina;
   - le modifiche a TypeScript e HTML fanno ricaricare la pagina da sola.

   Quando la pagina si ricarica, la partita aperta in quella scheda riprende
   da sola con lo stesso codice.
3. Se c'è un errore di TypeScript o di sintassi, Vite lo mostra direttamente
   nel browser e nei log (`docker logs bisboccia -f`).
4. A fine lavoro:

   ```bash
   docker compose down
   ```

Dopo un `git pull` che ha cambiato `package.json`, basta riavviare con
`docker compose down` e `docker compose up -d`: all'avvio il container
reinstalla le dipendenze da solo.

### Comandi utili Docker

| Comando | Cosa fa |
|---------|---------|
| `docker compose up` | Avvia il server di sviluppo su `http://localhost:5210` mostrando i log. |
| `docker compose up -d` | Come sopra, ma in background. |
| `docker compose down` | Ferma e rimuove il container. |
| `docker logs bisboccia -f` | Segue i log del container in tempo reale (`Ctrl+C` per uscire). |
| `docker compose restart` | Riavvia il container (es. se qualcosa si è bloccato). |
| `docker compose run --rm bisboccia npm run build` | Controlla i tipi TypeScript e crea la versione da pubblicare in `dist/`, come fa Vercel. |
| `docker compose run --rm bisboccia npm install <pacchetto>` | Aggiunge una dipendenza (aggiorna `package.json` e `package-lock.json`); poi riavvia il container. |
| `docker compose down -v` | Ferma il container e cancella anche il volume con `node_modules`: al prossimo avvio le dipendenze vengono reinstallate da zero. |

### Se qualcosa non va

- **Il browser non si aggiorna quando salvo un file**: ricarica la pagina a mano
  una volta; se continua, riavvia con `docker compose restart`. Se il problema
  resta, va attivato il controllo periodico dei file in Vite (`usePolling`).
- **`Port 5210 is already in use`**: un altro programma usa la porta 5210.
  Fermalo, oppure cambia `5210` nel `docker-compose.yml` (in tutti e tre i
  punti).
- **"Non riesco a creare la partita" in locale**: controlla che il server PeerJS
  di prova sia acceso con `docker logs bisboccia-peerjs`; se non c'è, lancia
  `docker compose up -d`.
- **`Port 5211 is already in use`**: cambia `5211` nel `docker-compose.yml` (in
  tutti i punti).
- **"Non riesco a creare la partita" sul sito pubblicato, ma internet funziona**: il server pubblico
  di PeerJS può bloccare per un po' la tua rete se riceve troppe richieste.
  Per controllare apri <https://0.peerjs.com/peerjs>: se dice "You are being
  rate limited" (errore 1015) è questo. Chiudi le schede del gioco aperte,
  aspetta qualche minuto e riprova; se hai fretta usa l'hotspot del telefono.
- **Errori strani sulle dipendenze**: `docker compose down -v` e poi
  `docker compose up`.

### Provare con più giocatori

- **Sullo stesso computer**: apri il sito in più schede o finestre del browser.
  Una fa da host, le altre entrano con il codice. Ogni finestra è un giocatore
  a sé: basta scrivere un nome diverso in ognuna.
- **Con il telefono** (telefono e Mac sulla stessa rete Wi-Fi):
  1. trova l'indirizzo IP del Mac con `ipconfig getifaddr en0` (da qui in
     poi `<IP_MACCHINA>`); può cambiare da un giorno all'altro;
  2. **anche sul Mac** apri il sito da `http://<IP_MACCHINA>:5210` e non da
     `localhost`: il QR mostrato dall'host usa l'indirizzo della pagina, quindi
     così punta all'indirizzo giusto;
  3. dal telefono inquadra il QR, oppure apri lo stesso indirizzo e scrivi il
     codice.

  L'indirizzo "Network" che Vite stampa nei log è quello interno del
  container: dal telefono non funziona, usa l'IP del Mac.

## Pubblicazione su Vercel

Il sito è statico e viene pubblicato gratis su [Vercel](https://vercel.com)
con il piano **Hobby** (uso personale, nessuna carta di credito).

### Configurazione (una volta sola)

1. Vai su [vercel.com/signup](https://vercel.com/signup), scegli
   **Hobby** e registrati con **Continue with GitHub**.
2. Quando Vercel chiede l'accesso a GitHub, installa la sua app e dai accesso
   **solo al repository `bisboccia`** (opzione "Only select repositories").
3. Dalla dashboard: **Add New… → Project**, poi **Import** accanto a
   `bisboccia`.
4. Controlla le impostazioni (Vercel le riconosce da solo):
   - **Framework Preset**: Vite
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: nessuna
5. Premi **Deploy** e aspetta un minuto. Alla fine Vercel mostra l'indirizzo
   pubblico, del tipo `https://bisboccia.vercel.app` (se il nome è già preso
   aggiunge un suffisso).

### Come si aggiorna

- Ogni `git push` su `main` pubblica in automatico la nuova versione.
- Ogni altro branch riceve un indirizzo di **anteprima** tutto suo: utile per
  provare le modifiche dal telefono prima di unirle a `main`.
- Lo stato delle pubblicazioni e gli eventuali errori di build si vedono nella
  scheda **Deployments** del progetto su Vercel.

Prima di fare push conviene controllare che la build passi anche in locale:

```bash
docker compose run --rm bisboccia npm run build
```

### Provare il sito pubblico

1. Apri l'indirizzo di Vercel sul PC e crea una partita.
2. Dal telefono inquadra il QR (qui funziona sempre, perché l'indirizzo è
   pubblico) oppure apri lo stesso indirizzo e scrivi il codice.
3. Per ora conviene che tutti siano collegati a una rete Wi-Fi: con i dati
   mobili (4G/5G) a volte il collegamento diretto tra dispositivi non riesce,
   perché servirebbe un server TURN che al momento non usiamo (dettagli in
   [`docs/ROADMAP.md`](docs/ROADMAP.md), "Limiti noti").
