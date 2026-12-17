# Battuta finale — regole

Regole concordate con Gianmarco il 2026-12-17. Gioco delle frasi da completare,
con un nome e dei contenuti nostri (genere: frasi con lo spazio vuoto e carte
risposta). La regola "chi vince scarta e vince chi finisce le carte" è di
Gianmarco.

## Ruoli

- **L'host sceglie se giocare** (come nel Sinco):
  - **Non gioca**: il suo schermo fa da **tabellone** (meglio un PC o una TV):
    frase, chi deve ancora scegliere, risposte, chi ha vinto il turno e quante
    carte restano a ognuno.
  - **Gioca**: è un giocatore come gli altri, con la sua mano sul suo schermo;
    non c'è tabellone e tutto (frase, risposte, risultato) compare sugli schermi
    di tutti.
- **Giocatori**: da 3 a 10. Come nel Sinco il limite di 10 conta anche l'host:
  se l'host non gioca entrano 9 giocatori. Ognuno gioca dal
  proprio telefono. Frase e risposte compaiono **sempre anche sul telefono**.

## Impostazioni (prima di iniziare)

| Impostazione | Predefinito |
|--------------|-------------|
| Carte a testa | 5 (oppure 3 o 7) |

## Turno

1. Un giocatore fa il **giudice** (il primo è scelto a caso) e pesca una frase
   con i puntini, es. "Il regalo più strano che ho ricevuto è …".
2. Gli altri scelgono dal telefono una propria carta da mettere al posto dei
   puntini. Si vede chi ha già scelto, ma non cosa. Niente timer.
3. Solo quando hanno scelto tutti le risposte compaiono **anonime e in ordine
   casuale**, una alla volta, già inserite nella frase. Il giudice non può
   anticipare. Non si aspetta chi è scollegato (altrimenti il turno resterebbe
   fermo) né chi è entrato a turno iniziato.
4. Il giudice tocca dal suo telefono la risposta che lo ha fatto ridere di più.
   Si svela di chi è ogni risposta.
5. **Chi vince scarta la carta** (scende di una carta) e fa il giudice al turno
   dopo. **Chi non vince** scarta la carta giocata e **ne pesca una nuova**,
   così la mano cambia e non resta sempre uguale.

## Fine della partita

- **Vince il primo che resta senza carte.** Festa e classifica (carte rimaste),
  poi "Rigioca" o "Cambia impostazioni".

## Carte

- Scritte da noi in `src/games/battuta/cards.ts`, **solo per famiglie**:
  circa 100 frasi e 300 risposte, da far rileggere a Gianmarco.
- **Un solo spazio per frase.**
- Una frase non si ripete finché non sono uscite tutte; quando le risposte
  finiscono si rimescolano quelle scartate.

## Casi particolari

- Chi entra a partita iniziata riceve le sue carte e gioca dal turno dopo.
- Chi si ricollega ritrova la sua mano.
- Se il giudice si scollega, il turno passa al giocatore dopo.
