// Guide hors ligne. Ce sont des bases : rien ne remplace une formation (PSC1, sortie encadrée…).
export const SECTIONS = [
  {
    id: 'perdu', titre: 'Perdu ou en difficulté',
    html: `<p><b>S.T.O.P.</b> : <b>S</b>’arrêter, <b>T</b>out reprendre calmement (respirer, réfléchir), <b>O</b>bserver (où je suis, l’heure, la météo, ce que j’ai), <b>P</b>lanifier.</p>
    <ul><li>Regarde ta position sur la carte et reviens au dernier endroit sûr que tu connais, plutôt que de couper à travers.</li>
    <li>En montagne, ne descends jamais une pente inconnue « pour voir » : les barres rocheuses ne se voient pas d’en haut.</li>
    <li>Si la nuit ou le mauvais temps arrivent, mieux vaut s’abriter tôt que marcher dans le noir.</li>
    <li>Économise la batterie : mode avion, luminosité basse, téléphone au chaud contre toi.</li></ul>
    <div class="note"><b>Règle des 3</b> (ordre de grandeur) : 3 minutes sans air, 3 heures sans abri par mauvais temps, 3 jours sans eau, 3 semaines sans manger. Donc dans l’ordre : se protéger du froid, puis l’eau, puis la nourriture.</div>`
  },
  {
    id: 'froid', titre: 'Le froid : hypothermie et gelures',
    html: `<h3>Hypothermie</h3>
    <p>Signes : frissons, mains maladroites, gestes lents, la personne parle bizarrement ou s’isole. <b>Si les frissons s’arrêtent et qu’elle somnole, c’est grave.</b></p>
    <ul><li>Abri contre le vent, et isoler du sol (sac, matelas, branches).</li>
    <li>Enlever les habits mouillés, mettre du sec, couvrir la tête et les mains, couverture de survie autour.</li>
    <li>Boissons chaudes et sucrées seulement si elle est bien consciente. Jamais d’alcool.</li>
    <li>Ne pas frictionner. Si c’est grave : la bouger le moins possible, allongée, et appeler le 112.</li></ul>
    <h3>Gelures</h3>
    <p>Peau blanche ou grise, dure, qui ne sent plus rien (doigts, orteils, nez, oreilles).</p>
    <ul><li>Ne pas frotter, ni avec de la neige.</li>
    <li>Réchauffer seulement si ça ne risque pas de regeler ensuite : dans de l’eau tiède (37 à 39 °C), pas près du feu.</li>
    <li>Ne pas percer les cloques. Voir un médecin.</li></ul>
    <div class="note">Le froid prévient : chaussettes humides, gants mouillés, vent. Change-toi avant d’avoir froid, pas après.</div>`
  },
  {
    id: 'abri', titre: 'S’abriter pour la nuit',
    html: `<ul><li><b>Le sol vole plus de chaleur que l’air</b> : isole-toi d’abord du sol (matelas, sac vide, branches de sapin, cordes).</li>
    <li>Coupe le vent : derrière un rocher, un mur, dans les arbres. Évite les creux où l’air froid descend la nuit.</li>
    <li>Petit espace = plus chaud. À plusieurs, serrez-vous.</li>
    <li>Couverture de survie : enroule-toi dedans, sous les vêtements de pluie si possible. Le côté n’a pas vraiment d’importance.</li>
    <li>Pour mieux dormir au froid : mange avant de te coucher, garde une bouteille d’eau chaude bien fermée dans le duvet, va aux toilettes avant, et ne respire pas dans le duvet (l’humidité le refroidit).</li></ul>
    <h3>Poêle ou réchaud dans une cabane</h3>
    <p>Un feu qui brûle mal fabrique du <b>monoxyde de carbone</b>. Ça ne se voit pas, ça ne sent rien, et ça tue.</p>
    <ul><li>Ne bouche jamais les aérations, même s’il fait froid, et aère avant de dormir.</li>
    <li>Dans le poêle : que du bois, sans peinture ni vernis. Laisse le feu s’éteindre avant de dormir, ne le laisse pas couver.</li>
    <li>Réchaud : porte ou fenêtre entrouverte, et jamais pour te chauffer.</li>
    <li>Mal de tête, nausée, vertiges : sors tout de suite, laisse ouvert derrière toi, et appelle le 112.</li></ul>
    <div class="note">Cabanes non gardées : laisse-les propres, ramasse ton bois pour le suivant, ferme bien la porte en partant.</div>`
  },
  {
    id: 'eau', titre: 'L’eau',
    html: `<ul><li>Bois souvent, même sans soif : au froid on a moins soif, mais on se déshydrate quand même.</li>
    <li>Préfère l’eau qui coule à l’eau stagnante, et puise en amont des troupeaux et des refuges.</li>
    <li><b>Purifier</b> : faire bouillir (gros bouillon pendant 1 minute, 3 minutes au-dessus de 2 000 m), ou pastilles (respecte le temps d’attente sur la notice), ou filtre.</li></ul>
    <h3>Faire fondre la neige</h3>
    <ul><li>Ne la mange pas crue : ça te refroidit.</li>
    <li>Mets toujours un fond d’eau dans la casserole avant la neige, sinon ça brûle et ça prend un goût.</li>
    <li>Il faut beaucoup de neige pour un litre : prends de la neige tassée ou de la glace, et prévois plus de gaz.</li>
    <li>L’eau de neige n’a presque pas de minéraux : fais plutôt du thé, de la soupe ou une boisson sucrée.</li></ul>`
  },
  {
    id: 'feu', titre: 'Le feu',
    html: `<div class="alerte">Le feu est souvent <b>interdit</b> : réserves naturelles, forêts en été, périodes de sécheresse. Renseigne-toi, et préfère le poêle des cabanes ou un réchaud.</div>
    <ul><li>Prépare tout avant d’allumer : de quoi démarrer (écorce de bouleau, herbe sèche, coton avec de la vaseline), du petit bois de la taille d’une allumette, puis d’un crayon, puis du pouce, puis du poignet.</li>
    <li>Prends le bois mort encore debout ou accroché aux branches : celui du sol est souvent humide.</li>
    <li>Petit tipi à l’abri du vent, sur une base sèche (sur la neige : un lit de branches).</li>
    <li>Garde toujours deux briquets, dont un dans une poche.</li>
    <li>En partant : éteins avec de l’eau ou de la terre jusqu’à ce que ce soit froid au toucher.</li></ul>`
  },
  {
    id: 'orientation', titre: 'S’orienter sans boussole',
    html: `<ul><li><b>Le soleil</b> se lève à l’est et se couche à l’ouest (en hiver plutôt sud-est et sud-ouest). Il est plein sud au milieu de la journée : entre 12 h 30 et 13 h 15 en hiver en France selon l’endroit, une heure plus tard en été.</li>
    <li><b>Le bâton et l’ombre</b> : plante un bâton, marque le bout de l’ombre, attends 15 minutes, marque à nouveau. La ligne du premier au deuxième repère va de l’ouest vers l’est.</li>
    <li><b>L’étoile polaire</b> indique le nord : trouve la Grande Ourse (la casserole), prends les deux étoiles du bord opposé au manche, et prolonge cinq fois leur écart.</li>
    <li>La mousse sur les arbres n’est pas fiable : oublie.</li></ul>
    <div class="note">Le plus sûr reste : la carte + la position GPS de l’appli + revenir sur ses pas.</div>`
  },
  {
    id: 'avalanche', titre: 'Avalanches : les bases',
    html: `<ul><li>Lis le <b>bulletin avalanche</b> (BERA) du massif la veille : risque de 1 à 5. À 3 (« marqué »), il y a déjà beaucoup d’accidents.</li>
    <li>Les avalanches partent surtout des pentes de <b>plus de 30°</b> (couche « Pentes » de la carte), mais peuvent descendre très loin en bas : regarde aussi ce qu’il y a au-dessus de toi.</li>
    <li>Signes d’alerte : avalanches récentes, fissures qui partent sous tes pas, bruit sourd « woumf », beaucoup de neige fraîche avec du vent, redoux.</li>
    <li>Dans une pente à risque : un par un, espacés, sans s’arrêter au milieu.</li></ul>
    <h3>Si ça part</h3>
    <ul><li>Essaie de sortir sur le côté, débarrasse-toi des bâtons, et protège ton visage avec les bras au moment où ça s’arrête pour garder une poche d’air.</li>
    <li>Témoin : repère l’endroit où la personne a disparu, appelle le 112, cherche juste en dessous. Les chances baissent très vite après 15 minutes.</li></ul>
    <div class="alerte">Sans détecteur de victimes (DVA), pelle et sonde, et sans savoir s’en servir : reste loin des pentes de plus de 30° et de ce qu’il y a en dessous.</div>`
  },
  {
    id: 'glace', titre: 'Glace et neige dure',
    html: `<p>Un redoux, puis du gel : la neige devient dure comme du béton, même en moyenne montagne. Une glissade y prend vite de la vitesse, et c’est elle qui tue.</p>
    <ul><li><b>Le test</b> : tape du talon dans la neige. Si ça ne marque pas, elle est trop dure pour monter en pente sans vrais crampons.</li>
    <li><b>La question avant chaque pente</b> : si je glisse ici, est-ce que je m’arrête tout seul ? Si la réponse est non, demi-tour.</li>
    <li><b>Petits crampons à chaînettes</b> : bien sur un chemin ou une plaque de glace à plat. Sur une pente de neige dure, les secours en montagne les déconseillent, parce qu’ils rassurent à tort. Là, il faut des crampons d’alpinisme et un piolet, et savoir s’en servir.</li>
    <li>Descendre est plus dur que monter : ne passe pas un endroit que tu ne saurais pas redescendre.</li>
    <li>La neige fraîche cache la glace. Méfie-toi surtout des creux à l’ombre et des endroits balayés par le vent.</li></ul>
    <div class="alerte"><b>Sur une crête</b>, le vent fabrique des corniches : de la neige qui dépasse dans le vide. On ne les voit pas d’en haut. Reste à plusieurs mètres du bord, du côté d’où vient le vent.</div>`
  },
  {
    id: 'orage', titre: 'Orage en montagne',
    html: `<ul><li>En été, les orages arrivent souvent l’après-midi : pars tôt et surveille les gros nuages qui montent.</li>
    <li>Compte les secondes entre l’éclair et le tonnerre, divise par 3 : c’est la distance en km. Moins de 30 secondes, tu es en danger.</li>
    <li>Quitte les crêtes, sommets et arbres isolés. Éloigne-toi de l’eau, des câbles et des objets en métal.</li>
    <li>Accroupis-toi pieds joints, sur ton sac, et écartez-vous de quelques mètres les uns des autres.</li>
    <li>Ne t’abrite ni sous un arbre isolé, ni à l’entrée d’une grotte.</li></ul>`
  },
  {
    id: 'secours', titre: 'Premiers secours',
    html: `<p><b>Protéger, alerter, secourir.</b> Mets-toi en sécurité d’abord, puis appelle le 112 (onglet SOS).</p>
    <h3>Saignement important</h3>
    <p>Appuie fort et directement sur la plaie (avec un tissu propre), allonge la personne, appelle. Garrot seulement si tu n’arrives pas à arrêter le saignement autrement (bras ou jambe).</p>
    <h3>Inconscient qui respire</h3>
    <p>Mets-le sur le côté (position latérale de sécurité), couvre-le, appelle, et vérifie qu’il respire toujours.</p>
    <h3>Inconscient qui ne respire pas</h3>
    <p>Appelle le 112 tout de suite, puis massage cardiaque : mains au centre de la poitrine, bras tendus, enfoncer de 5 à 6 cm, 100 à 120 fois par minute. Si tu sais : 30 compressions puis 2 insufflations. Si tu ne sais pas : compressions seules, sans t’arrêter.</p>
    <h3>Entorse, fracture</h3>
    <p>Ne force pas. Immobilise comme c’est (bâton, matelas, bande), mets du froid par-dessus un tissu. Une cheville douloureuse qui ne porte plus du tout le poids : appelle plutôt que de marcher des heures.</p>
    <h3>Brûlure</h3>
    <p>Refroidis tout de suite sous de l’eau tempérée (pas glacée) au moins 10 minutes, ne perce pas les cloques, couvre avec un tissu propre.</p>
    <h3>Ampoules</h3>
    <p>Dès que ça chauffe : stop, pansement type Compeed. N’arrache pas la peau.</p>
    <div class="note">Une formation PSC1 (une journée) apprend tout ça en vrai. Ça vaut plus que n’importe quelle appli.</div>`
  },
  {
    id: 'chaleur', titre: 'Chaleur et mal des montagnes',
    html: `<h3>Coup de chaleur</h3>
    <p>Peau chaude, mal de tête, nausées, la personne devient confuse : à l’ombre, mouiller la peau, éventer, faire boire si elle est consciente. Confusion : 112.</p>
    <h3>Mal aigu des montagnes (au-dessus de 2 500 m environ)</h3>
    <ul><li>Mal de tête, nausées, fatigue, mauvais sommeil : ne monte pas plus haut tant que ça ne va pas mieux.</li>
    <li>Essoufflement au repos, confusion, démarche d’homme ivre : <b>redescends tout de suite</b> et appelle les secours.</li>
    <li>Pour l’éviter : monter doucement (au-dessus de 3 000 m, pas plus de 300 à 500 m de plus par nuit), bien boire.</li></ul>`
  },
  {
    id: 'carte', titre: 'Lire une carte IGN',
    html: `<ul><li><b>Courbes de niveau</b> : chaque ligne marron relie des points à la même altitude. Plus elles sont serrées, plus c’est raide.</li>
    <li>Un sentier en pointillés peut être étroit ou peu marqué ; un trait plein est un chemin plus large.</li>
    <li>Au 1:25 000, 1 cm sur la carte = 250 m (4 cm = 1 km).</li>
    <li>La distance ne suffit pas : compte aussi le dénivelé. L’outil « Temps de marche » fait le calcul.</li>
    <li>Repère avant de partir les endroits où tu peux te tromper (bifurcations, passages sans sentier) et les points de repli (cabanes, routes).</li></ul>`
  },
  {
    id: 'noeuds', titre: 'Nœuds utiles',
    html: `<ul><li><b>Nœud de chaise</b> : une boucle qui ne glisse pas. Pour s’attacher ou faire une boucle autour d’un arbre.</li>
    <li><b>Nœud de cabestan</b> : fixer vite une corde à un arbre ou un piquet.</li>
    <li><b>Nœud de tendeur</b> : une boucle réglable pour tendre une bâche ou une tente.</li>
    <li><b>Nœud en huit</b> : une boucle très solide et facile à vérifier.</li>
    <li><b>Nœud plat</b> : raccorder deux cordes de même taille, pour des charges légères seulement.</li></ul>
    <div class="note">Les nœuds s’apprennent avec les mains, pas en lisant : entraîne-toi chez toi avec une vidéo avant de partir.</div>`
  },
  {
    id: 'bivouac', titre: 'Bivouac et règles',
    html: `<ul><li>Beaucoup de réserves et de parcs n’autorisent le bivouac que du soir au matin, et interdisent le feu : renseigne-toi avant.</li>
    <li>Plante la tente loin des cours d’eau qui peuvent monter, pas sous des branches mortes, pas au pied d’une pente à avalanche ou à chutes de pierres.</li>
    <li>Ne laisse rien : remporte tes déchets, même les épluchures.</li>
    <li>Toilettes : à au moins 50 m de l’eau, un petit trou, et remporte le papier dans un sac.</li></ul>`
  }
];
