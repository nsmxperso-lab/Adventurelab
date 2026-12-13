// Feuille « Cartes hors ligne » : télécharger la zone affichée, gérer les zones.
import { estimation, telechargerZone, supprimerZone, place } from './zones.js';
import { lire } from './db.js';
import { distance, fmtDist, nombre } from './geo.js';
import { ouvrirFeuille, esc, toast, confirmer } from './ui.js';
import { afficherPois } from './carte.js';

const MAX_TUILES = 12000;
let enCours = null;

export async function ouvrirZones(carte) {
  const zones = await lire('zones', []);
  const bb = carte.getBounds();
  const b = { s: bb.getSouth(), w: bb.getWest(), n: bb.getNorth(), e: bb.getEast() };
  const larg = distance([b.s, b.w], [b.s, b.e]), haut = distance([b.s, b.w], [b.n, b.w]);
  const pl = await place();
  const c = ouvrirFeuille('Cartes hors ligne', `
    <p class="petit">Télécharge la zone affichée à l’écran, avec les cabanes et les points d’eau, pour l’avoir sans réseau. À faire en Wi-Fi avant de partir.</p>
    <div class="bloc">
      <h3>Zone affichée : ${fmtDist(larg)} × ${fmtDist(haut)}</h3>
      <label for="z-nom">Nom de la zone</label>
      <input id="z-nom" value="Zone du ${new Date().toLocaleDateString('fr-FR')}">
      <label>Couches</label>
      <div class="check" style="border:0;padding:4px 0"><input type="checkbox" checked disabled><span class="nom">Plan IGN</span></div>
      <div class="check" style="border:0;padding:4px 0"><input type="checkbox" id="z-pentes" checked><span class="nom">Pentes (avalanche)</span></div>
      <div class="check" style="border:0;padding:4px 0"><input type="checkbox" id="z-photos"><span class="nom">Photos aériennes</span></div>
      <label for="z-max">Niveau de détail</label>
      <select id="z-max"><option value="15">Moyen (plus léger)</option><option value="16" selected>Fin (sentiers bien lisibles)</option></select>
      <p id="z-est" class="petit"></p>
      <div class="barre-prog" id="z-barre" hidden><i></i></div>
      <div class="rang"><button class="btn accent large" id="z-go">Télécharger cette zone</button></div>
    </div>
    <h3 style="margin-top:16px">Zones téléchargées</h3>
    <ul class="liste" id="z-liste"></ul>
    ${pl ? `<p class="petit">Espace utilisé par l’appli : ${nombre(pl.utilise)} Mo.</p>` : ''}`);

  const choix = () => {
    const couches = ['plan']; if (c.querySelector('#z-pentes').checked) couches.push('pentes'); if (c.querySelector('#z-photos').checked) couches.push('photos');
    return { couches, maxZ: +c.querySelector('#z-max').value };
  };
  const majEst = () => {
    const { couches, maxZ } = choix();
    const e = estimation(b, 10, maxZ, couches);
    const trop = e.n > MAX_TUILES;
    c.querySelector('#z-est').innerHTML = trop
      ? `<span style="color:var(--sos)">Zone trop grande (${nombre(e.n)} tuiles). Zoome un peu sur la carte, ou choisis le détail moyen.</span>`
      : `${nombre(e.n)} tuiles, environ ${nombre(Math.max(1, e.mo))} Mo.`;
    c.querySelector('#z-go').disabled = trop || !!enCours;
  };
  c.querySelectorAll('input,select').forEach(i => i.onchange = majEst);
  majEst();

  c.querySelector('#z-go').onclick = async () => {
    if (!navigator.onLine) { toast('Pas de réseau : connecte-toi pour télécharger'); return; }
    const { couches, maxZ } = choix();
    const nom = c.querySelector('#z-nom').value.trim() || 'Zone';
    const barre = c.querySelector('#z-barre'), go = c.querySelector('#z-go');
    barre.hidden = false;
    enCours = { stop: false };
    go.disabled = false; go.textContent = 'Arrêter'; go.classList.remove('accent');
    go.onclick = () => { if (enCours) enCours.stop = true; };
    const arret = enCours;
    const zone = await telechargerZone({ nom, b, minZ: 10, maxZ, couches }, (f, t, err) => {
      barre.firstElementChild.style.width = `${(100 * f / t).toFixed(1)}%`;
      c.querySelector('#z-est').textContent = `${nombre(f)} / ${nombre(t)} tuiles${err ? ` · ${err} échecs` : ''}`;
    }, arret);
    enCours = null;
    if (!zone) { toast('Téléchargement arrêté'); ouvrirZones(carte); return; }
    await afficherPois();
    toast(zone.erreurs ? `Zone téléchargée, ${zone.erreurs} tuiles manquantes : relance pour compléter` : `Zone « ${zone.nom} » prête hors ligne`, 4500);
    ouvrirZones(carte);
  };

  const ul = c.querySelector('#z-liste');
  if (!zones.length) ul.innerHTML = '<li class="vide">Aucune zone pour l’instant.</li>';
  for (const z of zones.slice().reverse()) {
    const li = document.createElement('li');
    li.innerHTML = `<div class="grow"><b>${esc(z.nom)}</b><div class="petit">${new Date(z.date).toLocaleDateString('fr-FR')} · ${nombre(z.n)} tuiles · ${nombre(Math.max(1, z.mo))} Mo${z.pois > 0 ? ` · ${z.pois} cabanes et points d’eau` : ''}${z.erreurs ? ` · <span style="color:var(--sos)">${z.erreurs} manquantes</span>` : ''}</div></div>
      <button class="btn" data-a="voir">Voir</button><button class="icone-btn" data-a="suppr" aria-label="Supprimer">×</button>`;
    li.querySelector('[data-a=voir]').onclick = () => { carte.fitBounds([[z.b.s, z.b.w], [z.b.n, z.b.e]]); document.getElementById('voile').click(); };
    li.querySelector('[data-a=suppr]').onclick = async () => {
      if (!(await confirmer(`Supprimer la zone « ${z.nom} » du téléphone ?`, 'Supprimer', true))) { ouvrirZones(carte); return; }
      await supprimerZone(z.id); toast('Zone supprimée'); ouvrirZones(carte);
    };
    ul.appendChild(li);
  }
}
