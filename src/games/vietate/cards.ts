// Carte di Parole vietate, scritte da noi e adatte alle famiglie.
// Una carta per riga: "Parola: vietata, vietata, vietata, vietata, vietata" (sempre 5 vietate).
// Si possono aggiungere o togliere liberamente.

export interface Card {
  word: string
  banned: string[]
}

const RAW = `
Babbo Natale: barba, regali, renne, rosso, slitta
Albero di Natale: addobbi, palline, abete, luci, puntale
Panettone: Milano, uvetta, canditi, dolce, pandoro
Pandoro: Verona, zucchero a velo, dolce, stella, panettone
Presepe: Gesù, bue, asinello, statuine, capanna
Befana: scopa, calza, carbone, vecchia, Epifania
Renna: Babbo Natale, corna, Rudolph, slitta, naso rosso
Pupazzo di neve: carota, sciarpa, bianco, freddo, inverno
Calza: Befana, piede, carbone, camino, dolci
Tombola: numeri, cartella, ambo, terna, tabellone
Capodanno: mezzanotte, brindisi, fuochi d'artificio, spumante, gennaio
Spumante: bollicine, brindisi, bottiglia, tappo, champagne
Cenone: Vigilia, mangiare, famiglia, tavola, pesce
Torrone: mandorle, duro, miele, dolce, Natale
Stella cometa: Re Magi, cielo, coda, presepe, luce
Re Magi: tre, doni, oro, incenso, mirra
Neve: bianca, freddo, fiocchi, inverno, sciare
Slitta: neve, renne, Babbo Natale, scivolare, legno
Vischio: bacio, pianta, porta, bacche, Natale
Elfo: orecchie a punta, Babbo Natale, piccolo, aiutante, verde
Regalo: pacco, carta, fiocco, dono, scartare
Campanella: suonare, din don, scuola, chiesa, ricreazione
Ombrello: pioggia, aprire, bagnato, manico, ripararsi
Frigorifero: freddo, cucina, cibo, freezer, elettrodomestico
Lavatrice: panni, bucato, detersivo, centrifuga, sporco
Divano: sedersi, salotto, cuscini, televisione, sdraiarsi
Specchio: riflesso, guardarsi, vetro, bagno, immagine
Forchetta: coltello, cucchiaio, mangiare, posata, punte
Sveglia: mattina, suonare, orologio, dormire, ora
Candela: fiamma, cera, luce, stoppino, accendere
Chiave: porta, aprire, serratura, chiudere, mazzo
Telecomando: televisione, canali, tasti, divano, pile
Cuscino: letto, dormire, testa, morbido, federa
Scopa: pulire, pavimento, Befana, polvere, paletta
Lampadina: luce, accendere, idea, elettricità, interruttore
Forbici: tagliare, carta, lame, punte, sarta
Spazzolino: denti, dentifricio, lavare, bocca, setole
Valigia: viaggio, vestiti, ruote, aeroporto, bagaglio
Zaino: scuola, spalle, libri, montagna, portare
Occhiali: vedere, lenti, naso, sole, montatura
Orologio: ore, tempo, polso, lancette, minuti
Telefono: chiamare, cellulare, numero, squillare, pronto
Computer: tastiera, schermo, mouse, internet, portatile
Televisore: canali, telecomando, schermo, guardare, programmi
Bicicletta: pedali, ruote, sella, catena, manubrio
Ascensore: piani, salire, scendere, bottone, scale
Scala: gradini, salire, scendere, pioli, piano
Finestra: vetro, aprire, aria, tende, davanzale
Pentola: cucinare, acqua, coperchio, fuoco, bollire
Ferro da stiro: vestiti, pieghe, caldo, vapore, camicia
Asciugamano: bagno, doccia, spugna, bagnato, telo
Cappello: testa, sole, berretto, indossare, visiera
Sciarpa: collo, freddo, lana, inverno, avvolgere
Guanti: mani, dita, freddo, lana, inverno
Pigiama: dormire, notte, letto, vestito, sera
Calzini: piedi, scarpe, paio, cotone, bucati
Scarpe: piedi, lacci, camminare, numero, paio
Ciabatte: piedi, casa, pantofole, comode, infilare
Pizza: Napoli, mozzarella, pomodoro, forno, margherita
Spaghetti: pasta, lunghi, forchetta, sugo, carbonara
Lasagna: pasta, forno, besciamella, ragù, strati
Gelato: freddo, cono, coppetta, gusti, estate
Caffè: tazzina, bar, espresso, moka, mattina
Cappuccino: latte, schiuma, caffè, colazione, bar
Cornetto: colazione, bar, brioche, crema, cappuccino
Tiramisù: mascarpone, savoiardi, caffè, dolce, cacao
Mozzarella: bufala, formaggio, bianca, pizza, Campania
Parmigiano: formaggio, grattugiato, Reggio, stagionato, pasta
Pane: forno, fornaio, farina, pagnotta, mollica
Uovo: gallina, guscio, tuorlo, frittata, albume
Banana: gialla, frutta, scimmia, buccia, sbucciare
Mela: frutta, rossa, albero, Biancaneve, verde
Arancia: frutta, spremuta, agrume, vitamina C, Sicilia
Fragola: rossa, frutto, panna, semini, primavera
Limone: giallo, aspro, agrume, spremere, Amalfi
Cioccolato: cacao, dolce, tavoletta, fondente, latte
Popcorn: mais, cinema, scoppiare, burro, pentola
Panino: salame, prosciutto, merenda, imbottito, mangiare
Patatine fritte: olio, ketchup, maionese, croccanti, sale
Insalata: lattuga, verdura, foglie, condire, dieta
Minestrone: verdure, zuppa, brodo, cucchiaio, caldo
Carbonara: uova, guanciale, pecorino, pasta, Roma
Risotto: chicchi, Milano, zafferano, brodo, mantecare
Polenta: mais, gialla, farina, Nord, paiolo
Biscotto: latte, colazione, inzuppare, dolce, forno
Torta: compleanno, candeline, dolce, fetta, forno
Miele: api, dolce, giallo, alveare, orso
Ketchup: pomodoro, rosso, salsa, patatine, hamburger
Hamburger: carne, panino, McDonald's, americano, ketchup
Sushi: Giappone, pesce, riso, crudo, bacchette
Olio: oliva, condimento, extravergine, frittura, bottiglia
Sale: bianco, sapore, mare, cucina, pepe
Zucchero: dolce, bianco, caffè, cucchiaino, zollette
Peperoncino: piccante, rosso, Calabria, brucia, spezia
Aglio: odore, vampiri, spicchio, bianco, alito
Cipolla: piangere, lacrime, strati, soffritto, rossa
Carota: arancione, coniglio, verdura, pupazzo di neve, vista
Pomodoro: rosso, sugo, salsa, insalata, orto
Anguria: cocomero, estate, verde, rossa, semi
Uva: vino, grappolo, vendemmia, acini, vigna
Vino: bicchiere, uva, rosso, bianco, bottiglia
Acqua: bere, bottiglia, frizzante, rubinetto, liquido
Latte: mucca, bianco, colazione, bicchiere, mungere
Cane: abbaiare, bau, guinzaglio, cuccia, osso
Gatto: miao, felino, topo, baffi, fusa
Elefante: proboscide, grande, grigio, zanne, Africa
Giraffa: collo, lungo, macchie, alta, Africa
Leone: re, criniera, ruggito, savana, felino
Pinguino: freddo, ghiaccio, Polo Sud, bianco e nero, uccello
Coniglio: orecchie, carota, saltare, Pasqua, pelo
Scimmia: banana, albero, liane, arrampicarsi, gorilla
Serpente: strisciare, veleno, sibilo, lungo, rettile
Delfino: mare, intelligente, saltare, pinna, mammifero
Squalo: denti, mare, pinna, pericoloso, pesce
Farfalla: ali, colori, bruco, volare, fiori
Ape: miele, pungere, alveare, regina, ronzio
Ragno: Spider-Man, otto, zampe, tela, insetto
Mucca: latte, muuu, macchie, fattoria, pascolo
Maiale: fattoria, rosa, fango, salame, grufolare
Gallina: uova, coccodè, pollaio, fattoria, pulcino
Cavallo: galoppo, sella, criniera, nitrire, zoccoli
Pecora: lana, bee, gregge, pastore, bianca
Tartaruga: guscio, lenta, mare, verde, rettile
Rana: verde, stagno, saltare, principe, gracidare
Orso: miele, bruno, polare, foresta, letargo
Lupo: ululare, luna, Cappuccetto Rosso, branco, bosco
Volpe: furba, coda, rossa, bosco, gallina
Gufo: notte, occhi, uccello, civetta, saggio
Pappagallo: parlare, colori, piume, ripetere, uccello
Zanzara: pungere, estate, ronzio, prurito, sangue
Formica: piccola, lavoratrice, cicala, colonna, insetto
Lumaca: lenta, guscio, bava, corna, pioggia
Balena: grande, mare, mammifero, oceano, Moby Dick
Coccodrillo: denti, verde, fiume, rettile, lacrime
Canguro: Australia, saltare, marsupio, cucciolo, coda
Panda: bianco e nero, bambù, Cina, orso, tenero
Polpo: tentacoli, otto, inchiostro, mare, ventose
Topo: formaggio, gatto, squittire, piccolo, trappola
Zebra: strisce, bianco e nero, cavallo, Africa, savana
Pavone: coda, piume, ruota, colori, vanitoso
Riccio: spine, piccolo, castagna, palla, bosco
Struzzo: testa, sabbia, uccello, uovo, correre
Cammello: gobbe, deserto, dromedario, sabbia, sete
Medico: ospedale, malato, curare, camice, dottore
Maestra: scuola, bambini, classe, insegnare, lavagna
Pompiere: fuoco, incendio, idrante, camion, spegnere
Poliziotto: legge, ladro, manette, divisa, arresto
Cuoco: cucina, ristorante, cappello, chef, pentole
Postino: lettere, francobolli, pacchi, consegnare, bicicletta
Parrucchiere: capelli, forbici, taglio, piega, salone
Dentista: poltrona, carie, trapano, bocca, sorriso
Pilota: aereo, volare, cabina, comandante, aeroporto
Idraulico: tubi, acqua, perdita, rubinetto, lavandino
Contadino: campi, trattore, terra, raccolto, fattoria
Pescatore: amo, barca, rete, canna, mare
Astronauta: spazio, luna, razzo, casco, NASA
Panettiere: pagnotta, forno, farina, notte, cornetti
Giardiniere: piante, fiori, prato, tagliare, verde
Meccanico: auto, officina, motore, riparare, chiave inglese
Cameriere: ristorante, servire, piatti, mancia, ordinazione
Muratore: casa, mattoni, cemento, costruire, cantiere
Veterinario: animali, cane, gatto, curare, dottore
Farmacista: medicine, camice, pillole, ricetta, croce verde
Barbiere: schiuma, rasoio, capelli, baffi, uomo
Calciatore: pallone, gol, squadra, campo, scarpini
Cantante: voce, canzone, microfono, palco, Sanremo
Pittore: quadro, pennello, colori, tela, dipingere
Mago: abracadabra, cappello, coniglio, bacchetta, trucco
Clown: circo, naso rosso, ridere, trucco, scarpe
Sarta: vestiti, ago, filo, cucire, stoffa
Giornalista: notizie, TG, articolo, intervista, televisione
Fotografo: flash, macchina, scatto, obiettivo, immagini
Bagnino: spiaggia, mare, salvare, fischietto, nuotare
Spiaggia: mare, sabbia, ombrellone, estate, sole
Montagna: neve, vetta, sciare, alta, scalare
Ospedale: medici, malati, infermieri, pronto soccorso, letto
Scuola: maestra, alunni, classe, banco, lezione
Cinema: film, schermo, popcorn, biglietto, sala
Supermercato: spesa, carrello, cassa, scaffali, prodotti
Aeroporto: aerei, volo, valigie, partenze, gate
Stazione: treni, binario, biglietto, partenza, orario
Biblioteca: libri, leggere, silenzio, prestito, scaffali
Chiesa: messa, prete, campane, altare, pregare
Zoo: animali, gabbie, leoni, visitare, giraffe
Circo: clown, tendone, acrobati, giocoliere, animali
Ristorante: mangiare, cameriere, menù, cuoco, conto
Piscina: nuotare, acqua, cuffia, tuffo, cloro
Parco giochi: altalena, scivolo, bambini, giocare, sabbia
Castello: re, principessa, torri, mura, fossato
Isola: mare, acqua, circondata, deserta, Sardegna
Deserto: sabbia, caldo, cammello, Sahara, dune
Vulcano: lava, Etna, Vesuvio, eruzione, cratere
Roma: capitale, Colosseo, Papa, Italia, Lazio
Venezia: gondola, canali, laguna, San Marco, Carnevale
Parigi: Francia, Torre Eiffel, capitale, Louvre, francese
Napoli: pizza, Vesuvio, Maradona, golfo, Campania
Milano: Duomo, Lombardia, moda, nebbia, panettone
Polo Nord: freddo, ghiaccio, Babbo Natale, igloo, artico
Luna: notte, cielo, satellite, piena, astronauta
Sole: caldo, luce, giorno, stella, estate
Arcobaleno: colori, pioggia, cielo, sette, pentola d'oro
Calcio: pallone, gol, squadra, campo, arbitro
Tennis: racchetta, pallina, rete, set, campo
Nuoto: acqua, piscina, stile libero, bracciate, cuffia
Sci: neve, montagna, piste, scarponi, bastoncini
Pallavolo: rete, schiacciata, muro, sei, battuta
Ciclismo: bicicletta, Giro d'Italia, pedalare, corsa, maglia rosa
Pallacanestro: basket, NBA, tiro, rimbalzo, Michael Jordan
Maratona: correre, chilometri, scarpe, traguardo, fatica
Olimpiadi: medaglie, oro, cerchi, atleti, quattro anni
Pugilato: guantoni, ring, pugni, KO, boxe
Golf: buca, mazza, pallina, green, campo
Scacchi: re, regina, pedoni, torre, alfiere
Karate: cintura nera, arti marziali, Giappone, kimono, calci
Danza: ballare, ballerina, musica, tutù, passi
Yoga: respiro, tappetino, posizioni, rilassarsi, meditazione
Pesca: pesce, canna, amo, lago, esca
Campeggio: tenda, sacco a pelo, natura, fuoco, roulotte
Picnic: prato, cestino, tovaglia, panini, mangiare
Karaoke: cantare, microfono, canzoni, testo, stonato
Tuffo: acqua, piscina, trampolino, saltare, mare
Chitarra: corde, suonare, strumento, musica, accordi
Pianoforte: tasti, bianchi e neri, suonare, strumento, coda
Batteria: tamburi, bacchette, piatti, rock, pila
Violino: archetto, corde, strumento, orchestra, suonare
Tamburo: battere, bacchette, rumore, suonare, banda
Palloncino: aria, gonfiare, festa, scoppiare, elio
Aquilone: vento, filo, volare, cielo, coda
Altalena: spingere, parco, dondolare, bambini, catene
Bambola: giocattolo, bambina, Barbie, capelli, vestiti
Puzzle: pezzi, incastrare, immagine, tessere, gioco
Dado: facce, sei, lanciare, numeri, gioco
Carte da gioco: mazzo, briscola, scopa, poker, mescolare
Lego: mattoncini, costruire, colori, plastica, danese
Pallone: calcio, rotondo, gonfiare, giocare, rimbalzare
Libro: pagine, leggere, copertina, autore, biblioteca
Giornale: notizie, edicola, quotidiano, leggere, carta
Lettera: busta, francobollo, postino, scrivere, alfabeto
Matita: scrivere, gomma, punta, temperino, disegnare
Penna: scrivere, inchiostro, biro, tappo, blu
Quaderno: scuola, pagine, righe, quadretti, scrivere
Gomma: cancellare, matita, masticare, pneumatico, errore
Colla: attaccare, stick, vinavil, appiccicoso, carta
Mappa: cartina, strada, città, tesoro, orientarsi
Bussola: nord, ago, direzione, orientarsi, magnete
Corona: re, regina, testa, oro, gioielli
Spada: cavaliere, lama, duello, combattere, ferro
Bacchetta magica: mago, fata, incantesimo, Harry Potter, abracadabra
Tesoro: pirati, forziere, oro, mappa, isola
Pirata: nave, benda, uncino, tesoro, pappagallo
Robot: macchina, metallo, automatico, androide, intelligenza artificiale
Razzo: spazio, lancio, astronauta, missile, luna
Aereo: volare, ali, pilota, aeroporto, cielo
Treno: binari, stazione, vagoni, ferrovia, locomotiva
Nave: mare, barca, capitano, porto, crociera
Elicottero: eliche, volare, pilota, girare, soccorso
Automobile: macchina, ruote, guidare, motore, patente
Moto: due ruote, casco, Vespa, veloce, Ducati
Autobus: fermata, biglietto, autista, pubblico, città
Semaforo: rosso, verde, giallo, incrocio, strada
Cappuccetto Rosso: lupo, nonna, bosco, cestino, fiaba
Cenerentola: scarpetta, principe, mezzanotte, zucca, matrigna
Pinocchio: naso, bugie, Geppetto, burattino, legno
Biancaneve: sette nani, mela, strega, specchio, principe
Superman: volare, mantello, eroe, rosso, Clark Kent
Topolino: Disney, Mickey, Minnie, orecchie, Paperino
Harry Potter: mago, occhiali, cicatrice, Hogwarts, bacchetta
Dracula: vampiro, sangue, denti, Transilvania, notte
Strega: scopa, cappello, magia, pozione, Halloween
Fantasma: lenzuolo, bianco, spaventare, castello, buuu
Sirena: coda, mare, pesce, Ariel, cantare
Drago: fuoco, ali, sputare, cavaliere, scaglie
Principessa: castello, re, corona, favola, abito
Supereroe: poteri, mantello, salvare, Superman, cattivi
Cowboy: cavallo, cappello, pistola, Far West, mucche
Compleanno: candeline, torta, auguri, regali, festa
Matrimonio: sposi, anelli, chiesa, abito bianco, nozze
Carnevale: maschere, costumi, coriandoli, Venezia, sfilata
Pasqua: uova, colomba, coniglio, cioccolato, primavera
Halloween: zucca, dolcetto, scherzetto, streghe, paura
Vacanza: viaggio, estate, mare, ferie, riposo
Selfie: foto, telefono, sorriso, braccio, social
Sogno: dormire, notte, incubo, letto, desiderio
Barzelletta: ridere, battuta, raccontare, divertente, Pierino
Segreto: nascosto, dire, rivelare, sussurro, mistero
Sorriso: bocca, denti, felice, ridere, labbra
Starnuto: naso, raffreddore, etciù, salute, polvere
Solletico: ridere, piedi, ascelle, dita, sensibile
Abbraccio: calore, stringere, affetto, coccole, bacio
Nonna: mamma, anziana, ricette, nipoti, cucinare
Gemelli: uguali, fratelli, due, identici, nascita
Neonato: bebè, ciuccio, pannolino, culla, piangere
Pioggia: acqua, ombrello, nuvole, bagnato, temporale
Fulmine: lampo, temporale, tuono, elettricità, cielo
Vento: soffiare, aria, tempesta, bora, aquilone
Nuvola: cielo, bianca, pioggia, grigia, cotone
Fiore: petali, profumo, rosa, giardino, primavera
Albero: foglie, tronco, rami, radici, legno
Fiume: acqua, scorre, Po, ponte, sponda
Mare: acqua, onde, spiaggia, salato, blu
Inverno: freddo, neve, stagione, dicembre, cappotto
Estate: caldo, vacanze, mare, sole, agosto
Autunno: foglie, cadono, castagne, settembre, stagione
Primavera: fiori, marzo, stagione, sbocciare, rondini
Terremoto: scosse, crepe, tremare, Richter, crollo
Stella: cielo, notte, brillare, cadente, cinque punte
Castagna: autunno, riccio, caldarroste, marrone, albero
Fuoco: fiamme, caldo, bruciare, legna, camino
Ghiaccio: freddo, acqua, cubetti, scivolare, congelato
Naso: odorare, faccia, Pinocchio, narici, raffreddore
Orecchio: sentire, ascoltare, udito, lobo, testa
Dente: bocca, spazzolino, mordere, latte, sorriso
Capelli: testa, pettine, parrucchiere, biondi, lunghi
Cuore: battito, amore, sangue, petto, organo
Mano: dita, cinque, palmo, stringere, braccio
Piede: dita, scarpa, camminare, gamba, calzino
Occhio: vedere, vista, ciglia, palpebra, lacrime
Internet: rete, web, computer, Wi-Fi, navigare
Videogioco: console, joystick, giocare, PlayStation, livello
Messaggio: WhatsApp, scrivere, telefono, inviare, SMS
Password: segreta, accesso, parola, computer, codice
`

export const CARDS: Card[] = RAW.split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .map((line) => {
    const [word, rest] = line.split(':')
    return { word: word.trim(), banned: rest.split(',').map((b) => b.trim()) }
  })
