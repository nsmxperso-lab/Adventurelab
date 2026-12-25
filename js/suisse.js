// Infos officielles suisses, gardées pour les relire sans réseau :
// - bulletin d'avalanches du SLF (WSL Institut pour l'étude de la neige et des avalanches, CC BY 4.0) ;
// - mesures en direct des stations de MétéoSuisse (données ouvertes).
import { lire, ecrire } from './db.js';
import { distance } from './geo.js';
import { fetchDelai } from './zones.js';
import { STATIONS } from '../data/stations.js';

/* ---------- Bulletin d'avalanches ---------- */
const DEGRES = { low: [1, 'faible'], moderate: [2, 'limité'], considerable: [3, 'marqué'], high: [4, 'fort'], very_high: [5, 'très fort'] };
const PROBLEMES = {
  new_snow: 'Neige fraîche', wind_slab: 'Neige soufflée', persistent_weak_layers: 'Neige ancienne', wet_snow: 'Neige mouillée',
  gliding_snow: 'Avalanches de glissement', cornices: 'Corniches', no_distinct_avalanche_problem: 'Pas de problème particulier', favourable_situation: 'Situation favorable'
};
const NUANCES = { plus: '+', minus: '−', neutral: '' };
const ORIENT = { N: 'N', NE: 'NE', E: 'E', SE: 'SE', S: 'S', SW: 'SO', W: 'O', NW: 'NO' };

export function dansPolygone(lat, lon, anneaux) {
  let dedans = false;
  for (const a of anneaux) {
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      const [xi, yi] = a[i], [xj, yj] = a[j];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) dedans = !dedans;
    }
  }
  return dedans;
}

const texte = h => String(h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const metres = v => /^\d+$/.test(v) ? `${Number(v).toLocaleString('fr-FR')} m` : v === 'treeline' ? 'la limite de la forêt' : v;

// Garde l'essentiel des secteurs traversés par la trace (points = [[lat, lon, …]…]).
export function lireBulletin(geojson, points) {
  const pas = Math.max(1, Math.floor(points.length / 80));
  const test = points.filter((p, i) => i % pas === 0 || i === points.length - 1);
  const secteurs = [];
  for (const f of geojson.features || []) {
    const g = f.geometry; if (!g) continue;
    const polys = g.type === 'MultiPolygon' ? g.coordinates : g.type === 'Polygon' ? [g.coordinates] : [];
    if (!test.some(p => polys.some(a => dansPolygone(p[0], p[1], a)))) continue;
    const b = f.properties || {};
    const notes = (b.dangerRatings || []).map(r => ({ d: DEGRES[r.mainValue], n: NUANCES[r.customData?.CH?.subdivision] || '' })).filter(r => r.d).sort((x, y) => y.d[0] - x.d[0]);
    const s = {
      id: (b.regions || []).map(r => r.regionID).join(), nom: (b.regions || []).slice(0, 3).map(r => r.name).join(', ') || 'Secteur',
      degre: notes[0] ? notes[0].d[0] : 0, mot: notes[0] ? notes[0].d[1] : 'non évalué', nuance: notes[0] ? notes[0].n : '',
      debut: b.validTime?.startTime || null, fin: b.validTime?.endTime || null, prochain: b.nextUpdate || null,
      problemes: (b.avalancheProblems || []).map(p => {
        const e = p.elevation || {}, o = p.aspects || [];
        const ou = [e.lowerBound && e.upperBound ? `de ${metres(e.lowerBound)} à ${metres(e.upperBound)}` : e.lowerBound ? `au-dessus de ${metres(e.lowerBound)}` : e.upperBound ? `en dessous de ${metres(e.upperBound)}` : '',
          o.length && o.length < 8 ? `versants ${o.map(x => ORIENT[x] || x).join(', ')}` : ''].filter(Boolean).join(', ');
        return { nom: PROBLEMES[p.problemType] || 'Autre', ou, texte: texte(p.comment) };
      })
    };
    if (!secteurs.some(x => x.id === s.id)) secteurs.push(s);
  }
  return secteurs.sort((a, b) => b.degre - a.degre);
}

export async function chargerSLF(cle, points) {
  const r = await fetchDelai('https://aws.slf.ch/api/bulletin/caaml/fr/geojson', 30000);
  if (!r.ok) throw new Error('Bulletin indisponible');
  const j = await r.json();
  const b = { date: Date.now(), vide: !(j.features || []).length, secteurs: lireBulletin(j, points) };
  await ecrire('slf:' + cle, b);
  return b;
}
export const dernierSLF = cle => lire('slf:' + cle);

/* ---------- Mesures en direct ---------- */
// Station la plus proche du point haut, à condition qu'elle soit à une altitude comparable.
export function stationProche(lat, lon, alt) {
  let best = null;
  for (const [code, nom, z, la, lo] of STATIONS) {
    const d = distance([lat, lon], [la, lo]);
    if (d > 15000 || (alt != null && Math.abs(z - alt) > 400)) continue;
    if (!best || d < best.d) best = { code, nom, alt: z, d };
  }
  return best;
}

export function lireMesures(csv) {
  const l = csv.trim().split(/\r?\n/), tete = l[0].split(';');
  const col = n => tete.indexOf(n);
  const nb = (c, n) => { const v = c[col(n)]; return v === undefined || v === '' || v === '-' ? null : Number(v); };
  for (let i = l.length - 1; i > 0; i--) {
    const c = l[i].split(';'), m = (c[1] || '').match(/^(\d\d)\.(\d\d)\.(\d{4}) (\d\d):(\d\d)$/);
    if (!m || nb(c, 'tre200s0') === null) continue;
    return { t: Date.UTC(+m[3], m[2] - 1, +m[1], +m[4], +m[5]), temp: nb(c, 'tre200s0'), vent: nb(c, 'fu3010z0'), rafales: nb(c, 'fu3010z1'), neige: nb(c, 'htoauts0') };
  }
  return null;
}

export async function chargerStation(lat, lon, alt) {
  const st = stationProche(lat, lon, alt);
  if (!st) return null;
  const r = await fetchDelai(`https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/${st.code}/ogd-smn_${st.code}_t_now.csv`, 12000);
  if (!r.ok) return null;
  const m = lireMesures(await r.text());
  return m ? { ...st, ...m } : null;
}
