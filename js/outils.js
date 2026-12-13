// Outils : lumière rouge, temps de marche, heure de demi-tour, froid ressenti, température en altitude, coordonnées.
import { tempsMarche, fmtDuree, MODES, soleil, fmtHeure, ressenti, tempAltitude, nombre, fmtDMS } from './geo.js';
import { esc, toast } from './ui.js';
import { position, centre, carteLeaflet, definirCible } from './carte.js';
import { sortieActive } from './sortie.js';
import { lampe } from './sos.js';

export function renduOutils(el) {
  el.innerHTML = `
  <details class="section"><summary>Lumière rouge</summary><div class="corps">
    <p>Écran rouge plein écran : tu y vois la nuit sans t’éblouir. Baisse la luminosité du téléphone.</p>
    <button class="btn plein large" id="o-rouge">Allumer la lumière rouge</button></div></details>

  <details class="section"><summary>Temps de marche</summary><div class="corps">
    <div class="grille2"><div><label for="o-km">Distance (km)</label><input id="o-km" type="number" inputmode="decimal" value="6"></div>
    <div><label for="o-mode">Façon de marcher</label><select id="o-mode">${Object.entries(MODES).map(([k, m]) => `<option value="${k}">${m.nom}</option>`).join('')}</select></div>
    <div><label for="o-dp">Montée (m)</label><input id="o-dp" type="number" inputmode="numeric" value="400"></div>
    <div><label for="o-dm">Descente (m)</label><input id="o-dm" type="number" inputmode="numeric" value="100"></div></div>
    <div class="chiffres"><div><b id="o-tps">–</b><span>de marche, sans les pauses</span></div></div>
    <p class="petit">Base : 4 km/h et 300 m de montée par heure à pied, moins avec un gros sac ou des raquettes. Ajoute les pauses (environ 10 min par heure).</p></div></details>

  <details class="section"><summary>Heure de demi-tour</summary><div class="corps">
    <p class="petit">À quelle heure faire demi-tour pour rentrer avant la nuit.</p>
    <div class="grille2"><div><label for="o-jour">Jour</label><input id="o-jour" type="date"></div>
    <div><label for="o-ret">Temps du retour</label><input id="o-ret" type="time" value="02:00"></div></div>
    <label for="o-marge">Marge de sécurité</label>
    <select id="o-marge"><option value="30">30 min</option><option value="45">45 min</option><option value="60" selected>1 h</option></select>
    <div class="chiffres"><div><b id="o-dt">–</b><span>demi-tour au plus tard</span></div><div><b id="o-cou">–</b><span>coucher du soleil</span></div></div>
    <p class="petit" id="o-lieu"></p></div></details>

  <details class="section"><summary>Froid ressenti avec le vent</summary><div class="corps">
    <div class="grille2"><div><label for="o-t">Température (°C)</label><input id="o-t" type="number" inputmode="decimal" value="-5"></div>
    <div><label for="o-v">Vent (km/h)</label><input id="o-v" type="number" inputmode="numeric" value="30"></div></div>
    <div class="chiffres"><div><b id="o-res">–</b><span>ressenti</span></div></div>
    <p class="petit" id="o-res-txt"></p></div></details>

  <details class="section"><summary>Température selon l’altitude</summary><div class="corps">
    <div class="grille2"><div><label for="o-ta">Température connue (°C)</label><input id="o-ta" type="number" inputmode="decimal" value="4"></div>
    <div><label for="o-za">À l’altitude (m)</label><input id="o-za" type="number" inputmode="numeric" value="1150"></div>
    <div><label for="o-zb">Altitude visée (m)</label><input id="o-zb" type="number" inputmode="numeric" value="2000"></div></div>
    <div class="chiffres"><div><b id="o-tb">–</b><span>à l’altitude visée</span></div></div>
    <p class="petit">En moyenne −0,65 °C tous les 100 m. En hiver par beau temps, l’air froid peut stagner en bas : il fait parfois plus doux en altitude.</p></div></details>

  <details class="section"><summary>Aller à des coordonnées</summary><div class="corps">
    <p class="petit">Quelqu’un te donne une position ? Colle-la ici (format 44.98444, 5.50657).</p>
    <input id="o-coord" placeholder="44.98444, 5.50657" inputmode="decimal">
    <p class="petit" id="o-coord-txt"></p>
    <div class="rang"><button class="btn plein" id="o-coord-go">Voir sur la carte</button></div></div></details>`;

  const v = id => el.querySelector('#' + id);
  el.querySelector('#o-rouge').onclick = () => lampe('rouge');

  const marche = () => { v('o-tps').textContent = fmtDuree(tempsMarche((+v('o-km').value || 0) * 1000, +v('o-dp').value || 0, +v('o-dm').value || 0, v('o-mode').value)); };
  ['o-km', 'o-dp', 'o-dm', 'o-mode'].forEach(i => v(i).addEventListener('input', marche)); marche();

  const auj = new Date(); v('o-jour').value = `${auj.getFullYear()}-${String(auj.getMonth() + 1).padStart(2, '0')}-${String(auj.getDate()).padStart(2, '0')}`;
  const demiTour = () => {
    const s = sortieActive();
    const lieu = position ? { ...position, nom: 'ta position' } : s && s.lieu ? { ...s.lieu, nom: 'le départ de ta sortie' } : { ...centre(), nom: 'le centre de la carte' };
    const [a, m, j] = v('o-jour').value.split('-').map(Number);
    if (!a) return;
    const so = soleil(new Date(a, m - 1, j, 12), lieu.lat, lieu.lon);
    const [rh, rm] = (v('o-ret').value || '0:0').split(':').map(Number);
    const limite = so.coucher ? new Date(so.coucher.getTime() - ((rh * 60 + rm) + (+v('o-marge').value)) * 60000) : null;
    v('o-dt').textContent = fmtHeure(limite); v('o-cou').textContent = fmtHeure(so.coucher);
    v('o-lieu').textContent = `Calculé pour ${lieu.nom}.`;
  };
  ['o-jour', 'o-ret', 'o-marge'].forEach(i => v(i).addEventListener('input', demiTour));
  el.addEventListener('toggle', e => { if (e.target.contains(v('o-dt'))) demiTour(); }, true);
  demiTour();

  const froid = () => {
    const t = +v('o-t').value, w = +v('o-v').value, r = ressenti(t, w);
    v('o-res').textContent = `${nombre(r)} °C`;
    v('o-res-txt').textContent = r <= -40 ? 'Danger : la peau nue peut geler en moins de 10 minutes.'
      : r <= -28 ? 'Attention : la peau nue peut geler en 10 à 30 minutes. Couvre visage, mains et oreilles.'
        : r <= -10 ? 'Froid mordant : couvre-toi bien, surtout le visage et les mains.' : '';
  };
  ['o-t', 'o-v'].forEach(i => v(i).addEventListener('input', froid)); froid();

  const alti = () => { v('o-tb').textContent = `${nombre(tempAltitude(+v('o-ta').value, +v('o-za').value, +v('o-zb').value), 1)} °C`; };
  ['o-ta', 'o-za', 'o-zb'].forEach(i => v(i).addEventListener('input', alti)); alti();

  const lireCoord = () => {
    const m = v('o-coord').value.replace(/[;\s]+/g, ' ').trim().match(/^(-?\d+(?:[.,]\d+)?)[ ,]+(-?\d+(?:[.,]\d+)?)$/);
    if (!m) return null;
    const lat = parseFloat(m[1].replace(',', '.')), lon = parseFloat(m[2].replace(',', '.'));
    return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
  };
  v('o-coord').addEventListener('input', () => { const c = lireCoord(); v('o-coord-txt').textContent = c ? fmtDMS(c.lat, c.lon) : ''; });
  v('o-coord-go').onclick = () => {
    const c = lireCoord(); if (!c) { toast('Coordonnées non reconnues'); return; }
    location.hash = '#carte';
    setTimeout(() => { carteLeaflet().setView([c.lat, c.lon], 15); definirCible(c.lat, c.lon, 'les coordonnées'); }, 150);
  };
}
