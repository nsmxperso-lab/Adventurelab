// Réglages : installation, sauvegarde de mes données, stockage, à propos.
import { tout, ecrire, cles, effacer } from './db.js';
import { place } from './zones.js';
import { nombre } from './geo.js';
import { esc, toast, confirmer, donnerFichier, lireFichier, ouvrirFeuille, fermerFeuille } from './ui.js';

export const VERSION = '2.0.3';
const CARTES = k => k.startsWith('zone-tuiles:') || k === 'zones' || k === 'enreg-en-cours'; // ni sauvegardé, ni effacé par une restauration
const CALCULES = k => k.startsWith('relief:') || k.startsWith('fond:');                       // se refait tout seul à partir du réseau

// Ce que contient une sauvegarde, en clair ; vide s'il n'y a rien à reprendre.
function resume(d) {
  const n = (x, un, des) => x ? `${nombre(x)} ${x > 1 ? des : un}` : '', S = d.sommets || [], faits = S.filter(s => s.etat !== 'objectif').length;
  return [n(faits, 'sommet', 'sommets'), n(S.length - faits, 'projet', 'projets'), n(Object.keys(d).filter(k => k.startsWith('photo:')).length, 'photo', 'photos'),
    n((d.sorties || []).length, 'sortie', 'sorties'), n((d.inventaire || []).length, 'affaire dans l’inventaire', 'affaires dans l’inventaire'), n((d.traces || []).length, 'trace', 'traces'), n((d.points || []).length, 'point', 'points')].filter(Boolean).join(', ');
}
// Un message qui reste jusqu'à ce qu'on le ferme.
function dire(titre, texte, bouton = 'Fermer', fin = null) {
  const c = ouvrirFeuille(titre, `<p>${esc(texte)}</p><div class="rang"><button class="btn plein large">${esc(bouton)}</button></div>`, { onFermer: fin });
  c.querySelector('button').onclick = fermerFeuille;
}

export async function renduReglages(el) {
  const pl = await place();
  let persistant = false;
  try { persistant = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false; } catch (e) {}
  el.innerHTML = `
  <details class="section"><summary>Installer l’appli</summary><div class="corps">
    <p><b>Sur iPhone</b> : ouvre l’appli dans Safari, bouton Partager, puis « Sur l’écran d’accueil ». Lance-la ensuite depuis son icône : elle marche alors sans réseau.</p>
    <p><b>Avant chaque sortie</b> : télécharge la zone (onglet Carte, bouton flèche), importe ta trace, mets à jour la météo, et teste en mode avion.</p></div></details>
  <details class="section"><summary>Sauvegarde de mes données</summary><div class="corps">
    <p>Tes sorties, tes sommets et leurs photos, ton inventaire, tes traces, tes points et ta fiche SOS restent dans le téléphone. Si iOS manque de place, il peut les effacer : fais une sauvegarde de temps en temps et garde-la dans Fichiers ou iCloud.</p>
    ${navigator.standalone === false ? '<p><b>Tu es dans Safari.</b> L’appli de ton écran d’accueil a ses propres données : pour les sauvegarder ou les restaurer, ouvre-la depuis son icône.</p>' : ''}
    <div class="rang"><button class="btn plein" id="r-export">Sauvegarder</button><button class="btn" id="r-import">Restaurer</button></div>
    <p class="petit">Les cartes téléchargées ne sont pas dans la sauvegarde : il faudra les retélécharger.</p></div></details>
  <details class="section"><summary>Stockage</summary><div class="corps">
    ${pl ? `<p>L’appli utilise ${nombre(pl.utilise)} Mo.</p>` : ''}
    <p>${persistant ? 'iOS a accepté de garder tes données.' : 'Tes données peuvent être effacées par iOS si le téléphone manque de place.'}</p>
    <div class="rang">${persistant ? '' : '<button class="btn" id="r-persist">Demander à garder mes données</button>'}<button class="btn" id="r-cache">Vider les cartes vues en ligne</button></div>
    <p class="petit">« Vider » ne touche pas aux zones téléchargées.</p></div></details>
  <details class="section"><summary>À propos</summary><div class="corps">
    <p>Aventure ${VERSION}. Cartes : © IGN, Géoplateforme (Licence Ouverte) en France, © swisstopo en Suisse. Avalanches en Suisse : WSL Institut pour l’étude de la neige et des avalanches SLF, <a href="https://www.slf.ch" target="_blank" rel="noopener">www.slf.ch</a> (CC BY 4.0). Cabanes et points d’eau : refuges.info (CC BY-SA), infos non garanties. Sommets et sentiers de la sortie Pic de Madrès : © les contributeurs d’OpenStreetMap (ODbL), complétés par Wikidata. Relief en 3D : RGE ALTI © IGN, et Terrain Tiles de Mapzen ailleurs (SRTM et GMTED2010 de l’USGS, EU-DEM de Copernicus, ETOPO1 de la NOAA, <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">détail</a>). Météo et recherche de lieux : Open-Meteo.com (CC BY 4.0), GeoNames. Carte affichée avec Leaflet. Icônes : Phosphor.</p>
    <p class="petit">Cette appli aide, mais ne remplace ni une carte papier, ni une boussole, ni le bon sens. En cas de doute, fais demi-tour.</p></div></details>`;

  el.querySelector('#r-export').onclick = async () => {
    const d = await tout();
    for (const k of Object.keys(d)) if (CARTES(k) || CALCULES(k)) delete d[k];
    const auj = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
    await donnerFichier(`Sauvegarde Aventure ${auj}.json`, JSON.stringify({ app: 'aventure', version: VERSION, date: Date.now(), donnees: d }), 'application/json');
  };
  el.querySelector('#r-import').onclick = async () => {
    const [f] = await lireFichier('');
    if (!f) return;
    let j = null;
    try { j = JSON.parse(await f.text()); } catch (e) { /* illisible */ }
    if (!j || j.app !== 'aventure' || !j.donnees) { dire('Ce n’est pas une sauvegarde', `« ${f.name} » n’est pas une sauvegarde Aventure. Le bon fichier s’appelle « Sauvegarde Aventure » suivi de la date, et finit par .json.`); return; }
    const d = j.donnees, r = resume(d);
    if (!r) { dire('Cette sauvegarde est vide', 'Il n’y a ni sortie, ni sommet, ni matos dedans. Elle a sans doute été faite depuis Safari ou depuis l’appli neuve : refais-la depuis l’appli où tu vois tes données.'); return; }
    if (!(await confirmer(`Sauvegarde du ${new Date(j.date).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} : ${r}. Elle remplace ce qu’il y a dans cette appli.`, 'Restaurer', true))) return;
    toast('Restauration en cours…', 60000);
    try {
      // d'abord écrire, ensuite enlever le reste : si la place manque, rien n'est perdu
      for (const [k, v] of Object.entries(d)) await ecrire(k, v);
      for (const k of await cles('')) if (!CARTES(k) && !(k in d)) await effacer(k);
    } catch (e) { toast('Restauration arrêtée'); dire('Ça n’a pas marché', 'Le téléphone n’a pas accepté toutes les données, sans doute par manque de place. Garde ta sauvegarde, libère de la place et recommence.'); return; }
    toast('Sauvegarde restaurée');
    dire('C’est restauré', `${r[0].toUpperCase()}${r.slice(1)}.`, 'Voir mes sommets', () => { location.hash = '#sommets'; location.reload(); });
  };
  const p = el.querySelector('#r-persist');
  if (p) p.onclick = async () => {
    let ok = false;
    try { ok = await navigator.storage.persist(); } catch (e) {}
    toast(ok ? 'C’est bon, iOS gardera tes données' : 'iOS n’a pas accepté pour l’instant : installe l’appli sur l’écran d’accueil et réessaie', 4500);
    renduReglages(el);
  };
  el.querySelector('#r-cache').onclick = async () => {
    await caches.delete('navigation'); toast('Cartes vues en ligne effacées'); renduReglages(el);
  };
}
