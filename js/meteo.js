// Météo (Open-Meteo, gratuit, sans clé) : prévision gardée pour la consulter sans réseau.
import { lire, ecrire } from './db.js';
import { esc } from './ui.js';
import { nombre, ressenti, fmtHeure } from './geo.js';
import { fetchDelai } from './zones.js';
import { enSuisse } from './pays.js';
import { chargerStation } from './suisse.js';

const CODES = {
  0: 'Ciel clair', 1: 'Plutôt dégagé', 2: 'Éclaircies', 3: 'Couvert', 45: 'Brouillard', 48: 'Brouillard givrant',
  51: 'Bruine faible', 53: 'Bruine', 55: 'Bruine forte', 56: 'Bruine verglaçante', 57: 'Bruine verglaçante',
  61: 'Pluie faible', 63: 'Pluie', 65: 'Forte pluie', 66: 'Pluie verglaçante', 67: 'Pluie verglaçante',
  71: 'Neige faible', 73: 'Neige', 75: 'Forte neige', 77: 'Grains de neige', 80: 'Averses', 81: 'Averses', 82: 'Fortes averses',
  85: 'Averses de neige', 86: 'Fortes averses de neige', 95: 'Orage', 96: 'Orage et grêle', 99: 'Orage et grêle'
};
export const texteCode = c => CODES[c] || '–';

// Deuxième avis : le service météo du pays. En montagne, les modèles se contredisent souvent sur le vent.
const avisDe = (lat, lon) => enSuisse(lat, lon) ? { nom: 'MétéoSuisse', modele: 'meteoswiss_icon_ch2' } : { nom: 'Météo-France', modele: 'meteofrance_seamless' };

export async function chargerMeteo(lat, lon, alt = null, nom = '') {
  const p = new URLSearchParams({
    latitude: lat.toFixed(4), longitude: lon.toFixed(4), timezone: 'auto', forecast_days: '7',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max',
    hourly: 'temperature_2m,apparent_temperature,precipitation,snowfall,weather_code,wind_speed_10m,wind_gusts_10m,freezing_level_height,visibility'
  });
  if (alt != null && !isNaN(alt)) p.set('elevation', String(Math.round(alt)));
  const r = await fetchDelai('https://api.open-meteo.com/v1/forecast?' + p.toString(), 20000);
  if (!r.ok) throw new Error('Météo indisponible');
  const j = await r.json();
  j._date = Date.now(); j._lieu = { lat, lon, alt, nom };
  // les deux suivants sont un plus : s'ils échouent, on garde la prévision quand même
  const avis = avisDe(lat, lon);
  const [a, st] = await Promise.all([
    (async () => {
      const q = new URLSearchParams({ latitude: lat.toFixed(4), longitude: lon.toFixed(4), timezone: 'auto', forecast_days: '5', models: avis.modele, hourly: 'temperature_2m,wind_speed_10m,wind_gusts_10m' });
      if (alt != null && !isNaN(alt)) q.set('elevation', String(Math.round(alt)));
      const x = await fetchDelai('https://api.open-meteo.com/v1/forecast?' + q.toString(), 15000);
      return x.ok ? (await x.json()).hourly : null;
    })().catch(() => null),
    enSuisse(lat, lon) ? chargerStation(lat, lon, alt).catch(() => null) : null
  ]);
  if (a) j._avis = { nom: avis.nom, hourly: a };
  if (st) j._station = st;
  await ecrire('meteo-derniere', j);
  return j;
}

// L'essentiel entre l'heure de départ et l'heure de retour, pour une sortie d'un jour ou deux au plus.
export function resumeSortie(j, debut, fin) {
  if (!j || !j.hourly || !debut || !fin || fin - debut > 40 * 3600e3 || fin <= debut) return null;
  const pendant = h => h.time.map((t, i) => [new Date(t).getTime(), i]).filter(([t]) => t >= debut - 1800e3 && t <= +fin + 1800e3).map(x => x[1]);
  const h = j.hourly, idx = pendant(h).filter(i => h.temperature_2m[i] != null);
  if (!idx.length) return null;
  const T = idx.map(i => h.temperature_2m[i]);
  const r = {
    tmin: Math.min(...T), tmax: Math.max(...T),
    ressenti: Math.min(...idx.map(i => ressenti(h.temperature_2m[i], h.wind_speed_10m[i]))),
    neige: idx.reduce((s, i) => s + (h.snowfall[i] || 0), 0),
    pluie: idx.reduce((s, i) => s + (h.snowfall[i] > 0 ? 0 : h.precipitation[i] || 0), 0),
    rafales: Math.max(...idx.map(i => h.wind_gusts_10m[i] || 0)), autre: null, brouillard: null, regel: false
  };
  const b = idx.find(i => h.visibility && h.visibility[i] != null && h.visibility[i] < 1000 || [45, 48].includes(h.weather_code[i]));
  if (b !== undefined) r.brouillard = new Date(h.time[b]);
  if (j._avis) {
    const v = pendant(j._avis.hourly).map(i => j._avis.hourly.wind_gusts_10m[i]).filter(x => x != null);
    if (v.length) r.autre = { nom: j._avis.nom, rafales: Math.max(...v) };
  }
  // Redoux dans les 36 h avant, puis gel pendant la sortie : la neige fondue a regelé.
  const avant = h.time.map((t, i) => [new Date(t).getTime(), i]).filter(([t]) => t < debut && t >= debut - 36 * 3600e3).map(x => h.temperature_2m[x[1]]).filter(x => x != null);
  r.regel = avant.length > 0 && Math.max(...avant) >= 2 && r.tmax <= 0;
  return r;
}

function renduResume(r, j, debut, fin) {
  const n = v => nombre(v) === '-0' ? '0' : nombre(v).replace('-', '−');
  const fort = Math.max(r.rafales, r.autre ? r.autre.rafales : 0), faible = Math.min(r.rafales, r.autre ? r.autre.rafales : r.rafales);
  const ecart = r.autre && fort - faible >= 12;
  const l = [];
  l.push(['', `<b>${n(r.tmin)}${n(r.tmin) === n(r.tmax) ? '' : ` à ${n(r.tmax)}`} °C</b>, ressenti jusqu’à ${n(r.ressenti)} °C`]);
  l.push([fort >= 62 ? 'stop' : fort >= 50 ? 'gare' : '', `Rafales jusqu’à <b>${n(fort)} km/h</b>${ecart ? ` (${n(faible)} selon l’autre modèle, prévois le pire)` : ''}${fort >= 62 ? ' : face à ça, marcher devient très difficile' : ''}`]);
  if (r.neige >= 0.1) l.push(['', `Neige : ${nombre(r.neige, 1)} cm`]);
  if (r.pluie >= 0.2) l.push(['', `Pluie : ${nombre(r.pluie, 1)} mm`]);
  if (r.brouillard) l.push(['gare', `Brouillard possible vers ${fmtHeure(r.brouillard)}`]);
  if (r.regel) l.push(['gare', 'Ça regèle après un redoux : glace probable, même cachée sous la neige fraîche']);
  const meme = debut.toDateString() === fin.toDateString();
  return `<div class="resume"><h3>Pendant ta sortie</h3>
    <div class="petit">${debut.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })}, de ${fmtHeure(debut)} à ${meme ? '' : `${fin.toLocaleDateString('fr-FR', { weekday: 'long' })} `}${fmtHeure(fin)}${j.elevation ? `, à ${nombre(j.elevation)} m` : ''}</div>
    <ul>${l.map(([c, t]) => `<li class="${c}">${t}</li>`).join('')}</ul></div>`;
}

function renduStation(s) {
  const d = new Date(s.t);
  return `<p class="mesure"><b>Mesuré à ${esc(s.nom)}</b> (${nombre(s.alt)} m), ${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })} à ${fmtHeure(d)} : ${nombre(s.temp, 1)} °C, vent ${nombre(s.vent)} km/h${s.rafales != null ? `, rafales ${nombre(s.rafales)}` : ''}${s.neige != null ? `, <b>${nombre(s.neige)} cm de neige</b>` : ''}. <span class="petit">Station MétéoSuisse</span></p>`;
}

export const derniereMeteo = () => lire('meteo-derniere');

export function renduMeteo(j, debut = null, fin = null) {
  if (!j || !j.daily) return '<p class="vide">Pas encore de prévision.</p>';
  const res = resumeSortie(j, debut, fin);
  const d = j.daily, h = j.hourly;
  const jours = d.time.map((t, i) => {
    const date = new Date(t + 'T12:00');
    return `<div><b>${date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}</b>${esc(texteCode(d.weather_code[i]))}<br>
      ${nombre(d.temperature_2m_min[i])}° / ${nombre(d.temperature_2m_max[i])}°<br>
      ${d.snowfall_sum[i] > 0 ? `neige ${nombre(d.snowfall_sum[i], 1)} cm` : d.precipitation_sum[i] > 0 ? `pluie ${nombre(d.precipitation_sum[i], 1)} mm` : 'sec'}<br>
      vent ${nombre(d.wind_speed_10m_max[i])} km/h<br><span class="petit">rafales ${nombre(d.wind_gusts_10m_max[i])}</span></div>`;
  }).join('');
  const maintenant = Date.now();
  const nb = '\u00a0';
  let lignes = '';
  let n = 0, jourPrec = '';
  for (let i = 0; i < h.time.length && n < 16; i++) {
    const t = new Date(h.time[i]);
    if (t.getTime() < maintenant - 3600e3 || t.getHours() % 3) continue;
    n++;
    const jour = t.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' });
    if (jour !== jourPrec) { lignes += `<tr class="jour"><td colspan="5">${jour}</td></tr>`; jourPrec = jour; }
    const res = ressenti(h.temperature_2m[i], h.wind_speed_10m[i]);
    const precip = h.snowfall[i] > 0 ? `${nombre(h.snowfall[i], 1)}${nb}cm` : h.precipitation[i] > 0 ? `${nombre(h.precipitation[i], 1)}${nb}mm` : '–';
    const iso = h.freezing_level_height && h.freezing_level_height[i] != null ? `${nombre(h.freezing_level_height[i])}${nb}m` : '–';
    lignes += `<tr><td>${t.getHours()}${nb}h</td><td><b>${nombre(h.temperature_2m[i])}°</b> <span class="petit">${nombre(res)}°</span></td>
      <td>${nombre(h.wind_speed_10m[i])} <span class="petit">/${nb}${nombre(h.wind_gusts_10m[i])}</span></td><td>${precip}</td><td>${iso}</td></tr>`;
  }
  const quand = new Date(j._date);
  return `${res ? renduResume(res, j, debut, fin) : ''}${j._station ? renduStation(j._station) : ''}<div class="meteo-jours">${jours}</div>
    <h3 style="margin-top:14px">Heure par heure</h3>
    <div class="defile"><table class="horaire">
      <thead><tr><th>Heure</th><th>Temp. <span>ressenti</span></th><th>Vent <span>rafales</span></th><th>Précip.</th><th>Iso 0°</th></tr></thead>
      <tbody>${lignes}</tbody></table></div>
    <p class="petit">Prévision du ${quand.toLocaleDateString('fr-FR')} à ${quand.getHours()} h ${String(quand.getMinutes()).padStart(2, '0')}${j.elevation ? `, calculée pour ${nombre(j.elevation)} m d’altitude${j._lieu && j._lieu.nom ? ` (${esc(j._lieu.nom)})` : ''}` : ''}. Données : Open-Meteo.com. En montagne, la météo change vite : regarde-la la veille et le matin.</p>`;
}
