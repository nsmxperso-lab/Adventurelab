// Onglet Guide : conseils de survie et de sécurité, outils, réglages.
import { SECTIONS } from '../data/guide.js';
import { renduOutils } from './outils.js';
import { renduReglages } from './reglages.js';

export function initGuide(el) {
  el.innerHTML = `
    <div class="entete"><div><h1>Guide</h1><div class="sous">Les bases, dispo sans réseau.</div></div></div>
    <div id="g-sections">${SECTIONS.map(s => `<details class="section" id="g-${s.id}"><summary>${s.titre}</summary><div class="corps">${s.html}</div></details>`).join('')}</div>
    <h2 style="margin:22px 0 4px">Outils</h2><div id="g-outils"></div>
    <h2 style="margin:22px 0 4px">Réglages</h2><div id="g-reglages"></div>`;
  renduOutils(el.querySelector('#g-outils'));
  renduReglages(el.querySelector('#g-reglages'));
  // une seule section ouverte à la fois, c'est plus lisible sur téléphone
  el.querySelectorAll('#g-sections details').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) el.querySelectorAll('#g-sections details').forEach(o => { if (o !== d) o.open = false; });
  }));
}
