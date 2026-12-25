// Calculs : distances, coordonnées, tuiles, soleil, temps de marche, froid.
const R = 6371008.8;
export const rad = d => d * Math.PI / 180;
const deg = r => r * 180 / Math.PI;

export function distance(a, b) { // a, b = [lat, lon] en degrés -> mètres
  const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function cap(a, b) { // angle vers b depuis a, en degrés depuis le nord
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
  const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
export const cardinal = d => POINTS[Math.round(((d % 360) + 360) % 360 / 22.5) % 16];

const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
export const nombre = (v, dec = 0) => (dec ? nf1 : nf0).format(v);

export function fmtDist(m) {
  if (m == null || isNaN(m)) return '–';
  return m < 1000 ? `${nf0.format(Math.round(m / 10) * 10)} m` : `${nf1.format(m / 1000)} km`;
}

export const fmtDec = (lat, lon) => `${lat.toFixed(5)}, ${lon.toFixed(5)}`;

export function fmtDMS(lat, lon) {
  const f = (v, p, n) => {
    const s = v < 0 ? n : p; v = Math.abs(v);
    let d = Math.floor(v), mn = Math.floor((v - d) * 60), sc = Math.round(((v - d) * 60 - mn) * 600) / 10;
    if (sc >= 60) { sc = 0; mn += 1; } if (mn >= 60) { mn = 0; d += 1; }
    return `${d}°${String(mn).padStart(2, '0')}′${sc.toFixed(1).padStart(4, '0')}″ ${s}`;
  };
  return `${f(lat, 'N', 'S')}  ${f(lon, 'E', 'O')}`;
}

// Coordonnées suisses (LV95), celles des cartes et des secours suisses. Formule approchée de swisstopo, précise au mètre.
export function lv95(lat, lon) {
  const p = (lat * 3600 - 169028.66) / 10000, l = (lon * 3600 - 26782.5) / 10000;
  return {
    e: Math.round(2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3),
    n: Math.round(1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3)
  };
}

// Tuiles (Web Mercator)
export const lon2x = (lon, z) => (lon + 180) / 360 * 2 ** z;
export const lat2y = (lat, z) => { const r = rad(lat); return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z; };

// Soleil (algorithme NOAA, précision ~1 min). date = jour local.
export function soleil(date, lat, lon) {
  const j0 = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const N = Math.round((j0 - Date.UTC(date.getFullYear(), 0, 1)) / 864e5) + 1;
  const g = 2 * Math.PI / 365 * (N - 1);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const angle = zen => {
    const c = Math.cos(rad(zen)) / (Math.cos(rad(lat)) * Math.cos(decl)) - Math.tan(rad(lat)) * Math.tan(decl);
    return c > 1 || c < -1 ? null : deg(Math.acos(c));
  };
  const t = (ha, s) => ha === null ? null : new Date(j0 + (720 - 4 * (lon + s * ha) - eqt) * 60000);
  const h0 = angle(90.833), h6 = angle(96);
  return { aube: t(h6, 1), lever: t(h0, 1), midi: new Date(j0 + (720 - 4 * lon - eqt) * 60000), coucher: t(h0, -1), nuit: t(h6, -1) };
}

export const fmtHeure = d => d ? `${d.getHours()}\u00a0h\u00a0${String(d.getMinutes()).padStart(2, '0')}` : '–';
export const fmtJour = d => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

// Temps de marche (méthode suisse : max(horizontal, vertical) + moitié du plus petit)
export const MODES = {
  pied: { nom: 'À pied, sac léger', h: 4, m: 300, d: 500 },
  sac: { nom: 'À pied, gros sac', h: 3.5, m: 250, d: 450 },
  raquettes: { nom: 'En raquettes', h: 3, m: 220, d: 400 }
};
export function tempsMarche(metres, dPlus, dMoins, mode = 'pied') {
  const v = MODES[mode] || MODES.pied;
  const th = metres / 1000 / v.h, tv = dPlus / v.m + dMoins / v.d;
  return 60 * (Math.max(th, tv) + Math.min(th, tv) / 2);
}
export function fmtDuree(min) {
  const t = Math.round(min), h = Math.floor(t / 60), m = t % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}

// Froid ressenti (formule JAG/TI, valable si T <= 10 °C et vent >= 4,8 km/h)
export function ressenti(t, v) {
  if (v < 4.8 || t > 10) return t;
  return 13.12 + 0.6215 * t - 11.37 * v ** 0.16 + 0.3965 * t * v ** 0.16;
}

// Température à une autre altitude (atmosphère standard : -0,65 °C / 100 m)
export const tempAltitude = (t, z1, z2) => t - 0.0065 * (z2 - z1);

// Correction du bug iOS (appli sur l'écran d'accueil, barre d'état translucide) :
// la zone d'affichage s'arrête trop haut, d'une hauteur égale à la barre d'état.
// Renvoie de combien descendre les éléments collés en bas (0 si tout va bien).
export function correctionBas({ standalone, hauteurEcran, hauteurFenetre, margeHaut, mode = 'auto' }) {
  if (mode === 'non' || !standalone || !(margeHaut > 0)) return 0;
  if (mode === 'forcer') return margeHaut;
  const d = hauteurEcran - hauteurFenetre;
  return d > 2 && d <= margeHaut + 2 ? Math.min(d, margeHaut) : 0;
}

// BERA (bulletin avalanche de Météo-France) : il existe pour les Alpes, les Pyrénées et la Corse,
// de début novembre à début juin. Renvoie la région de la page Météo-France, ou null.
export function regionBERA(lat, lon) {
  if (lat == null || lon == null) return null;
  if (lat > 42.3 && lon > -1.9 && lon < 2.8) { // Pyrénées : du Pays basque au Vallespir, sans les plaines
    const limite = lon < 0.5 ? 43.15 : lon < 1.8 ? 42.95 : 42.85;
    if (lat < limite) return 'pyrenees';
  }
  if (lat > 41.3 && lat < 43.1 && lon > 8.5 && lon < 9.7) return 'corse';
  if (lat > 43.95 && lat < 46.5 && lon > 5.15 && lon < 7.8) {
    if (lat > 45.9 && lon < 6.25) return null; // Jura, Bugey, Salève : pas de bulletin
    return lat >= 44.95 || (lat >= 44.75 && lon < 5.9) ? 'alpes-du-nord' : 'alpes-du-sud';
  }
  return null;
}
export function saisonBERA(d) {
  if (!d) return false;
  const m = d.getMonth() + 1;
  return m >= 11 || m <= 5 || (m === 6 && d.getDate() <= 15);
}
export const lienBERA = region => `https://meteofrance.com/meteo-montagne/${region}/risques-avalanche`;

// Où en est la journée : temps avant le coucher du soleil, et avant l'heure de demi-tour.
// so / soDemain = soleil() du jour et du lendemain ; demiTour = Date ou null.
export function etatJour(maintenant, so, soDemain, demiTour) {
  const t = maintenant.getTime();
  const dans = d => fmtDuree(Math.max(1, (d.getTime() - t) / 60000));
  let jour = null;
  if (so && so.coucher) {
    if (so.lever && t < so.lever.getTime()) jour = { titre: `Lever ${fmtHeure(so.lever)}`, detail: dans(so.lever), niveau: 'nuit' };
    else if (t < so.coucher.getTime()) jour = { titre: `Coucher ${fmtHeure(so.coucher)}`, detail: dans(so.coucher), niveau: so.coucher.getTime() - t < 3600e3 ? 'bientot' : 'ok' };
    else if (so.nuit && t < so.nuit.getTime()) jour = { titre: `Nuit noire ${fmtHeure(so.nuit)}`, detail: dans(so.nuit), niveau: 'bientot' };
    else jour = { titre: 'Nuit', detail: soDemain && soDemain.lever ? `lever ${fmtHeure(soDemain.lever)}` : '', niveau: 'nuit' };
  }
  let dt = null;
  if (demiTour && !isNaN(demiTour) && demiTour.toDateString() === maintenant.toDateString()) {
    const reste = demiTour.getTime() - t;
    dt = reste > 0
      ? { titre: `Demi-tour ${fmtHeure(demiTour)}`, detail: dans(demiTour), niveau: reste <= 30 * 60000 ? 'bientot' : 'ok' }
      : { titre: `Demi-tour ${fmtHeure(demiTour)}`, detail: `dépassé de ${fmtDuree(Math.max(1, -reste / 60000))}`, niveau: 'depasse' };
  }
  return { jour, demiTour: dt };
}
