// Météo (Open-Meteo, gratuit, sans clé) : prévision gardée pour la consulter sans réseau.
import { lire, ecrire } from './db.js';
import { esc } from './ui.js';
import { nombre, ressenti } from './geo.js';
import { fetchDelai } from './zones.js';

const CODES = {
  0: 'Ciel clair', 1: 'Plutôt dégagé', 2: 'Éclaircies', 3: 'Couvert', 45: 'Brouillard', 48: 'Brouillard givrant',
  51: 'Bruine faible', 53: 'Bruine', 55: 'Bruine forte', 56: 'Bruine verglaçante', 57: 'Bruine verglaçante',
  61: 'Pluie faible', 63: 'Pluie', 65: 'Forte pluie', 66: 'Pluie verglaçante', 67: 'Pluie verglaçante',
  71: 'Neige faible', 73: 'Neige', 75: 'Forte neige', 77: 'Grains de neige', 80: 'Averses', 81: 'Averses', 82: 'Fortes averses',
  85: 'Averses de neige', 86: 'Fortes averses de neige', 95: 'Orage', 96: 'Orage et grêle', 99: 'Orage et grêle'
};
export const texteCode = c => CODES[c] || '–';

export async function chargerMeteo(lat, lon, alt = null) {
  const p = new URLSearchParams({
    latitude: lat.toFixed(4), longitude: lon.toFixed(4), timezone: 'auto', forecast_days: '7',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max',
    hourly: 'temperature_2m,apparent_temperature,precipitation,snowfall,weather_code,wind_speed_10m,wind_gusts_10m,freezing_level_height'
  });
  if (alt != null && !isNaN(alt)) p.set('elevation', String(Math.round(alt)));
  const r = await fetchDelai('https://api.open-meteo.com/v1/forecast?' + p.toString(), 20000);
  if (!r.ok) throw new Error('Météo indisponible');
  const j = await r.json();
  j._date = Date.now(); j._lieu = { lat, lon, alt };
  await ecrire('meteo-derniere', j);
  return j;
}

export const derniereMeteo = () => lire('meteo-derniere');

export function renduMeteo(j) {
  if (!j || !j.daily) return '<p class="vide">Pas encore de prévision.</p>';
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
  return `<div class="meteo-jours">${jours}</div>
    <h3 style="margin-top:14px">Heure par heure</h3>
    <div class="defile"><table class="horaire">
      <thead><tr><th>Heure</th><th>Temp. <span>ressenti</span></th><th>Vent <span>rafales</span></th><th>Précip.</th><th>Iso 0°</th></tr></thead>
      <tbody>${lignes}</tbody></table></div>
    <p class="petit">Prévision du ${quand.toLocaleDateString('fr-FR')} à ${quand.getHours()} h ${String(quand.getMinutes()).padStart(2, '0')}${j.elevation ? `, calculée pour ${nombre(j.elevation)} m d’altitude` : ''}. Données : Open-Meteo.com. En montagne, la météo change vite : regarde-la la veille et le matin.</p>`;
}
