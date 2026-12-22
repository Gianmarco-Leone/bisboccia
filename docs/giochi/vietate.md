# Parole vietate — regole

Regole concordate con Gianmarco il 2026-12-21 (gioco delle parole proibite, con
nome, carte e grafica nostri).

## Ruoli e squadre

- **Sempre a squadre**: da 2 a 4 squadre a colori formate a caso, con
  "Rimescola"; l'host sposta un giocatore toccandolo (come Quiz e Mimo).
- **Giocatori**: da 4 a 12, almeno 2 per squadra.
- **L'host sceglie se giocare** (come nel Mimo):
  - **Non gioca**: il suo schermo fa da **tabellone** (meglio un PC o una TV):
    chi spiega, timer, punti del turno e della partita, ultima carta.
    **La carta non si vede mai** sul tabellone, perché lo guardano anche i
    compagni di chi spiega.
  - **Gioca**: è un giocatore come gli altri.

## Impostazioni (prima di iniziare)

| Impostazione | Predefinito |
|--------------|-------------|
| Tempo per spiegare | 60 secondi (oppure 45 o 90) |
| Giri | 2 (oppure 1 o 3); in ogni giro spiegano tutti una volta, alternando le squadre |
| Squadre | 2 (oppure 3 o 4) |

## Turno

1. Chi spiega preme **"🎲 Lancia"**: nel campo accanto scorrono "Standard" e
   "Tempo doppio" e dopo 3 secondi si fermano su una delle due (metà e metà,
   lo decide l'host). Con "Tempo doppio" il turno dura il doppio del tempo
   impostato. Il lancio si fa una volta sola per turno e tutti vedono il
   risultato. Poi chi spiega preme **"Via!"** (spento finché le parole
   scorrono) e parte il timer.
2. Chi spiega vede sul telefono la **parola** da far indovinare e **5 parole
   vietate**. Non può dirle, e nemmeno un pezzo della parola da indovinare.
3. I compagni di squadra indovinano **a voce** e vedono solo timer e punti.
4. **Le squadre avversarie** vedono la stessa carta e hanno il bottone
   **"📢 Vietata!"**: il cicalino suona su tutti i dispositivi (suono generato
   dal browser, nessun file) e fa vibrare i telefoni.
5. Chi spiega ha **"✅ Indovinata!"** e **"⏭️ Passo"** (al massimo **3 per
   turno**). Dopo ogni carta arriva subito la successiva.
6. Allo scadere la carta in corso non conta. Per **8 secondi** tutti vedono il
   riepilogo del turno (carte indovinate, passate, vietate), poi tocca al
   prossimo.

## Punti

- **+1** alla squadra per ogni parola indovinata.
- **Cicalino**: **−1** alla squadra che spiega e si passa alla carta dopo.
  Vale subito al tocco, senza conferma (conta solo il primo tocco per carta).
- **Passo**: nessuna penalità.
- A fine partita: podio delle squadre e festa, poi "Rigioca" (stesse
  impostazioni, punti azzerati) o "Cambia impostazioni".

## Carte

Scritte da noi in `src/games/vietate/cards.ts`, **solo per famiglie**: 321
carte in un unico mazzo, senza categorie né livelli. Nella stessa serata una
carta non esce due volte (finito il mazzo si ricomincia).

## Casi particolari

- Chi entra a partita iniziata va nella squadra più piccola e spiega dal giro
  dopo.
- Se chi deve spiegare si scollega prima del "Via!", dopo 20 secondi tocca al
  prossimo. Se si scollega mentre spiega, il tempo continua. In tutti e due i
  casi l'host può premere "⏭️ Salta il turno".
- Il telefono di chi spiega resta acceso da solo (dove il browser lo permette).
- Se l'host ricarica la pagina, la partita riprende dal punto in cui era (il
  tempo del turno continua a scorrere).
