// Démarrage de l'appli : onglets, service worker, modules.
import { initCarte, rafraichir } from './carte.js';
import { initSortie } from './sortie.js';
import { initCiel } from './ciel.js';
import { initMatos, rafraichirMatos } from './matos.js';
import { demarrerSommets, montrerSommets } from './sommets.js';
import { initGuide } from './guide.js';
import { initSOS, montrerSOS } from './sos.js';
import { $, $$, toast, fermerFeuille } from './ui.js';
import { horsService } from './db.js';
import { bandeMorte } from './geo.js';

const VUES = ['carte', 'sortie', 'sommets', 'matos', 'guide', 'sos'];
const fait = {};

async function montrer(route) {
  let [v, param] = String(route).split('/');
  if (!VUES.includes(v)) v = 'carte';
  fermerFeuille();
  $$('.vue').forEach(s => s.classList.toggle('active', s.id === 'v-' + v));
  $$('#onglets button').forEach(b => b.classList.toggle('active', b.dataset.vue === v));
  if (v === 'carte') rafraichir();
  if (v === 'sortie') await initSortie($('#sortie'));
  if (v === 'sommets') await montrerSommets($('#sommets'), param);
  if (v === 'matos') { if (!fait.matos) { fait.matos = true; await initMatos($('#matos')); } else rafraichirMatos(); }
  if (v === 'guide' && !fait.guide) { fait.guide = true; initGuide($('#guide')); }
  if (v === 'sos') { if (!fait.sos) { fait.sos = true; await initSOS($('#sos')); } montrerSOS(); }
}

$$('#onglets button').forEach(b => b.onclick = () => {
  const v = b.dataset.vue;
  if (location.hash === '#' + v) montrer(v); else location.hash = '#' + v;
});
window.addEventListener('hashchange', () => montrer(location.hash.slice(1)));

// Secours si iOS compte quand même l'écran trop court (voir le haut de app.css) : la bande perdue en bas contient déjà
// la marge de sécurité, la barre d'onglets n'a donc plus à la réserver. Rien ne doit être poussé dans cette bande : iOS n'y dessine rien.
const sonde = document.createElement('div');
sonde.style.cssText = 'position:fixed;top:0;bottom:0;left:0;width:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px)';
document.body.appendChild(sonde);
function corrigerBas() {
  const actif = document.activeElement;
  if (actif && /^(INPUT|TEXTAREA|SELECT)$/.test(actif.tagName)) return; // clavier ouvert : on ne touche à rien
  const standalone = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const type = (screen.orientation && screen.orientation.type) || '';
  const paysage = type.startsWith('landscape') || Math.abs(window.orientation || 0) === 90;
  const hauteurEcran = paysage ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
  const hFixe = sonde.getBoundingClientRect().height;
  const hauteurFenetre = hFixe > 0 ? Math.min(window.innerHeight, hFixe) : window.innerHeight;
  const margeHaut = parseFloat(getComputedStyle(sonde).paddingTop) || 0;
  const perdu = bandeMorte({ standalone, hauteurEcran, hauteurFenetre, margeHaut });
  if (perdu) document.documentElement.style.setProperty('--bas', `max(0px, calc(env(safe-area-inset-bottom, 0px) - ${perdu}px))`);
  else document.documentElement.style.removeProperty('--bas');
}
['resize', 'orientationchange', 'pageshow'].forEach(e => window.addEventListener(e, () => setTimeout(corrigerBas, 120)));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(corrigerBas, 120); });
document.addEventListener('focusout', () => setTimeout(corrigerBas, 400));
corrigerBas(); setTimeout(corrigerBas, 600); setTimeout(corrigerBas, 2000);

async function demarrer() {
  try { await initCarte(); } catch (e) { console.error(e); toast('Erreur au chargement de la carte'); }
  await initSortie($('#sortie'));
  try { await demarrerSommets(); } catch (e) { console.error(e); }
  try { initCiel(); } catch (e) { console.error(e); }
  const v = location.hash.slice(1);
  if (v && v !== 'carte') montrer(v);
  if (horsService()) toast('Stockage indisponible (navigation privée ?) : rien ne sera gardé', 5000);
  if ('serviceWorker' in navigator) {
    const avait = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (avait) toast('Nouvelle version installée : ferme et rouvre l’appli', 5000);
    });
  }
  const installee = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (installee && navigator.storage && navigator.storage.persist) {
    try { if (!(await navigator.storage.persisted())) await navigator.storage.persist(); } catch (e) {}
  }
}

demarrer();
