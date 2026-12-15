# Tombola — regole

Regole concordate con Gianmarco il 2026-12-14.

## Ruoli

- **Host = tabellone.** Chi crea la partita scrive il proprio nome (è una
  persona e compare con quel nome nelle vincite). Non ha cartelle proprie: le
  sue "cartelle" sono le 6 del tabellone (blocchi di 3 righe × 5 colonne: 1-5/11-15/21-25,
  6-10/16-20/26-30, e così via). Sul tabellone i numeri si segnano sempre da
  soli. Anche l'host può dichiarare le vincite.
- **Giocatori**: entrando scelgono quante cartelle vogliono, da 1 a 6.

## Ingresso

- Si entra solo **fino al primo numero estratto**. Fino ad allora il
  tabellone mostra codice e QR (nelle impostazioni e sopra l'estrazione); dopo
  il primo numero spariscono e chi prova a entrare legge "La partita è già
  iniziata: non si può più entrare."
- Chi era già in partita e ha perso la connessione può sempre rientrare.
- Chi entra prima del primo numero sceglie le cartelle tra quelle libere.
- Con "Rigioca uguale" o "Cambia configurazione" si riapre l'ingresso fino al
  primo numero della nuova partita.

## Cartelle

- Cartelle classiche: 3 righe × 9 colonne, 15 numeri, 5 per riga; la colonna
  indica la decina (1-9, 10-19, …, 80-90).
- **Mazzo di 90 cartelle numerate** da 1 a 90, fatto di 15 serie da 6: dentro
  una serie nessun numero si ripete. Sopra ogni cartella c'è "Cartella N".
- Il mazzo è generato da un **seme**: stesso seme, stesse cartelle (la 23 è
  sempre la stessa). Il seme di default è nel codice (`DEFAULT_SEED` in
  `src/games/tombola/data.ts`): cambiandolo cambia il mazzo per tutti.
- **Genera nuove cartelle** (tabellone, prima di iniziare): crea un mazzo nuovo
  che sostituisce quello di prima e resta salvato sul dispositivo del
  tabellone per le partite successive.
- **Scelta**: ogni giocatore sceglie quante cartelle vuole (1-6, assegnate a
  caso) oppure apre "Scegli tu" e tocca i numeri delle cartelle che vuole
  dalla griglia 1-90. Si può cambiare finché il tabellone non inizia.
- **Niente doppioni**: una cartella presa da un giocatore appare occupata per
  gli altri.
- Cartelle di serie diverse possono avere qualche numero in comune.
- Il tabellone mostra in piccolo chi ha quali cartelle.
- "Rigioca uguale" tiene le stesse cartelle; "Cambia configurazione" permette
  di sceglierne altre.

## Estrazione

- L'host preme **Estrai** (bottone grande).
- **Estrazione automatica**, che l'host può accendere e spegnere in
  qualsiasi momento durante la partita. Intervallo predefinito 5 secondi,
  modificabile in 8 o 12 secondi. Quando qualcuno dichiara una vincita
  valida l'estrazione automatica si mette in pausa da sola.
- Il tabellone mostra tutti i numeri usciti, l'ultimo numero in grande con la
  sua frase, e la lista delle vincite.

## Segnatura dei numeri

- Ogni dispositivo sceglie **automatica** o **manuale**, e può cambiare in
  qualsiasi momento durante la partita (es. passare a manuale per correggere).
- In manuale si tocca la casella per segnarla o togliere il segno.
- Per le vincite conta solo quello che è segnato **e** già estratto.
- Chi rientra dopo una disconnessione ritrova i suoi segni.

## Vincite

- In ordine: ambo, terna, quaterna, cinquina (2, 3, 4, 5 numeri sulla stessa
  riga di una cartella) e tombola (tutti i 15 numeri di una cartella).
- Il giocatore preme il bottone della vincita (es. **Ambo!**) e il gioco
  controlla che sia vera. Se non è vera, gli altri non vedono niente e lui
  riceve un avviso.
- Si può dichiarare solo la vincita in corso, cioè la più bassa non ancora
  assegnata. Se nessuno ha dichiarato l'ambo e un giocatore ha già tre numeri
  sulla stessa riga, dichiara l'ambo; la terna resta per il turno dopo.
- **Più vincitori**: vincono tutti quelli che dichiarano una vincita valida
  prima che venga estratto il numero successivo. Impostazione dell'host:
  "Vincono tutti" (predefinita) oppure "Solo il primo".
- Ogni vincita viene annunciata su tutti gli schermi (e a voce sull'host)
  con una festa: coriandoli, festoni ed emoji che cadono e una scritta
  grande. Sul telefono di chi ha vinto compare "Hai fatto ambo!" con una
  festa più ricca; anche la tombola ha una festa più ricca per tutti.
- **Vincite automatiche** (impostazione, spenta di default, attivabile sia
  prima di iniziare sia durante la partita; attivandola il tabellone
  controlla subito): dopo ogni
  estrazione il tabellone controlla da solo tutte le cartelle (contando tutti i
  numeri usciti, anche se non segnati) e assegna la vincita in palio a chi ce
  l'ha, senza bisogno di premere niente. Con "Solo il primo" e più vincitori
  sullo stesso numero ne viene scelto uno a caso. Dichiarare a mano resta
  comunque possibile.
- **Tombolino** (seconda tombola): spento di default, l'host può attivarlo.
  Se è attivo, dopo la tombola si continua finché un altro giocatore completa
  una cartella.
- **Fine partita**: dopo la tombola (o il tombolino) la partita finisce e
  l'host sceglie:
  - **Rigioca uguale**: stessi giocatori, stesse cartelle, stessa
    configurazione;
  - **Cambia configurazione**: ognuno può scegliere di nuovo quante cartelle
    vuole, le cartelle vengono generate da capo e l'host può cambiare le
    impostazioni.
- **Cambio di tabellone**: se un altro vuole fare il tabellone si apre una
  nuova partita con lui come host (nuovo codice), senza passaggi di consegne.

## Impostazioni dell'host

Si scelgono prima di iniziare e si possono cambiare tra una partita e l'altra
(l'estrazione automatica anche durante):

| Impostazione | Predefinito |
|--------------|-------------|
| Estrazione automatica | spenta, intervallo 5 s (oppure 8 s, 12 s) |
| Più vincitori | vincono tutti (oppure solo il primo) |
| Tombolino | spento |
| Frasi | originali (oppure per famiglie) |
| Audio (voce) | acceso, si può spegnere anche durante la partita |
| La voce dice anche le frasi | acceso, si può cambiare anche durante la partita |
| Vincite automatiche | spente, si possono attivare anche durante la partita |

## Audio

- Solo sull'host, attivabile/disattivabile. Usa la voce del browser (Web
  Speech API, gratuita, già presente nei dispositivi).
- Usa la voce italiana predefinita del browser, senza possibilità di
  sceglierne un'altra.
- A ogni estrazione dice il numero e la frase, es. "Quarantasette. Morto che
  parla.", oppure solo il numero: si sceglie nelle impostazioni ("La voce dice
  anche le frasi") e anche durante la partita ("Dice le frasi"). La frase
  resta comunque scritta sullo schermo.

## Frasi della tombola romana

Fonte: elenco della Tombola Tiburtina pubblicato da
[RomaToday](https://www.romatoday.it/eventi/cultura/tombola-tiburtina-numeri.html).
Dove ci sono due varianti ("o") in gioco si usa la prima.

Di default si usano le frasi originali, anche quelle volgari. Con
l'impostazione **"Frasi per famiglie"** le frasi della colonna "Per famiglie"
sostituiscono le originali (dove la colonna è vuota resta l'originale). Le
sostituzioni vengono dalla smorfia napoletana tradizionale. **(da rivedere
con Gianmarco)**

| N. | Frase | Per famiglie |
|----|-------|--------------|
| 1 | lu più rossu o pippetto |  |
| 2 | luddù |  |
| 3 | baciu oppure cazzetta | il bacio |
| 4 | bara o beccamorti |  |
| 5 | la mano |  |
| 6 | la befana o stupido che sei |  |
| 7 | i dolori o er padre |  |
| 8 | l'occhiali o chinotto |  |
| 9 | le scarpe o le commari |  |
| 10 | merluzzo e baccalà o pasta e ceci |  |
| 11 | i zeppetti |  |
| 12 | la dozzina |  |
| 13 | fortuna o il diavolo |  |
| 14 | san Valentino |  |
| 15 | i belli |  |
| 16 | se dice ma nun se fa | la fortuna |
| 17 | la desgrazzia |  |
| 18 | er sangue |  |
| 19 | mbriacò |  |
| 20 | la festa |  |
| 21 | la primavera |  |
| 22 | le carrozzelle |  |
| 23 | bucio de' culo | lo scemo |
| 24 | la vigilia |  |
| 25 | Natale |  |
| 26 | Santo Stefano |  |
| 27 | co' l'innocenti so' finite le feste e li quattrini |  |
| 28 | er prete |  |
| 29 | pozzi cascà |  |
| 30 | spigni che c'entra |  |
| 31 | ogni giorno ne capita uno |  |
| 32 | er pesciarolo |  |
| 33 | l'anni de Cristo |  |
| 34 | la coccia |  |
| 35 | gabbia de matti |  |
| 36 | er ballo |  |
| 37 | er frate |  |
| 38 | la battilonda |  |
| 39 | er cappio ar collo |  |
| 40 | la gallina canta |  |
| 41 | er cortello |  |
| 42 | er caffè |  |
| 43 | le campanelle |  |
| 44 | le ricottelle |  |
| 45 | er vino bono |  |
| 46 | i sordi |  |
| 47 | morto che parla |  |
| 48 | oggi li conto e domani te li porto |  |
| 49 | la ciccia |  |
| 50 | mezzo quintale |  |
| 51 | er giardino |  |
| 52 | tu' madre | la mamma |
| 53 | er vecchio |  |
| 54 | er cappello |  |
| 55 | le spie der colle |  |
| 56 | colui che cade rotolando |  |
| 57 | er gobbo |  |
| 58 | zi' Checca |  |
| 59 | i peli | i capelli |
| 60 | la Madonna |  |
| 61 | er cacciatore |  |
| 62 | l'ammazzato |  |
| 63 | la sposa |  |
| 64 | er vestito bono |  |
| 65 | er piagnone |  |
| 66 | le du' zitelle |  |
| 67 | la chitarra |  |
| 68 | la contestazione |  |
| 69 | su e giù |  |
| 70 | nessuno la picchia |  |
| 71 | Peppulitto |  |
| 72 | la morra |  |
| 73 | l'ospedale |  |
| 74 | la grotta |  |
| 75 | la purce |  |
| 76 | la fontana |  |
| 77 | le gambe delle vecchie |  |
| 78 | er quadretto |  |
| 79 | er ladro |  |
| 80 | la pelosa | la bocca |
| 81 | i fiori |  |
| 82 | er pranzo |  |
| 83 | er tempaccio |  |
| 84 | la Chiesa |  |
| 85 | le anime der purgatorio |  |
| 86 | la bottega |  |
| 87 | i pidocchi |  |
| 88 | l'occhialoni |  |
| 89 | la vecchia |  |
| 90 | la paura |  |
