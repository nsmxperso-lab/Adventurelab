// Réglages : installation, sauvegarde de mes données, stockage, à propos.
import { tout, ecrire, cles, effacer } from './db.js';
import { place } from './zones.js';
import { nombre } from './geo.js';
import { toast, confirmer, donnerFichier, lireFichier } from './ui.js';

export const VERSION = '1.4.0';
const EXCLUS = k => k.startsWith('zone-tuiles:') || k === 'zones' || k === 'enreg-en-cours';

export async function renduReglages(el) {
  const pl = await place();
  let persistant = false;
  try { persistant = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false; } catch (e) {}
  el.innerHTML = `
  <details class="section"><summary>Installer l’appli</summary><div class="corps">
    <p><b>Sur iPhone</b> : ouvre l’appli dans Safari, bouton Partager, puis « Sur l’écran d’accueil ». Lance-la ensuite depuis son icône : elle marche alors sans réseau.</p>
    <p><b>Avant chaque sortie</b> : télécharge la zone (onglet Carte, bouton flèche), importe ta trace, mets à jour la météo, et teste en mode avion.</p></div></details>
  <details class="section"><summary>Sauvegarde de mes données</summary><div class="corps">
    <p>Tes sorties, listes, traces, points et ta fiche SOS restent dans le téléphone. Si iOS manque de place, il peut les effacer : fais une sauvegarde de temps en temps et garde-la dans Fichiers ou iCloud.</p>
    <div class="rang"><button class="btn plein" id="r-export">Sauvegarder</button><button class="btn" id="r-import">Restaurer</button></div>
    <p class="petit">Les cartes téléchargées ne sont pas dans la sauvegarde : il faudra les retélécharger.</p></div></details>
  <details class="section"><summary>Stockage</summary><div class="corps">
    ${pl ? `<p>L’appli utilise ${nombre(pl.utilise)} Mo.</p>` : ''}
    <p>${persistant ? 'iOS a accepté de garder tes données.' : 'Tes données peuvent être effacées par iOS si le téléphone manque de place.'}</p>
    <div class="rang">${persistant ? '' : '<button class="btn" id="r-persist">Demander à garder mes données</button>'}<button class="btn" id="r-cache">Vider les cartes vues en ligne</button></div>
    <p class="petit">« Vider » ne touche pas aux zones téléchargées.</p></div></details>
  <details class="section"><summary>Affichage</summary><div class="corps">
    <label for="r-barre">Barre d’onglets en bas</label>
    <select id="r-barre"><option value="auto">Réglage automatique</option><option value="forcer">Toujours la coller en bas</option><option value="non">Ne pas la corriger</option></select>
    <p class="petit">Sur certains iPhone, iOS laisse un vide sous la barre quand l’appli est lancée depuis l’écran d’accueil. Si la barre n’est pas collée en bas, choisis « Toujours la coller en bas ». Si elle est coupée, choisis « Ne pas la corriger ».</p></div></details>
  <details class="section"><summary>À propos</summary><div class="corps">
    <p>Aventure ${VERSION}. Cartes : © IGN, Géoplateforme (Licence Ouverte) en France, © swisstopo en Suisse. Avalanches en Suisse : WSL Institut pour l’étude de la neige et des avalanches SLF, <a href="https://www.slf.ch" target="_blank" rel="noopener">www.slf.ch</a> (CC BY 4.0). Cabanes et points d’eau : refuges.info (CC BY-SA), infos non garanties. Sentiers de la sortie Pic de Madrès : © les contributeurs d’OpenStreetMap (ODbL). Météo : Open-Meteo.com (CC BY 4.0). Carte affichée avec Leaflet.</p>
    <p class="petit">Cette appli aide, mais ne remplace ni une carte papier, ni une boussole, ni le bon sens. En cas de doute, fais demi-tour.</p></div></details>`;

  const barre = el.querySelector('#r-barre');
  try { barre.value = localStorage.getItem('barre-bas') || 'auto'; } catch (e) {}
  barre.onchange = () => {
    try { localStorage.setItem('barre-bas', barre.value); } catch (e) {}
    window.dispatchEvent(new Event('reglage-barre'));
    toast('C’est noté');
  };
  el.querySelector('#r-export').onclick = async () => {
    const d = await tout();
    for (const k of Object.keys(d)) if (EXCLUS(k)) delete d[k];
    const auj = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
    await donnerFichier(`Sauvegarde Aventure ${auj}.json`, JSON.stringify({ app: 'aventure', version: VERSION, date: Date.now(), donnees: d }), 'application/json');
  };
  el.querySelector('#r-import').onclick = async () => {
    const [f] = await lireFichier('');
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (j.app !== 'aventure' || !j.donnees) throw new Error();
      if (!(await confirmer('Remplacer tes données actuelles par cette sauvegarde ?', 'Restaurer', true))) return;
      for (const k of await cles('')) if (!EXCLUS(k)) await effacer(k);
      for (const [k, v] of Object.entries(j.donnees)) await ecrire(k, v);
      toast('Sauvegarde restaurée');
      setTimeout(() => location.reload(), 800);
    } catch (e) { toast('Ce fichier n’est pas une sauvegarde Aventure'); }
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
