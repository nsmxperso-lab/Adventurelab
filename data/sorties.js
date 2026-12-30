// Sorties prêtes à l'emploi : un bouton dans l'onglet Sortie ajoute les traces, les points et la fiche.
// Tracés de La Dôle : chemins officiels suisses (swissTLM3D et itinéraires de SuisseMobile, © swisstopo / OFROU) et BD TOPO (© IGN).
// Tracés du Madrès : sentiers © les contributeurs d'OpenStreetMap (ODbL), altitudes RGE ALTI © IGN. Au-dessus de la forêt, tracé calculé sur le relief.
// Chaque point de trace : [latitude, longitude, altitude].
// semaine : jour de la semaine proposé (0 = dimanche). jours : durée. Sur plusieurs jours, retour, demiTour et alerte sont ceux du dernier jour,
// avec une trace par jour, dans l'ordre. soir : l'heure des nouvelles, chaque soir passé dehors. plan : les étapes de chaque jour.
// avant : à faire la veille, avec des boutons [nom, lien]. videos : à regarder chez soi. neige : ce qu'il faut savoir du terrain. bulletin : le lien direct.
export const SORTIES_PRETES = [
  {
    id: 'madres', nom: 'Pic de Madrès', lieu: 'Pyrénées, Capcir · 2 469 m',
    resume: '2 jours, nuit à la cabane Oller (gratuite, avec un poêle). Jour 1 : 9 km, +445 m. Jour 2 : +645 m jusqu’au sommet, puis retour.',
    semaine: 2, jours: 2, // les horaires de car ont été vérifiés pour un départ le mardi
    depart: '11:45', retour: '16:30', demiTour: '11:00', alerte: '18:00', soir: '18:00', mode: 'sac', modele: 'cabane-hiver',
    massif: 'Capcir-Puymorens', regleBera: 'À 3 sur 5, pas de sommet. Si tu n’es pas encore parti, reporte.',
    bulletin: { url: 'https://meteofrance.com/meteo-montagne/formigueres/660821', aide: 'La page de Formiguères s’ouvre : touche « Risque d’avalanche ». Vérifie en haut le jour du bulletin, celui de la veille reste parfois affiché après 16 h.' },
    avant: [
      ['Raquettes réservées. Demande le prix pour 2 jours, s’ils sont ouverts vers 11 h 15, et jusqu’à quelle heure les rendre le lendemain. Demande aussi s’ils louent des chaussures de rando montantes.', [['Loisirs Passion', 'tel:+33468043747'], ['Skiset', 'tel:+33468044015'], ['Skimium', 'tel:+33468044599']]],
      ['Chaussures essayées dans un escalier, avec les chaussettes de marche. Le talon ne se soulève pas. Des après-ski souples peuvent aller jusqu’à la cabane, pas au sommet.'],
      ['Une paire de chaussettes sèches rangée dans le sac pour la nuit. Ne marche pas avec.'],
      ['Billets de train enregistrés dans le téléphone, aller et retour.'],
      ['Cars : appli FAIRTIQ installée, compte et paiement prêts. Prends aussi un peu de monnaie.', [['FAIRTIQ', 'https://fairtiq.com/fr/']]],
      ['Courses faites : 2 midis, 1 soir, 1 petit-déjeuner, de quoi grignoter, et 2 litres d’eau. Rien qui demande du gaz.'],
      ['Vidéos regardées, surtout celle sur le bulletin avalanche.']
    ],
    videos: [
      ['Lire le bulletin avalanche', 'Tony Lamiche, guide · 13 min', 'https://www.youtube.com/watch?v=61UA9navlVU'],
      ['Guide complet de la rando en raquettes', 'iLLi’co Randos · 11 min', 'https://www.youtube.com/watch?v=Bd4K930Kzn8'],
      ['Comment ne plus jamais avoir froid', 'Mike Horn · 13 min. Garde le principe des couches, pas la tenue de pôle.', 'https://www.youtube.com/watch?v=Ur33DLD0hUU'],
      ['Trek d’hiver en raquettes dans le Capcir', 'Romain Vandycke · 16 min', 'https://www.youtube.com/watch?v=7spsoXTrnKA']
    ],
    neige: [
      'À 1 956 m, quitte la trace et prends la piste à droite (en vert sur la carte) : elle évite un raccourci à 38°. Le passage raide vient après, en rouge sur la carte, de 1 988 à 2 057 m : environ 200 m, tournés vers le sud-ouest puis le nord-ouest. Passe-le de jour, jamais à la frontale : la neige y est dure le matin et il peut y avoir de la glace. Ne t’arrête ni dedans ni dessous.',
      'Au-dessus de la forêt, la trace reste sous 25° d’après le relief de l’IGN. Reste dessus, ne va pas voir les pentes plus raides à côté.',
      'Dans le bulletin, le dessin en étoile montre en noir les pentes les plus dangereuses. Tu montes surtout côté ouest et sud-ouest : si l’un des deux est en noir, pas de sommet.',
      'Redescends par ta trace de montée, jamais par l’est ni par le nord. De ce côté-là, il y a des couloirs, en glace certains hivers.'
    ],
    // passages : dessinés sur la carte par-dessus la trace. couleur 'vert' (à prendre) ou 'rouge' (attention).
    passages: [
      { nom: 'Piste à prendre', couleur: 'vert', texte: 'À 1 956 m, prends la piste à droite, puis le virage en épingle à gauche. 120 m de plus que ma trace, mais bien moins raide.', points: [[42.65797,2.1583],[42.65794,2.15839],[42.65789,2.15853],[42.65778,2.15866],[42.65772,2.15882],[42.65762,2.15896],[42.65753,2.15911],[42.65747,2.15932],[42.6574,2.15952],[42.65735,2.15974],[42.65731,2.15982],[42.65732,2.15993],[42.65739,2.15991],[42.6575,2.15983],[42.6576,2.15974],[42.65766,2.15964],[42.65779,2.15951],[42.65788,2.15941],[42.65793,2.1594]] },
      { nom: 'Passage raide', couleur: 'rouge', texte: 'De 1 988 à 2 057 m, environ 200 m. De jour seulement. Si le talon ne marque pas la neige ou si ça brille : demi-tour. Ne t’arrête pas dedans.', points: [[42.65793,2.15941],[42.65791,2.15969],[42.65786,2.15988],[42.65787,2.1599],[42.65799,2.15981],[42.65819,2.1598],[42.65816,2.15992],[42.65828,2.16048],[42.65832,2.16072],[42.65831,2.16096],[42.65816,2.16135]] }
    ],
    nuit: 'Cabane Oller, 1 830 m (42.65632, 2.15317)',
    transport: 'Aller : car 560, Perpignan 8 h 30 – Mont-Louis 10 h 33, puis car 561, 10 h 40 – Formiguères 11 h 10.\nRetour : car 561, Formiguères 15 h 35 ou 17 h 05 (le dernier) – Mont-Louis 17 h 35, puis car 560, 17 h 56 – Perpignan 19 h 48.',
    itineraire: 'Jour 1 : de Formiguères à la cabane Oller par Puyvalador, le barrage, puis le Tour du Capcir (balisage rouge et jaune) et le refuge du Becet.\nJour 2 : Pic de Madrès si les conditions sont bonnes, demi-tour à 11 h au plus tard, puis retour à Formiguères par le même chemin.\nRepli si la cabane est pleine : refuge du Becet, 1 570 m (42.65556, 2.14371).',
    plan: [
      [
        ['8 h 30', 'Car 560, gare routière de Perpignan, boulevard Saint-Assiscle. Descends à Mont-Louis, Porte de France, à 10 h 33.'],
        ['10 h 40', 'Car 561 au même arrêt, jusqu’au terminus : Formiguères, Place, à 11 h 10.'],
        ['11 h 15', 'Office de tourisme, à 40 m de l’arrêt, ferme à 12 h 30. Demande l’état du sentier vers Oller et le Madrès. Loue des raquettes juste à côté, et dis au loueur où tu vas.'],
        ['11 h 45', 'Départ. Chemin goudronné et plat jusqu’à Puyvalador, 4,8 km, puis le barrage et la forêt.'],
        ['14 h – 14 h 30', 'Refuge du Becet, 1 570 m. Si tu y arrives après 16 h, dors là.'],
        ['Vers 15 h 30', 'Cabane Oller, 1 830 m. Donne des nouvelles en arrivant. Sans réseau, redescends sur le sentier jusqu’à en avoir.'],
        ['Après 16 h', 'Relis le bulletin avalanche. Vérifie qu’il est bien pour demain : c’est lui qui décide du sommet. Sans réseau ou sans nouveau bulletin, pas de sommet.']
      ],
      [
        ['6 h 20', 'Réveil. Mange, bois, coche la liste plus bas. Laisse à la cabane ce qui ne sert pas là-haut, tu repasses par ici.'],
        ['7 h 15', 'Départ pour le sommet, à la frontale au début. Grosse journée : environ 8 h 30 de marche en tout.'],
        ['7 h 50', 'À 1 956 m, attends le jour s’il fait encore nuit, puis prends la piste à droite (en vert sur la carte), pas tout droit. Ensuite vient le passage raide, en rouge, jusqu’à 2 057 m. Si c’est de la glace ou si les griffes ne mordent pas, demi-tour : il faudra aussi le redescendre.'],
        ['Vers 8 h 30', 'Sortie de la forêt, 2 190 m, juste après le lever du soleil. Tu décides ici si tu continues.'],
        ['9 h 30 – 10 h 30', 'Sommet. N’avance pas plus loin, le bord est tout près au sud. Demi-tour à 11 h, même si tu n’y es pas.'],
        ['Vers 13 h', 'Cabane. Mange, balaie, ferme bien la porte.'],
        ['13 h 15', 'Départ au plus tard. Compte 3 h à 3 h 30 jusqu’à Formiguères.'],
        ['17 h 05', 'Dernier car, à Formiguères, Place. Il y en a un aussi à 15 h 35. Change à Mont-Louis, Porte de France : 17 h 35, puis car 560 à 17 h 56. Perpignan à 19 h 48.'],
        ['Car raté', 'Pas grave, ne cours pas dans la descente. Le gîte La Dressère est à 200 m de l’arrêt : 04 68 04 46 45, appelle avant.']
      ]
    ],
    feuVert: [
      'Bulletin valable pour aujourd’hui, à 2 sur 5 au maximum, sans noir à l’ouest ni au sud-ouest',
      'Pas de brouillard ni de nuages bas, tu vois loin',
      'Pas de vent fort dans les arbres',
      'Chaussures montantes qui tiennent la cheville, et les griffes des raquettes mordent dans la neige',
      'Bien dormi, pas froid, et au moins la moitié de la batterie'
    ],
    demiTourSi: [
      'Brouillard à la sortie de la forêt : le balisage, ce sont de petits piquets que la neige peut cacher.',
      'Un « wouf » sous tes pieds, ou la neige qui se fissure autour de toi. Reviens tout de suite dans tes traces.',
      'Glace, ou neige si dure que les griffes des raquettes ne mordent pas.',
      'Vent qui te déséquilibre. Le Madrès est connu pour ça.',
      '11 h passées. Si la neige est profonde, tu n’auras sans doute pas le temps d’aller au bout.'
    ],
    notes: 'L’objectif, c’est la cabane. Le sommet vient en plus.\nPour le sommet, garde dans le sac le duvet, le matelas, la doudoune, la couverture de survie, la frontale et la batterie externe. Si tu te fais mal, c’est ce qui te garde au chaud en attendant les secours.\nSur le dôme, reste loin des bords, la neige peut y dépasser dans le vide. À la montée, c’est le bord nord, à ta gauche. Au sommet, c’est le sud et l’est.\nCabane Oller : gratuite, sans réservation, bien isolée, 4 places sans matelas, poêle, réserve de bois et vaisselle. Si elle est pleine, le refuge du Becet est 1,5 km plus bas : 2 places et un poêle.\nPoêle : que du bois, ne bouche pas les aérations, aère avant de dormir. Mal de tête, nausée ou vertiges : dehors tout de suite, puis 112.\nEau : pars de Formiguères avec 2 litres. Un torrent est fléché à 10 minutes de la cabane, il peut être gelé. Fais toujours bouillir.\nPas de cartouche de gaz dans le train.\nRéseau : d’après les cartes de l’Arcep, les quatre opérateurs captent jusqu’à la cabane. Au-dessus de 2 300 m, Orange devient faible ou absent. Garde le téléphone contre toi, le froid vide la batterie.\nAvalanches : d’après le relief de l’IGN, aucune grande pente raide ne domine le tracé, il y a juste un passage raide d’environ 80 m en forêt, vers 2 000 m. C’est une lecture de carte, pas une garantie.\nAu-dessus de la forêt, la trace est calculée sur carte pour rester loin des bords. Elle n’a pas été testée sur place : fie-toi d’abord au terrain et au balisage.\nCars : horaires valables du lundi au vendredi hors jours fériés, jusqu’au 7 mars 2027. Si tu rates celui de 8 h 30 à Perpignan, ne pars pas : avec le suivant, tu arriverais à la cabane à la nuit.',
    traces: [
      { nom: 'Jour 1 : Formiguères – cabane Oller', ar: true, points: [
        [42.61428,2.10284,1505],[42.61423,2.10277,1505],[42.61426,2.10273,1505],[42.61459,2.10263,1507],[42.61478,2.10257,1507],[42.61491,2.10289,1506],
        [42.61506,2.10327,1505],[42.61521,2.10358,1503],[42.61538,2.10392,1502],[42.61553,2.10417,1501],[42.61577,2.10447,1499],[42.61597,2.10472,1498],
        [42.61622,2.10512,1497],[42.61644,2.10537,1496],[42.61667,2.10496,1496],[42.61689,2.10469,1497],[42.61699,2.10446,1498],[42.61718,2.1048,1498],
        [42.61737,2.10514,1497],[42.61741,2.10544,1496],[42.61747,2.10561,1495],[42.61763,2.10604,1494],[42.61779,2.10647,1492],[42.61753,2.10686,1489],
        [42.61762,2.10697,1489],[42.61774,2.10697,1489],[42.61785,2.10708,1489],[42.61811,2.10735,1488],[42.61837,2.10761,1488],[42.61864,2.10788,1487],
        [42.6189,2.10815,1487],[42.61915,2.10841,1487],[42.61943,2.10869,1486],[42.6197,2.10896,1486],[42.61997,2.10924,1486],[42.62024,2.10952,1485],
        [42.62051,2.10979,1485],[42.62077,2.11007,1484],[42.62086,2.11016,1484],[42.62104,2.11031,1483],[42.62134,2.11049,1483],[42.62145,2.11055,1483],
        [42.62177,2.11068,1482],[42.62209,2.11082,1481],[42.62241,2.11095,1481],[42.62275,2.1111,1480],[42.62309,2.11125,1480],[42.62341,2.11139,1479],
        [42.62363,2.11149,1479],[42.62402,2.11168,1478],[42.6242,2.11178,1478],[42.62454,2.112,1478],[42.62481,2.11217,1478],[42.62506,2.11233,1477],
        [42.62532,2.11251,1477],[42.62565,2.11273,1477],[42.62598,2.11294,1476],[42.6263,2.11313,1476],[42.62662,2.11331,1476],[42.62692,2.11347,1475],
        [42.62723,2.11364,1475],[42.62754,2.1138,1474],[42.62784,2.11396,1474],[42.62815,2.11413,1473],[42.62846,2.1143,1473],[42.62877,2.11447,1473],
        [42.62909,2.11465,1472],[42.6294,2.11483,1471],[42.62951,2.11489,1471],[42.6298,2.11507,1470],[42.63013,2.11529,1470],[42.63045,2.11549,1469],
        [42.63075,2.11568,1468],[42.63106,2.11587,1467],[42.63136,2.11605,1466],[42.63167,2.11625,1466],[42.63199,2.11645,1465],[42.63233,2.11666,1464],
        [42.63261,2.11681,1463],[42.63272,2.11684,1463],[42.63295,2.11688,1462],[42.6333,2.11689,1461],[42.63365,2.11691,1460],[42.63401,2.11692,1460],
        [42.63438,2.11693,1459],[42.6347,2.11695,1458],[42.63505,2.11697,1458],[42.6354,2.11698,1457],[42.63574,2.117,1456],[42.63609,2.11701,1456],
        [42.63643,2.11703,1455],[42.63678,2.11705,1454],[42.63715,2.11707,1454],[42.6373,2.11708,1454],[42.6376,2.117,1453],[42.63791,2.11673,1452],
        [42.63801,2.11664,1452],[42.63818,2.11644,1451],[42.63851,2.11619,1449],[42.63882,2.1159,1448],[42.63893,2.11574,1447],[42.63924,2.11544,1446],
        [42.63941,2.11536,1445],[42.63967,2.11513,1445],[42.63991,2.1149,1444],[42.6402,2.11464,1443],[42.64051,2.11436,1441],[42.64075,2.11416,1439],
        [42.64098,2.11395,1437],[42.64129,2.11365,1435],[42.64149,2.11338,1433],[42.6417,2.11306,1433],[42.64178,2.11295,1434],[42.64201,2.11254,1435],
        [42.6421,2.1124,1436],[42.64235,2.11207,1438],[42.64264,2.11178,1440],[42.64275,2.11168,1441],[42.64311,2.11143,1443],[42.64318,2.11128,1444],
        [42.64334,2.11116,1445],[42.64355,2.1111,1446],[42.6437,2.11113,1446],[42.64408,2.11136,1448],[42.6442,2.11148,1449],[42.6444,2.11184,1451],
        [42.6445,2.1122,1452],[42.64462,2.11269,1454],[42.64474,2.11313,1455],[42.64489,2.11338,1457],[42.64521,2.11371,1457],[42.64549,2.11398,1456],
        [42.64576,2.11423,1455],[42.64594,2.1144,1455],[42.64614,2.11454,1454],[42.64645,2.11466,1453],[42.64643,2.11476,1453],[42.64635,2.11495,1453],
        [42.64656,2.11517,1453],[42.6465,2.11531,1454],[42.64642,2.11567,1455],[42.64639,2.11585,1456],[42.64637,2.11618,1458],[42.64647,2.11663,1459],
        [42.64654,2.11693,1460],[42.64659,2.11721,1460],[42.64659,2.11773,1460],[42.64659,2.11807,1461],[42.64662,2.11856,1462],[42.64663,2.11873,1463],
        [42.6467,2.11888,1463],[42.64672,2.11915,1464],[42.64666,2.11928,1465],[42.6466,2.11965,1467],[42.64658,2.12012,1468],[42.64652,2.12041,1467],
        [42.64652,2.1209,1463],[42.64672,2.12111,1458],[42.64685,2.1215,1455],[42.64686,2.12176,1448],[42.64699,2.12198,1445],[42.64707,2.12216,1444],
        [42.64715,2.12231,1443],[42.64745,2.12263,1442],[42.6476,2.1228,1440],[42.64785,2.12318,1439],[42.64795,2.12341,1438],[42.64817,2.12371,1437],
        [42.64828,2.12399,1437],[42.64838,2.12414,1437],[42.64858,2.12425,1437],[42.64864,2.12425,1437],[42.6487,2.12419,1437],[42.64874,2.12409,1437],
        [42.64877,2.12415,1436],[42.6488,2.12432,1435],[42.64878,2.1244,1434],[42.64869,2.12448,1432],[42.64834,2.1243,1426],[42.64827,2.12432,1425],
        [42.64835,2.12439,1420],[42.64826,2.12492,1416],[42.64823,2.1251,1416],[42.6482,2.12552,1417],[42.64821,2.12597,1420],[42.64824,2.12636,1423],
        [42.64826,2.12657,1424],[42.64833,2.12665,1425],[42.64838,2.1269,1426],[42.64847,2.12704,1427],[42.64881,2.12715,1429],[42.64895,2.12733,1430],
        [42.64912,2.12741,1431],[42.64926,2.12777,1433],[42.64945,2.12787,1434],[42.64962,2.12801,1435],[42.64987,2.12833,1437],[42.65011,2.12849,1438],
        [42.65027,2.12859,1439],[42.65066,2.12863,1440],[42.65099,2.12856,1440],[42.65128,2.12859,1441],[42.65161,2.12896,1442],[42.65188,2.12918,1443],
        [42.65213,2.12955,1445],[42.65239,2.12993,1448],[42.65265,2.13034,1450],[42.65277,2.13065,1452],[42.65292,2.13116,1455],[42.65298,2.13135,1456],
        [42.6531,2.13165,1458],[42.6532,2.13179,1459],[42.6533,2.13221,1462],[42.65347,2.13267,1465],[42.65348,2.13284,1465],[42.65367,2.1332,1468],
        [42.65375,2.13349,1470],[42.65394,2.13388,1472],[42.65399,2.13409,1473],[42.654,2.13428,1475],[42.65394,2.13467,1478],[42.65385,2.13488,1481],
        [42.65369,2.13507,1483],[42.65362,2.13525,1485],[42.65361,2.13562,1489],[42.65357,2.13578,1490],[42.65338,2.13613,1494],[42.65325,2.13641,1497],
        [42.65316,2.13674,1500],[42.65313,2.13697,1501],[42.65317,2.13743,1506],[42.65319,2.13758,1507],[42.65314,2.138,1510],[42.65307,2.13829,1514],
        [42.65302,2.13868,1517],[42.65299,2.13917,1522],[42.65297,2.13949,1524],[42.6529,2.13993,1528],[42.65283,2.14044,1531],[42.65283,2.14076,1532],
        [42.65292,2.14109,1531],[42.65304,2.14113,1531],[42.65311,2.1412,1532],[42.65338,2.14125,1533],[42.65352,2.14128,1535],[42.65385,2.14119,1536],
        [42.65421,2.141,1538],[42.65432,2.141,1539],[42.65462,2.14122,1542],[42.65494,2.14145,1546],[42.65505,2.14153,1548],[42.65509,2.14162,1549],
        [42.6548,2.14188,1552],[42.65477,2.14199,1553],[42.65478,2.14209,1554],[42.65484,2.14218,1555],[42.65515,2.14239,1556],[42.65545,2.1426,1557],
        [42.65575,2.14281,1558],[42.65606,2.14302,1559],[42.6565,2.1432,1562],[42.65674,2.14339,1566],[42.65678,2.14366,1570],[42.65672,2.14422,1585],
        [42.65669,2.14443,1591],[42.65653,2.14487,1608],[42.65646,2.14503,1614],[42.6564,2.14528,1620],[42.65643,2.14542,1625],[42.65658,2.14557,1631],
        [42.65683,2.14571,1639],[42.65711,2.1459,1646],[42.65719,2.146,1649],[42.65717,2.14614,1653],[42.6571,2.1463,1656],[42.65684,2.1465,1662],
        [42.65672,2.14658,1665],[42.65668,2.14663,1667],[42.65632,2.14674,1674],[42.65621,2.14677,1677],[42.65602,2.14688,1680],[42.65591,2.14708,1683],
        [42.65587,2.14722,1686],[42.65587,2.14734,1688],[42.65592,2.14739,1691],[42.65618,2.14734,1696],[42.65628,2.14736,1698],[42.65642,2.14746,1702],
        [42.6565,2.14757,1705],[42.65656,2.14778,1708],[42.65654,2.1482,1714],[42.65652,2.14856,1719],[42.65658,2.14875,1722],[42.65662,2.14899,1725],
        [42.65683,2.14943,1732],[42.65694,2.1499,1738],[42.65705,2.15023,1743],[42.65711,2.15054,1747],[42.65722,2.15085,1750],[42.65742,2.15113,1754],
        [42.65754,2.15136,1757],[42.65787,2.15167,1765],[42.65826,2.15193,1772],[42.6583,2.15204,1775],[42.6583,2.15217,1777],[42.65799,2.15222,1782],
        [42.65785,2.15225,1784],[42.65758,2.15222,1786],[42.65729,2.15215,1788],[42.65696,2.15193,1791],[42.65686,2.15185,1792],[42.65665,2.15174,1793],
        [42.65658,2.15173,1794],[42.65653,2.15178,1795],[42.65657,2.15184,1797],[42.65687,2.15215,1801],[42.65695,2.15225,1803],[42.65695,2.1526,1811],
        [42.65689,2.15281,1816],[42.65671,2.1531,1824],[42.65643,2.1532,1829],[42.65635,2.15326,1830]
      ] },
      { nom: 'Jour 2 : cabane Oller – Pic de Madrès', ar: true, points: [
        [42.65635,2.15326,1830],[42.65636,2.15345,1832],[42.65646,2.15382,1836],[42.65651,2.15398,1839],[42.65655,2.15426,1844],[42.6565,2.1545,1847],
        [42.6563,2.15491,1852],[42.65627,2.15503,1854],[42.65629,2.15521,1857],[42.65645,2.15572,1868],[42.65651,2.15579,1872],[42.65661,2.15586,1876],
        [42.65664,2.15595,1880],[42.65692,2.15608,1888],[42.65713,2.15619,1897],[42.65721,2.15635,1901],[42.65725,2.15668,1910],[42.65737,2.15683,1914],
        [42.65755,2.15727,1924],[42.65779,2.15769,1937],[42.65788,2.15789,1942],[42.65791,2.15801,1945],[42.6579,2.15808,1948],[42.65792,2.15817,1951],
        [42.65796,2.15824,1953],[42.658,2.15824,1956],[42.65805,2.15855,1960],[42.65797,2.15866,1965],[42.65791,2.15881,1968],[42.65808,2.15892,1975],
        [42.65808,2.15902,1978],[42.65799,2.15919,1985],[42.65793,2.15941,1988],[42.65791,2.15969,1996],[42.65786,2.15988,1999],[42.65787,2.1599,2002],
        [42.65799,2.15981,2006],[42.65819,2.1598,2012],[42.65816,2.15992,2015],[42.65828,2.16048,2031],[42.65832,2.16072,2038],[42.65831,2.16096,2045],
        [42.65816,2.16135,2057],[42.65809,2.16164,2061],[42.65806,2.16196,2065],[42.65807,2.16209,2067],[42.65798,2.16228,2070],[42.65788,2.16283,2079],
        [42.65781,2.16294,2082],[42.6578,2.16312,2085],[42.65775,2.16327,2087],[42.65778,2.16345,2090],[42.65789,2.16359,2092],[42.65792,2.16377,2094],
        [42.65791,2.16391,2097],[42.65805,2.16432,2104],[42.65804,2.16477,2114],[42.65806,2.16506,2118],[42.65793,2.16548,2126],[42.65782,2.16554,2130],
        [42.65777,2.16574,2133],[42.65796,2.16607,2142],[42.65797,2.16621,2145],[42.65818,2.16646,2153],[42.6582,2.1668,2161],[42.65816,2.16685,2165],
        [42.65817,2.167,2168],[42.65807,2.16741,2173],[42.65775,2.16736,2176],[42.6577,2.16779,2182],[42.65766,2.16792,2185],[42.65752,2.16815,2191],
        [42.65728,2.16845,2197],[42.65712,2.16864,2200],[42.65687,2.16891,2201],[42.65661,2.16918,2203],[42.65635,2.16945,2207],[42.6561,2.16973,2214],
        [42.65585,2.17001,2222],[42.65561,2.1703,2231],[42.65553,2.1704,2233],[42.65531,2.17072,2237],[42.65512,2.17107,2240],[42.65507,2.1712,2242],
        [42.65494,2.1716,2249],[42.65484,2.17202,2257],[42.65475,2.17229,2262],[42.65465,2.17254,2267],[42.65452,2.17278,2272],[42.65429,2.17308,2280],
        [42.65403,2.17335,2285],[42.65374,2.17355,2287],[42.65364,2.17361,2287],[42.65334,2.17375,2289],[42.65309,2.17403,2293],[42.65285,2.17433,2297],
        [42.65262,2.17464,2302],[42.65255,2.17474,2304],[42.65236,2.1751,2310],[42.65222,2.17549,2317],[42.65218,2.17563,2320],[42.65208,2.17605,2328],
        [42.65202,2.17648,2335],[42.65198,2.17691,2339],[42.65196,2.17735,2343],[42.65196,2.1775,2345],[42.65196,2.17794,2350],[42.65198,2.17837,2354],
        [42.65198,2.17852,2356],[42.65202,2.17896,2358],[42.65208,2.17939,2360],[42.65216,2.17981,2361],[42.65219,2.17995,2361],[42.65233,2.18035,2361],
        [42.65238,2.18048,2361],[42.6525,2.18071,2360],[42.65273,2.18103,2357],[42.65286,2.18126,2355],[42.65304,2.18163,2351],[42.65308,2.18176,2350],
        [42.65315,2.18204,2349],[42.65317,2.18247,2349],[42.65321,2.18276,2350],[42.65328,2.18304,2350],[42.65344,2.18342,2351],[42.65348,2.18355,2352],
        [42.65352,2.18399,2354],[42.65358,2.18411,2354],[42.65361,2.18425,2354],[42.65363,2.18469,2356],[42.65363,2.18498,2358],[42.6536,2.18527,2361],
        [42.65351,2.18553,2366],[42.65349,2.18597,2374],[42.65341,2.18623,2380],[42.65338,2.18667,2388],[42.65338,2.18711,2397],[42.65338,2.18755,2403],
        [42.65337,2.18799,2410],[42.65334,2.18842,2416],[42.65327,2.18885,2423],[42.65322,2.18928,2431],[42.65321,2.18972,2436],[42.65321,2.19002,2439],
        [42.653,2.19038,2445],[42.6528,2.19074,2452],[42.65259,2.1911,2458],[42.65238,2.19146,2464],[42.65217,2.19182,2466],[42.65196,2.19218,2467],
        [42.65182,2.19242,2469]
      ] }
    ],
    points: [
      { nom: 'Formiguères : arrêt Place', type: 'voiture', lat: 42.61432, lon: 2.10278, ele: 1505, desc: 'Arrêt du car. Office de tourisme et loueurs de raquettes autour de la place. Dernier car du retour à 17 h 05, du lundi au vendredi.' },
      { nom: 'Puyvalador', type: 'autre', lat: 42.64663, lon: 2.11941, ele: 1457, desc: 'Dernier village. Suis ensuite le Tour du Capcir, balisage rouge et jaune.' },
      { nom: 'Barrage de Puyvalador', type: 'autre', lat: 42.64834, lon: 2.12445, ele: 1419, desc: 'Le sentier passe le barrage, puis monte en forêt.' },
      { nom: 'Refuge du Becet', type: 'abri', lat: 42.65556, lon: 2.14371, ele: 1570, desc: 'Non gardé, 2 places, poêle. À la montée, si tu arrives ici après 16 h, dors là.' },
      { nom: 'Cabane Oller', type: 'abri', lat: 42.65632, lon: 2.15317, ele: 1830, desc: 'Non gardée, gratuite, 4 places, poêle et réserve de bois. Le jour du sommet, repars d’ici à 13 h 15 au plus tard.' },
      { nom: 'Sortie de la forêt : on décide ici', type: 'autre', lat: 42.65744, lon: 2.16825, ele: 2193, desc: 'Brouillard, vent qui pousse, ou neige dure où ça glisse : demi-tour.' },
      { nom: 'Rester loin du bord nord (à gauche en montant)', type: 'autre', lat: 42.65344, lon: 2.1737, ele: 2289, desc: 'Le versant nord est raide et la neige peut dépasser dans le vide.' },
      { nom: 'Pic de Madrès, 2 469 m', type: 'vue', lat: 42.65182, lon: 2.19242, ele: 2469, desc: 'Bord sud à pic : ne dépasse pas le sommet. Demi-tour à 11 h.' }
    ]
  },
  {
    id: 'dole', nom: 'La Dôle', lieu: 'Jura, à la frontière suisse · 1 677 m',
    resume: '8,7 km aller-retour, +430 m, environ 3 h 30 de marche sans neige',
    semaine: 0, depart: '10:00', retour: '15:30', demiTour: '13:00', mode: 'pied', modele: 'journee-hiver',
    itineraire: 'Départ du parking au bord de la D1005, dans le virage 2 km après le Tabagnoz en venant des Rousses. Grand Sonnailley, Petit Sonnailley, puis la crête jusqu’au sommet de La Dôle. Retour par le même chemin.',
    notes: 'Les 2,8 premiers km sont faciles. Ça grimpe après 1 419 m : brouillard, ou neige si dure que ton talon ne marque pas, c’est là que tu fais demi-tour. Les petits crampons aident sur le chemin, pas sur une pente de neige dure.\nÀ partir de 1 620 m, ça tombe raide côté est (à droite en montant), et au sommet c’est une falaise : reste à gauche, loin du bord. La station prévient que le sommet est verglacé.\nLe sommet est en Suisse : prends ta carte d’identité et ta carte européenne d’assurance maladie (gratuite sur ameli, le certificat provisoire se télécharge tout de suite). Là-bas, soins et secours se paient en partie.\nCoupe les données à l’étranger si ton forfait ne couvre pas la Suisse, l’appli marche sans.\nAu départ tu traverses 500 m de réserve naturelle : reste sur le chemin, pas de feu, pas de chien.\nPlan B : La Givrine – La Cure, parcours raquettes balisé n° 472, 3 h, 1 393 m au plus haut. Train de La Cure à La Givrine, retour à pied.',
    traces: [
      { nom: 'La Dôle, l’aller', ar: true, points: [
        [46.41488,6.0617,1244],[46.41492,6.06192,1245],[46.41503,6.06215,1246],[46.41532,6.0626,1250],[46.41541,6.06351,1259],[46.41537,6.06376,1261],
        [46.41511,6.06457,1268],[46.41502,6.06484,1271],[46.415,6.06518,1275],[46.41476,6.06548,1278],[46.4147,6.06567,1279],[46.41483,6.0668,1288],
        [46.41486,6.06787,1293],[46.41489,6.06848,1291],[46.41501,6.06872,1291],[46.41527,6.06891,1292],[46.41543,6.06967,1299],[46.41582,6.07007,1307],
        [46.41596,6.07063,1313],[46.41645,6.07134,1318],[46.4169,6.07197,1318],[46.41705,6.0722,1318],[46.41699,6.07307,1314],[46.41693,6.07393,1310],
        [46.41691,6.07422,1312],[46.41698,6.07461,1313],[46.41712,6.07501,1312],[46.41713,6.07518,1312],[46.41702,6.07558,1315],[46.41679,6.07613,1316],
        [46.41649,6.0768,1316],[46.41618,6.07747,1317],[46.41598,6.07791,1319],[46.41548,6.07831,1325],[46.41497,6.07872,1330],[46.41447,6.07912,1331],
        [46.41395,6.0795,1334],[46.41336,6.07948,1339],[46.41316,6.07947,1340],[46.41294,6.07951,1342],[46.41286,6.07958,1343],[46.4128,6.07978,1346],
        [46.41281,6.07998,1348],[46.41309,6.08052,1355],[46.41283,6.08086,1362],[46.41276,6.0815,1369],[46.41258,6.08195,1374],[46.41247,6.0828,1382],
        [46.41231,6.08309,1384],[46.41207,6.08383,1387],[46.4119,6.08463,1390],[46.41172,6.0855,1395],[46.41211,6.08617,1402],[46.4126,6.0867,1408],
        [46.4131,6.08665,1410],[46.41348,6.08636,1412],[46.41372,6.08627,1413],[46.41429,6.08644,1415],[46.41449,6.08651,1417],[46.41474,6.08668,1417],
        [46.41512,6.08707,1418],[46.41546,6.08757,1419],[46.41546,6.08808,1428],[46.4158,6.08865,1434],[46.41587,6.08892,1439],[46.41589,6.08939,1448],
        [46.41578,6.08949,1451],[46.41566,6.09005,1462],[46.41582,6.09037,1465],[46.41624,6.0909,1473],[46.41653,6.09147,1481],[46.4167,6.09166,1484],
        [46.41678,6.09168,1485],[46.4172,6.09225,1489],[46.41745,6.09236,1496],[46.41755,6.09251,1501],[46.41755,6.09267,1505],[46.41819,6.09316,1522],
        [46.41856,6.09339,1531],[46.41879,6.09358,1538],[46.41882,6.09368,1540],[46.419,6.09377,1542],[46.41909,6.09375,1544],[46.41924,6.09388,1550],
        [46.41934,6.09407,1555],[46.41975,6.09436,1566],[46.42007,6.09476,1580],[46.42003,6.09492,1585],[46.42009,6.09504,1589],[46.42048,6.09531,1600],
        [46.42071,6.0956,1608],[46.42096,6.09566,1611],[46.42109,6.09587,1617],[46.42134,6.09612,1624],[46.42146,6.0962,1628],[46.4216,6.09617,1631],
        [46.4217,6.0963,1629],[46.42186,6.09639,1626],[46.42218,6.09678,1625],[46.42254,6.097,1628],[46.42267,6.09715,1630],[46.42278,6.09718,1629],
        [46.4229,6.09736,1631],[46.42325,6.09755,1635],[46.42365,6.09812,1647],[46.42393,6.09861,1655],[46.42408,6.09873,1658],[46.42448,6.09925,1665],
        [46.42462,6.09942,1668],[46.42483,6.09945,1670],[46.42492,6.09966,1670],[46.42505,6.09981,1671]
      ] },
      { nom: 'Plan B : La Givrine – La Cure', points: [
        [46.4544,6.11228,1208],[46.45454,6.11222,1208],[46.4548,6.11138,1213],[46.45494,6.1106,1218],[46.45502,6.11043,1219],[46.45552,6.11,1223],
        [46.45577,6.10978,1226],[46.45617,6.10968,1230],[46.45645,6.10973,1233],[46.45712,6.10999,1241],[46.45735,6.11008,1243],[46.45749,6.1102,1245],
        [46.45803,6.11093,1252],[46.45822,6.11118,1254],[46.4587,6.11166,1258],[46.45894,6.11191,1260],[46.45961,6.11231,1262],[46.46028,6.11271,1267],
        [46.46095,6.11312,1272],[46.46139,6.11339,1275],[46.46165,6.11345,1276],[46.46193,6.11322,1279],[46.46218,6.11314,1280],[46.46246,6.11293,1283],
        [46.46273,6.11315,1289],[46.46298,6.11324,1291],[46.46312,6.11312,1294],[46.46348,6.11222,1306],[46.46361,6.11192,1306],[46.46386,6.11153,1311],
        [46.46391,6.1114,1310],[46.46444,6.11067,1315],[46.46486,6.10983,1322],[46.465,6.10956,1321],[46.46502,6.10933,1320],[46.4657,6.1098,1314],
        [46.46615,6.11012,1319],[46.46683,6.11066,1320],[46.46728,6.11102,1321],[46.46765,6.11143,1319],[46.46794,6.11215,1314],[46.46825,6.11263,1322],
        [46.46857,6.11332,1326],[46.46872,6.11367,1328],[46.46899,6.11462,1342],[46.46925,6.11557,1343],[46.46989,6.11492,1342],[46.4701,6.1147,1342],
        [46.47023,6.11466,1343],[46.47048,6.11474,1345],[46.47089,6.11467,1350],[46.47099,6.11454,1350],[46.4711,6.11392,1353],[46.47144,6.11361,1358],
        [46.47177,6.11352,1362],[46.47197,6.11355,1362],[46.47251,6.1142,1369],[46.47287,6.11418,1374],[46.47311,6.11423,1377],[46.47318,6.11415,1377],
        [46.47319,6.11399,1378],[46.47288,6.11313,1382],[46.47286,6.11293,1383],[46.47292,6.11281,1385],[46.47299,6.11279,1387],[46.47321,6.11314,1392],
        [46.47332,6.11319,1393],[46.47309,6.11281,1390],[46.47308,6.11267,1391],[46.47347,6.11178,1382],[46.4736,6.11149,1375],[46.47366,6.11115,1370],
        [46.47319,6.1104,1361],[46.47285,6.10954,1348],[46.47274,6.10925,1345],[46.47268,6.10901,1342],[46.4729,6.10825,1333],[46.47306,6.10747,1318],
        [46.47321,6.10669,1318],[46.47322,6.10633,1321],[46.47335,6.10615,1321],[46.47345,6.10534,1315],[46.47319,6.10443,1309],[46.47281,6.10361,1303],
        [46.47266,6.10264,1296],[46.47252,6.10166,1288],[46.47248,6.10134,1286],[46.47225,6.10079,1281],[46.47194,6.09983,1274],[46.47174,6.09918,1271],
        [46.47162,6.0984,1270],[46.47138,6.09748,1271],[46.47113,6.09655,1264],[46.47096,6.09594,1261],[46.47078,6.09502,1259],[46.47077,6.09476,1258],
        [46.47053,6.09402,1255],[46.47041,6.09365,1252],[46.47004,6.09282,1242],[46.46966,6.09198,1234],[46.46944,6.0911,1232],[46.46911,6.09023,1230],
        [46.46877,6.08937,1229],[46.46844,6.0885,1223],[46.4681,6.08752,1222],[46.4679,6.08677,1222],[46.4678,6.0864,1220],[46.46744,6.08547,1218],
        [46.46712,6.08481,1217],[46.46696,6.08448,1215],[46.4665,6.08369,1208],[46.46604,6.0829,1198],[46.46606,6.08233,1196],[46.46594,6.08186,1195],
        [46.46593,6.08152,1194],[46.46609,6.0806,1196],[46.46622,6.0805,1197],[46.46593,6.0797,1195],[46.46581,6.07913,1196],[46.46576,6.07855,1195],
        [46.46576,6.07784,1192],[46.46542,6.07722,1190],[46.46507,6.07659,1183],[46.46473,6.07624,1177],[46.46443,6.07527,1166],[46.46433,6.07495,1164],
        [46.46413,6.07482,1163],[46.46369,6.07471,1163],[46.46358,6.07454,1163],[46.4635,6.0741,1161],[46.46381,6.07397,1160],[46.4642,6.0733,1157],
        [46.46427,6.07347,1157],[46.46453,6.07351,1155],[46.46509,6.07334,1154]
      ] }
    ],
    points: [
      { nom: 'Parking D1005', type: 'voiture', lat: 46.41488, lon: 6.0617, ele: 1244, desc: 'Départ de La Dôle, dans le virage.' },
      { nom: 'Fin du facile', type: 'autre', lat: 46.41541, lon: 6.08748, ele: 1419, desc: 'Après, ça grimpe. Glace ou brouillard : demi-tour ici.' },
      { nom: 'La Dôle', type: 'vue', lat: 46.42505, lon: 6.09981, ele: 1677, desc: 'Falaise juste à l’est, reste loin du bord.' }
    ]
  }
];
