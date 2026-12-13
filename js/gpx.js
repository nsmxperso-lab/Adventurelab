// Lecture / écriture GPX, statistiques et profil altimétrique.
import { distance, fmtDist, nombre } from './geo.js';
import { esc } from './ui.js';

export function lireGPX(texte) {
  const doc = new DOMParser().parseFromString(texte, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Fichier GPX illisible');
  const pt = el => {
    const lat = parseFloat(el.getAttribute('lat')), lon = parseFloat(el.getAttribute('lon'));
    if (isNaN(lat) || isNaN(lon)) return null;
    const e = el.getElementsByTagName('ele')[0];
    const ele = e ? parseFloat(e.textContent) : NaN;
    return [lat, lon, isNaN(ele) ? null : ele];
  };
  const nomDe = el => {
    for (const c of el.children) if (c.localName === 'name') return c.textContent.trim();
    return '';
  };
  const traces = [];
  for (const trk of doc.getElementsByTagName('trk')) {
    const points = [...trk.getElementsByTagName('trkpt')].map(pt).filter(Boolean);
    if (points.length > 1) traces.push({ nom: nomDe(trk), points });
  }
  for (const rte of doc.getElementsByTagName('rte')) {
    const points = [...rte.getElementsByTagName('rtept')].map(pt).filter(Boolean);
    if (points.length > 1) traces.push({ nom: nomDe(rte), points });
  }
  const points = [...doc.getElementsByTagName('wpt')].map(w => {
    const p = pt(w); if (!p) return null;
    let desc = '';
    for (const c of w.children) if (c.localName === 'desc') desc = c.textContent.trim();
    return { lat: p[0], lon: p[1], ele: p[2], nom: nomDe(w) || 'Point', desc };
  }).filter(Boolean);
  return { traces, points };
}

export function stats(points) {
  let dist = 0, dPlus = 0, dMoins = 0, min = Infinity, max = -Infinity;
  const cumul = [0];
  for (let i = 1; i < points.length; i++) {
    dist += distance(points[i - 1], points[i]);
    cumul.push(dist);
  }
  const eles = lisser(points.map(p => p[2]));
  let avec = 0;
  for (let i = 0; i < eles.length; i++) {
    const e = eles[i]; if (e == null) continue;
    avec++; min = Math.min(min, points[i][2]); max = Math.max(max, points[i][2]);
    if (i > 0 && eles[i - 1] != null) { const d = e - eles[i - 1]; if (d > 0) dPlus += d; else dMoins -= d; }
  }
  return { dist, dPlus, dMoins, min: avec ? min : null, max: avec ? max : null, cumul, aAlt: avec > points.length / 2 };
}

function lisser(v, f = 2) { // moyenne glissante : évite de gonfler le dénivelé avec le bruit
  return v.map((x, i) => {
    if (x == null) return null;
    let s = 0, n = 0;
    for (let j = Math.max(0, i - f); j <= Math.min(v.length - 1, i + f); j++) if (v[j] != null) { s += v[j]; n++; }
    return s / n;
  });
}

// Point de la trace le plus proche d'une position : index, distance à la trace, distance parcourue.
export function plusProche(points, cumul, pos) {
  let best = { i: 0, d: Infinity };
  for (let i = 0; i < points.length; i++) {
    const d = distance(points[i], pos);
    if (d < best.d) best = { i, d };
  }
  return { ...best, fait: cumul[best.i], reste: cumul[cumul.length - 1] - cumul[best.i] };
}

export function denivRestant(points, i) {
  let p = 0; const e = lisser(points.map(x => x[2]));
  for (let k = i + 1; k < e.length; k++) if (e[k] != null && e[k - 1] != null && e[k] > e[k - 1]) p += e[k] - e[k - 1];
  return p;
}

export function versGPX(traces, points = [], titre = 'Aventure') {
  const x = s => esc(s);
  let out = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Aventure" xmlns="http://www.topografix.com/GPX/1/1">\n  <metadata><name>${x(titre)}</name></metadata>\n`;
  for (const p of points) out += `  <wpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${p.ele != null ? `<ele>${Math.round(p.ele)}</ele>` : ''}<name>${x(p.nom)}</name>${p.desc ? `<desc>${x(p.desc)}</desc>` : ''}</wpt>\n`;
  for (const t of traces) {
    out += `  <trk><name>${x(t.nom)}</name><trkseg>\n`;
    for (const p of t.points) out += `    <trkpt lat="${p[0].toFixed(6)}" lon="${p[1].toFixed(6)}">${p[2] != null ? `<ele>${Math.round(p[2])}</ele>` : ''}${p[3] ? `<time>${new Date(p[3]).toISOString()}</time>` : ''}</trkpt>\n`;
    out += `  </trkseg></trk>\n`;
  }
  return out + '</gpx>\n';
}

// Profil altimétrique en SVG (chaîne). ici = index du point où l'on se trouve (facultatif).
export function profilSVG(points, st, ici = null) {
  if (!st.aAlt) return '<p class="petit">Pas d’altitudes dans cette trace : pas de profil.</p>';
  const W = 400, H = 130, g = 40, b = 16, h = 6;
  const zmin = Math.floor(st.min / 50) * 50, zmax = Math.max(zmin + 100, Math.ceil(st.max / 50) * 50);
  const X = d => g + d / st.dist * (W - g - 6);
  const Y = z => h + (1 - (z - zmin) / (zmax - zmin)) * (H - b - h);
  let ligne = '';
  points.forEach((p, i) => { if (p[2] != null) ligne += `${ligne ? 'L' : 'M'}${X(st.cumul[i]).toFixed(1)},${Y(p[2]).toFixed(1)}`; });
  const aire = `${ligne}L${X(st.dist).toFixed(1)},${H - b}L${g},${H - b}Z`;
  let grille = '';
  for (const z of [zmin, (zmin + zmax) / 2, zmax]) {
    grille += `<line class="grille" x1="${g}" x2="${W - 6}" y1="${Y(z)}" y2="${Y(z)}"/><text x="${g - 4}" y="${Y(z) + 3}" text-anchor="end">${nombre(z)}</text>`;
  }
  grille += `<text x="${g}" y="${H - 4}">0</text><text x="${W - 6}" y="${H - 4}" text-anchor="end">${fmtDist(st.dist)}</text>`;
  let moi = '';
  if (ici != null && points[ici] && points[ici][2] != null) moi = `<circle class="moi" r="6" cx="${X(st.cumul[ici])}" cy="${Y(points[ici][2])}"/>`;
  return `<svg class="profil" viewBox="0 0 ${W} ${H}" role="img" aria-label="Profil altimétrique">${grille}<path class="aire" d="${aire}"/><path class="ligne" d="${ligne}" vector-effect="non-scaling-stroke"/>${moi}</svg>`;
}
