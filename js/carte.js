// Carte : fonds IGN et swisstopo, position GPS, boussole, traces, points, mesure, enregistrement.
import { lire, ecrire, effacer, id } from './db.js';
import { distance, cap, cardinal, fmtDist, fmtDec, fmtDuree, nombre } from './geo.js';
import { urlTuile, chargerPois } from './zones.js';
import { aUneCarte } from './pays.js';
import { lireGPX, stats, plusProche, denivRestant, versGPX, profilSVG } from './gpx.js';
import { $, esc, insecable, toast, ouvrirFeuille, fermerFeuille, confirmer, donnerFichier, lireFichier } from './ui.js';
import { ouvrirZones, ouvrirZoneTraces } from './horsligne.js';
import { SORTIES_PRETES } from '../data/sorties.js';

const COULEURS = ['#d6127e', '#9438c9', '#00798c', '#2e7d32', '#c62828', '#6d4c41'];
const FAITE = '#0057b7'; // le bleu est réservé aux traces qui ont mené à un sommet
const ATTR = '© <a href="https://www.ign.fr" target="_blank" rel="noopener">IGN</a>, <a href="https://www.swisstopo.admin.ch" target="_blank" rel="noopener">swisstopo</a>';
const VIDE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
// Une tuile qui manque se voit : des hachures, pas un fond vide qu'on pourrait prendre pour un terrain plat.
const MANQUE = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><defs><pattern id="h" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V14" stroke="#c9c5b4" stroke-width="5"/></pattern></defs><rect width="256" height="256" fill="#e9e8de"/><rect width="256" height="256" fill="url(#h)"/><rect x="58" y="112" width="140" height="32" rx="16" fill="#e9e8de"/><text x="128" y="133" text-anchor="middle" font-family="-apple-system,Arial,sans-serif" font-size="15" font-weight="600" fill="#5c6a70">Pas de carte ici</text></svg>`);
// Les bulles s'ouvrent à côté des boutons et sous la pastille du jour, jamais dessous.
const BULLE = { maxWidth: 250, autoPanPaddingTopLeft: [12, 84], autoPanPaddingBottomRight: [74, 24] };
const TYPES_POINT = { source: 'Source / eau', abri: 'Abri', bivouac: 'Bivouac', voiture: 'Voiture / départ', vue: 'Point de vue', autre: 'Autre' };

let carte, fonds = {}, pentes, gPois, gTraces, gPoints, gMesure, gEnreg;
let marqueurMoi = null, cercleMoi = null, idWatch = null;
export let position = null;           // dernière position {lat, lon, alt, prec, t}
let suivre = false, capActuel = null, capAffiche = 0, boussoleOn = false, refusDit = false;
let etat = { fond: 'plan', pentes: false, pois: true, traces: true, points: true, sommets: true, autour: false };
export const groupeSommets = L.layerGroup(), groupeAutour = L.layerGroup();
let tracesFaites = new Set();
let traces = [], pointsPerso = [];
let suivi = null;                     // trace suivie {id, points, st}
let cible = null;                     // {lat, lon, nom}
let mesure = null;                    // [[lat, lon]…] en mode mesure
let enreg = null;                     // enregistrement en cours
let verrou = null;                    // wake lock pendant l'enregistrement
const ecouteursPos = new Set();

export const surPosition = f => ecouteursPos.add(f);

// Fond de carte qui prend tout seul la bonne source (IGN ou swisstopo).
function creerFond(cle, options) {
  const Fond = L.TileLayer.extend({ getTileUrl(c) { return urlTuile(cle, c.z, c.x, c.y); } });
  return new Fond('', options);
}

export async function initCarte() {
  etat = Object.assign(etat, await lire('carte-etat', {}));
  const vue = await lire('vue', { c: [45.0, 5.52], z: 12 });
  carte = L.map('carte', { zoomControl: false, attributionControl: true, maxZoom: 18, minZoom: 5, worldCopyJump: false })
    .setView(vue.c, vue.z);
  carte.attributionControl.setPrefix(false);
  const opt = { maxNativeZoom: 16, maxZoom: 18, crossOrigin: true, attribution: ATTR, errorTileUrl: MANQUE };
  fonds.plan = creerFond('plan', opt);
  fonds.photos = creerFond('photos', opt);
  pentes = creerFond('pentes', { ...opt, opacity: 0.45, attribution: '', errorTileUrl: VIDE });
  gPois = L.layerGroup(); gTraces = L.layerGroup(); gPoints = L.layerGroup(); gMesure = L.layerGroup(); gEnreg = L.layerGroup().addTo(carte);
  gPois.getAttribution = () => 'Cabanes © <a href="https://www.refuges.info" target="_blank" rel="noopener">refuges.info</a>';
  appliquerCouches();

  carte.on('moveend', () => {
    clearTimeout(initCarte.t);
    initCarte.t = setTimeout(() => {
      ecrire('vue', { c: [carte.getCenter().lat, carte.getCenter().lng], z: carte.getZoom() });
      poisEnLigne();
      majInfos();
    }, 900);
  });
  carte.on('dragstart', () => { if (suivre) { suivre = false; $('#b-pos').classList.remove('on'); } });
  carte.on('click', e => { if (mesure) { mesure.push([e.latlng.lat, e.latlng.lng]); dessinerMesure(); } });

  $('#b-pos').onclick = () => { autoriserCap(true); if (idWatch === null) demarrerGPS(true); else { suivre = true; $('#b-pos').classList.add('on'); if (position) carte.setView([position.lat, position.lon], Math.max(carte.getZoom(), 15)); } };
  $('#b-boussole').onclick = ouvrirBoussole;
  $('#b-couches').onclick = ouvrirCouches;
  $('#b-traces').onclick = ouvrirTraces;
  $('#b-horsligne').onclick = () => ouvrirZones(carte);
  $('#b-point').onclick = ajouterPoint;
  $('#b-mesure').onclick = basculerMesure;
  $('#b-rec').onclick = () => enreg ? arreterEnreg() : demarrerEnreg();

  await chargerTraces();
  await chargerPoints();
  await afficherPois();
  const reprise = await lire('enreg-en-cours');
  if (reprise && reprise.points && reprise.points.length) {
    enreg = reprise; $('#b-rec').classList.add('rec');
    toast('Enregistrement repris');
    demarrerGPS(false);
  } else if (await lire('gps-actif', false)) demarrerGPS(false);
  majInfos();
}

let zoomAttente = null; // traces à montrer dès que la carte sera visible
export function rafraichir() {
  if (!carte) return;
  setTimeout(() => {
    carte.invalidateSize();
    if (zoomAttente) { zoomTrace(...zoomAttente); zoomAttente = null; }
  }, 50);
}
export function centre() { const c = carte.getCenter(); return { lat: c.lat, lon: c.lng }; }
export function carteLeaflet() { return carte; }

function appliquerCouches() {
  for (const k in fonds) if (carte.hasLayer(fonds[k])) carte.removeLayer(fonds[k]);
  fonds[etat.fond in fonds ? etat.fond : 'plan'].addTo(carte);
  pentes.remove(); if (etat.pentes) pentes.addTo(carte);
  gPois.remove(); if (etat.pois) gPois.addTo(carte);
  gTraces.remove(); if (etat.traces) gTraces.addTo(carte);
  gPoints.remove(); if (etat.points) gPoints.addTo(carte);
  groupeAutour.remove(); if (etat.autour) groupeAutour.addTo(carte);
  groupeSommets.remove(); if (etat.sommets) groupeSommets.addTo(carte);
  ecrire('carte-etat', etat);
}
export const coucheActive = k => !!etat[k];
export function activerCouche(k, oui) { if (!!etat[k] === oui) return; etat[k] = oui; appliquerCouches(); }
export function marquerTracesFaites(ids) { tracesFaites = ids; dessinerTraces(); }

/* ---------- GPS ---------- */
export function demarrerGPS(centrer) {
  if (!('geolocation' in navigator)) { toast('GPS indisponible sur cet appareil'); return; }
  if (idWatch !== null) return;
  let premier = true;
  idWatch = navigator.geolocation.watchPosition(p => {
    position = { lat: p.coords.latitude, lon: p.coords.longitude, alt: p.coords.altitude, prec: p.coords.accuracy, t: p.timestamp, vit: p.coords.speed };
    ecrire('gps-actif', true);
    majMoi();
    if ((premier && centrer) || suivre) carte.setView([position.lat, position.lon], premier ? Math.max(carte.getZoom(), 15) : carte.getZoom());
    if (premier && centrer) { suivre = true; $('#b-pos').classList.add('on'); }
    premier = false;
    if (enreg) pointEnreg();
    for (const f of ecouteursPos) try { f(position); } catch (e) {}
    majInfos();
  }, err => {
    const m = { 1: 'Position refusée : autorise la localisation pour Aventure dans Réglages', 2: 'Position introuvable pour le moment', 3: 'Le GPS met du temps à répondre' };
    toast(m[err.code] || 'Erreur GPS', 4500);
    if (err.code === 1) { navigator.geolocation.clearWatch(idWatch); idWatch = null; ecrire('gps-actif', false); }
  }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 });
}

function majMoi() {
  if (!position) return;
  const ll = [position.lat, position.lon];
  if (!marqueurMoi) {
    marqueurMoi = L.marker(ll, { icon: L.divIcon({ className: '', html: '<div class="pos-moi"><svg class="cap" viewBox="-60 -60 120 120" aria-hidden="true"><defs><radialGradient id="faisceau" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="58"><stop offset=".15" stop-color="#0057b7" stop-opacity=".85"/><stop offset="1" stop-color="#0057b7" stop-opacity="0"/></radialGradient></defs><path d="M0 0L-30.7 -49.2A58 58 0 0 1 30.7 -49.2Z" fill="url(#faisceau)"/></svg><div class="rond"></div></div>', iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false, zIndexOffset: 1000 }).addTo(carte);
    cercleMoi = L.circle(ll, { radius: position.prec || 0, color: '#0057b7', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(carte);
  } else {
    marqueurMoi.setLatLng(ll); cercleMoi.setLatLng(ll).setRadius(position.prec || 0);
  }
  orienterMoi();
}

function orienterMoi() {
  if (!marqueurMoi) return;
  const el = marqueurMoi.getElement(); if (!el) return;
  const d = el.querySelector('.pos-moi'), c = el.querySelector('.cap');
  if (capActuel != null) {
    // toujours par le plus court chemin : de 359° à 1°, le faisceau ne fait pas tout le tour
    capAffiche += ((capActuel - capAffiche) % 360 + 540) % 360 - 180;
    d.classList.add('oriente'); c.style.transform = `rotate(${capAffiche}deg)`;
  }
  else d.classList.remove('oriente');
}

/* ---------- Boussole ---------- */
function ecouterCap() {
  if (boussoleOn) return;
  const surOrientation = e => {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') { if (!(e.webkitCompassAccuracy < 0)) h = e.webkitCompassHeading; }
    else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha;
    if (h == null) return;
    const ecran = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    capActuel = (h + ecran + 360) % 360;
    orienterMoi(); majRose();
  };
  if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', surOrientation);
  else window.addEventListener('deviceorientation', surOrientation);
  boussoleOn = true;
}

// iOS ne donne le sens du téléphone qu'après un accord, demandé pendant un appui sur un bouton.
async function autoriserCap(discret) {
  if (boussoleOn) return true;
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') {
        if (!discret || !refusDit) toast('Sens du téléphone refusé. Ferme l’appli, rouvre-la, puis choisis « Autoriser »', 5000);
        refusDit = true; return false;
      }
    }
    ecouterCap();
  } catch (e) { /* pas de capteur */ }
  return true;
}

async function ouvrirBoussole() {
  if (!(await autoriserCap(false))) return;
  const corps = ouvrirFeuille('Boussole', `
    <div class="boussole"><svg viewBox="-110 -110 220 220" aria-hidden="true">
      <g id="rose">
        <circle r="100" fill="var(--bloc)" stroke="var(--trait)" stroke-width="2"/>
        ${Array.from({ length: 72 }, (_, i) => `<line x1="0" y1="${i % 6 ? -94 : -88}" x2="0" y2="-100" stroke="var(--doux)" stroke-width="${i % 6 ? 1 : 2}" transform="rotate(${i * 5})"/>`).join('')}
        ${[['N', 0], ['E', 90], ['S', 180], ['O', 270]].map(([t, a]) => `<text x="0" y="-70" text-anchor="middle" font-size="18" font-weight="800" fill="${t === 'N' ? '#c62828' : 'var(--encre)'}" transform="rotate(${a})">${t}</text>`).join('')}
        <g id="fleche-cible" style="display:none"><path d="M0,-62 L8,-46 L-8,-46 Z" fill="#d6127e"/></g>
      </g>
      <path d="M0,-58 L9,0 L0,8 L-9,0 Z" fill="#c62828"/><path d="M0,58 L9,0 L0,-8 L-9,0 Z" fill="var(--doux)"/>
      <circle r="4" fill="var(--encre)"/>
    </svg></div>
    <div class="cap-chiffre" id="cap-val">–</div>
    <div class="cap-txt" id="cap-txt">Tiens le téléphone à plat, loin du métal.</div>
    <div id="cap-cible" class="bloc" style="display:none"></div>
    <p class="petit">La boussole du téléphone peut se tromper : si elle part dans tous les sens, fais un 8 avec le téléphone pour la recalibrer. Garde une vraie boussole dans le sac.</p>`,
    { onFermer: () => {} });
  majRose();
  return corps;
}

function majRose() {
  const r = document.getElementById('rose'); if (!r) return;
  const v = document.getElementById('cap-val'), t = document.getElementById('cap-txt');
  if (capActuel == null) { v.textContent = '–'; return; }
  r.setAttribute('transform', `rotate(${-capActuel})`);
  v.textContent = `${Math.round(capActuel)}°`;
  t.textContent = cardinal(capActuel);
  const fc = document.getElementById('fleche-cible'), bc = document.getElementById('cap-cible');
  if (cible && position) {
    const c = cap([position.lat, position.lon], [cible.lat, cible.lon]);
    fc.style.display = ''; fc.setAttribute('transform', `rotate(${c})`);
    bc.style.display = '';
    bc.innerHTML = `<b>Vers ${esc(cible.nom)}</b><br>${fmtDist(distance([position.lat, position.lon], [cible.lat, cible.lon]))} · cap ${Math.round(c)}° (${cardinal(c)})<br><span class="petit">Tourne-toi jusqu’à ce que le repère rose soit en haut.</span>`;
  } else { fc.style.display = 'none'; bc.style.display = 'none'; }
}

/* ---------- Couches ---------- */
function ouvrirCouches() {
  const c = ouvrirFeuille('Fonds et couches', `
    <label>Fond de carte</label>
    <div class="rang">
      <button class="btn ${etat.fond === 'plan' ? 'plein' : ''}" data-fond="plan">Plan</button>
      <button class="btn ${etat.fond === 'photos' ? 'plein' : ''}" data-fond="photos">Photos aériennes</button>
    </div>
    <p class="petit">Carte IGN en France, carte officielle suisse (swisstopo) en Suisse. L’appli choisit toute seule.</p>
    <ul class="liste" style="margin-top:12px">
      ${[['pentes', 'Pentes (risque d’avalanche)'], ['pois', 'Cabanes, refuges et points d’eau'], ['traces', 'Mes traces'], ['points', 'Mes points'], ['sommets', 'Mes sommets'], ['autour', 'Sommets à faire (triangles)']].map(([k, n]) =>
    `<li><label class="check" style="border:0;margin:0;padding:0;font-size:16px;color:var(--encre)"><input type="checkbox" data-c="${k}" ${etat[k] ? 'checked' : ''}><span class="nom">${n}</span></label></li>`).join('')}
    </ul>
    <div class="note"><b>Pentes :</b> jaune 30–35°, orange 35–40°, rouge 40–45°, violet au-delà. Les avalanches partent surtout des pentes de plus de 30°, et peuvent descendre bien plus bas.</div>
    <p class="petit">Cartes © IGN (Géoplateforme) et © swisstopo. Cabanes et points d’eau : refuges.info (CC BY-SA), infos non garanties.</p>`);
  c.querySelectorAll('[data-fond]').forEach(b => b.onclick = () => { etat.fond = b.dataset.fond; appliquerCouches(); c.querySelectorAll('[data-fond]').forEach(x => x.classList.toggle('plein', x === b)); });
  c.querySelectorAll('[data-c]').forEach(i => i.onchange = () => { etat[i.dataset.c] = i.checked; appliquerCouches(); if (i.dataset.c === 'pois' && i.checked) poisEnLigne(true); if (i.dataset.c === 'autour') carte.fire('moveend'); });
}

/* ---------- Cabanes / points d'eau ---------- */
const TYPE_POI = t => /eau|source/i.test(t) ? ['eau', '≈'] : /refuge gard/i.test(t) ? ['refuge', 'R'] : /gîte|gite/i.test(t) ? ['gite', 'G'] : /cabane|abri/i.test(t) ? ['cabane', 'C'] : /passage|danger/i.test(t) ? ['danger', '!'] : /sommet/i.test(t) ? ['autre', 'S'] : ['autre', '•'];

export async function afficherPois() {
  const tous = await lire('pois', {});
  gPois.clearLayers();
  for (const p of Object.values(tous)) {
    const [cls, lettre] = TYPE_POI(p.type);
    const m = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', html: `<div class="poi ${cls}"><i>${lettre}</i></div>`, iconSize: [26, 26], iconAnchor: [13, 13] }) });
    m.bindPopup(() => {
      const d = document.createElement('div');
      d.innerHTML = `<h3>${esc(p.nom)}</h3><div class="petit">${esc(p.type)}${p.alt ? ` · ${nombre(p.alt)} m` : ''}${p.places ? ` · ${p.places} places` : ''}</div>
        ${p.infos && p.infos.length ? `<div style="margin-top:4px">${p.infos.map(esc).join(' · ')}</div>` : ''}
        ${p.etat ? `<div class="petit">État : ${esc(p.etat)}</div>` : ''}
        <p class="petit">Infos non garanties : lis les derniers commentaires avant de compter dessus.</p>
        <div class="rang"><button class="btn" data-a="cible">Y aller</button>${p.lien ? `<a class="btn" href="${esc(p.lien)}" target="_blank" rel="noopener">Fiche</a>` : ''}</div>`;
      d.querySelector('[data-a=cible]').onclick = () => { definirCible(p.lat, p.lon, p.nom); carte.closePopup(); };
      return d;
    }, BULLE);
    gPois.addLayer(m);
  }
}

let dernierPois = null;
async function poisEnLigne(force = false) {
  if (!etat.pois || !navigator.onLine || carte.getZoom() < 11) return;
  const bb = carte.getBounds(), b = { s: bb.getSouth(), w: bb.getWest(), n: bb.getNorth(), e: bb.getEast() };
  const cle = [b.s, b.w, b.n, b.e].map(v => v.toFixed(2)).join();
  if (!force && cle === dernierPois) return;
  dernierPois = cle;
  try { await chargerPois(b); await afficherPois(); } catch (e) { /* hors ligne ou service indisponible */ }
}

/* ---------- Cible (Y aller) ---------- */
export function definirCible(lat, lon, nom) {
  cible = { lat, lon, nom };
  toast(`Direction : ${nom}`);
  majInfos(); majRose();
}

/* ---------- Points perso ---------- */
async function chargerPoints() {
  pointsPerso = await lire('points', []);
  dessinerPoints();
}

function dessinerPoints() {
  gPoints.clearLayers();
  for (const p of pointsPerso) {
    const m = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', html: '<div class="wpt"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), zIndexOffset: 500 }); // devant les cabanes
    m.bindPopup(() => {
      const d = document.createElement('div');
      d.innerHTML = `<h3>${esc(p.nom)}</h3><div class="petit">${esc(TYPES_POINT[p.type] || p.type || '')}${p.ele != null ? ` · ${nombre(p.ele)} m` : ''}</div>
        ${p.desc ? `<div>${esc(insecable(p.desc))}</div>` : ''}<div class="petit">${fmtDec(p.lat, p.lon)}</div>
        <div class="rang"><button class="btn" data-a="cible">Y aller</button><button class="btn danger" data-a="suppr">Supprimer</button></div>`;
      d.querySelector('[data-a=cible]').onclick = () => { definirCible(p.lat, p.lon, p.nom); carte.closePopup(); };
      d.querySelector('[data-a=suppr]').onclick = async () => {
        if (!(await confirmer(`Supprimer « ${p.nom} » ?`, 'Supprimer', true))) return;
        pointsPerso = pointsPerso.filter(x => x.id !== p.id); await ecrire('points', pointsPerso); dessinerPoints();
      };
      return d;
    }, BULLE);
    gPoints.addLayer(m);
  }
}

function ajouterPoint() {
  const croix = $('#croix');
  const precis = position && position.prec < 50 && Date.now() - position.t < 60000;
  croix.classList.toggle('on', !precis);
  const c = ouvrirFeuille('Nouveau point', `
    <p class="petit">${precis ? 'Le point sera placé à ta position GPS.' : 'Le point sera placé au centre de la carte (la croix rose). Déplace la carte pour le placer.'}</p>
    <label for="pt-nom">Nom</label><input id="pt-nom" placeholder="Source, abri, voiture…">
    <label for="pt-type">Type</label><select id="pt-type">${Object.entries(TYPES_POINT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <label for="pt-desc">Note</label><input id="pt-desc" placeholder="Facultatif">
    <div class="rang"><button class="btn plein large" id="pt-ok">Enregistrer le point</button></div>`,
    { onFermer: () => croix.classList.remove('on') });
  c.querySelector('#pt-ok').onclick = async () => {
    const ici = precis ? { lat: position.lat, lon: position.lon, ele: position.alt } : { ...centre(), ele: null };
    const p = { id: id(), nom: c.querySelector('#pt-nom').value.trim() || 'Point', type: c.querySelector('#pt-type').value, desc: c.querySelector('#pt-desc').value.trim(), ...ici, date: Date.now() };
    pointsPerso.push(p); await ecrire('points', pointsPerso); dessinerPoints();
    etat.points = true; appliquerCouches();
    fermerFeuille(); toast('Point enregistré');
  };
}

export async function ajouterPointsImportes(pts) {
  for (const p of pts) pointsPerso.push({ id: id(), type: 'autre', date: Date.now(), ...p });
  await ecrire('points', pointsPerso); dessinerPoints();
}

/* ---------- Traces ---------- */
async function chargerTraces() {
  traces = await lire('traces', []);
  // avant la 2.0, la troisième trace était bleue et la quatrième orange
  const ANCIENNES = { '#1f6fb2': '#00798c', '#e65100': '#6d4c41' };
  if (traces.some(t => ANCIENNES[t.couleur])) { for (const t of traces) t.couleur = ANCIENNES[t.couleur] || t.couleur; await ecrire('traces', traces); }
  await dessinerTraces();
}

let tourTraces = 0;
async function dessinerTraces() {
  const tour = ++tourTraces, visibles = [];
  for (const t of traces) if (t.visible) visibles.push([t, await lire('trace:' + t.id, [])]);
  if (tour !== tourTraces) return; // redemandé entre-temps
  gTraces.clearLayers();
  for (const [t, pts] of visibles) {
    if (pts.length < 2) continue;
    const faite = tracesFaites.has(t.id);
    if (faite) L.polyline(pts.map(p => [p[0], p[1]]), { color: FAITE, weight: 15, opacity: 0.2, interactive: false }).addTo(gTraces);
    L.polyline(pts.map(p => [p[0], p[1]]), { color: '#fff', weight: 7, opacity: 0.85, interactive: false }).addTo(gTraces);
    L.polyline(pts.map(p => [p[0], p[1]]), { color: faite ? FAITE : t.couleur, weight: faite ? 4.5 : 4, opacity: 1 }).bindTooltip(esc(t.nom), { sticky: true }).addTo(gTraces);
  }
  dessinerPassages();
}

// Les passages à connaître d'une sortie prête (piste à prendre, pente raide), tant que ses traces sont affichées.
function dessinerPassages() {
  for (const m of SORTIES_PRETES) {
    if (!m.passages || !traces.some(t => t.visible && t.prete && t.prete.startsWith(m.id + '/'))) continue;
    for (const p of m.passages) {
      const bulle = `<h3>${esc(p.nom)}</h3><div>${esc(insecable(p.texte))}</div>`;
      L.polyline(p.points, { color: '#fff', weight: 11, opacity: 0.95, interactive: false }).addTo(gTraces);
      L.polyline(p.points, { color: p.couleur === 'vert' ? '#148c3c' : '#d7141e', weight: 7, opacity: 1, interactive: false }).addTo(gTraces);
      L.polyline(p.points, { weight: 28, opacity: 0, className: `passage-${p.couleur}` }).bindPopup(bulle, BULLE).addTo(gTraces); // zone large pour le doigt
    }
  }
}

export async function listeTraces() { return lire('traces', []); }

export async function importerGPX() {
  const fichiers = await lireFichier('', true);
  let nT = 0, nP = 0;
  for (const f of fichiers) {
    try {
      const { traces: ts, points } = lireGPX(await f.text());
      for (const t of ts) {
        const st = stats(t.points);
        const meta = { id: id(), nom: t.nom || f.name.replace(/\.gpx$/i, ''), couleur: COULEURS[traces.length % COULEURS.length], visible: true, dist: st.dist, dPlus: st.dPlus, dMoins: st.dMoins, n: t.points.length, source: 'import', fichier: f.name, date: Date.now() };
        await ecrire('trace:' + meta.id, t.points);
        traces.push(meta); nT++;
      }
      if (points.length) { await ajouterPointsImportes(points); nP += points.length; }
    } catch (e) { toast(`${f.name} : ${e.message}`, 4000); }
  }
  await ecrire('traces', traces);
  await dessinerTraces();
  if (nT || nP) {
    toast(`${nT} trace${nT > 1 ? 's' : ''} et ${nP} point${nP > 1 ? 's' : ''} importés`);
    etat.traces = true; etat.points = true; appliquerCouches();
    const derniere = traces[traces.length - 1];
    if (derniere) zoomTrace(derniere.id);
  }
  return nT;
}

// Traces et points d'une sortie prête : ajoutés une seule fois, retrouvés les fois suivantes.
export async function ajouterTracesPretes(m) {
  const ids = [];
  for (const [i, t] of m.traces.entries()) {
    const cle = `${m.id}/${i}`;
    const st = stats(t.points);
    let meta = traces.find(x => x.prete === cle);
    if (!meta && (meta = await dejaImportee(t.points, st))) { meta.prete = cle; meta.ar = !!t.ar; }
    if (!meta) {
      meta = { id: id(), nom: t.nom, couleur: COULEURS[traces.length % COULEURS.length], dist: st.dist, dPlus: st.dPlus, dMoins: st.dMoins, n: t.points.length, source: 'prete', prete: cle, ar: !!t.ar, date: Date.now() };
      await ecrire('trace:' + meta.id, t.points);
      traces.push(meta);
    }
    meta.visible = true;
    ids.push(meta.id);
  }
  await ecrire('traces', traces);
  const neufs = m.points.filter(p => !pointsPerso.some(q => q.nom === p.nom && Math.abs(q.lat - p.lat) < 1e-4));
  if (neufs.length) await ajouterPointsImportes(neufs);
  await dessinerTraces();
  etat.traces = true; etat.points = true; appliquerCouches();
  zoomAttente = m.jours > 1 ? ids : ids.slice(0, 1); // sur plusieurs jours, toutes les étapes ; sinon la trace principale, sans le plan B
  return ids;
}

// La même trace, importée à la main depuis un GPX : même départ, même arrivée, même longueur. On la garde au lieu d'en ajouter une deuxième.
async function dejaImportee(points, st) {
  for (const t of traces) {
    if (t.prete || Math.abs(t.dist - st.dist) > 0.03 * st.dist) continue;
    const p = await lire('trace:' + t.id, []);
    if (p.length > 1 && distance(p[0], points[0]) < 40 && distance(p[p.length - 1], points[points.length - 1]) < 40) return t;
  }
  return null;
}

async function zoomTrace(...ids) {
  let pts = [];
  for (const idt of ids) pts = pts.concat(await lire('trace:' + idt, []));
  if (pts.length) zoomPoints(pts);
}
// à l'écart des boutons, et avec la place du médaillon au-dessus d'un sommet
export function zoomPoints(pts) { carte.fitBounds(L.latLngBounds(pts.map(p => [p[0], p[1]])), { paddingTopLeft: [26, 150], paddingBottomRight: [90, 50] }); }

function ouvrirTraces() {
  const c = ouvrirFeuille('Traces', `
    <div class="rang" style="margin-top:0"><button class="btn plein" id="t-import">Importer un GPX</button>${traces.length ? '<button class="btn" id="t-export">Tout exporter</button>' : ''}</div>
    ${suivi ? `<div class="note">Tu suis « ${esc(suivi.nom)} ». <button class="btn" id="t-stop" style="margin-top:6px">Arrêter de suivre</button></div>` : ''}
    <ul class="liste" id="t-liste">${traces.length ? '' : '<li class="vide">Aucune trace. Importe un fichier GPX depuis l’appli Fichiers.</li>'}</ul>
    <div id="t-detail"></div>`);
  c.querySelector('#t-import').onclick = async () => { await importerGPX(); ouvrirTraces(); };
  const ex = c.querySelector('#t-export'); if (ex) ex.onclick = exporterTout;
  const st = c.querySelector('#t-stop'); if (st) st.onclick = () => { suivi = null; majInfos(); ouvrirTraces(); };
  const ul = c.querySelector('#t-liste');
  for (const t of traces) {
    const li = document.createElement('li');
    li.innerHTML = `<input type="checkbox" ${t.visible ? 'checked' : ''} aria-label="Afficher" style="--coche:${t.couleur}">
      <div class="grow"><b>${esc(t.nom)}</b><div class="petit">${fmtDist(t.dist)} · +${nombre(t.dPlus)} m / −${nombre(t.dMoins)} m${t.source === 'enregistrement' ? ' · enregistrée' : ''}${t.ar ? ' · aller-retour' : ''}</div></div>
      <button class="icone-btn" aria-label="Détails">›</button>`;
    li.querySelector('input').onchange = async e => { t.visible = e.target.checked; await ecrire('traces', traces); dessinerTraces(); };
    li.querySelector('button').onclick = () => detailTrace(t, c.querySelector('#t-detail'));
    ul.appendChild(li);
  }
}

async function detailTrace(t, zone) {
  const pts = await lire('trace:' + t.id, []);
  const st = stats(pts);
  const ici = position && suivi && suivi.id === t.id ? plusProche(pts, st.cumul, [position.lat, position.lon]).i : null;
  zone.innerHTML = `<div class="bloc"><h3 style="color:${t.couleur}">${esc(t.nom)}</h3>
    <div class="chiffres"><div><b>${fmtDist(st.dist)}</b><span>distance</span></div><div><b>+${nombre(st.dPlus)} m</b><span>montée</span></div><div><b>−${nombre(st.dMoins)} m</b><span>descente</span></div>${st.max != null ? `<div><b>${nombre(st.max)} m</b><span>point haut</span></div>` : ''}</div>
    ${profilSVG(pts, st, ici)}
    <label class="check choix-trace" style="border:0;padding:8px 0 0"><input type="checkbox" data-a="ar" ${t.ar ? 'checked' : ''}><span class="nom">Je reviens par le même chemin</span></label>
    <div class="rang"><button class="btn plein" data-a="suivre">Suivre cette trace</button><button class="btn" data-a="zoom">Voir sur la carte</button></div>
    <div class="rang"><button class="btn large" data-a="hl">Télécharger la carte autour</button></div>
    <div class="rang"><button class="btn" data-a="nom">Renommer</button><button class="btn" data-a="exp">Exporter</button><button class="btn danger" data-a="suppr">Supprimer</button></div></div>`;
  zone.querySelector('[data-a=suivre]').onclick = () => { suivi = { id: t.id, nom: t.nom, points: pts, st }; t.visible = true; ecrire('traces', traces); dessinerTraces(); if (idWatch === null) demarrerGPS(false); fermerFeuille(); zoomTrace(t.id); majInfos(); toast('Suivi activé'); };
  zone.querySelector('[data-a=zoom]').onclick = () => { fermerFeuille(); zoomTrace(t.id); };
  zone.querySelector('[data-a=ar]').onchange = e => { t.ar = e.target.checked; ecrire('traces', traces); };
  zone.querySelector('[data-a=hl]').onclick = () => ouvrirZoneTraces(carte, [t]);
  zone.querySelector('[data-a=exp]').onclick = () => donnerFichier(`${t.nom}.gpx`, versGPX([{ nom: t.nom, points: pts }]), 'application/gpx+xml');
  zone.querySelector('[data-a=nom]').onclick = () => {
    const c2 = ouvrirFeuille('Renommer', `<input id="r-nom" value="${esc(t.nom)}"><div class="rang"><button class="btn plein large" id="r-ok">Valider</button></div>`);
    c2.querySelector('#r-ok').onclick = async () => { t.nom = c2.querySelector('#r-nom').value.trim() || t.nom; await ecrire('traces', traces); dessinerTraces(); ouvrirTraces(); };
  };
  zone.querySelector('[data-a=suppr]').onclick = async () => {
    if (!(await confirmer(`Supprimer la trace « ${t.nom} » ?`, 'Supprimer', true))) { ouvrirTraces(); return; }
    traces = traces.filter(x => x.id !== t.id); await ecrire('traces', traces); await effacer('trace:' + t.id);
    if (suivi && suivi.id === t.id) suivi = null;
    dessinerTraces(); majInfos(); ouvrirTraces();
  };
  zone.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function exporterTout() {
  const ts = [];
  for (const t of traces) ts.push({ nom: t.nom, points: await lire('trace:' + t.id, []) });
  donnerFichier('Mes traces.gpx', versGPX(ts, pointsPerso, 'Mes traces'), 'application/gpx+xml');
}

/* ---------- Mesure ---------- */
function basculerMesure() {
  if (mesure) { mesure = null; gMesure.remove(); $('#b-mesure').classList.remove('on'); majInfos(); return; }
  mesure = []; gMesure.clearLayers().addTo(carte); $('#b-mesure').classList.add('on');
  toast('Touche la carte pour poser des points');
  majInfos();
}

function dessinerMesure() {
  gMesure.clearLayers();
  if (mesure.length) {
    L.polyline(mesure, { color: '#13242e', weight: 3, dashArray: '6 6' }).addTo(gMesure);
    mesure.forEach(p => L.circleMarker(p, { radius: 5, color: '#13242e', fillColor: '#fff', fillOpacity: 1, weight: 2 }).addTo(gMesure));
  }
  majInfos();
}

/* ---------- Enregistrement ---------- */
async function demarrerEnreg() {
  enreg = { debut: Date.now(), points: [] };
  $('#b-rec').classList.add('rec');
  if (idWatch === null) demarrerGPS(false);
  try { if ('wakeLock' in navigator) verrou = await navigator.wakeLock.request('screen'); } catch (e) { verrou = null; }
  toast('Enregistrement lancé. Garde l’écran allumé : verrouillé, l’iPhone coupe le GPS de l’appli.', 6000);
  await ecrire('enreg-en-cours', enreg);
  majInfos();
}

document.addEventListener('visibilitychange', async () => {
  if (enreg && document.visibilityState === 'visible' && 'wakeLock' in navigator) {
    try { verrou = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
});

function pointEnreg() {
  if (!position || position.prec > 40) return;
  const der = enreg.points[enreg.points.length - 1];
  const p = [position.lat, position.lon, position.alt != null ? Math.round(position.alt) : null, position.t];
  if (der && distance(der, p) < 8) return;
  enreg.points.push(p);
  L.polyline(enreg.points.map(q => [q[0], q[1]]), { color: '#c62828', weight: 4 }).addTo(gEnreg.clearLayers());
  if (enreg.points.length % 5 === 0) ecrire('enreg-en-cours', enreg);
}

async function arreterEnreg() {
  const e = enreg; enreg = null;
  $('#b-rec').classList.remove('rec');
  try { if (verrou) await verrou.release(); } catch (x) {}
  verrou = null; gEnreg.clearLayers();
  await effacer('enreg-en-cours');
  majInfos();
  if (!e || e.points.length < 2) { toast('Trace trop courte, rien d’enregistré'); return; }
  const st = stats(e.points);
  const d = new Date(e.debut);
  const meta = { id: id(), nom: `Trace du ${d.toLocaleDateString('fr-FR')} ${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`, couleur: '#c62828', visible: true, dist: st.dist, dPlus: st.dPlus, dMoins: st.dMoins, n: e.points.length, source: 'enregistrement', date: Date.now() };
  await ecrire('trace:' + meta.id, e.points);
  traces.push(meta); await ecrire('traces', traces); dessinerTraces();
  toast(`Trace enregistrée : ${fmtDist(st.dist)}, +${nombre(st.dPlus)} m`, 4000);
}

/* ---------- Bandeau d'infos ---------- */
function majInfos() {
  const z = $('#infos-carte'); if (!z) return;
  const blocs = [];
  if (carte && carte.getZoom() >= 11 && !aUneCarte(carte.getCenter().lat, carte.getCenter().lng)) {
    blocs.push('<div style="border-left:4px solid var(--nuit)"><b>Pas de carte détaillée ici</b><div class="petit">L’appli couvre la France et la Suisse. Ailleurs, prends Organic Maps.</div></div>');
  }
  if (mesure) {
    let d = 0; for (let i = 1; i < mesure.length; i++) d += distance(mesure[i - 1], mesure[i]);
    blocs.push(`<div><b>Mesure : ${fmtDist(d)}</b> <span class="petit">(${mesure.length} point${mesure.length > 1 ? 's' : ''})</span>
      <div class="rang" style="margin-top:6px"><button class="btn" data-m="annuler">Retirer le dernier</button><button class="btn" data-m="fin">Terminer</button></div></div>`);
  }
  if (enreg) {
    const st = enreg.points.length > 1 ? stats(enreg.points) : { dist: 0, dPlus: 0 };
    blocs.push(`<div style="border-left:4px solid #c62828"><b>Enregistrement</b> · ${fmtDist(st.dist)} · +${nombre(st.dPlus)} m · ${fmtDuree((Date.now() - enreg.debut) / 60000)}</div>`);
  }
  if (suivi && position) {
    const pp = plusProche(suivi.points, suivi.st.cumul, [position.lat, position.lon]);
    const dr = denivRestant(suivi.points, pp.i);
    const loin = pp.d > 60;
    blocs.push(`<div style="border-left:4px solid ${loin ? '#c62828' : 'var(--nuit)'}"><b>${esc(suivi.nom)}</b> · reste ${fmtDist(pp.reste)} · +${nombre(dr)} m
      ${loin ? `<div style="color:#c62828;font-weight:700">Tu es à ${fmtDist(pp.d)} de la trace</div>` : ''}</div>`);
  } else if (suivi) blocs.push(`<div><b>${esc(suivi.nom)}</b> · en attente du GPS…</div>`);
  if (cible) {
    const txt = position ? `${fmtDist(distance([position.lat, position.lon], [cible.lat, cible.lon]))} · cap ${Math.round(cap([position.lat, position.lon], [cible.lat, cible.lon]))}° (${cardinal(cap([position.lat, position.lon], [cible.lat, cible.lon]))})` : 'en attente du GPS…';
    blocs.push(`<div><b>Vers ${esc(cible.nom)}</b> · ${txt} <button class="icone-btn" data-m="cible" aria-label="Annuler la direction" style="width:32px;height:32px">×</button></div>`);
  }
  if (position) {
    blocs.push(`<div>${position.alt != null ? `<b>${nombre(position.alt)} m</b> · ` : ''}précision ±${nombre(position.prec)} m<div class="petit">${fmtDec(position.lat, position.lon)}</div></div>`);
  }
  z.innerHTML = blocs.join('');
  z.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    if (b.dataset.m === 'annuler') { mesure.pop(); dessinerMesure(); }
    if (b.dataset.m === 'fin') basculerMesure();
    if (b.dataset.m === 'cible') { cible = null; majInfos(); majRose(); }
  });
}
