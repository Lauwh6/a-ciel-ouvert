// Textes et tables en français : villes, objets, pluies de météores, questions.
window.NOTES={
// nom, pays, latitude, longitude, fuseau
// profils proposés au premier lancement
profils:["Nicolas","Christelle"],
cities:`Seysses|France|43.50|1.31
Paris|France|48.86|2.35
Marseille|France|43.30|5.37
Lyon|France|45.76|4.84
Toulouse|France|43.60|1.44
Nice|France|43.70|7.27
Nantes|France|47.22|-1.55
Montpellier|France|43.61|3.88
Strasbourg|France|48.58|7.75
Bordeaux|France|44.84|-0.58
Lille|France|50.63|3.06
Rennes|France|48.11|-1.68
Reims|France|49.26|4.03
Toulon|France|43.12|5.93
Saint-Étienne|France|45.44|4.39
Le Havre|France|49.49|0.11
Grenoble|France|45.19|5.72
Dijon|France|47.32|5.04
Angers|France|47.47|-0.55
Nîmes|France|43.84|4.36
Clermont-Ferrand|France|45.78|3.08
Le Mans|France|48.01|0.20
Aix-en-Provence|France|43.53|5.45
Brest|France|48.39|-4.49
Tours|France|47.39|0.68
Amiens|France|49.89|2.30
Limoges|France|45.83|1.26
Annecy|France|45.90|6.13
Perpignan|France|42.70|2.90
Besançon|France|47.24|6.02
Metz|France|49.12|6.18
Nancy|France|48.69|6.18
Orléans|France|47.90|1.91
Rouen|France|49.44|1.10
Mulhouse|France|47.75|7.34
Caen|France|49.18|-0.37
Avignon|France|43.95|4.81
Poitiers|France|46.58|0.34
La Rochelle|France|46.16|-1.15
Pau|France|43.30|-0.37
Bayonne|France|43.49|-1.47
Chambéry|France|45.57|5.92
Valence|France|44.93|4.89
Troyes|France|48.30|4.07
Quimper|France|47.99|-4.10
Vannes|France|47.66|-2.76
Lorient|France|47.75|-3.37
Saint-Brieuc|France|48.51|-2.76
Cherbourg|France|49.64|-1.62
Bourges|France|47.08|2.40
Auxerre|France|47.80|3.57
Niort|France|46.32|-0.46
La Roche-sur-Yon|France|46.67|-1.43
Périgueux|France|45.18|0.72
Agen|France|44.20|0.62
Rodez|France|44.35|2.57
Aurillac|France|44.93|2.44
Tarbes|France|43.23|0.08
Carcassonne|France|43.21|2.35
Gap|France|44.56|6.08
Digne-les-Bains|France|44.09|6.24
Ajaccio|France|41.92|8.74
Bastia|France|42.70|9.45
Pic du Midi|France|42.94|0.14
Saint-Denis|La Réunion|-20.88|55.45|Indian/Reunion
Fort-de-France|Martinique|14.60|-61.07|America/Martinique
Pointe-à-Pitre|Guadeloupe|16.24|-61.53|America/Guadeloupe
Cayenne|Guyane|4.92|-52.31|America/Cayenne
Nouméa|Nouvelle-Calédonie|-22.27|166.44|Pacific/Noumea
Papeete|Tahiti|-17.54|-149.57|Pacific/Tahiti
Bruxelles|Belgique|50.85|4.35|Europe/Brussels
Liège|Belgique|50.63|5.57|Europe/Brussels
Luxembourg|Luxembourg|49.61|6.13|Europe/Luxembourg
Genève|Suisse|46.20|6.14|Europe/Zurich
Lausanne|Suisse|46.52|6.63|Europe/Zurich
Montréal|Canada|45.50|-73.57|America/Toronto
Québec|Canada|46.81|-71.21|America/Toronto
Casablanca|Maroc|33.57|-7.59|Africa/Casablanca
Marrakech|Maroc|31.63|-7.99|Africa/Casablanca
Alger|Algérie|36.75|3.06|Africa/Algiers
Tunis|Tunisie|36.81|10.18|Africa/Tunis
Dakar|Sénégal|14.72|-17.47|Africa/Dakar
Abidjan|Côte d'Ivoire|5.36|-4.01|Africa/Abidjan
Barcelone|Espagne|41.39|2.17|Europe/Madrid
Madrid|Espagne|40.42|-3.70|Europe/Madrid
Lisbonne|Portugal|38.72|-9.14|Europe/Lisbon
Londres|Royaume-Uni|51.51|-0.13|Europe/London
Rome|Italie|41.90|12.50|Europe/Rome
Berlin|Allemagne|52.52|13.40|Europe/Berlin
Muret|France|43.46|1.33
Colomiers|France|43.61|1.33
Blagnac|France|43.64|1.39
Tournefeuille|France|43.58|1.34
Cugnaux|France|43.54|1.34
Portet-sur-Garonne|France|43.52|1.40
Plaisance-du-Touch|France|43.57|1.30
Balma|France|43.61|1.50
Auterive|France|43.35|1.47
Carbonne|France|43.30|1.22
Saint-Gaudens|France|43.11|0.72
Montauban|France|44.02|1.35
Albi|France|43.93|2.15
Castres|France|43.61|2.24
Auch|France|43.65|0.59
Foix|France|42.97|1.61
Pamiers|France|43.12|1.61`,
starFr:{Shedar:"Schedar",Vega:"Véga",Altair:"Altaïr",Betelgeuse:"Bételgeuse",Aldebaran:"Aldébaran",Regulus:"Régulus",Antares:"Antarès",Spica:"L'Épi",Polaris:"Étoile polaire",Bellatrix:"Bellatrix",Capella:"Capella",Denebola:"Dénébola",Alphecca:"Alphecca",Canopus:"Canopus",Achernar:"Achernar",Algol:"Algol",Alcyone:"Alcyone",Albireo:"Albiréo",Algieba:"Algieba"},
alias:{polaris:"Étoile polaire",etoiledunord:"Étoile polaire","triangled'ete":"Véga",triangledete:"Véga",grandchariot:"Grande Ourse",petitchariot:"Petite Ourse",spica:"L'Épi","ceintured'orion":"Alnilam",etoileduberger:"Vénus",andromede:"M31","galaxied'andromede":"M31",sun:"Soleil",moon:"Lune",doubleamas:"NGC 869/884"},
ptips:{Moon:"Le relief se voit le mieux le long de la ligne d'ombre.",Venus:"Éblouissante : sa phase se voit dès 40×.",Mars:"Grossis fort et attends les instants de calme.",Jupiter:"Bandes nuageuses et ballet des quatre lunes, voir l'onglet Oculaire.",Saturn:"Anneaux visibles dès 30×, Titan juste à côté.",Uranus:"Minuscule disque bleu-vert à fort grossissement.",Neptune:"Un point bleuté, à identifier avec la carte."},
pjum:{Moon:"Les grandes mers et les principaux cratères se voient très bien.",Jupiter:"Cale-toi bien : jusqu'à quatre lunes s'alignent de part et d'autre.",Saturn:"Un point doré et légèrement ovale. Les anneaux demandent un télescope.",Mars:"Une étoile franchement orangée.",Venus:"Éblouissante. En fin croissant, sa phase se devine."},
jum:{"Epsilon Lyrae":"Deux étoiles blanches bien séparées, tout près de Véga.",Mizar:"Mizar et Alcor, largement séparées.",Castor:"Une seule étoile blanche : il faut un télescope pour la dédoubler.",Algieba:"Une étoile dorée, à dédoubler au télescope.",Izar:"Une étoile orangée, à dédoubler au télescope.","Cor Caroli":"Une étoile blanche, à dédoubler au télescope.",Achird:"Une étoile jaune pâle, à dédoubler au télescope.",Polaire:"Une étoile seule : son compagnon demande un télescope.",Almach:"Une étoile orangée, à dédoubler au télescope.","Albiréo":"Bien calées, elles montrent deux étoiles serrées, dorée et bleue.","NGC 7000":"Une lueur à l'est de Deneb, au bord de la Voie lactée. Balaye lentement, sous un ciel vraiment noir.","NGC 7293":"Un disque pâle et fantomatique, presque la moitié de la Lune. Ciel noir et horizon sud dégagé.","NGC 2264":"Un petit sapin d'étoiles, pointe vers le sud.","Cr 399":"Un cintre parfait : six étoiles alignées et un crochet. Il n'existe qu'aux jumelles.","Mel 111":"Une pluie d'étoiles qui déborde du champ. Fait pour les jumelles.","NGC 752":"Un grand amas délicat, tout près du Triangle.","NGC 663":"Une tache granuleuse dans Cassiopée.","NGC 6633":"Une traînée d'étoiles entre l'Aigle et Ophiuchus.","IC 4665":"Une poignée d'étoiles brillantes, large comme deux Lunes.",M42:"Une lueur grisâtre autour des étoiles de l'Épée, très nette sous un bon ciel.",M31:"Un long fuseau pâle, avec un cœur plus brillant.",M13:"Une petite boule floue entre deux étoiles.",M8:"Une tache laiteuse accompagnée d'un petit amas.",M22:"Une grosse boule floue, basse vers le sud.",M27:"Une minuscule tache rectangulaire. Beau défi en 10×50.",M44:"L'amas idéal : il remplit le champ sans déborder.",M45:"Le plus beau de tous aux jumelles : des dizaines d'étoiles bleutées.",M34:"Une poignée d'étoiles bien détachées.",M35:"Un nuage d'étoiles fines au pied des Gémeaux.",M36:"Petit et serré, dans le même champ que M38.",M37:"Une tache granuleuse, la plus riche du Cocher.",M38:"Une lueur étendue, à côté de M36.",M41:"Dans le même champ que Sirius, juste au-dessous.",M46:"Une lueur diffuse à côté de M47, bien plus brillant.",M47:"Quelques étoiles brillantes, M46 juste à l'est.",M11:"Un petit éventail lumineux dans l'Écu.",M7:"Magnifique, mais très bas depuis la France.",M6:"Un papillon d'étoiles, bas sur l'horizon sud.",M33:"Une grande lueur très pâle, seulement sous un ciel noir.",M81:"Une petite tache ovale, avec M82 tout près.",M82:"Un trait pâle à côté de M81.",M24:"Un nuage d'étoiles à balayer lentement.",M39:"Un triangle d'étoiles dispersées dans le Cygne.",Hyades:"Le grand V du Taureau déborde presque du champ.","NGC 869/884":"Deux poignées de diamants dans le même champ.","NGC 457":"Un petit amas autour de deux étoiles plus brillantes.","NGC 7789":"Une lueur ronde et douce, sans étoile séparée.",Mizar:"Mizar et Alcor bien séparées. Mizar seule ne se dédouble qu'au télescope."},
nu:{"Cr 399":"Un petit alignement flou entre Véga et Altaïr, à deviner sous un ciel bien noir.","IC 4665":"Une tache claire au⁠-⁠dessus de Bêta d'Ophiuchus, large comme deux Lunes.","Mel 111":"Un voile d'étoiles faibles, large comme trois doigts à bout de bras.",M45:"Combien d'étoiles comptes-tu ? Six en ville, neuf ou dix en montagne.",M31:"Une tache allongée : 2,5 millions d'années-lumière, l'objet le plus lointain visible à l'œil nu.",M44:"Une petite tache floue au cœur du Cancer.",Hyades:"Le V de la tête du Taureau. L'orangée Aldébaran est devant, elle n'en fait pas partie.",M42:"La tache floue au milieu de l'Épée d'Orion : une pouponnière d'étoiles.","NGC 869/884":"Un petit nuage entre Persée et Cassiopée.",Mizar:"Un test de vue antique : distingue Alcor, juste à côté de Mizar.",M7:"Une tache claire au ras de l'horizon sud.",M8:"Une lueur au⁠-⁠dessus de la Théière.",M24:"Le morceau le plus brillant de la Voie lactée d'été."},
pnu:{Moon:"Les mers dessinent un visage, ou un lièvre. À chacun le sien.",Venus:"L'astre le plus éclatant après la Lune.",Jupiter:"Un éclat blanc très stable : une planète ne scintille presque pas.",Saturn:"Un point jaune pâle, au calme parmi des étoiles qui scintillent.",Mars:"Compare sa teinte orangée à celle d'Aldébaran ou d'Antarès."},
// repères à l'œil nu : constellation, titre, ascension droite, déclinaison, couleur, texte
eye:[["Lyr","Véga et le Triangle d'été",279.2,38.8,"#dfe9ff","Relie Véga, Deneb et Altaïr. Son grand côté mesure près de 40°, deux mains ouvertes à bout de bras. La Voie lactée le traverse."],["UMa","La Grande Ourse, vers l'Étoile polaire",178,55,"","Reporte cinq fois l'écart Mérak-Dubhe : tu tombes sur l'Étoile polaire, donc sur le nord."],["Boo","Arcturus la géante",213.9,19.2,"#ffc98a","Suis l'arc du manche de la Grande Ourse. L'étoile orangée au bout est Arcturus, 25 fois plus large que le Soleil."],["Ori","Orion et ses deux couleurs",84,0,"","Bételgeuse en haut à gauche tire vers l'orange, Rigel en bas à droite vers le bleu. L'une est froide, l'autre brûlante."],["CMa","Sirius",101.3,-16.7,"#e6efff","L'étoile la plus brillante de la nuit. Basse, elle scintille de toutes les couleurs."],["Cas","Le W de Cassiopée",15,60,"","Il tourne autour de l'Étoile polaire, à l'opposé de la Grande Ourse."],["Leo","La faucille du Lion",155,18,"","Un point d'interrogation à l'envers, avec Régulus à sa base."],["Sco","Antarès, le cœur du Scorpion",247.4,-26.4,"#ff9a6a","Rouge et bas sur l'horizon sud. Son nom veut dire rival de Mars."],["Peg","Le Carré de Pégase",355,20,"","Quatre étoiles, un grand carré presque vide. Il annonce l'automne."],["Gem","Castor et Pollux",114.5,29.5,"","Les deux têtes des Gémeaux, côte à côte. Pollux est la plus brillante et la plus dorée."],["Aur","Capella",79.2,46,"#ffe9c0","La sixième étoile du ciel. Ce point doré est en fait un couple de géantes."],["Tau","Aldébaran, l'œil du Taureau",68.98,16.51,"#ffb27a","Prolonge la Ceinture d'Orion vers le nord-ouest pour la trouver."],["Cyg","Le Cygne dans la Voie lactée",305,42,"","Une grande croix qui vole le long de la Voie lactée. Sous un ciel noir, une bande sombre la fend en deux."]],
must:{oeil:["M45","M31","Hyades","M44","M42","NGC 869/884","Mizar"],jumelles:["M42","M31","M45","M44","M8","M22","M13","M11","M7","M27","NGC 869/884","M35"],telescope:["M42","M31","M13","M57","M27","M8","M22","M81","M82","M51","M104","M3","M5","M37","M11","M17","NGC 869/884","Albiréo"]},
// repérage à partir d'étoiles faciles
go:{"NGC 7000":"À 3° à l'est de Deneb.","NGC 6992":"Au sud d'Epsilon du Cygne, l'aile est.","NGC 7293":"Au sud du Verseau, bien au⁠-⁠dessus de Fomalhaut.","NGC 2237":"Dans la Licorne, à l'est de Bételgeuse.","NGC 2264":"À 3° au sud de Xi, le pied avant des Gémeaux.","Cr 399":"À 8° au sud d'Albiréo, sur la route d'Altaïr.","Mel 111":"Entre Dénébola et Cor Caroli.","NGC 752":"À 5° au sud-ouest d'Almach.","NGC 891":"À 3,5° à l'est d'Almach.","NGC 2903":"À 1,5° au sud de Lambda, devant la gueule du Lion.",Castor:"La plus au nord des deux têtes des Gémeaux.",Algieba:"Dans la faucille du Lion, juste au⁠-⁠dessus de Régulus.",Izar:"Au nord-est d'Arcturus.","Cor Caroli":"Sous le manche de la Grande Ourse.","Epsilon Lyrae":"À moins de 2° au nord-est de Véga.",Achird:"Dans Cassiopée, près de Schedar.",M57:"À mi-chemin entre Sheliak et Sulafat, les deux étoiles du bas de la Lyre.",M13:"Sur le côté ouest du quadrilatère d'Hercule, au tiers en partant du nord.",M31:"Depuis Mirach, monte de deux étoiles vers le nord-ouest.",M33:"À l'opposé de M31 par rapport à Mirach.",M42:"Au milieu de l'Épée, juste sous la Ceinture d'Orion.",M45:"Au nord-ouest d'Aldébaran, visibles à l'œil nu.",M44:"À mi-chemin entre Pollux et Régulus.",M27:"À 3° au nord de la pointe de la Flèche.",M81:"Prolonge la diagonale Phecda-Dubhe d'autant.",M82:"Juste au nord de M81.",M51:"À 3,5° au sud-ouest d'Alkaïd, le bout du manche de la Grande Ourse.",M101:"Au sommet d'un triangle équilatéral avec Mizar et Alkaïd.",M35:"Au pied nord-ouest des Gémeaux, près de Propus.",M37:"Dans le Cocher, à l'est de la ligne Elnath-Thêta.",M41:"À 4° au sud de Sirius.",M1:"À 1° au nord-ouest de Zêta du Taureau, la corne sud.",M11:"Au bout de la queue de l'Aigle, vers l'Écu.",M22:"À 2,5° au nord-est de Kaus Borealis, le couvercle de la Théière.",M8:"À 6° à l'ouest du couvercle de la Théière.",M92:"Au nord d'Hercule, entre Êta et Iota.",M15:"À 4° au nord-ouest d'Enif, le nez de Pégase.",M2:"À 5° au nord de Sadalsuud, dans le Verseau.",M3:"Entre Arcturus et Cor Caroli, un peu plus près d'Arcturus.",M5:"Au nord de la Balance, tout près de l'étoile 5 du Serpent.",M4:"À 1,3° à l'ouest d'Antarès.",M65:"Sous Chertan, à mi-chemin d'Iota du Lion.",M66:"Sous Chertan, juste à l'est de M65.",M97:"À 2,3° au sud-est de Mérak.",M34:"À mi-chemin entre Algol et Almach.",M103:"À 1° au nord-est de Ruchbah, dans Cassiopée.",M52:"Prolonge la ligne Schedar-Caph d'une fois sa longueur.","NGC 869/884":"Entre Persée et Cassiopée, visible à l'œil nu.","Albiréo":"La tête du Cygne.",Almach:"Le pied d'Andromède, après Mirach.",Mizar:"Au milieu du manche de la Grande Ourse."},
season:[["Ori","Orion, le repère de l'hiver","Trois étoiles alignées au centre forment la Ceinture. Prolonge-la vers le sud-est pour tomber sur Sirius, vers le nord-ouest pour Aldébaran. La nébuleuse M42 est juste sous la Ceinture."],["Leo","Le Lion, le repère du printemps","Une faucille, ou un point d'interrogation à l'envers, dessine la crinière. Régulus est à sa base. Le triangle de l'arrière-train se termine par Dénébola."],["Cyg","Le Cygne, le repère de l'été","Une grande croix couchée dans la Voie lactée. Deneb marque la queue, Albiréo la tête. Avec Véga et Altaïr, Deneb forme le Triangle d'été."],["Cas","Cassiopée, le repère de l'automne","Un W très facile, face à la Grande Ourse de l'autre côté de l'Étoile polaire. En automne, elle passe presque au⁠-⁠dessus de ta tête."]],
types:{snr:"Rémanent de supernova",gc:"Amas globulaire",oc:"Amas ouvert",sfr:"Nébuleuse en émission",pn:"Nébuleuse planétaire",s:"Galaxie spirale",e:"Galaxie elliptique",i:"Galaxie irrégulière",rn:"Nébuleuse par réflexion",pos:"Champ d'étoiles",dbl:"Étoile double"},
fr:{M1:"Nébuleuse du Crabe",M6:"Amas du Papillon",M7:"Amas de Ptolémée",M8:"Nébuleuse de la Lagune",M11:"Amas du Canard sauvage",M13:"Grand amas d'Hercule",M16:"Nébuleuse de l'Aigle",M17:"Nébuleuse Oméga",M20:"Nébuleuse Trifide",M24:"Nuage du Sagittaire",M27:"Nébuleuse de l'Haltère",M31:"Galaxie d'Andromède",M33:"Galaxie du Triangle",M42:"Nébuleuse d'Orion",M44:"Amas de la Crèche",M45:"Les Pléiades",M51:"Galaxie du Tourbillon",M57:"Nébuleuse de la Lyre",M63:"Galaxie du Tournesol",M64:"Galaxie de l'Œil noir",M76:"Petite Haltère",M81:"Galaxie de Bode",M82:"Galaxie du Cigare",M83:"Galaxie australe du Moulinet",M87:"Virgo A",M97:"Nébuleuse du Hibou",M101:"Galaxie du Moulinet",M102:"Galaxie du Fuseau",M104:"Galaxie du Sombrero"},
// corrections de magnitude visuelle
mag:{M27:7.4,M57:8.8,M1:8.4,M76:10.1,M97:9.9},
// objets hors Messier : id, nom, type, magnitude, dimension, ascension droite, déclinaison (degrés J2000)
extra:[
["NGC 869/884","Double amas de Persée","oc",4.3,"60",34.75,57.13],
["Hyades","Les Hyades","oc",0.5,"330",66.75,15.87],
["NGC 457","Amas de la Chouette","oc",6.4,"13",19.9,58.28],
["NGC 7789","Rose de Caroline","oc",6.7,"16",359.33,56.71],
["NGC 253","Galaxie du Sculpteur","s",7.1,"27x7",11.89,-25.29],
["NGC 7009","Nébuleuse Saturne","pn",8,"0.7",316.05,-11.36],
["NGC 2392","Nébuleuse de l'Esquimau","pn",9.1,"0.8",112.29,20.91],
["Albiréo","Albiréo","dbl",3.05,"",292.68,27.96],
["Almach","Almach","dbl",2.1,"",30.97,42.33],
["Mizar","Mizar et Alcor","dbl",2.2,"",200.98,54.93],
["Castor","Castor","dbl",1.6,"",113.65,31.89],
["Algieba","Algieba","dbl",2,"",154.99,19.84],
["Izar","Izar","dbl",2.4,"",221.25,27.07],
["Cor Caroli","Cor Caroli","dbl",2.9,"",194.01,38.32],
["Epsilon Lyrae","La Double-double","dbl",3.9,"",281.09,39.64],
["Achird","Êta de Cassiopée","dbl",3.5,"",12.28,57.82],
["Polaire","Étoile polaire double","dbl",2,"",37.95,89.26],
["NGC 7000","Nébuleuse de l'Amérique du Nord","sfr",4,"120x100",314.7,44.33],
["NGC 6992","Dentelles du Cygne","snr",7,"70",314.1,31.5],
["NGC 7293","Nébuleuse de l'Hélice","pn",7.6,"16",337.41,-20.84],
["NGC 2237","Nébuleuse de la Rosette","sfr",5.5,"80x60",97.98,4.94],
["NGC 2264","Amas de l'Arbre de Noël","oc",3.9,"20",100.24,9.89],
["Cr 399","Amas du Cintre","oc",3.6,"60",291.35,20.18],
["Mel 111","Chevelure de Bérénice","oc",1.8,"275",186.25,26],
["NGC 752","NGC 752","oc",5.7,"75",29.42,37.78],
["NGC 663","NGC 663","oc",7.1,"15",26.54,61.23],
["NGC 6633","NGC 6633","oc",4.6,"20",276.88,6.57],
["IC 4665","IC 4665","oc",4.2,"70",266.58,5.72],
["NGC 891","NGC 891","s",9.9,"13x3",35.64,42.35],
["NGC 4565","Galaxie de l'Aiguille","s",9.6,"16x2",189.09,25.99],
["NGC 2903","NGC 2903","s",9,"12x6",143.04,21.5],
["NGC 4631","Galaxie de la Baleine","s",9.2,"15x3",190.53,32.54],
["NGC 6543","Nébuleuse de l'Œil de Chat","pn",8.1,"0.4",269.64,66.63],
["NGC 7662","Boule de neige bleue","pn",8.3,"0.5",351.47,42.53],
["NGC 6826","Nébuleuse clignotante","pn",8.8,"0.5",296.2,50.53],
["NGC 3242","Fantôme de Jupiter","pn",7.8,"0.6",156.19,-18.64]],
// objets étalés ou très pâles : proposés seulement sous un ciel de campagne ou de montagne
hard:["NGC 7000","NGC 6992","NGC 7293","NGC 2237","NGC 891","M33","M101","M74"],
tips:{
M1:"Petite tache ovale sans détail. C'est le reste de la supernova observée en 1054.",
M2:"Cœur très serré, bords résolus en étoiles à partir de 200 mm.",
M3:"L'un des plus beaux globulaires du ciel boréal, à grossir vers 100×.",
M5:"Rival de M13, avec un noyau brillant et de longues chaînes d'étoiles.",
M8:"Visible à l'œil nu sous un bon ciel. Un filtre UHC révèle la bande sombre.",
M11:"Un éventail très dense de centaines d'étoiles faibles.",
M13:"Vers 150×, les bords éclatent en poussière d'étoiles. Le cœur se résout à partir de 200 mm.",
M15:"Noyau presque ponctuel, l'un des plus denses de la Galaxie.",
M22:"Plus gros que M13, mais bas sur l'horizon depuis la France.",
M27:"La nébuleuse planétaire la plus facile. Forme de trognon de pomme dès 80×.",
M31:"Aux jumelles, un long fuseau. Cherche ses satellites M32 et M110 au télescope.",
M33:"Grande et très pâle : faible grossissement et ciel bien noir.",
M34:"Amas lâche et brillant, parfait aux jumelles.",
M35:"Riche et étendu. NGC 2158, bien plus lointain, forme une lueur juste à côté.",
M36:"Le plus compact du trio du Cocher, avec M37 et M38.",
M37:"Le plus riche du trio du Cocher, avec une étoile orangée au centre.",
M38:"Ses étoiles dessinent une croix un peu irrégulière.",
M41:"À 4° au sud de Sirius, facile aux jumelles.",
M42:"Repère les quatre étoiles du Trapèze, puis les ailes de gaz autour.",
M44:"Trop large pour un télescope : c'est aux jumelles qu'il est le plus beau.",
M45:"Six ou sept étoiles à l'œil nu, plusieurs dizaines aux jumelles.",
M46:"Une petite nébuleuse planétaire, NGC 2438, se détache devant l'amas.",
M47:"Étoiles brillantes et dispersées, dans le même champ de jumelles que M46.",
M51:"Deux noyaux côte à côte. La spirale apparaît vers 250 mm sous un ciel noir.",
M57:"Un petit anneau de fumée, net dès 100×.",
M65:"Avec M66 et NGC 3628, elle forme le triplet du Lion.",
M66:"La plus contrastée du triplet du Lion.",
M67:"L'un des plus vieux amas ouverts connus, environ 4 milliards d'années.",
M81:"Noyau brillant dans un halo ovale. La spirale demande un ciel très noir.",
M82:"Un cigare vu par la tranche, coupé par une bande sombre.",
M92:"Souvent oublié au profit de M13, il mérite pourtant le détour.",
M97:"Disque pâle et rond. Un filtre OIII aide beaucoup.",
M101:"Très étendue et peu contrastée. Attends une nuit sans Lune.",
M103:"Petit triangle d'étoiles près de Ruchbah, dans Cassiopée.",
M104:"La bande de poussière se devine dès 200 mm.",
"NGC 869/884":"Deux amas côte à côte. Magnifique entre 20× et 40×.",
"NGC 7000":"Trop vaste pour un oculaire classique : grossis au minimum, avec un filtre UHC ou OIII. Le golfe du Mexique ressort le premier.",
"NGC 6992":"Un filament courbe et nacré, transfiguré par un filtre OIII. Suis-le d'un bout à l'autre du champ.",
"NGC 7293":"Un grand anneau très pâle. Faible grossissement et filtre OIII indispensables.",
"NGC 2237":"L'amas central se voit tout de suite, la couronne de gaz demande un ciel noir et un filtre UHC.",
"NGC 2264":"Un sapin d'étoiles, tête en bas dans un ciel du nord et à l'endroit dans un Newton. La plus brillante est au pied.",
"Cr 399":"Bien trop large ici : prends le chercheur ou des jumelles.",
"Mel 111":"Bien trop large pour un télescope, garde-la pour les jumelles.",
"NGC 752":"Large et dispersé : ton oculaire le plus long.",
"NGC 663":"Plus riche que son voisin M103, avec plusieurs paires d'étoiles.",
"NGC 6633":"Une vingtaine d'étoiles bien détachées, en bande.",
"IC 4665":"Lâche et brillant, à faible grossissement.",
"NGC 891":"Une galaxie vue exactement par la tranche. Un trait fantôme, à deviner en regardant de côté.",
"NGC 4565":"Une aiguille de lumière avec un petit renflement au centre.",
"NGC 2903":"Oubliée par Messier, pourtant plus facile que beaucoup de ses galaxies.",
"NGC 4631":"Un long fuseau irrégulier, plus épais d'un côté.",
"NGC 6543":"Minuscule et vert bleuté. Elle supporte très bien 200×.",
"NGC 7662":"Un petit disque franchement bleu, net au-delà de 100×.",
"NGC 6826":"Fixe l'étoile centrale : la nébuleuse disparaît. Regarde à côté : elle revient.",
"NGC 3242":"De la taille apparente de Jupiter, bleu-vert. Basse depuis la France.",
Castor:"Deux étoiles blanches presque jumelles, séparées de 5,5 secondes d'arc. Elles tournent l'une autour de l'autre en 450 ans environ.",
Algieba:"Deux géantes dorées très serrées, l'une des plus belles paires du ciel. Au moins 100×.",
Izar:"Orange et bleutée, à 3 secondes d'arc : un vrai test pour l'optique et pour l'air.",
"Cor Caroli":"Une paire facile et contrastée, dès 30×.",
"Epsilon Lyrae":"Deux étoiles aux jumelles. Au-delà de 150×, chacune se dédouble encore.",
Achird:"Une jaune et une rousse, voisines du Soleil : 19 années-lumière.",
Polaire:"Un petit compagnon de magnitude 9 à 18 secondes d'arc. Avantage : elle ne bouge pas.",
Hyades:"Le V de la tête du Taureau. Aldébaran est devant, elle n'en fait pas partie.",
"NGC 457":"Deux étoiles brillantes font les yeux, l'amas dessine les ailes.",
"NGC 7789":"Un amas très riche en étoiles fines, à voir dans 150 mm ou plus.",
"NGC 253":"Très brillante, mais basse depuis la France : vise la culmination.",
"NGC 7009":"Minuscule disque bleu-vert, à grossir au-delà de 150×.",
"NGC 2392":"Petit disque bleuté autour d'une étoile centrale bien visible.",
"Albiréo":"Une étoile dorée et une bleue, séparées de 35 secondes d'arc. Facile dès 30×.",
Almach:"Orange et bleu, séparées d'environ 10 secondes d'arc.",
Mizar:"Alcor se voit à l'œil nu. Au télescope, Mizar elle-même se dédouble."},
// nom, longitude solaire du pic (J2000), taux horaire zénithal, km/s, corps parent, radiant AD, déc.
showers:[
["Quadrantides",283.15,80,41,"l'astéroïde 2003 EH1",230,49],
["Lyrides",32.32,18,49,"la comète Thatcher",271,34],
["Êta aquarides",45.5,50,66,"la comète de Halley",338,-1],
["Delta aquarides sud",127.6,25,41,"la comète Machholz, probablement",340,-16],
["Perséides",140,100,59,"la comète Swift-Tuttle",48,58],
["Orionides",208,20,66,"la comète de Halley",95,16],
["Léonides",235.27,10,71,"la comète Tempel-Tuttle",152,22],
["Géminides",262.2,150,35,"l'astéroïde Phaéthon",112,33],
["Ursides",270.7,10,33,"la comète Tuttle",217,76]],
// relief lunaire : nom, latitude, longitude est, taille en km, à regarder
moon:[["Tycho",-43.3,-11.2,85,"pic central et grandes traînées claires"],["Copernic",9.6,-20.1,93,"remparts en terrasses, trois pics au centre"],["Kepler",8.1,-38,31,"petit cratère entouré de rayons clairs"],["Aristarque",23.7,-47.4,40,"le cratère le plus éclatant de la Lune"],["Platon",51.6,-9.4,101,"fond sombre et lisse, ombres en dents de scie"],["Archimède",29.7,-4,83,"grand cirque inondé de lave"],["Clavius",-58.4,-14.4,225,"un arc de cratères décroissants à l'intérieur"],["Ptolémée",-9.3,-1.9,153,"plaine immense, avec Alphonse et Arzachel en enfilade"],["Arzachel",-18.2,-1.9,96,"pic central bien marqué et terrasses"],["Théophile",-11.4,26.4,110,"massif central à plusieurs sommets"],["Posidonius",31.8,29.9,95,"rilles et crêtes sur le fond"],["Aristote",50.2,17.4,87,"terrasses, avec Eudoxe juste au sud"],["Gassendi",-17.5,-39.9,110,"un réseau de rilles à fort grossissement"],["Langrenus",-8.9,60.9,132,"double pic central, près du bord est"],["Petavius",-25.3,60.4,177,"une longue faille part du pic central"],["Cléomède",27.7,55.5,126,"au nord de la mer des Crises"],["Albategnius",-11.2,4.1,129,"pic central et rempart échancré"],["Hipparque",-5.5,4.8,150,"vieux cirque usé, visible seulement en lumière rasante"],["Maurolycus",-41.8,14,114,"cratères empilés les uns sur les autres"],["Schickard",-44.4,-54.6,227,"fond aux teintes contrastées"],["Grimaldi",-5.2,-68.6,172,"tache très sombre près du bord ouest"],["Vallée des Alpes",48.5,3.2,166,"une entaille rectiligne à travers les montagnes"],["Monts Apennins",18.9,-3.7,600,"la plus belle chaîne de la Lune, plus de 5 000 m"],["Mur droit",-21.8,-7.8,110,"une falaise en ligne droite, noire puis blanche selon la phase"],["Golfe des Iris",44.1,-31.5,236,"une demi-lune de montagnes au bord de la mer des Pluies"],["Vallée de Schröter",26.2,-50.8,168,"une rille sinueuse près d'Aristarque"],["Rille d'Hyginus",7.8,6.3,220,"une faille coudée autour d'un petit cratère"],["Atlas",46.7,44.4,87,"en duo avec Hercule"],["Endymion",53.6,56.5,125,"fond très sombre près du bord"],["Ératosthène",14.5,-11.3,58,"au bout des Apennins, très creusé"],["Janssen",-45,41.5,190,"grand cirque en ruine traversé par une rille"],["Bullialdus",-20.7,-22.2,61,"cratère net au milieu de la mer des Nuées"]],
// mers : latitude, longitude est, demi-axes en degrés
maria:[[33,-16,19,18],[28,17.5,11,10],[8.5,31,14,11],[17,59,9,7],[-6,51,10,13],[-15,35,6,6],[-20,-17,12,10],[-24,-39,7,7],[20,-56,14,22],[-2,-44,18,12],[56,1,30,4],[13,4,4,4],[3,-24,12,8]],
// étoiles doubles : séparation en secondes d'arc, angle de position, couleurs
// magnitudes des deux composantes
dm:{Castor:[1.9,3],Algieba:[2.4,3.6],Izar:[2.6,4.8],"Cor Caroli":[2.9,5.5],"Epsilon Lyrae":[4.6,4.7],Achird:[3.5,7.4],Polaire:[2,9.1],"Albiréo":[3.2,5.1],Almach:[2.3,5],Mizar:[2.2,3.9]},
// les classiques moins connus, mis en avant à leur saison
plus:["NGC 2903","NGC 4565","NGC 4631","NGC 891","NGC 663","NGC 3242","NGC 7000","NGC 6992","NGC 7662","NGC 6543"],
dbl:{Castor:[5.5,51,"#f4f8ff","#eaf1ff"],Algieba:[4.7,127,"#ffd48f","#ffe2ac"],Izar:[2.9,345,"#ffc88a","#cfe0ff"],"Cor Caroli":[19.3,229,"#eef4ff","#fff0cf"],"Epsilon Lyrae":[208,172,"#eef4ff","#eef4ff"],Achird:[13.5,327,"#fff0c4","#ffa678"],Polaire:[18.4,233,"#fff4d8","#dfe9ff"],"Albiréo":[35,54,"#ffd08a","#9cc6ff"],Almach:[9.6,63,"#ffc07a","#a9d0ff"],Mizar:[14.4,153,"#f4f8ff","#e6efff"]}
};
