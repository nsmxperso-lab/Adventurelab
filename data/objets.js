// Les types d'objets du sac : de quoi reconnaître « Duvet confort 0 °C » et « Forclaz MT500 (duvet) » comme la même chose.
// nom : nom proposé ; court : sous l'icône ; cat : catégorie ; ic : icône ; mots : ce qui le fait reconnaître (texte sans accents ni ponctuation).
// L'ordre compte : le premier qui correspond gagne, donc du plus précis au plus vague.
const T = (nom, cat, ic, mots, court) => ({ nom, cat, ic, mots, court });
const S = 'Sac', V = 'Vêtements', C = 'Couchage', E = 'Cuisine et eau', N = 'Navigation et sécurité', H = 'Santé et hygiène', P = 'Papiers et divers', A = 'Alpinisme';

export const TYPES = {
  drap: T('Drap de sac', C, 'drap', /drap de sac|sac a viande|\bdrap\b/),
  duvet: T('Duvet', C, 'duvet', /duvet|sac de couchage|sleeping|quilt/),
  matelas: T('Matelas', C, 'matelas', /matelas|tapis de sol|karrimat/),
  hamac: T('Hamac', C, 'hamac', /hamac/),
  tente: T('Tente', C, 'tente', /tente|\babri\b|tarp|\bbache\b|bivy|sursac/),
  sacetanche: T('Sac étanche', S, 'sacetanche', /(sac|housse|pochette) (etanche|impermeable)|dry ?bag|compression|housse de (sac|pluie)/),
  poubelle: T('Sacs poubelle', S, 'poubelle', /poubelle|dechets/, 'Sacs poub.'),
  chaussuresalpi: T('Chaussures d’alpinisme', A, 'chaussures', /chaussure.*(alpinisme|cramponnable|semelle rigide|crampons)|cramponnable/, 'Ch. alpinisme'), // une chaussure de rando ne tient pas un crampon
  chainettes: T('Petits crampons', S, 'crampons', /chainette|petits crampons|microspike|yaktrax/), // pas de vrais crampons d'alpinisme
  crampons: T('Crampons', A, 'crampons', /crampons\b(?!.*compatible)/),
  piolet: T('Piolet', A, 'piolet', /piolet/),
  casque: T('Casque', A, 'casque', /casque/),
  baudrier: T('Baudrier', A, 'baudrier', /baudrier/),
  mousqueton: T('Mousquetons', A, 'mousqueton', /mousqueton|degaine|sangle/, 'Mousqueton'),
  corde: T('Corde', A, 'corde', /\bcorde|cordelette|paracorde|ficelle/),
  dva: T('DVA', A, 'dva', /\bdva\b|\barva\b|detecteur.*avalanche/),
  sonde: T('Sonde', A, 'sonde', /\bsonde/),
  pelle: T('Pelle', A, 'pelle', /\bpelle/),
  raquettes: T('Raquettes', S, 'raquettes', /raquette/),
  batons: T('Bâtons', S, 'batons', /\bbatons?\b/),
  rechange: T('Vêtements de rechange', V, 'rechange', /rechange/, 'Rechange'),
  sousgants: T('Sous-gants', V, 'gants', /sous gant/),
  gants: T('Gants', V, 'gants', /\bgants?\b|moufle/),
  bonnet: T('Bonnet', V, 'bonnet', /bonnet/),
  tourdecou: T('Tour de cou', V, 'tourdecou', /tour de cou|cagoule|buff|echarpe/),
  masque: T('Masque de ski', V, 'masque', /masque/, 'Masque'),
  lunettes: T('Lunettes de soleil', H, 'lunettes', /lunette/, 'Lunettes'),
  guetres: T('Guêtres', V, 'guetres', /guetre/),
  apresski: T('Après-ski', V, 'apresski', /apres ski|moon ?boot/),
  chaussettes: T('Chaussettes', V, 'chaussettes', /chaussette/),
  baskets: T('Baskets', V, 'baskets', /basket|sneaker|running|trail/),
  chaussures: T('Chaussures de montagne', V, 'chaussures', /chaussure|\bbottes?\b|rangers|godillot/, 'Chaussures'),
  collant: T('Collant chaud', V, 'collant', /collant|legging|sous vetement/, 'Collant'),
  tshirt: T('T-shirt technique', V, 'tshirt', /t ?shirt|tee ?shirt|maillot|manches longues|thermique/, 'T-shirt'),
  pantalon: T('Pantalon imperméable', V, 'pantalon', /pantalon|\bshort\b/, 'Pantalon'),
  doudoune: T('Doudoune', V, 'doudoune', /doudoune|plumes/),
  polaire: T('Polaire', V, 'polaire', /polaire|sweat|\bpull\b/),
  veste: T('Veste imperméable', V, 'veste', /veste|impermeable|coupe vent|k ?way|poncho|gore ?tex|manteau/, 'Veste'),
  ski: T('Skis', S, 'ski', /\bskis?\b/),
  rechaud: T('Réchaud', E, 'rechaud', /rechaud|jetboil|bruleur/),
  gaz: T('Cartouche de gaz', E, 'gaz', /\bgaz\b|cartouche/, 'Gaz'),
  popote: T('Popote', E, 'popote', /popote|casserole|gamelle|poele/),
  thermos: T('Thermos', E, 'thermos', /thermos|isotherme/),
  poche: T('Poche à eau', E, 'poche', /poche a eau|camel ?bak|hydratation/, 'Poche eau'),
  filtre: T('Filtre à eau', E, 'eau', /filtre|filtrante|pastille|micropur/, 'Filtre'),
  gourde: T('Gourde', E, 'gourde', /gourde|bouteille|nalgene/),
  couverts: T('Couverts', E, 'couverts', /couvert\b|couverts|cuillere|fourchette|spork/),
  tasse: T('Tasse', E, 'tasse', /tasse|gobelet|quart\b|\bmug\b/),
  briquet: T('Briquet', E, 'briquet', /briquet|allume feu|allumette|firesteel|pierre a feu/),
  frontale: T('Frontale', N, 'frontale', /frontale/),
  lampe: T('Lampe', N, 'lampe', /\blampe|lanterne|torche/),
  piles: T('Piles', N, 'piles', /\bpiles?\b/),
  batterie: T('Batterie externe', N, 'batterie', /batterie|powerbank|power bank/, 'Batterie'),
  boussole: T('Boussole', N, 'boussole', /boussole/),
  carte: T('Carte papier', N, 'carte', /carte (papier|ign|topo)|topoguide|\bcarte\b(?! (bancaire|vitale|d ?identite|europeenne))/, 'Carte'),
  survie: T('Couverture de survie', N, 'survie', /couverture/, 'Couv. survie'),
  sifflet: T('Sifflet', N, 'sifflet', /sifflet/),
  couteau: T('Couteau', N, 'couteau', /couteau|opinel|\bmora\b|leatherman|multitool|multifonction/),
  hache: T('Hache', N, 'hache', /hache|hachette|\bscie\b/),
  spray: T('Bombe au poivre', N, 'spray', /bombe|spray|lacrymo|poivre/, 'Bombe'),
  jumelles: T('Jumelles', N, 'jumelles', /jumelle/),
  montre: T('Montre', N, 'montre', /montre/),
  arc: T('Arc', P, 'arc', /\barc\b|fleche/),
  trousse: T('Trousse de secours', H, 'trousse', /trousse|premiers? (soin|secours)|pharmacie/, 'Trousse'),
  creme: T('Crème solaire', H, 'creme', /creme|solaire|stick/, 'Crème'),
  dents: T('Brosse à dents', H, 'dents', /brosse|dentifrice|lingette/, 'Toilette'),
  papier: T('Papier toilette', H, 'papier', /papier toilette|\bpq\b/, 'Papier toil.'),
  medicament: T('Médicaments', H, 'medicament', /medicament|doliprane|compeed/),
  video: T('Matériel photo', P, 'video', /camera|gopro|trepied|harnais|objectif|perche/, 'Vidéo'),
  telephone: T('Téléphone', P, 'telephone', /telephone|iphone/),
  papiers: T('Papiers', P, 'papiers', /papiers|identite|passeport|vitale|bancaire|billet/),
  sac: T('Sac à dos', S, 'sac', /\bsac\b|backpack/)
};

const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
export function typeDe(nom) { const t = net(nom); for (const k in TYPES) if (TYPES[k].mots.test(t)) return k; return ''; }

// Une ligne des listes de départ peut demander plusieurs choses (« Bonnet et gants »), ou l'une des deux (« Polaire ou doudoune »).
// [] : rien à posséder (eau, repas, bulletin avalanche…).
const DEMANDES = {
  'Polaire ou doudoune légère': [['polaire', 'doudoune']], 'Bonnet et gants': ['bonnet', 'gants'], 'Lunettes de soleil et crème': ['lunettes'],
  'Téléphone chargé + batterie externe': ['batterie'], 'Téléphone + batterie externe': ['batterie'], 'Réchaud + gaz + briquet (x2)': ['rechaud', 'briquet'],
  'Popote + couverts + gobelet': ['popote', 'couverts', 'tasse'], 'Casserole pour faire fondre la neige': ['popote'], 'Gants + sous-gants': ['gants', 'sousgants'],
  'Chaussures chaudes et imperméables': ['chaussures'], 'Sous-vêtements chauds (pas de coton)': [['collant', 'tshirt']], 'Deuxième bonnet pour dormir': [],
  'Briquet (x2) et allume-feu pour le poêle': ['briquet'], 'Filtre ou pastilles pour l’eau': ['filtre'], 'Gourde filtrante': ['filtre'], 'Deux mousquetons à vis': ['mousqueton'],
  'DVA, pelle et sonde': ['dva', 'pelle', 'sonde'], 'Polaire pour les soirées': ['polaire'], 'Papier toilette + sac poubelle': [], 'Tour de cou ou cagoule': ['tourdecou'],
  'Trousse à pharmacie (dont anti-diarrhéique, réhydratation)': ['trousse'], 'Vêtements légers qui sèchent vite': ['tshirt']
};
const RIEN = /^(eau|repas|bulletin|papiers|passeport|assurance|carte bancaire|vaccins|anti moustiques|adaptateur|cadenas|brosse|gaz special|piles|itineraire)/;
export function demandes(nom) {
  if (DEMANDES[nom]) return DEMANDES[nom];
  if (RIEN.test(net(nom))) return [];
  const t = typeDe(nom);
  return t ? [t] : [];
}
// Ce qui se garde d'une sortie à l'autre, à proposer pour remplir l'inventaire.
export function aPosseder(nom) {
  if (/louer|location/i.test(nom)) return [];
  return demandes(nom).map(d => Array.isArray(d) ? d[0] : d).filter(t => !['poubelle', 'papier', 'papiers', 'gaz', 'creme', 'piles'].includes(t));
}
