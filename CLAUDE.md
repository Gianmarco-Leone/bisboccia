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
- Questo file traccia regole e decisioni; `docs/ROADMAP.md` le cose da fare.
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
| Pacchetto npm `peer` 1.0.2 (server PeerJS, solo in Docker) | Segnalazione durante lo sviluppo locale | Open source, licenza MIT, gratuito. Gira sul Mac: nessun account e nessun costo. |
| Cloudflare Realtime TURN (deciso, non ancora attivo) | Server ponte per chi gioca con i dati mobili | 1.000 GB al mese gratuiti, poi 0,05 $/GB. Richiede un metodo di pagamento (PayPal) e non ha un tetto di spesa automatico: lo mettiamo noi nella funzione `api/turn.ts` (blocco a 500 GB al mese). Piano completo in `docs/task/turn-cloudflare.md`. |
| STUN Google (`stun.l.google.com`) | Collegare i dispositivi attraverso i router | Gratuito, impostato in `src/net.ts`. |
| Librerie npm `peerjs`, `qrcode`, `vite`, `typescript` | Codice | Open source (MIT / Apache-2.0). |
| Caratteri Press Start 2P e Rubik (presi dai pacchetti Fontsource, file in `public/fonts/`) | Grafica in stile sala giochi | Gratuiti, licenza SIL Open Font License 1.1: si possono usare e distribuire anche dentro il sito. Nessun servizio esterno a runtime. |
| API di ricerca iTunes (**non usata**, verificato il 2026-12-16) | Anteprime per "Indovina la canzone" (gioco scartato) | Gratuita e senza chiave, ma i termini Apple (performance-partners.apple.com/search-api) permettono le anteprime "solo per promuovere i contenuti dello store e non per scopi di intrattenimento", accanto a un badge "Download on iTunes". Un gioco a quiz non rientra. Stessa cosa per Spotify (i termini vietano i quiz senza permesso scritto). |

## Struttura del codice

```
src/
  main.ts            avvio: home, ingresso se l'URL ha ?code=1234, ripresa dell'host con ?partita=host
  games.ts           elenco dei giochi (titolo, emoji, descrizione, giocatori min/max)
  windows.ts         altre finestre dello stesso browser: quali nomi stanno già usando
  net.ts             connessione PeerJS: classi Host e Client, messaggi, ping
  util.ts            piccole funzioni comuni (render, nome salvato, uscita)
  session.ts         partita salvata nel browser (host e giocatore), valida 6 ore
  celebrate.ts       festa a schermo per le vincite (coriandoli, festoni, emoji), solo CSS
  share.ts           bottone "Condividi link" (Copia, WhatsApp, Email, altre app)
  voice.ts           voce italiana predefinita del browser (Web Speech API)
  style.css          tutto lo stile (palette e caratteri in cima)
  screens/           home, creazione partita e sala d'attesa (host), ingresso (giocatori)
  games/index.ts     cornice comune dei giochi (barra in alto, uscita)
  games/<gioco>.ts   giochi piccoli: un file con la parte host e la parte giocatore
  games/tombola/     giochi più grandi: una cartella
    data.ts          frasi, generazione delle cartelle, controllo delle vincite
    shared.ts        tipi dei messaggi e pezzi di interfaccia comuni
    host.ts          tabellone: stato della partita, estrazione, verifica vincite, voce
    client.ts        giocatore: scelta cartelle, segnatura, dichiarazione vincite
  games/disegna/     Disegna e indovina
    words.ts         elenco delle parole
    shared.ts        tipi dei messaggi, disegno delle linee, classifica
    host.ts          schermo grande: turni, timer, lettere, punti, tela
    client.ts        telefono: scelta della parola, tela e strumenti, risposte
  games/sinco/       Sinco (data.ts carte e cartelle, shared.ts tipi e disegno, host.ts, client.ts)
  games/dadi/        Dadi (dice3d.ts tavolo 3D con fisica, shared.ts tipi e pannello, host.ts, client.ts)
  games/quiz/        Quiz a squadre (questions.ts categorie e domande, shared.ts tipi e pezzi comuni,
                     host.ts schermo grande con domande, tempo e punti, client.ts telefono)
  games/battuta/     Battuta finale (cards.ts frasi e risposte; shared.ts tipi e schermata del giocatore, usata
                     anche dall'host che gioca; host.ts mazzi, mani, turni e tabellone; client.ts telefono)
  games/mimo/        Mimo (words.ts categorie e parole; shared.ts tipi e schermata del giocatore, usata anche
                     dall'host che gioca; host.ts turni, tempo e punti, tabellone; client.ts telefono)
  games/vietate/     Parole vietate (cards.ts carte con le 5 parole vietate; shared.ts tipi, cicalino e schermata
                     del giocatore, usata anche dall'host che gioca; host.ts squadre, turni, tempo e punti, tabellone; client.ts telefono)
  games/basket/      Basket (physics.ts fisica del tiro e misure; court.ts campo 3D con three.js, caricato solo aprendo il gioco;
                     play.ts conteggio dei tiri; shared.ts tipi, posizioni e classifica;
                     player.ts schermata di chi tira, usata dal telefono e dall'host che gioca;
                     host.ts tabellone, host che gioca o "Da solo"; client.ts telefono)
  games/probabile/  Chi è più probabile che… (phrases.ts frasi; shared.ts tipi e schermata del giocatore, usata anche
                     dall'host che gioca; host.ts frasi, voti e punti, tabellone; client.ts telefono)
```

`public/fonts/` contiene i due caratteri (Press Start 2P e Rubik, licenza SIL OFL) con le loro licenze.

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
| 2026-12-14 | Si può entrare anche a partita iniziata (nella Tombola poi cambiato: solo fino al primo numero, vedi sotto): in Tombola, Quiz, Chi è più probabile e Disegna e indovina si entra subito (nella Tombola i numeri già usciti vengono segnati in automatico, nei giochi a punti si parte da zero); in Undercover si aspetta il round successivo. |
| 2026-12-14 | Chi perde la connessione e rientra con lo stesso nome ritrova il proprio stato (cartelle, punti). |
| 2026-12-14 | Ambiente di sviluppo: **Docker** (Gianmarco non vuole Node sul Mac). Solo `docker-compose.yml` con il servizio `bisboccia` su `node:22-alpine`, senza Dockerfile; cartella montata in `/app` e `node_modules` in un volume anonimo; Vite sulla porta **5210** (5173 e 5203 sono usate da altri progetti, evitare le 51xx). Produzione: Vercel. |
| 2026-12-14 | Test dal telefono: si apre il sito anche sul Mac da `http://<IP del Mac>:5210` (non `localhost`), così il QR punta all'indirizzo giusto. |
| 2026-12-14 | Il QR contiene l'indirizzo del sito con il codice (es. `/?code=1234`): si legge con la fotocamera del telefono, l'app non deve accedere alla fotocamera. |
| 2026-12-14 | Vercel: produzione dal branch `main`, un'anteprima automatica per ogni branch o pull request. |
| 2026-12-14 | Dipendenze: solo `peerjs` e `qrcode` (QR generato in locale). Dal 2026-12-16 anche `three` e `cannon-es` (MIT): `three` per Dadi e Basket, `cannon-es` solo per i Dadi. |
| 2026-12-14 | Icone dei giochi: emoji, niente immagini. I giochi non ancora pronti si vedono nella home con l'etichetta "In arrivo" e non si possono aprire; "Casuale" sceglie solo tra quelli pronti. |
| 2026-12-14 | Descrizione della home: "La festa è pronta, mancano solo i giocatori." (per il momento). |
| 2026-12-14 | "Prova connessione" non è una card: è un piccolo link di servizio in fondo alla home. "Casuale" è disattivato finché non c'è almeno un gioco pronto. |
| 2026-12-14 | Ingresso con codice nella home: una riga compatta "Hai un codice? [1234] Entra". |
| 2026-12-14 | Tutti i colori dell'app sono variabili CSS nel blocco "Palette" in cima a `src/style.css`. |
| 2026-12-14 | Ogni gioco ha un proprio colore (`color` in `src/games.ts`) usato per una leggera ombra sotto la card quando il gioco è attivo: Tombola rosso, Indovina la canzone viola, Undercover blu, Quiz verde acqua, Chi è più probabile arancio, Disegna e indovina rosa. |
| 2026-12-14 | ID PeerJS dell'host: `bisboccia-q7m2x9-<codice>`. Se il codice è già occupato sul server pubblico l'host ne prova un altro (fino a 10 tentativi). |
| 2026-12-14 | Il giocatore è riconosciuto dal nome (senza distinzione tra maiuscole e minuscole) più un identificativo del dispositivo salvato nel browser. Stesso nome da un altro dispositivo mentre il primo è collegato: rifiutato. |
| 2026-12-14 | Host e giocatori si scambiano un "ping" ogni 4 secondi; dopo 15 secondi di silenzio la connessione è considerata persa. Il giocatore si ricollega da solo (ogni 3 secondi e quando il telefono si riaccende). |
| 2026-12-14 | Durante la partita l'host può rimostrare codice e QR dalla barra in alto (nella Tombola solo fino al primo numero estratto). |
| 2026-12-14 | La partita è salvata nel browser per 6 ore (`src/session.ts`), sia sull'host sia sul giocatore. Refresh dell'host: riprende da solo con lo stesso codice (pagina `?partita=host`; se il codice risulta ancora occupato riprova per circa 40 secondi) e i giocatori si ricollegano da soli. "Indietro" del browser: si torna alla home; riaprendo lo stesso gioco l'host sceglie "Continua" o "Nuova partita"; aprendo un gioco diverso la partita salvata si cancella. Il giocatore che ricarica rientra da solo; in home vede "Sei in una partita: Rientra". "Esci" e "Annulla" cancellano la partita salvata. Non c'è più l'avviso prima di chiudere la pagina. |
| 2026-12-14 | Barra in alto dei giochi: "← Home" torna alla home lasciando la partita salvata (l'host la riprende riaprendo il gioco, il giocatore con "Rientra"); "Chiudi partita" (host) ed "Esci" (giocatore) la chiudono. |
| 2026-12-14 | Tombola, tabellone su PC e tablet: tutto in una schermata senza scroll; colonna dei comandi a sinistra (larghezza fissa), tabellone a destra dimensionato sull'altezza dello schermo, numeri in proporzione al tabellone. Tablet in verticale: comandi su due colonne sopra il tabellone. |
| 2026-12-15 | Link della partita da condividere: bottone "📎 Condividi link" in sala d'attesa, nelle impostazioni della Tombola e nel menu "Codice ▾" della barra in alto. Apre un menu con Copia link, WhatsApp (link `wa.me`, nessun servizio nostro), Email e, dove il browser lo permette (telefoni, https), "Altre app…". |
| 2026-12-15 | Disegna e indovina, lettere: in ordine casuale, la prima a metà tempo e le altre a intervalli tempo rimasto / lettere rimaste; durante il turno escono tutte tranne l'ultima (che coinciderebbe con la fine). Sostituisce il limite di un terzo. |
| 2026-12-15 | Tombola: "Vincite automatiche" si attiva anche durante la partita (e controlla subito). Ogni vincita, automatica o dichiarata, fa partire una festa a schermo su tabellone e telefoni (`src/celebrate.ts`, senza librerie) e mette in pausa l'estrazione automatica. |
| 2026-12-15 | **Disegna e indovina collaudato**: Gianmarco l'ha provato con più dispositivi, anche sul sito pubblicato su Vercel. |
| 2026-12-15 | **Tombola collaudata**: Gianmarco ha completato tutti i test con più dispositivi, comprese vincite automatiche in partita e festa. Resta aperta solo la revisione delle "frasi per famiglie" (roadmap). |
| 2026-12-15 | Home: prima le card dei giochi pronti, poi quelle in arrivo, coperte da un velo trasparente con "Prossimamente". Aggiunte le card (in arrivo) di Dadi 3D e Sinco. |
| 2026-12-15 | Sulle card della home c'è il numero di giocatori (es. "2–12 giocatori"), preso da `minPlayers`/`maxPlayers`. |
| 2026-12-15 | URL: si resta con i parametri (`?code=1234`, `?partita=host`) invece di percorsi tipo `/tombola/host`: funzionano senza configurare riscritture su Vercel e bastano per refresh e QR. |
| 2026-12-15 | Disegna e indovina: regole in `docs/giochi/disegna.md`. L'host è solo lo schermo grande; il disegno si vede solo lì; risposte scritte sul telefono; 3 parole tra cui scegliere; punti anche a chi disegna. |
| 2026-12-14 | Tombola: si entra solo fino al primo numero estratto; chi era già in partita può sempre rientrare. Vale solo per la Tombola (ogni gioco decide con `host.canJoin`). |
| 2026-12-15 | Voce: si usa la voce italiana predefinita del browser, a velocità normale; tolta la scelta della voce (nessuna piaceva). Niente voci esterne a pagamento. Il tabellone sceglie se la voce dice solo il numero o anche la frase, anche durante la partita. |
| 2026-12-15 | Sinco: regole in `docs/giochi/sinco.md`. 10 cartelle 5×5 fisse (seme `sinco`), una a testa assegnata a caso, massimo 10 giocatori. Vincite Centro, Angoli, Rombo, Poker, Sinco (solo 4 lati e 2 diagonali), in qualsiasi ordine; il Sinco chiude la partita. Soldi gestiti fuori dall'app. L'host sceglie se giocare (la sua cartella si vede sul tabellone). Stesse meccaniche della Tombola: segnatura automatica o manuale, "Ho vinto!" con controllo, vincite automatiche, pari merito, voce, festa, ingresso solo fino alla prima carta. Carte disegnate in CSS: solo numero (A, 2…10) e seme, niente lettere F/C/R né figure; semi con emoji, denari come moneta d'oro in CSS. I colori delle vincite sulla cartella sono un'opzione di ogni dispositivo (accesi di partenza). Il limite di 10 conta anche l'host: se l'host non gioca entrano 9 giocatori. |
| 2026-12-15 | Segnatura a mano (Tombola e Sinco): si possono segnare solo i numeri o le carte già usciti; toccando gli altri la casella fa una piccola scossa (`nope` in `src/util.ts`). Togliere un segno si può sempre. |
| 2026-12-15 | **Sinco collaudato**: Gianmarco l'ha provato con più dispositivi ed è pienamente funzionante. |
| 2026-12-16 | Dadi: regole in `docs/giochi/dadi.md`. Dadi 3D con **three.js** (grafica) e **cannon-es** (fisica), librerie MIT gratuite; scartata dice-box (pesante, ferma dal 2024). Il tavolo (`dice3d.ts`) si scarica solo aprendo i Dadi (import dinamico, circa 160 KB compressi). La fisica è simulata tutta prima e poi riprodotta: così sugli altri dispositivi il disegno del dado viene girato perché si fermi sugli stessi numeri di chi ha tirato. Modalità scelta nella sala d'attesa (`modes` in `src/games.ts`, generico): "Da solo" (niente codice né giocatori, elenco dei lanci) o "Con gli altri" (ognuno lancia dal suo telefono, anche l'host; giro con l'ultimo lancio di ognuno e totale più piccolo; "Nuovo giro" e "Azzera totali"). Da 1 a 6 dadi a 6 facce, scelti su ogni dispositivo. "Scuoti il telefono per tirare" su ogni telefono (su iPhone chiede il permesso). |
| 2026-12-16 | **Dadi collaudati**: Gianmarco li ha provati con più dispositivi e vanno bene (anche le proporzioni sul telefono: tavolo grande, risultato e comandi compatti). |
| 2026-12-16 | **TURN: Cloudflare Realtime TURN + una piccola funzione Vercel** (`/api/turn`). Unica eccezione al "sito completamente statico": la funzione custodisce la chiave segreta Cloudflare (variabile d'ambiente solo su Vercel, mai nel frontend) e restituisce ai browser credenziali temporanee. Motivi: Cloudflare è un'azienda quotata (NYSE: NET), 1.000 GB gratis al mese (poi 0,05 $/GB), STUN gratuito; per i nostri messaggi i consumi sono di pochi MB a serata. Contro l'abuso della funzione: credenziali brevi, risposta solo al nostro sito, controllo consumi in dashboard. Scartati: Metered (termini pensati per aziende, chiave pubblica nel frontend, quasi nessuna recensione indipendente; resta piano B), ExpressTURN (nessuna ragione sociale dichiarata), Twilio (nessuna quota gratuita), Xirsys (500 MB/mese), TURN di PeerJS (volontario, senza garanzie). Da verificare alla creazione dell'account se Cloudflare chiede la carta. Dettagli tecnici: credenziali da 12 ore, riusate nel browser per metà durata; tre indirizzi TURN (UDP 3478, TCP 80, TLS 443); la funzione risponde solo a richieste dal nostro sito (`Sec-Fetch-Site`); se `/api/turn` non risponde si usa solo lo STUN. Sostituisce le decisioni TURN del 2026-12-14 e le variabili `VITE_TURN_*`. |
| 2026-12-16 | TURN, aggiornamento: Cloudflare Realtime chiede un metodo di pagamento e oggi non ha un tetto di spesa (solo avvisi email; il blocco automatico esiste solo per Workers e Durable Objects). Metered scartato definitivamente: i suoi termini (punto 2.2) vietano account "for personal, family or household purposes". Si resta su Cloudflare con difese nostre: blocco a 500 GB al mese nella funzione (legge i consumi dalle statistiche Cloudflare), avviso di spesa a 1 $, credenziali da 12 ore, solo richieste dal nostro sito. **Lavoro in pausa**: il codice è stato tolto dal repository e messo da parte; tutto il piano, il codice e la guida Cloudflare/Vercel sono in `docs/task/turn-cloudflare.md` (cartella `docs/task/` non versionata). Per riprendere: "lavora docs/task/turn-cloudflare.md". |
| 2026-12-16 | Nuove card "In arrivo" nella home: **Mimo**, **Parole vietate** (il gioco delle parole proibite), **Mercante in fiera** e **Puntini puntini** (il gioco delle frasi da completare descritto da Gianmarco). Per i giochi in commercio si usano nomi nostri. Il "Quizzone di Natale" non è un gioco a sé: diventa la categoria "Natale" del Quiz a squadre. Idee e domande aperte in `docs/ROADMAP.md`. |
| 2026-12-21 | **Mercante in fiera tolto** dalla lista dei giochi in arrivo (card e documenti), su richiesta di Gianmarco. Le regole annotate restano in `docs/ROADMAP.md` → "Giochi scartati". |
| 2026-12-16 | **Indovina la canzone scartato**: l'API iTunes non è usabile (i termini vietano l'uso per intrattenimento) e la musica "da fuori", con l'host che fa il DJ da un'altra app, non piace. Tolta la card; regole discusse e motivi in `docs/ROADMAP.md` → "Giochi scartati". |
| 2026-12-17 | **Basket**: regole in `docs/giochi/basket.md`. Si tira dal proprio telefono; modalità "Da solo" o "Con gli altri" (da 1 a 12, schermo di chi ospita solo tabellone, classifica finale anche sui telefoni sotto il campo). Facile (canestro fermo) / Difficile (canestro che scorre), stessa sequenza di posizioni per tutti; "A tempo" 60 s (dopo un errore si ritenta dalla stessa posizione) o "A tiri" 10/15. Canvas 2D e fisica scritta da noi, nessuna libreria nuova, import dinamico. |
| 2026-12-17 | Basket, prima versione: card "Basket" (🏀) pronta, modalità "Con gli altri" (prima) e "Da solo". Telefoni in allenamento (tiri che non contano) finché la partita non parte; chi entra a partita iniziata si allena e gioca dalla prossima. Il telefono manda solo l'esito di ogni tiro; a tempo contano ancora le palle in volo per 2 secondi dopo lo scadere. Da solo si salva il record per ogni combinazione di difficoltà e partita. Campo sempre 3:4 così il tiro è uguale su ogni dispositivo. La forza e gli aiuti al tiro sono in `PARAMS` in `src/games/basket/physics.ts` (velocità del canestro che si muove: `MOVE_SPEED` in `court.ts`). La sala d'attesa ora abilita "Inizia" in modalità da soli anche senza giocatori. |
| 2026-12-17 | Basket più facile, **senza esiti decisi in anticipo** (la palla segue sempre la fisica): misure da sala giochi (anello di raggio 0,30 m invece di 0,23, palla 0,115), ferro e tabellone più morbidi (rimbalzo 0,35 e 0,40), parabola più alta (entra più dall'alto), gesto meno sensibile (l'errore del dito arriva alla palla al 35% di lato e al 22% in profondità), canestro da 2,5 a 6 metri invece che da 3 a 7,5. Al simulatore, con un dito impreciso, i canestri passano da circa il 10–25% al 33–82% (più alto da vicino). Fisica spostata in `physics.ts`, separata dal disegno, così si può riusare per il 3D. |
| 2026-12-17 | Basket in 3D: si può fare con three.js (già usato dai Dadi, nessuna libreria nuova, circa 160 KB in più alla prima apertura, condivisi con i Dadi); fisica e regole restano le stesse, cambia solo il disegno. Si fa dopo, come step separato, quando la difficoltà in 2D va bene. |
| 2026-12-17 | **Basket in 3D** fatto: campo con three.js (luci, ombre, palla che gira, tabellone illuminato, retina che si muove), stessa fisica (`physics.ts`) e stesse regole del 2D, stessa telecamera (orizzonte un po' sotto la metà), quindi il tiro si sente uguale. Scritte sopra il campo (3-2-1, "CANESTRO!", "CIUFF!", suggerimento) in HTML, scia del dito su un canvas 2D sopra il 3D. three.js è un pezzo a parte condiviso con i Dadi (circa 134 KB compressi, scaricato una volta sola); il campo del Basket pesa circa 4 KB. Sui telefoni lenti la palla va comunque alla velocità giusta (fino a 10 fotogrammi al secondo). |
| 2026-12-17 | Quiz a squadre: regole in `docs/giochi/quiz.md`. L'host è lo schermo grande e non gioca; domanda e 4 risposte anche sul telefono. Modalità nella sala d'attesa: "Ognuno per sé" o "A squadre" (2–4 squadre a colori, formate a caso con "Rimescola", l'host sposta un giocatore toccandolo; punteggio di squadra = media dei suoi giocatori). Domande scritte da noi in `src/games/quiz/questions.ts`, nessun servizio esterno: 9 categorie (Natale, Cultura generale, Geografia, Storia, Scienza e natura, Cinema e TV, Musica, Sport, Cibo e cucina), circa 30 domande ciascuna, una domanda non si ripete finché non sono uscite tutte. Impostazioni: categorie (tutte), 10/**15**/20 domande, 15/**20**/30 secondi. Risposta non modificabile; la domanda finisce allo scadere o quando hanno risposto tutti; risposta giusta da 100 a 50 punti in base alla velocità, niente penalità; dopo 8 secondi domanda successiva in automatico, con "Pausa" e "Avanti". |
| 2026-12-17 | **Grafica in stile sala giochi** (proposta con anteprima, approvata da Gianmarco). Solo tema scuro: sfondo notte blu-viola (`#15102e`) con alone in cima e, nella home, una griglia luminosa in prospettiva in basso. Insegna "BISBOCCIA" in carattere pixel con alone rosa neon. Bottoni "da cabinato": angoli arrotondati (non più a pillola) e rilievo sotto che si abbassa quando li premi; il principale è giallo (`#ffd23f`) con testo scuro. Codice della partita in pixel giallo luminoso. Card dei giochi con bordo acceso come un neon nel colore del gioco (schiarito in CSS, `--game-color` resta in `src/games.ts`); quelle in arrivo restano spente. Quiz: le 4 risposte sono bottoni pieni colorati (viola, verde acqua, arancio, rosa) con testo bianco; la propria risposta ha una cornice chiara, la giusta diventa verde. Sinco: carta segnata in rosa neon, per non confonderla con il giallo del "Centro". Il QR resta nero su bianco e la tela di Disegna resta bianca. Caratteri gratuiti con licenza SIL OFL, salvati in `public/fonts/` (nessuna libreria npm né servizio esterno): **Press Start 2P** solo per insegna, codice, pallina della Tombola e lettere del Quiz; **Rubik** per tutto il resto. Dimensioni dei testi invariate, niente scritte lampeggianti. Sostituisce l'ombra leggera delle card del 2026-12-14. |
| 2026-12-17 | Tombola, ingresso (impostazioni e tabellone, finché si può entrare cioè fino al primo numero): in cima il bottone "📎 Condividi link" e sotto una tendina "🔢 Codice e QR" (stessa grafica del riquadro, bordo tratteggiato e codice pixel), **chiusa all'inizio**; resta aperta o chiusa come l'ha lasciata l'host anche quando la pagina si ridisegna. Nel tabellone su PC codice e QR sono un po' più piccoli per stare nella colonna di sinistra, e lo spazio tra le 6 cartelle del tabellone è passato da `1cqi` a `1.6cqi`. Sinco per ora resta con il riquadro sempre aperto. |
| 2026-12-17 | **Battuta finale** (era "Puntini puntini"): regole in `docs/giochi/battuta.md`. Genere delle frasi da completare (tipo Cards Against Humanity / Apples to Apples) con nome, carte e grafica nostri; regola di Gianmarco: chi vince il turno scarta la carta e fa il giudice dopo, vince chi finisce le carte. Chi non vince cambia la carta giocata con una nuova. L'host sceglie se giocare: se non gioca il suo schermo fa da tabellone, se gioca tutto compare sugli schermi di tutti. Da 3 a 10 giocatori, 3/**5**/7 carte a testa, un solo spazio per frase, niente timer, risposte anonime in ordine casuale, primo giudice a caso. Carte solo per famiglie, scritte da noi (circa 100 frasi e 300 risposte). |
| 2026-12-17 | Battuta finale, prima versione: card pronta (🤭). Il giocatore tocca una carta (si vede già dentro la frase) e conferma con "Gioca questa carta"; la carta giocata non si cambia. Il giudice tocca una risposta e conferma con "Scelgo questa"; le risposte compaiono da sole solo quando hanno scelto tutti (richiesta di Gianmarco: il giudice non può anticipare; non si aspetta chi è scollegato o entrato a turno iniziato). Dopo il turno chi ha vinto preme "Pesca la frase" (dal tabellone "Prossima frase"). Ingresso sempre aperto. Le frasi non hanno "di", "a", "da", "in", "su" davanti allo spazio e le risposte hanno l'articolo, così stanno bene insieme; a inizio frase la risposta prende la maiuscola. 100 frasi e 302 risposte. |
| 2026-12-17 | **Mimo**: regole in `docs/giochi/mimo.md`. L'host sceglie se giocare (se non gioca fa da tabellone); la parola la vede solo chi mima. Modalità "Ognuno per sé" o "A squadre" come nel Quiz. Si indovina a voce; chi mima preme "Indovinato!" e tocca chi ha indovinato, oppure "Passo". 2 punti a chi indovina, 1 a chi mima, niente punti di velocità. Una parola per turno, cambiabile una volta, timer da "Via!": 60/**90**/120 s, giri 1/**2**/3, da 3 a 12 giocatori. Circa 300 parole nostre per famiglie in 6 categorie (Film e cartoni, Mestieri, Animali, Azioni e sport, Oggetti, Natale), scelte nelle impostazioni; a tutti si mostrano categoria e numero di parole. |
| 2026-12-17 | Mimo, prima versione: card pronta (🎭), modalità "Ognuno per sé" e "A squadre" (almeno 2 giocatori per squadra). Ordine di chi mima fissato a inizio giro, a squadre alternando le squadre; chi entra dopo mima dal giro dopo. Dopo il turno la parola si vede 6 secondi, poi si va avanti da soli. Chi mima tiene lo schermo acceso (Wake Lock del browser, nessuna libreria). Se chi deve mimare è scollegato prima del "Via!" il turno salta dopo 20 secondi; mentre mima il tempo continua; l'host ha "Salta il turno". La parola cambiata non riesce nella stessa partita. 303 parole in `src/games/mimo/words.ts`, da far rileggere a Gianmarco. |
| 2026-12-21 | Tombola, bug corretto: se il tabellone fa a pari merito la vincita appena dichiarata da un giocatore (es. ambo), il suo bottone dice "Dichiara ambo (pari merito) sul tabellone" e non più "Dichiara terna". Il testo segue la stessa regola del controllo: propone il pari merito solo se le cartelle del tabellone hanno davvero quella vincita, altrimenti la vincita in palio. |
| 2026-12-21 | Basket "Con gli altri": **anche l'host può giocare** (richiesta di Gianmarco). Come in Mimo e Battuta finale: l'host scrive il nome quando crea la partita (anche se poi sceglie "Da solo") e nelle impostazioni c'è "Gioco anch'io da questo schermo", **spuntata di partenza**. Se gioca, sul suo schermo c'è il campo come sui telefoni (allenamento prima di "Inizia", stesso 3-2-1 e stessa sequenza di posizioni) e sotto il campo classifica in diretta e "Termina partita", poi podio con "Rigioca" e "Cambia impostazioni". Se toglie la spunta lo schermo fa solo da tabellone come prima. Si può iniziare anche senza altri giocatori. La schermata di chi tira è in `src/games/basket/player.ts`, condivisa con il telefono. |
| 2026-12-21 | **Parole vietate**: regole in `docs/giochi/vietate.md`. Sempre a squadre (2–4, a caso con "Rimescola", l'host sposta i giocatori), da 4 a 12 giocatori, almeno 2 per squadra. L'host sceglie se giocare; se non gioca il tabellone non mostra mai la carta. Chi spiega vede parola e 5 vietate, "Via!", 45/**60**/90 s, "Indovinata!" (+1) e "Passo" (massimo 3 per turno, senza penalità). Le squadre avversarie vedono la carta e hanno "📢 Vietata!": −1 e carta dopo, subito al tocco; il cicalino è un suono generato dal browser (Web Audio, nessun file) con vibrazione. Allo scadere la carta in corso non conta; riepilogo del turno per 8 secondi. Giri 1/**2**/3 alternando le squadre. 321 carte nostre per famiglie in `src/games/vietate/cards.ts`, un solo mazzo. |
| 2026-12-22 | Parole vietate, **lancio prima del "Via!"** (richiesta di Gianmarco, al posto del dado del gioco da tavolo): chi spiega preme "🎲 Lancia" e nel campo accanto scorrono "Standard" e "Tempo doppio", rallentando, per 3 secondi; si fermano su una delle due, metà e metà, decisa dall'host. "Tempo doppio" = il doppio del tempo impostato. Lancio obbligatorio e una volta sola per turno; "Via!" resta spento finché le parole non si fermano. Il campo e il risultato si vedono su tutti i telefoni e sul tabellone. |
| 2026-12-22 | **Collaudati** da Gianmarco con più dispositivi: Parole vietate (compreso il lancio), Quiz a squadre, Battuta finale e Mimo. Chi è più probabile che… era già collaudato il 2026-12-21. La prova sul sito pubblicato su Vercel non è ancora segnata. |
| 2026-12-21 | **Chi è più probabile che…**: regole in `docs/giochi/probabile.md`. L'host sceglie se giocare o fare da tabellone; da 3 a 12 giocatori. Esce una frase, ognuno vota dal telefono un giocatore (anche sé stesso), niente timer ma chi ospita può mostrare i risultati senza aspettare. **1 punto a chi vota il più votato** (anche a pari merito). Voto segreto di partenza (solo i conteggi), opzione "Voto palese". Partite da 10, 15 o 20 frasi; alla fine classifica e "titoli della serata" (per ognuno la frase in cui ha preso più voti). Circa 150 frasi nostre, solo per famiglie, in `src/games/probabile/phrases.ts`. |
| 2026-12-21 | Creazione della partita bloccata con internet funzionante: il server pubblico PeerJS limitava la rete di Gianmarco (HTTP 429, Cloudflare 1015). I tentativi automatici di ricollegarsi ora raddoppiano l'attesa fino a 60 secondi (host da 1 s, giocatore da 3 s) invece di ripetersi a ritmo fisso; il messaggio d'errore distingue internet assente da servizio che non risponde, e l'errore vero va in Console. |
| 2026-12-22 | Più finestre dello stesso browser = giocatori diversi. Prima condividevano nome e partita salvati: la seconda entrava come la prima, e le due si rubavano il posto ricollegandosi a ripetizione. Ora si parlano con `BroadcastChannel` (`src/windows.ts`) per non proporre un nome già in uso, la sessione del giocatore è anche in `sessionStorage`, e chi viene sostituito riceve `replaced` e si ferma. |
| 2026-12-22 | Sviluppo locale: server PeerJS nostro in Docker (servizio `peerjs`, porta **5211**), chiesto da Gianmarco per non far scattare il blocco 429 durante le prove. Lo usa solo `npm run dev` (`import.meta.env.DEV` + `VITE_PEER_PORT`); il sito pubblicato resta statico e usa il server pubblico. |
| 2026-12-14 | Niente server TURN per ora. Il TURN gratuito di PeerJS è stato chiuso a fine 2023, quindi chi è in 4G/5G (CGNAT) spesso non riesce a entrare: si gioca sulla stessa Wi-Fi o su reti che permettono il collegamento diretto. Non è tra le cose da fare: è segnalato in `docs/ROADMAP.md` → "Limiti noti". |
| 2026-12-14 | TURN rimandato di nuovo: resta tra i "Limiti noti" della roadmap, con la raccomandazione (Metered Free) e il motivo per cui Cloudflare è scartato. Il codice legge già un TURN opzionale dalle variabili d'ambiente `VITE_TURN_URLS`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`: senza variabili si usa solo lo STUN di Google. |
| 2026-12-14 | Gioco temporaneo "Prova connessione" per verificare il collegamento tra dispositivi; si toglie quando arriva il primo gioco vero. |
| 2026-12-14 | Ordine di lavoro: prima la Tombola, poi gli altri giochi. |
| 2026-12-14 | Tombola: anche chi fa il tabellone scrive il proprio nome, perché è un giocatore a tutti gli effetti (vince con le 6 cartelle del tabellone). |
| 2026-12-14 | Regole della Tombola concordate: vedi `docs/giochi/tombola.md`. Ogni gioco ha le sue regole in `docs/giochi/<gioco>.md`. |
| 2026-12-14 | Si provano tutti e tre i giochi proposti da Claude: Quiz a squadre, Chi è più probabile che…, Disegna e indovina. |

## Giochi

### Confermati (regole da definire nel dettaglio)

- **Tombola**: l'host è il tabellone. Ogni giocatore sceglie da 1 a n cartelle.
  Segnatura delle caselle automatica o manuale, idealmente scelta da ogni
  dispositivo (altrimenti un'unica impostazione per tutti). Con l'audio attivo
  si sente il numero e la frase della tombola romana (es. "il morto che parla").
- **Undercover**: tutti hanno una parola, l'undercover ne ha una simile, uno ha
  la carta "Mr. White" senza parola.

### Chiesti da Gianmarco (in arrivo, regole da definire)

- **Basket** (in 3D, collaudato da Gianmarco il 2026-12-17): tiro a
  canestro con il dito, 1 punto a canestro. Regole in `docs/giochi/basket.md`.
- **Mimo**: uno mima la parola che vede sul telefono, gli altri indovinano.
  Regole in `docs/giochi/mimo.md`. **Collaudato** da Gianmarco il
  2026-12-22.
- **Parole vietate**: far indovinare una parola alla propria squadra senza
  dire le parole vietate. Regole in `docs/giochi/vietate.md`.
  **Collaudato** da Gianmarco il 2026-12-22, compreso il lancio "Standard /
  Tempo doppio".
- **Battuta finale** (era "Puntini puntini"): si completa una frase con una
  delle proprie carte; chi fa ridere di più il giudice scarta la carta e fa il
  giudice dopo. Vince chi resta senza carte. Regole in `docs/giochi/battuta.md`.
  **Collaudato** da Gianmarco il 2026-12-22.

### Proposti da Claude (da provare)

- **Quiz a squadre** (collaudato da Gianmarco il 2026-12-22): domande a risposta multipla sul
  telefono, ognuno per sé o a squadre, punti a chi risponde giusto e più
  veloce. Regole in `docs/giochi/quiz.md`.
- **Chi è più probabile che…**: esce una frase e tutti votano qualcuno del
  gruppo. Regole in `docs/giochi/probabile.md`. **Collaudato** da Gianmarco il
  2026-12-21.
- **Disegna e indovina**: uno disegna sul telefono, il disegno compare sugli
  altri schermi, chi indovina prende punti.

## Cose da fare

La lista delle cose da fare, i prossimi passi, le idee e le domande aperte sui
giochi sono in [`docs/ROADMAP.md`](docs/ROADMAP.md). Va letta a inizio sessione
insieme a questo file e aggiornata quando qualcosa si fa o si decide.
