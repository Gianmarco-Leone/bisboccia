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
- [x] Quiz a squadre: prova di Gianmarco con più dispositivi (completata il 2026-12-22)
- [x] **Basket**: regole concordate (`docs/giochi/basket.md`, 2026-12-17)
- [x] Basket: prima versione (2026-12-17)
- [x] Basket: prima prova di Gianmarco (forza ok, troppo difficile) e canestro più facile (2026-12-17)
- [x] Basket: nuova prova di Gianmarco, la difficoltà va bene (2026-12-17)
- [x] Basket in 3D con three.js (2026-12-17)
- [x] Basket 3D: prova di Gianmarco, tutto ok (2026-12-17)
- [x] Basket: anche l'host può giocare "Con gli altri" (2026-12-21)
- [x] Basket: prova di Gianmarco con l'host che gioca e almeno un telefono (2026-12-21)
- [x] **Battuta finale** (era Puntini puntini): regole concordate (`docs/giochi/battuta.md`, 2026-12-17)
- [x] Battuta finale: prima versione (2026-12-17)
- [x] Battuta finale: prova di Gianmarco con più dispositivi (completata il 2026-12-22)
- [x] **Mimo**: regole concordate (`docs/giochi/mimo.md`, 2026-12-17)
- [x] Mimo: prima versione (2026-12-17)
- [x] Mimo: prova di Gianmarco con più dispositivi (completata il 2026-12-22)
- [x] **Parole vietate**: regole concordate (`docs/giochi/vietate.md`) e prima versione (2026-12-21)
- [x] Parole vietate: prova di Gianmarco con più dispositivi, compreso il lancio standard / tempo doppio (completata il 2026-12-22)
- [ ] Parole vietate: rileggere le carte (`src/games/vietate/cards.ts`)
- [ ] Mimo: rileggere le parole (`src/games/mimo/words.ts`)
- [x] **Chi è più probabile che…**: regole concordate (`docs/giochi/probabile.md`) e prima versione (2026-12-21)
- [x] Chi è più probabile che…: prova di Gianmarco con più dispositivi (completata il 2026-12-21)
- [ ] Chi è più probabile che…: rileggere le frasi (`src/games/probabile/phrases.ts`)
- [ ] Battuta finale: rileggere frasi e risposte (`src/games/battuta/cards.ts`)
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

### Mercante in fiera (2026-12-21)

- Tolto dalla lista su richiesta di Gianmarco. Note che avevamo preso:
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

## Domande aperte sui giochi

### Undercover

- Conferma delle regole e numero di undercover/Mr. White in base ai giocatori.
- Votazione sul telefono o a voce? Elenco di coppie di parole in italiano da
  preparare.
