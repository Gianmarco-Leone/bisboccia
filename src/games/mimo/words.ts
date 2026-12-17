// Parole del Mimo, scritte da noi e adatte alle famiglie: cose facili da mimare senza parlare.
// Si possono aggiungere o togliere liberamente: una parola (o un titolo) per riga.

export interface Category {
  id: string
  emoji: string
  name: string
  words: string[]
}

const list = (text: string) =>
  text
    .split('\n')
    .map((w) => w.trim())
    .filter(Boolean)

export const CATEGORIES: Category[] = [
  {
    id: 'film',
    emoji: '🎬',
    name: 'Film e cartoni',
    words: list(`
      Il re leone
      Frozen
      Titanic
      Harry Potter
      Mamma ho perso l'aereo
      Pinocchio
      Cenerentola
      Biancaneve
      La bella e la bestia
      Aladdin
      La sirenetta
      Shrek
      Toy Story
      Alla ricerca di Nemo
      Cars
      Il libro della giungla
      Peter Pan
      Robin Hood
      Spider-Man
      Superman
      Batman
      Star Wars
      Jurassic Park
      E.T.
      Ghostbusters
      Indiana Jones
      Il mago di Oz
      Mary Poppins
      Kung Fu Panda
      Madagascar
      L'era glaciale
      Ratatouille
      Up
      Coco
      Encanto
      Oceania
      Rapunzel
      Gli Incredibili
      Monsters & Co.
      Cattivissimo me
      Gli Aristogatti
      La carica dei 101
      Dumbo
      Bambi
      Il gatto con gli stivali
      Pirati dei Caraibi
      Karate Kid
      Rocky
      Ritorno al futuro
      Hulk
    `),
  },
  {
    id: 'mestieri',
    emoji: '👷',
    name: 'Mestieri',
    words: list(`
      Cuoco
      Pompiere
      Medico
      Dentista
      Parrucchiere
      Idraulico
      Elettricista
      Maestro
      Poliziotto
      Vigile
      Postino
      Pilota
      Astronauta
      Muratore
      Contadino
      Pescatore
      Pizzaiolo
      Panettiere
      Cameriere
      Barista
      Fotografo
      Pittore
      Scultore
      Musicista
      Direttore d'orchestra
      Ballerina
      Cantante
      Mago
      Clown
      Giocoliere
      Domatore di leoni
      Calciatore
      Arbitro
      Giardiniere
      Meccanico
      Tassista
      Autista dell'autobus
      Infermiere
      Veterinario
      Sarto
      Falegname
      Spazzacamino
      Sub
      Bagnino
      Cassiere
      Giornalista
      Fruttivendolo
      Netturbino
      Lavavetri
      Detective
    `),
  },
  {
    id: 'animali',
    emoji: '🐒',
    name: 'Animali',
    words: list(`
      Gatto
      Cane
      Leone
      Elefante
      Scimmia
      Giraffa
      Canguro
      Pinguino
      Serpente
      Coccodrillo
      Gallina
      Gallo
      Mucca
      Maiale
      Cavallo
      Pecora
      Coniglio
      Rana
      Pesce
      Squalo
      Delfino
      Polpo
      Granchio
      Farfalla
      Ape
      Ragno
      Lumaca
      Tartaruga
      Gufo
      Aquila
      Pappagallo
      Fenicottero
      Orso
      Lupo
      Volpe
      Topo
      Scoiattolo
      Riccio
      Gorilla
      Panda
      Koala
      Zebra
      Cammello
      Struzzo
      Anatra
      Cigno
      Tacchino
      Pavone
      Ippopotamo
      Bradipo
      Zanzara
      Foca
    `),
  },
  {
    id: 'azioni',
    emoji: '🏃',
    name: 'Azioni e sport',
    words: list(`
      Nuotare
      Sciare
      Pattinare
      Giocare a tennis
      Giocare a calcio
      Giocare a basket
      Giocare a bowling
      Giocare a golf
      Pescare
      Andare in bicicletta
      Fare surf
      Fare yoga
      Saltare la corda
      Boxe
      Scherma
      Tiro con l'arco
      Sollevamento pesi
      Ping pong
      Pallavolo
      Andare a cavallo
      Arrampicata
      Remare in canoa
      Corsa a ostacoli
      Ballare il tango
      Lavarsi i denti
      Fare la doccia
      Cucinare la pasta
      Stirare
      Passare l'aspirapolvere
      Lavare i piatti
      Fare un selfie
      Guidare la macchina
      Cambiare il pannolino
      Truccarsi
      Farsi la barba
      Allacciarsi le scarpe
      Mangiare gli spaghetti
      Soffiare le candeline
      Incartare un regalo
      Montare una tenda
      Stendere il bucato
      Annaffiare i fiori
      Dormire
      Starnutire
      Sbadigliare
      Fare le bolle di sapone
      Lanciare palle di neve
      Dirigere il traffico
      Fare la spesa
      Gonfiare un palloncino
    `),
  },
  {
    id: 'oggetti',
    emoji: '☂️',
    name: 'Oggetti',
    words: list(`
      Ombrello
      Telefono
      Forbici
      Martello
      Chitarra
      Pianoforte
      Violino
      Tromba
      Batteria
      Macchina fotografica
      Ventilatore
      Lavatrice
      Frigorifero
      Asciugacapelli
      Spazzolino
      Occhiali
      Orologio
      Sveglia
      Ferro da stiro
      Scopa
      Secchio
      Pentola
      Padella
      Cavatappi
      Aquilone
      Altalena
      Scivolo
      Bicicletta
      Monopattino
      Skateboard
      Paracadute
      Binocolo
      Telescopio
      Microfono
      Telecomando
      Computer
      Lampadina
      Candela
      Chiave
      Lucchetto
      Valigia
      Zaino
      Amaca
      Cuscino
      Specchio
      Pettine
      Trapano
      Sega
      Scala
      Cannuccia
      Pallone
    `),
  },
  {
    id: 'natale',
    emoji: '🎄',
    name: 'Natale',
    words: list(`
      Babbo Natale
      Renna
      Slitta
      Albero di Natale
      Presepe
      Stella cometa
      Pupazzo di neve
      Elfo
      Befana
      Calza della Befana
      Panettone
      Pandoro
      Tombola
      Scartare i regali
      Camino
      Campanelle
      Ghirlanda
      Vischio
      Bastoncino di zucchero
      Biscotti allo zenzero
      Angelo
      Re Magi
      Pastore
      Bue e asinello
      Zampognaro
      Cioccolata calda
      Torrone
      Cenone
      Brindisi
      Fuochi d'artificio
      Capodanno
      Lenticchie
      Lettera a Babbo Natale
      Luci di Natale
      Addobbare l'albero
      Canto di Natale
      Neve
      Fiocco di neve
      Sciarpa
      Guanti
      Cappello di lana
      Slittino
      Mercatino di Natale
      Calendario dell'Avvento
      Puntale
      Pallina dell'albero
      Il Grinch
      Babbo Natale incastrato nel camino
      Renna con il naso rosso
      Pattinaggio sul ghiaccio
    `),
  },
]
