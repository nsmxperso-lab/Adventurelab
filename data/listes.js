// Listes de matos de départ. Chacun peut ensuite ajouter ou retirer ce qu'il veut.
const base = [
  ['Sac à dos', 'Sac'],
  ['Eau (1,5 à 2 L par personne)', 'Cuisine et eau'], ['Repas et en-cas', 'Cuisine et eau'],
  ['Veste imperméable', 'Vêtements'], ['Polaire ou doudoune légère', 'Vêtements'], ['Bonnet et gants', 'Vêtements'],
  ['Lunettes de soleil et crème', 'Santé et hygiène'],
  ['Carte papier', 'Navigation et sécurité'], ['Téléphone chargé + batterie externe', 'Navigation et sécurité'], ['Frontale', 'Navigation et sécurité'],
  ['Couverture de survie', 'Navigation et sécurité'], ['Sifflet', 'Navigation et sécurité'], ['Couteau', 'Navigation et sécurité'],
  ['Trousse de secours (pansements, Compeed, désinfectant, bande, Doliprane)', 'Santé et hygiène'],
  ['Papier toilette + sac poubelle', 'Santé et hygiène'], ['Papiers d’identité, carte bancaire, espèces', 'Papiers et divers']
];
const bivouac = [
  ['Tente ou abri', 'Couchage'], ['Duvet', 'Couchage'], ['Matelas', 'Couchage'],
  ['Réchaud + gaz + briquet (x2)', 'Cuisine et eau'], ['Popote + couverts + gobelet', 'Cuisine et eau'], ['Filtre ou pastilles pour l’eau', 'Cuisine et eau'],
  ['Repas du soir et petit-déjeuner', 'Cuisine et eau'], ['Vêtements de rechange au sec', 'Vêtements'], ['Sac étanche pour le couchage', 'Sac'],
  ['Brosse à dents, lingettes', 'Santé et hygiène']
];
const hiver = [
  ['Duvet confort 0 °C ou moins', 'Couchage'], ['Matelas isolant (ou deux)', 'Couchage'], ['Drap de sac', 'Couchage'],
  ['Raquettes', 'Sac'], ['Bâtons', 'Sac'], ['Chaussures chaudes et imperméables', 'Vêtements'], ['Guêtres', 'Vêtements'],
  ['Sous-vêtements chauds (pas de coton)', 'Vêtements'], ['Doudoune', 'Vêtements'], ['Gants + sous-gants', 'Vêtements'],
  ['Deuxième bonnet pour dormir', 'Vêtements'], ['Chaussettes sèches pour la nuit', 'Vêtements'],
  ['Thermos', 'Cuisine et eau'], ['Gaz spécial froid (ou garder la cartouche au chaud)', 'Cuisine et eau'], ['Casserole pour faire fondre la neige', 'Cuisine et eau'],
  ['Piles de rechange pour la frontale', 'Navigation et sécurité'], ['Bulletin avalanche lu la veille', 'Navigation et sécurité']
];
// Cabane non gardée : pas de tente, et souvent un poêle sur place.
const cabaneHiver = [
  ['Duvet', 'Couchage'], ['Matelas', 'Couchage'], ['Sac étanche pour le couchage', 'Sac'],
  ['Raquettes (ou à louer sur place)', 'Sac'], ['Bâtons', 'Sac'], ['Chaussures chaudes et imperméables', 'Vêtements'], ['Guêtres', 'Vêtements'],
  ['Sous-vêtements chauds (pas de coton)', 'Vêtements'], ['Doudoune', 'Vêtements'], ['Gants + sous-gants', 'Vêtements'],
  ['Deuxième bonnet pour dormir', 'Vêtements'], ['Chaussettes sèches pour la nuit', 'Vêtements'], ['Vêtements de rechange au sec', 'Vêtements'],
  ['Repas du soir et petit-déjeuner', 'Cuisine et eau'], ['Popote + couverts + gobelet', 'Cuisine et eau'], ['Thermos', 'Cuisine et eau'],
  ['Briquet (x2) et allume-feu pour le poêle', 'Cuisine et eau'],
  ['Piles de rechange pour la frontale', 'Navigation et sécurité'], ['Bulletin avalanche lu la veille', 'Navigation et sécurité'],
  ['Brosse à dents, lingettes', 'Santé et hygiène']
];
const journeeHiver = [
  ['Petits crampons (à chaînettes)', 'Sac'], ['Bâtons', 'Sac'], ['Raquettes si la neige est profonde', 'Sac'],
  ['Chaussures montantes imperméables', 'Vêtements'], ['Guêtres', 'Vêtements'], ['Sous-vêtements chauds (pas de coton)', 'Vêtements'],
  ['Gants + sous-gants', 'Vêtements'], ['Tour de cou ou cagoule', 'Vêtements'],
  ['Thermos', 'Cuisine et eau'], ['Bulletin avalanche lu la veille', 'Navigation et sécurité']
];
// Neige et glacier faciles, encadré. Ça se loue ou ça se prête dans les clubs : rien à acheter pour une première fois.
const alpinisme = [
  ['Piolet', 'Alpinisme'], ['Crampons', 'Alpinisme'], ['Casque', 'Alpinisme'], ['Baudrier', 'Alpinisme'], ['Deux mousquetons à vis', 'Alpinisme'],
  ['Corde', 'Alpinisme'], ['DVA, pelle et sonde', 'Alpinisme'], ['Chaussures d’alpinisme (semelle rigide, pour les crampons)', 'Alpinisme'],
  ['Guêtres', 'Vêtements'], ['Sous-vêtements chauds (pas de coton)', 'Vêtements'], ['Doudoune', 'Vêtements'], ['Gants + sous-gants', 'Vêtements'],
  ['Tour de cou ou cagoule', 'Vêtements'], ['Thermos', 'Cuisine et eau'], ['Bulletin avalanche lu la veille', 'Navigation et sécurité']
];
const voyage = [
  ['Passeport / carte d’identité + photos ou copies', 'Papiers et divers'], ['Assurance voyage', 'Papiers et divers'], ['Carte bancaire + une de secours', 'Papiers et divers'],
  ['Adaptateur de prise', 'Papiers et divers'], ['Cadenas', 'Sac'], ['Gourde filtrante', 'Cuisine et eau'], ['Anti-moustiques', 'Santé et hygiène'],
  ['Trousse à pharmacie (dont anti-diarrhéique, réhydratation)', 'Santé et hygiène'], ['Vaccins et traitements à jour', 'Santé et hygiène'],
  ['Frontale', 'Navigation et sécurité'], ['Vêtements légers qui sèchent vite', 'Vêtements'], ['Polaire pour les soirées', 'Vêtements']
];

const fabriquer = l => l.map(([nom, cat]) => ({ nom, cat }));

export const MODELES = [
  { id: 'journee', nom: 'Sortie à la journée', items: fabriquer(base) },
  { id: 'journee-hiver', nom: 'Journée en hiver', items: fabriquer([...base, ...journeeHiver]) },
  { id: 'bivouac', nom: 'Bivouac (beau temps)', items: fabriquer([...base, ...bivouac]) },
  { id: 'cabane-hiver', nom: 'Nuit en cabane en hiver', items: fabriquer([...base, ...cabaneHiver]) },
  { id: 'hiver', nom: 'Bivouac en hiver', items: fabriquer([...base, ...bivouac.filter(([n]) => !/^Duvet$|^Matelas$/.test(n)), ...hiver]) },
  { id: 'alpinisme', nom: 'Piolet et crampons, avec un guide ou un club', court: 'Piolet et crampons', note: 'Pour une première fois, tout ce matos se loue, et ça s’apprend avec un guide ou un club. De petits crampons à chaînettes ne remplacent pas de vrais crampons.', items: fabriquer([...alpinisme, ...base]) },
  { id: 'voyage', nom: 'Voyage sac à dos', items: fabriquer([...voyage, ['Sac à dos', 'Sac'], ['Veste imperméable', 'Vêtements'], ['Téléphone + batterie externe', 'Navigation et sécurité']]) }
];

export const CATEGORIES = ['Sac', 'Alpinisme', 'Vêtements', 'Couchage', 'Cuisine et eau', 'Navigation et sécurité', 'Santé et hygiène', 'Papiers et divers'];

// Avant la 1.6, raquettes et bâtons étaient sur une seule ligne. Renvoie true si la liste a changé.
export function separerBatons(liste, nouvelId) {
  let change = false;
  for (let i = 0; i < liste.length; i++) {
    const m = /^Raquettes \+ bâtons(.*)$/.exec(liste[i].nom);
    if (!m) continue;
    liste[i].nom = 'Raquettes' + m[1];
    if (!liste.some(x => x.nom === 'Bâtons')) liste.splice(i + 1, 0, { id: nouvelId(), nom: 'Bâtons', cat: liste[i].cat, poids: '', fait: liste[i].fait });
    change = true;
  }
  return change;
}
