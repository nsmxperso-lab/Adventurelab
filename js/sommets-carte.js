// Les sommets sur la carte : médaillon avec la photo, posé au bout d'un trait de lumière sur le point exact.
import { carteLeaflet, groupeSommets, groupeAutour, marquerTracesFaites, activerCouche, coucheActive, zoomPoints } from './carte.js';
import { nombre } from './geo.js';
import { lire } from './db.js';
import { esc } from './ui.js';
import { icone } from './icones.js';
import { sommetsVisibles } from './base-sommets.js';

let auClic = () => {}, sommets = [];
export const surSommet = f => { auClic = f; };
const marqueurs = new Map();

const ic = s => s.etat === 'demi' ? 't-demi' : s.genre === 'aventure' ? 't-pas' : 't-massifs';
const dessin = (s, classe = '') => `<div class="som ${s.etat} ${classe}"><div class="som-rond">${s.vignette ? `<img src="${s.vignette}" alt="">` : icone(ic(s))}</div><div class="som-nom"><b>${esc(s.nom)}</b>${s.alt ? `<span>${nombre(s.alt)} m</span>` : ''}</div><i class="som-trait"></i><i class="som-pied"></i></div>`;

export function dessinerSommets(liste) {
  sommets = liste;
  const carte = carteLeaflet(); if (!carte) return;
  groupeSommets.clearLayers(); marqueurs.clear();
  for (const s of liste) {
    if (s.lat == null) continue; // une aventure sans lieu
    const mq = L.marker([s.lat, s.lon], { icon: L.divIcon({ className: '', html: dessin(s), iconSize: [0, 0], iconAnchor: [0, 0] }), zIndexOffset: s.etat === 'fait' ? 900 : 700, title: s.nom, alt: s.nom });
    mq.on('click', () => auClic(s));
    marqueurs.set(s.id, mq); groupeSommets.addLayer(mq);
  }
  if (!dessinerSommets.fait) { dessinerSommets.fait = true; carte.on('zoomend', majEchelle); carte.on('moveend', () => { majAutour(); placerNoms(); }); window.addEventListener('hashchange', () => setTimeout(placerNoms, 80)); }
  majEchelle(); majAutour(); placerNoms();
  // une trace qui a mené à un sommet passe en bleu
  marquerTracesFaites(new Set(liste.filter(s => s.etat === 'fait').flatMap(s => s.traceIds || [])));
}

// De loin, les médaillons rapetissent et perdent leur nom.
function majEchelle() {
  const carte = carteLeaflet(), z = carte.getZoom(), el = carte.getContainer();
  el.classList.toggle('som-loin', z < 9); el.classList.toggle('som-moyen', z >= 9 && z < 12);
}

// Un nom ne passe ni sous les boutons ni hors de l'écran : il glisse, sans quitter son médaillon.
function placerNoms() {
  const carte = carteLeaflet(), W = carte.getSize().x, l = [];
  for (const mq of marqueurs.values()) {
    const n = mq.getElement() && mq.getElement().querySelector('.som-nom'), d = n ? n.offsetWidth / 2 : 0; if (!d) continue;
    const x = carte.latLngToContainerPoint(mq.getLatLng()).x, jeu = Math.max(0, d - 27);
    l.push([n, x < 0 || x > W ? 0 : Math.max(-jeu, Math.min(jeu, Math.max(8 - x + d, 0) + Math.min(W - 64 - x - d, 0)))]);
  }
  for (const [n, dx] of l) n.style.setProperty('--dx', `${Math.round(dx)}px`);
}

// Les sommets connus de la zone, pas encore faits : de petits triangles à toucher.
let tourAutour = 0;
async function majAutour() {
  const carte = carteLeaflet(), n = ++tourAutour;
  if (!coucheActive('autour') || carte.getZoom() < 9) { groupeAutour.clearLayers(); return; }
  const bb = carte.getBounds();
  let l; try { l = await sommetsVisibles({ s: bb.getSouth(), n: bb.getNorth(), w: bb.getWest(), e: bb.getEast() }); } catch (e) { return; }
  if (n !== tourAutour) return;
  groupeAutour.clearLayers();
  for (const s of l) {
    if (sommets.some(x => x.lat != null && Math.abs(x.lat - s.lat) < 0.0012 && Math.abs(x.lon - s.lon) < 0.0016)) continue;
    L.marker([s.lat, s.lon], { icon: L.divIcon({ className: '', html: '<div class="som-pt"><svg viewBox="0 0 20 18" aria-hidden="true"><path d="M10 1.5 18.5 16.5h-17Z"/></svg></div>', iconSize: [34, 34], iconAnchor: [17, 20] }), title: `${s.nom}, ${nombre(s.alt)} m`, zIndexOffset: 300 }).on('click', () => auClic(s)).addTo(groupeAutour);
  }
}
export function montrerAutour(oui) {
  activerCouche('autour', oui);
  const carte = carteLeaflet();
  if (oui && carte.getZoom() < 10) setTimeout(() => carte.setZoom(11), 300); else majAutour();
}
export const rafraichirAutour = () => majAutour();

// Amène la carte sur un sommet, avec sa trace s'il en a une. « planter » : le médaillon tombe, le sol fait des ronds.
export async function allerAuSommet(s, planter = false) {
  const carte = carteLeaflet(); if (!carte) return;
  activerCouche('sommets', true);
  carte.invalidateSize();
  const pts = [[s.lat, s.lon]];
  for (const t of s.traceIds || []) for (const p of await lire('trace:' + t, [])) pts.push(p);
  const mq = marqueurs.get(s.id), el = mq && mq.getElement() && mq.getElement().querySelector('.som');
  if (planter && el) el.classList.add('avant');
  if (pts.length > 1) zoomPoints(pts); else carte.setView(carte.unproject(carte.project([s.lat, s.lon], 13).add([34, -20]), 13), 13); // les boutons prennent la droite de l'écran
  if (planter && el) setTimeout(() => { el.classList.remove('avant'); el.classList.add('plante'); setTimeout(() => el.classList.remove('plante'), 2600); }, 500);
}
