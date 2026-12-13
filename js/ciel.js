// Pastille de la carte : temps avant la nuit, et heure de demi-tour de la sortie en cours.
import { soleil, etatJour, fmtHeure } from './geo.js';
import { position, centre, surPosition, carteLeaflet } from './carte.js';
import { sortieActive } from './sortie.js';
import { $, esc, ouvrirFeuille } from './ui.js';

const ICONE_SOLEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18M7 17a5 5 0 0 1 10 0M12 4v3M4.9 8.9l2.1 2.1M19.1 8.9L17 11M7 21h10"/></svg>';
const ICONE_RETOUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';

function lieu() {
  if (position && Date.now() - position.t < 15 * 60000) return { lat: position.lat, lon: position.lon, nom: 'ta position' };
  return { ...centre(), nom: 'le centre de la carte' };
}

function calcul() {
  const ici = lieu(), maintenant = new Date();
  const demain = new Date(maintenant); demain.setDate(demain.getDate() + 1);
  const so = soleil(maintenant, ici.lat, ici.lon), soDemain = soleil(demain, ici.lat, ici.lon);
  const s = sortieActive();
  const dt = s && s.demiTour ? new Date(s.demiTour) : null;
  return { ici, so, s, ...etatJour(maintenant, so, soDemain, dt) };
}

const ligne = (icone, e) => `<span class="ciel-ligne ${e.niveau}">${icone}<b>${esc(e.titre)}</b><span>${esc(e.detail)}</span></span>`;

export function majCiel() {
  const b = $('#ciel'); if (!b) return;
  let e;
  try { e = calcul(); } catch (err) { b.hidden = true; return; }
  if (!e.jour && !e.demiTour) { b.hidden = true; return; }
  b.innerHTML = (e.jour ? ligne(ICONE_SOLEIL, e.jour) : '') + (e.demiTour ? ligne(ICONE_RETOUR, e.demiTour) : '');
  b.hidden = false;
}

function detail() {
  const e = calcul();
  const c = ouvrirFeuille('Lumière du jour', `
    <div class="chiffres deux"><div><b>${fmtHeure(e.so.aube)}</b><span>premières lueurs</span></div><div><b>${fmtHeure(e.so.lever)}</b><span>lever du soleil</span></div>
    <div><b>${fmtHeure(e.so.coucher)}</b><span>coucher du soleil</span></div><div><b>${fmtHeure(e.so.nuit)}</b><span>nuit noire</span></div></div>
    <p class="petit">Aujourd’hui, pour ${esc(e.ici.nom)}. En forêt, au fond d’un vallon ou par temps couvert, il fait sombre plus tôt.</p>
    <div class="bloc"><h3>Demi-tour</h3>
      ${e.demiTour ? `<p><b>${esc(e.demiTour.titre)}</b> · ${esc(e.demiTour.detail)}${e.s ? ` <span class="petit">(sortie « ${esc(e.s.nom)} »)</span>` : ''}</p>`
        : `<p class="petit">Pas d’heure de demi-tour pour aujourd’hui. Tu peux en mettre une dans ta sortie : elle s’affichera ici le jour venu.</p>`}
      <div class="rang"><button class="btn" id="ciel-sortie">${e.demiTour ? 'Changer l’heure' : 'Ajouter une heure de demi-tour'}</button></div></div>`);
  c.querySelector('#ciel-sortie').onclick = () => {
    location.hash = '#sortie';
    setTimeout(() => { const i = document.getElementById('f-dt'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }, 400);
  };
}

export function initCiel() {
  const b = $('#ciel'); if (!b) return;
  b.onclick = detail;
  majCiel();
  setInterval(majCiel, 30000);
  surPosition(() => { if (!initCiel.t || Date.now() - initCiel.t > 20000) { initCiel.t = Date.now(); majCiel(); } });
  const carte = carteLeaflet();
  if (carte) carte.on('moveend', () => { if (!position) majCiel(); });
  window.addEventListener('sortie-maj', majCiel);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') majCiel(); });
}
