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
- [x] Card "In arrivo" di Mimo, Parole vietate, Mercante in fiera e Puntini puntini; il Quizzone di Natale diventa una categoria del Quiz a squadre (2026-12-16)
- [x] Indovina la canzone: regole discusse, **gioco scartato** (2026-12-16)
- [x] **Dadi 3D**: regole (`docs/giochi/dadi.md`) e prima versione
- [x] Dadi: prova di Gianmarco con più dispositivi (completata il 2026-12-16)
- [x] **Sinco**: regole (`docs/giochi/sinco.md`) e prima versione
- [x] Sinco: prova di Gianmarco con più dispositivi (completata il 2026-12-15)
- [x] **Quiz a squadre**: regole (`docs/giochi/quiz.md`) e prima versione (2026-12-17)
- [ ] Quiz a squadre: prova di Gianmarco con più dispositivi
- [x] **Basket**: regole concordate (`docs/giochi/basket.md`, 2026-12-17)
- [x] Basket: prima versione (2026-12-17)
- [x] Basket: prima prova di Gianmarco (forza ok, troppo difficile) e canestro più facile (2026-12-17)
- [x] Basket: nuova prova di Gianmarco, la difficoltà va bene (2026-12-17)
- [x] Basket in 3D con three.js (2026-12-17)
- [x] Basket 3D: prova di Gianmarco, tutto ok (2026-12-17)
- [ ] Quiz a squadre: rileggere le domande (`src/games/quiz/questions.ts`), soprattutto quelle di Natale
- [x] Link da condividere e numero di giocatori sulle card
- [x] La partita sopravvive al refresh e all'"indietro" (host e giocatori)
- [x] Tombola: tabellone in una pagina, ingresso solo fino al primo numero,
      voce che dice solo il numero o anche la frase

## Idee

- (vuoto per ora)

## Giochi scartati

### Indovina la canzone (2026-12-16)

- L'API di iTunes non si può usare: i termini Apple permettono le anteprime
  solo per promuovere lo store, non per intrattenimento. Spotify vieta i quiz
  senza permesso scritto.
- Con la musica "da fuori" (l'host fa il DJ con un'altra app e mette in pausa a
  mano) l'app non conosce il titolo e non controlla la musica: a Gianmarco non
  piace, quindi il gioco è scartato.
- Se si riprende: l'unica strada legale vista con onda vera e stop automatico
  è usare file audio presenti sul dispositivo dell'host. Regole già concordate:
  30 s, buzzer con ordine di arrivo all'host, 10 s per rispondere, risposta al
  microfono con scrittura di riserva e tolleranza agli errori, chi sbaglia
  riprova con penalità, punto solo per il titolo, 10 brani.

## Domande aperte sui giochi

### Mimo

- **Idea**: a turno un giocatore riceve sul telefono una parola o un titolo
  (film, mestiere, animale, oggetto…) e la mima senza parlare; gli altri
  indovinano a voce. Timer sullo schermo grande.
- Domande aperte: a squadre o ognuno per sé? Chi decide che la risposta è
  giusta (chi mima preme "Indovinato!" e sceglie chi ha indovinato)? Punti a
  chi indovina e a chi mima? Categorie e difficoltà da scegliere?

### Parole vietate

- **Idea** (sul modello del gioco delle parole proibite, con nome nostro): due
  squadre. Chi spiega vede sul telefono una parola da far indovinare e 4–5
  parole vietate che non può dire. La squadra avversaria vede la carta e preme
  il cicalino se sente una parola vietata. Un minuto a turno, un punto per ogni
  parola indovinata, si può passare.
- Domande aperte: squadre fatte a caso o scelte dall'host? Quanti "passo" per
  turno? Penalità per il cicalino? Elenco delle carte da preparare in italiano.

### Mercante in fiera

- **Regole classiche**: due mazzi uguali di carte illustrate. Il banditore
  mette all'asta le carte del primo mazzo e ognuno compra quelle che vuole.
  Dal secondo mazzo si mettono da parte, coperte, alcune carte vincenti (di
  solito 3, con premi diversi). Poi si girano una alla volta le carte rimaste
  del secondo mazzo: chi ha la carta uguale la perde. Durante il gioco ci si
  possono vendere e scambiare le carte. Alla fine si scoprono le carte vincenti
  e chi ha le carte uguali vince i premi.
- **Idea per l'app**: l'host fa da banditore e da schermo, ognuno vede le sue
  carte sul telefono; asta e scambi dal telefono. Soldi e premi gestiti fuori
  dall'app (come nel Sinco) oppure con fiches virtuali.
- Domande aperte: illustrazioni delle carte (emoji? disegni nostri?), quante
  carte e quante vincenti, come si fa l'asta (rilanci dal telefono o a voce
  con l'host che assegna), come si fanno gli scambi.

### Puntini puntini

- **Regole descritte da Gianmarco** (nome nostro, per non usare quello di
  giochi in commercio): ognuno pesca un certo numero di carte con parole o
  frasi. A turno un giocatore pesca dal mazzo una carta con una frase e dei
  puntini di sospensione; gli altri scelgono tra le proprie carte quella da
  mettere al posto dei puntini. Chi ha pescato sceglie la risposta che lo ha
  fatto ridere di più: chi l'ha giocata scarta quella carta e diventa il
  prossimo a pescare. **Vince chi resta per primo senza carte.**
- **Idea per l'app**: la frase compare sullo schermo grande e sui telefoni;
  ognuno sceglie la carta dal telefono; le risposte si mostrano anonime e in
  ordine casuale, così chi giudica non sa di chi sono.
- Domande aperte: quante carte a testa all'inizio? Una frase con due spazi
  vuole due carte o una carta con una coppia di parole? Le carte non scelte
  tornano in mano a tutti (solo il vincitore scarta)? Contenuti: per famiglie,
  per adulti o entrambi (scelta dell'host)? Elenco di frasi e risposte da
  scrivere in italiano.

### Undercover

- Conferma delle regole e numero di undercover/Mr. White in base ai giocatori.
- Votazione sul telefono o a voce? Elenco di coppie di parole in italiano da
  preparare.
