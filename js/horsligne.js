// Feuille « Cartes hors ligne » : télécharger la zone affichée ou le long d'une trace, gérer les zones.
import { estimation, telechargerZone, supprimerZone, place, tuilesCouloir, partCouverte } from './zones.js';
import { lire } from './db.js';
import { distance, fmtDist, nombre } from './geo.js';
import { ouvrirFeuille, fermerFeuille, esc, toast, confirmer } from './ui.js';
import { aUneCarte } from './pays.js';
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
      <div class="check" style="border:0;padding:4px 0"><input type="checkbox" checked disabled><span class="nom">Plan</span></div>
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
    const trop = e.n > MAX_TUILES, part = partCouverte(b);
    c.querySelector('#z-est').innerHTML = !part ? '<span style="color:var(--sos)">Pas de carte ici : l’appli couvre la France et la Suisse. Ailleurs, prends Organic Maps.</span>'
      : trop ? `<span style="color:var(--sos)">Zone trop grande (${nombre(e.n)} tuiles). Zoome un peu sur la carte, ou choisis le détail moyen.</span>`
        : `${nombre(e.n)} tuiles, environ ${nombre(Math.max(1, e.mo))} Mo.${part < 1 ? ' <span style="color:var(--sos)">Une partie de la zone est hors de France et de Suisse : elle restera vide.</span>' : ''}`;
    c.querySelector('#z-go').disabled = trop || !part || !!enCours;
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
    toast(zone.erreurs ? `Zone téléchargée, ${zone.erreurs} tuiles manquantes : relance pour compléter` : `Zone « ${zone.nom} » prête hors ligne${partCouverte(b) < 1 ? ', sauf hors de France et de Suisse' : ''}`, 4500);
    ouvrirZones(carte);
  };

  const ul = c.querySelector('#z-liste');
  if (!zones.length) ul.innerHTML = '<li class="vide">Aucune zone pour l’instant.</li>';
  for (const z of zones.slice().reverse()) {
    const li = document.createElement('li');
    li.innerHTML = `<div class="grow"><b>${esc(z.nom)}</b><div class="petit">${z.traces ? `le long de la trace, ${fmtDist(z.marge || 1000)} de chaque côté · ` : ''}${new Date(z.date).toLocaleDateString('fr-FR')} · ${nombre(z.n)} tuiles · ${nombre(Math.max(1, z.mo))} Mo${z.pois > 0 ? ` · ${z.pois} cabanes et points d’eau` : ''}${z.erreurs ? ` · <span style="color:var(--sos)">${z.erreurs} manquantes</span>` : ''}</div></div>
      <button class="btn" data-a="voir">Voir</button><button class="icone-btn" data-a="suppr" aria-label="Supprimer">×</button>`;
    li.querySelector('[data-a=voir]').onclick = () => { carte.fitBounds([[z.b.s, z.b.w], [z.b.n, z.b.e]]); document.getElementById('voile').click(); };
    li.querySelector('[data-a=suppr]').onclick = async () => {
      if (!(await confirmer(`Supprimer la zone « ${z.nom} » du téléphone ?`, 'Supprimer', true))) { ouvrirZones(carte); return; }
      await supprimerZone(z.id); toast('Zone supprimée'); ouvrirZones(carte);
    };
    ul.appendChild(li);
  }
}

// Télécharger la carte le long d'une ou plusieurs traces (un couloir de chaque côté).
export async function ouvrirZoneTraces(carte, ts, { apres } = {}) {
  const listes = [];
  for (const t of ts) listes.push(await lire('trace:' + t.id, []));
  const dehors = listes.some(l => l.some(p => !aUneCarte(p[0], p[1])));
  const noms = ts.map(t => `« ${esc(t.nom)} »`).join(', ');
  const plusieurs = ts.length > 1;
  const c = ouvrirFeuille(plusieurs ? 'Carte autour des traces' : 'Carte autour de la trace', `
    <p class="petit">Télécharge la carte le long de ${noms}, avec les cabanes et les points d’eau, pour l’avoir sans réseau. À faire en Wi-Fi avant de partir.</p>
    <div class="bloc">
      <label for="zt-marge">Largeur de chaque côté de la trace</label>
      <select id="zt-marge"><option value="500">500 m</option><option value="1000" selected>1 km</option><option value="2000">2 km (si tu risques de dévier)</option></select>
      <label>Couches</label>
      <div class="check" style="border:0;padding:4px 0"><input type="checkbox" checked disabled><span class="nom">Plan</span></div>
      <div class="check" style="border:0;padding:4px 0"><input type="checkbox" id="zt-pentes" checked><span class="nom">Pentes (avalanche)</span></div>
      <div class="check" style="border:0;padding:4px 0"><input type="checkbox" id="zt-photos"><span class="nom">Photos aériennes</span></div>
      <label for="zt-max">Niveau de détail</label>
      <select id="zt-max"><option value="15">Moyen (plus léger)</option><option value="16" selected>Fin (sentiers bien lisibles)</option></select>
      <p id="zt-est" class="petit"></p>
      <div class="barre-prog" id="zt-barre" hidden><i></i></div>
      <div class="rang"><button class="btn accent large" id="zt-go">Télécharger</button></div>
    </div>`);
  const choix = () => {
    const couches = ['plan']; if (c.querySelector('#zt-pentes').checked) couches.push('pentes'); if (c.querySelector('#zt-photos').checked) couches.push('photos');
    return { couches, maxZ: +c.querySelector('#zt-max').value, marge: +c.querySelector('#zt-marge').value };
  };
  const calcul = () => { const { couches, maxZ, marge } = choix(); return { ...tuilesCouloir(listes, marge, 10, maxZ, couches), couches, maxZ, marge }; };
  const majEst = () => {
    const e = calcul();
    const trop = e.n > MAX_TUILES;
    c.querySelector('#zt-est').innerHTML = trop
      ? `<span style="color:var(--sos)">Trop de tuiles (${nombre(e.n)}). Réduis la largeur ou choisis le détail moyen.</span>`
      : `${nombre(e.n)} tuiles, environ ${nombre(Math.max(1, e.mo))} Mo.${dehors ? ' <span style="color:var(--sos)">Une partie de la trace est hors de France et de Suisse : elle restera sans carte.</span>' : ''}`;
    c.querySelector('#zt-go').disabled = trop || !!enCours;
  };
  c.querySelectorAll('input,select').forEach(i => i.onchange = majEst);
  majEst();
  c.querySelector('#zt-go').onclick = async () => {
    if (!navigator.onLine) { toast('Pas de réseau : connecte-toi pour télécharger'); return; }
    const e = calcul();
    const barre = c.querySelector('#zt-barre'), go = c.querySelector('#zt-go');
    barre.hidden = false;
    enCours = { stop: false };
    go.textContent = 'Arrêter'; go.classList.remove('accent');
    go.onclick = () => { if (enCours) enCours.stop = true; };
    const arret = enCours;
    const nom = plusieurs ? `${ts.length} traces : ${ts.map(t => t.nom).join(', ')}` : ts[0].nom;
    const zone = await telechargerZone({ nom, b: e.b, minZ: 10, maxZ: e.maxZ, couches: e.couches, liste: e.liste, traces: ts.map(t => t.id), marge: e.marge }, (f, t, err) => {
      barre.firstElementChild.style.width = `${(100 * f / t).toFixed(1)}%`;
      c.querySelector('#zt-est').textContent = `${nombre(f)} / ${nombre(t)} tuiles${err ? ` · ${err} échecs` : ''}`;
    }, arret);
    enCours = null;
    // la feuille est-elle toujours celle-ci, et ouverte ? (sinon on ne touche pas à ce que fait l'utilisateur)
    const ouverte = c.isConnected && document.getElementById('feuille').classList.contains('on');
    if (zone) {
      // une ancienne zone faite pour les mêmes traces est remplacée (ses tuiles encore utiles sont gardées)
      const memes = ids => ids && ids.length === zone.traces.length && ids.every(x => zone.traces.includes(x));
      for (const z of await lire('zones', [])) if (z.id !== zone.id && memes(z.traces)) await supprimerZone(z.id);
      await afficherPois();
      toast(zone.erreurs ? `Carte téléchargée, ${zone.erreurs} tuiles manquantes : relance pour compléter` : dehors ? 'Carte prête, sauf hors de France et de Suisse' : 'Carte prête hors ligne', 4500);
    } else toast('Téléchargement arrêté');
    if (apres) { if (ouverte) fermerFeuille(); apres(zone); }
    else if (ouverte) ouvrirZones(carte);
  };
}
