# Mimo — regole

Regole concordate con Gianmarco il 2026-12-17.

## Ruoli

- **L'host sceglie se giocare** (come in Battuta finale):
  - **Non gioca**: il suo schermo fa da **tabellone** (meglio un PC o una TV):
    chi mima, categoria e numero di parole, timer grande, punti.
  - **Gioca**: è un giocatore come gli altri; timer e punti compaiono sui
    telefoni di tutti.
- **La parola la vede sempre e solo chi mima**, sul proprio telefono.
- **Giocatori**: da 3 a 12.

## Modalità (nella sala d'attesa, come nel Quiz)

- **Ognuno per sé** (predefinita).
- **A squadre**: 2–4 squadre a colori formate a caso, con "Rimescola"; l'host
  sposta un giocatore toccandolo. Indovina solo la squadra di chi mima e i
  punti vanno alla squadra.

## Impostazioni (prima di iniziare)

| Impostazione | Predefinito |
|--------------|-------------|
| Tempo per mimare | 90 secondi (oppure 60 o 120) |
| Giri | 2 (oppure 1 o 3); in ogni giro mimano tutti una volta |
| Categorie | tutte attive |

## Turno

1. Chi mima vede la parola sul telefono. Può **cambiarla una volta**, poi
   preme **"Via!"** e parte il timer.
2. Sullo schermo di tutti si vedono chi mima, la **categoria** e il **numero di
   parole** (es. "Film, 3 parole").
3. Gli altri indovinano **a voce**.
4. Chi mima preme **"Indovinato!"** e tocca il nome di chi ha indovinato (a
   squadre basta "Indovinato!"). Con **"Passo"** chiude il turno senza punti.
5. Il turno finisce con "Indovinato!", "Passo" o allo scadere del tempo. Per
   qualche secondo si vede la parola, poi tocca al prossimo.

## Punti

- **Chi indovina**: 2 punti. **Chi mima**: 1 punto se qualcuno indovina.
- A squadre: 2 punti alla squadra di chi mima.
- Tempo scaduto o "Passo": nessun punto. Niente punti in base alla velocità.
- A fine partita: classifica con il podio e festa, poi "Rigioca" (stesse
  impostazioni, punti azzerati) o "Cambia impostazioni".

## Parole

Scritte da noi in `src/games/mimo/words.ts`, **solo per famiglie**: circa 300
in 6 categorie (Film e cartoni, Mestieri, Animali, Azioni e sport, Oggetti,
Natale). Niente livelli di difficoltà. Nella stessa partita una parola non
esce due volte.

## Casi particolari

- Chi entra a partita iniziata parte da 0 punti, indovina subito e mima dal
  giro dopo (a squadre entra nella squadra più piccola).
- Se chi deve mimare si scollega prima del "Via!", dopo 20 secondi tocca al
  prossimo. Se si scollega mentre mima, il tempo continua: se torna in tempo
  può ancora premere "Indovinato!". In tutti e due i casi l'host può premere
  "⏭️ Salta il turno".
- Mentre si mima, il telefono di chi mima resta acceso da solo (dove il
  browser lo permette), così può stare appoggiato senza perdere la connessione.
- Se l'host ricarica la pagina, la partita riprende dal punto in cui era (il
  tempo del turno continua a scorrere).
- Chi si ricollega ritrova i suoi punti.
