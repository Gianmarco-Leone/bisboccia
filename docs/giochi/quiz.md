# Quiz a squadre — regole

Regole concordate con Gianmarco il 2026-12-17.

## Ruoli

- **Host = schermo grande**, non gioca (meglio un PC o una TV). Mostra la
  domanda con le 4 risposte, il timer, chi ha già risposto e la classifica.
- **Giocatori** (da 1 a 12): rispondono dal proprio telefono. Domanda e
  risposte compaiono **anche sul telefono**, così si gioca anche senza vedere
  bene lo schermo grande.

## Modalità (nella sala d'attesa)

- **👤 Ognuno per sé**: classifica dei singoli giocatori.
- **👥 A squadre**: l'host sceglie quante squadre (2, 3 o 4) prima di iniziare.
  L'app le forma a caso; "Rimescola" le rifà, e toccando un giocatore lo si
  sposta nella squadra dopo. Squadre: 🔴 Rossi, 🔵 Blu, 🟢 Verdi, 🟡 Gialli.
  Ognuno risponde dal proprio telefono; il punteggio della squadra è la
  **media** dei punti dei suoi giocatori (arrotondata), così una squadra più
  numerosa non vince solo perché è più grande. Servono almeno 2 giocatori.

## Impostazioni (prima di iniziare)

| Impostazione | Predefinito |
|--------------|-------------|
| Categorie | tutte (almeno una) |
| Domande per partita | 15 (oppure 10 o 20) |
| Tempo per rispondere | 20 secondi (oppure 15 o 30) |

Categorie: 🎄 Natale, 🧠 Cultura generale, 🌍 Geografia, 🏛️ Storia,
🔬 Scienza e natura, 🎬 Cinema e TV, 🎵 Musica, ⚽ Sport, 🍝 Cibo e cucina.

## Domanda

1. Compaiono la domanda e 4 risposte (in ordine casuale), ognuna con il suo
   colore e la sua lettera (A, B, C, D).
2. Ognuno tocca una risposta sul telefono. **Una risposta data non si
   cambia.** Sullo schermo grande si vede chi ha già risposto, ma non cosa.
3. La domanda finisce allo scadere del tempo, oppure prima se hanno risposto
   tutti i giocatori collegati.
4. Si vede la risposta giusta, chi ha scelto cosa, i punti presi e la
   classifica. Dopo 8 secondi parte da sola la domanda successiva; lo schermo
   grande ha "Pausa" (ferma il conto alla rovescia) e "Avanti".

## Punti

- **Risposta giusta**: da 100 a 50 punti. Si parte da 100 e si scende in modo
  continuo fino a 50 allo scadere del tempo (100 − 50 × tempo passato / tempo
  totale, arrotondato).
- Risposta sbagliata o nessuna risposta: 0 punti, nessuna penalità.
- I punti si sommano quando si svela la risposta.
- A fine partita: festa e classifica con il podio (in modalità squadre:
  classifica delle squadre e, sotto, quella dei giocatori), poi "Rigioca"
  (stesse impostazioni e squadre, punti azzerati) o "Cambia impostazioni".

## Casi particolari

- Chi entra a partita iniziata parte da 0 punti e risponde già alla domanda
  successiva (o a quella in corso); a squadre va nella squadra più piccola.
- Chi rientra con lo stesso nome ritrova i suoi punti e la sua squadra.
- Se lo schermo grande ricarica la pagina, la partita riprende **in pausa**
  con i punti salvati: quando i telefoni si sono ricollegati si preme
  "Riprendi" e la domanda interrotta ricomincia da capo.

## Domande

Scritte da noi in italiano, adatte a tutta la famiglia, circa 30 per
categoria, in `src/games/quiz/questions.ts`. Nessun servizio esterno. Nella
stessa partita (e nelle partite rigiocate dopo) una domanda non esce due
volte finché non sono state usate tutte quelle delle categorie scelte.
Vanno ricontrollate da Gianmarco prima delle feste.
