# Basket

Tiro a canestro con il dito, sul proprio telefono. Ogni canestro vale 1 punto.
(Regole concordate il 2026-12-17.)

## Modalità (si sceglie nella sala d'attesa)

- **Da solo**: si gioca solo sul dispositivo di chi apre il gioco, senza codice né giocatori. Alla fine si vede il punteggio.
- **Con gli altri**: da 1 a 12 giocatori, ognuno tira dal proprio telefono, tutti insieme. Chi ospita sceglie nelle impostazioni se giocare anche lui ("Gioco anch'io da questo schermo", spuntata di partenza; aggiunto il 2026-12-21):
  - *se gioca*: sul suo schermo c'è il campo come sui telefoni, con sotto la classifica in diretta e "Termina partita"; conta come gli altri giocatori, e può iniziare anche da solo;
  - *se non gioca*: il suo schermo fa solo da **tabellone**: classifica in diretta, tempo o tiri che mancano, "Canestro!" quando qualcuno segna, podio con la festa alla fine.
  - Si parte tutti insieme con un 3-2-1.
  - A fine partita anche ogni telefono mostra la classifica, sotto il campo (si vede scorrendo), così non dà fastidio mentre si tira.
  - Finché la partita non parte, sui telefoni ci si allena: i tiri non contano. Chi entra a partita iniziata si allena e gioca dalla prossima.
  - Partita a tempo: allo scadere non si tira più, ma per 2 secondi contano ancora le palle già in volo.
  - Partita a tiri: finisce quando tutti hanno fatto i loro tiri. Chi ospita può anche terminarla prima ("Termina partita").
- Da solo si tiene il record di ogni combinazione di difficoltà e tipo di partita (salvato sul dispositivo).

## Impostazioni (le sceglie chi ospita)

- **Difficoltà**
  - *Facile*: il canestro è fermo.
  - *Difficile*: il canestro scorre a destra e sinistra senza fermarsi.
  - In entrambe, a ogni nuova posizione cambiano distanza (da 2,5 a 6 metri) e angolazione del canestro. La sequenza delle posizioni la decide chi ospita ed è **uguale per tutti**.
- **Tipo di partita**
  - *A tempo*: 60 secondi. Dopo un canestro si passa alla posizione successiva; dopo un errore si ritenta dalla **stessa posizione**.
  - *A tiri*: 10 o 15 tiri; ogni tiro in una posizione nuova, che entri o no.

## Tiro

- Si trascina il dito verso l'alto: la direzione decide la mira, la velocità del gesto la forza.
- La palla può rimbalzare sul ferro e sul tabellone e poi entrare. Se entra senza toccare niente compare "CIUFF!" (vale sempre 1 punto).
- Misure da sala giochi: anello più largo del vero e ferro morbido, così chi tocca il ferro spesso entra lo stesso.
- Il gesto è poco sensibile: l'errore di mira e di forza del dito arriva alla palla ridotto. L'esito però non è mai deciso in anticipo: la palla segue sempre la fisica.
- Pari merito: stessa posizione in classifica, niente spareggio.

## Note tecniche

- Canvas 2D con un po' di prospettiva e una piccola fisica scritta da noi: nessuna libreria nuova.
- Il file del gioco si scarica solo aprendolo (import dinamico, pochi KB).
- La fisica gira sul telefono, che manda a chi ospita solo l'esito di ogni tiro: con 12 giocatori il traffico resta minimo.
