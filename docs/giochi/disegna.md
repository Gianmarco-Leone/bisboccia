# Disegna e indovina — regole

Regole concordate con Gianmarco il 2026-12-15.

## Ruoli

- **Host = schermo grande**, non gioca (meglio un PC o una TV). Mostra il
  disegno in tempo reale, la parola nascosta con le lettere che escono, il
  timer, la classifica a destra e i tentativi di risposta.
- **Giocatori** (da 2 a 12): a turno uno disegna sul proprio telefono, gli
  altri scrivono le risposte sul proprio. Il disegno si vede **solo sullo
  schermo grande**.

## Impostazioni (prima di iniziare)

| Impostazione | Predefinito |
|--------------|-------------|
| Tempo per disegnare | 60 secondi (oppure 45, 90, 120) |
| Giri | 2 (oppure 1 o 3); in ogni giro disegnano tutti una volta |

## Turno

1. A chi disegna compaiono **3 parole**: ne sceglie una (15 secondi, poi si
   prende la prima).
2. Disegna con matita (6 colori), tratto sottile o grosso, gomma e "Cancella
   tutto".
3. Gli altri scrivono le risposte. Maiuscole, accenti, spazi e punteggiatura
   non contano. Le risposte sbagliate compaiono sullo schermo grande; quelle
   giuste no (si vede solo "Marco ha indovinato!").
4. **Lettere**, in ordine casuale: la prima esce a metà tempo, le altre a
   intervalli uguali, pari a tempo rimasto / lettere rimaste. L'ultima
   coinciderebbe con la fine del turno, quindi durante il turno escono tutte
   tranne una. Esempi con 60 secondi: "uva" → lettere a 30 e 45 secondi;
   "casa" → a 30, 40 e 50 secondi.
5. Il turno finisce allo scadere del tempo, oppure prima se hanno indovinato
   tutti. Per qualche secondo si vede la parola, poi tocca al prossimo.

## Punti

- **Chi indovina**: da 100 a 20. Si parte da 20 + 80 × (secondi rimasti /
  tempo totale) e si tolgono 10 punti per ogni lettera già uscita; minimo 20.
- **Chi disegna**: 25 punti per ogni giocatore che indovina.
- A fine partita: classifica con il podio, poi "Rigioca" (stesse impostazioni,
  punti azzerati) o "Cambia impostazioni".

## Casi particolari

- Chi entra a partita iniziata parte da 0 punti, può già indovinare e disegna
  dal giro dopo.
- Se chi disegna si scollega, il suo turno finisce (o salta, se stava ancora
  scegliendo la parola).
- Se lo schermo grande ricarica la pagina, la partita riprende **in pausa**
  con i punti salvati: quando i telefoni si sono ricollegati si preme
  "Riprendi" e il turno interrotto ricomincia da capo.

## Parole

Circa 300 parole italiane facili da disegnare, adatte anche ai bambini
(animali, cibo, casa, vestiti, luoghi, natura, trasporti, oggetti, feste), in
`src/games/disegna/words.ts`. Nella stessa partita una parola non esce due
volte.
