// Démarrage de l'appli : onglets, service worker, modules.
import { initCarte, rafraichir } from './carte.js';
import { initSortie } from './sortie.js';
import { initMatos, rafraichirMatos } from './matos.js';
import { initGuide } from './guide.js';
import { initSOS, montrerSOS } from './sos.js';
import { $, $$, toast, fermerFeuille } from './ui.js';
import { horsService } from './db.js';

const VUES = ['carte', 'sortie', 'matos', 'guide', 'sos'];
const fait = {};

async function montrer(v) {
  if (!VUES.includes(v)) v = 'carte';
  fermerFeuille();
  $$('.vue').forEach(s => s.classList.toggle('active', s.id === 'v-' + v));
  $$('#onglets button').forEach(b => b.classList.toggle('active', b.dataset.vue === v));
  if (v === 'carte') rafraichir();
  if (v === 'sortie') await initSortie($('#sortie'));
  if (v === 'matos') { if (!fait.matos) { fait.matos = true; await initMatos($('#matos')); } else rafraichirMatos(); }
  if (v === 'guide' && !fait.guide) { fait.guide = true; initGuide($('#guide')); }
  if (v === 'sos') { if (!fait.sos) { fait.sos = true; await initSOS($('#sos')); } montrerSOS(); }
}

$$('#onglets button').forEach(b => b.onclick = () => {
  const v = b.dataset.vue;
  if (location.hash === '#' + v) montrer(v); else location.hash = '#' + v;
});
window.addEventListener('hashchange', () => montrer(location.hash.slice(1)));

async function demarrer() {
  try { await initCarte(); } catch (e) { console.error(e); toast('Erreur au chargement de la carte'); }
  await initSortie($('#sortie'));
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
