// Parole per "Disegna e indovina": cose facili da disegnare, adatte anche ai bambini.
// Si possono aggiungere o togliere liberamente: le parole sono separate da spazi.

const ANIMALI = `gatto cane cavallo mucca maiale pecora gallina pulcino anatra coniglio topo
elefante giraffa leone tigre zebra scimmia orso panda canguro coccodrillo serpente
tartaruga rana pesce squalo balena delfino polpo granchio medusa 
farfalla ape formica ragno lumaca coccinella zanzara gufo pinguino pappagallo aquila
cigno fenicottero riccio volpe lupo cammello dinosauro drago unicorno`

const CIBO = `pizza pasta gelato torta panettone pandoro biscotto cioccolato caramella
mela banana pera fragola ciliegia uva anguria limone arancia ananas carota pomodoro
patata cipolla fungo mais insalata uovo formaggio pane panino hamburger patatine
salame prosciutto ciambella cornetto caffè latte spaghetti
popcorn zucca melanzana peperoncino`

const CASA = `casa porta finestra tetto camino scala letto cuscino divano sedia tavolo
lampada candela orologio sveglia specchio quadro tappeto vasca doccia rubinetto
forbici ombrello chiave lucchetto televisione telefono computer tastiera
frigorifero forno pentola padella forchetta cucchiaio coltello piatto bicchiere
bottiglia tazza teiera scopa secchio sapone spazzolino pettine`

const VESTITI = `cappello berretto sciarpa guanti maglione giacca cappotto pantaloni gonna
vestito camicia cravatta calzini scarpe stivali ciabatte occhiali orologio collana
anello borsa zaino valigia corona mascherina`

const LUOGHI = `montagna vulcano isola spiaggia mare lago fiume cascata deserto foresta
castello chiesa ponte torre faro grattacielo piramide stadio piscina giardino
parco scuola ospedale negozio città fattoria igloo tenda`

const NATURA = `sole luna stella nuvola pioggia neve fulmine arcobaleno vento albero fiore
rosa girasole foglia erba cactus palma fungo sasso conchiglia 
fuoco terra pianeta cometa`

const TRASPORTI = `macchina bicicletta moto autobus camion treno aereo elicottero nave barca
sottomarino razzo trattore ambulanza taxi monopattino skateboard mongolfiera
semaforo strada ancora volante`

const OGGETTI = `palla pallone chitarra pianoforte tamburo tromba violino microfono
libro quaderno matita penna gomma righello zaino lettera busta regalo pacco
palloncino candelina aquilone altalena scivolo bambola robot trenino dado carte
puzzle spada scudo arco freccia martello cacciavite chiodo sega ombrello
lanterna torcia batteria calamita lente binocolo telescopio bussola mappa tesoro
fantasma mostro strega fata pirata cavaliere principessa re regina pagliaccio
astronauta cuoco dottore pompiere poliziotto 
renna slitta befana calza presepe angelo campana `

// Parole di più pezzi (nelle liste sopra gli spazi separano le parole).
const COMPOSTE = ['stella marina', 'lecca lecca', 'pupazzo di neve', 'babbo natale', 'albero di natale', 'fiocco di neve']

/** Tutte le parole, senza doppioni. */
export const WORDS: string[] = [
  ...new Set([
    ...[ANIMALI, CIBO, CASA, VESTITI, LUOGHI, NATURA, TRASPORTI, OGGETTI].join(' ').split(/\s+/).filter(Boolean),
    ...COMPOSTE,
  ]),
]
