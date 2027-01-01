// Le vrai relief autour d'un point : RGE ALTI de l'IGN en France, Terrain Tiles ailleurs et pour boucher les trous.
// Sert à la vue en 3D et aux courbes de niveau dessinées derrière un sommet sans photo.
import { lon2x, lat2y } from './geo.js';
import { fetchDelai } from './zones.js';

const M = 20037508.342789244;
const versMercator = (lat, lon) => [lon / 180 * M, Math.log(Math.tan((90 + lat) * Math.PI / 360)) / Math.PI * M];

// Grille carrée de n × n altitudes, de « demi » mètres de chaque côté du centre. La première ligne est au nord.
export async function terrain(lat, lon, demi, n) {
  const k = Math.cos(lat * Math.PI / 180), [mx, my] = versMercator(lat, lon), d = demi / k;
  const t = { lat, lon, demi, n, h: null, ign: false };
  let h = null;
  try { h = await altitudesIGN(mx - d, my - d, mx + d, my + d, n); } catch (e) { /* hors de France, ou service en panne */ }
  const trous = h ? h.reduce((a, v) => a + (v < -500), 0) : n * n;
  t.ign = trous < n * n;
  if (trous) {
    const g = await altitudesMonde(mx, my, d, n, 2 * demi / n);
    if (!h) h = g; else raccorder(h, g, n);
  }
  t.h = h;
  return bornes(t);
}

function bornes(t) {
  let min = Infinity, max = -Infinity;
  for (const v of t.h) { if (v < min) min = v; if (v > max) max = v; }
  t.min = min; t.max = max;
  return t;
}

async function altitudesIGN(x0, y0, x1, y1, n) {
  const url = `https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=&FORMAT=image/x-bil;bits=32&CRS=EPSG:3857&BBOX=${[x0, y0, x1, y1].map(v => v.toFixed(1)).join()}&WIDTH=${n}&HEIGHT=${n}`;
  const r = await fetchDelai(url, 20000);
  if (!r.ok || !/bil/.test(r.headers.get('content-type') || '')) throw new Error('relief IGN indisponible');
  const h = new Float32Array(await r.arrayBuffer());
  if (h.length !== n * n) throw new Error('relief IGN incomplet');
  return h;
}

// Les deux sources n'ont pas tout à fait les mêmes altitudes : on fond l'une dans l'autre près de la frontière, sinon on voit une marche.
function raccorder(h, g, n) {
  const LARGE = 14, loin = new Int16Array(n * n).fill(LARGE);
  let bord = [];
  for (let i = 0; i < n * n; i++) if (h[i] < -500) { loin[i] = 0; bord.push(i); }
  for (let d = 1; d < LARGE && bord.length; d++) {
    const suite = [];
    for (const i of bord) {
      const x = i % n;
      for (const j of [x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (j >= 0 && j < n * n && loin[j] > d) { loin[j] = d; suite.push(j); }
    }
    bord = suite;
  }
  for (let i = 0; i < n * n; i++) { const a = loin[i] / LARGE; h[i] = loin[i] ? h[i] * a + g[i] * (1 - a) : g[i]; }
}

// Terrain Tiles (AWS) : une image par tuile, l'altitude est codée dans la couleur.
async function altitudesMonde(mx, my, d, n, pas) {
  const lon = mx / M * 180, lat = Math.atan(Math.exp(my / M * Math.PI)) * 360 / Math.PI - 90;
  const z = Math.max(7, Math.min(13, Math.round(Math.log2(156543.03 * Math.cos(lat * Math.PI / 180) / pas))));
  const m = 2 ** z * 256, cx = lon2x(lon, z) * 256, cy = lat2y(lat, z) * 256, r = d / (2 * M) * m;
  const X0 = Math.floor((cx - r) / 256), X1 = Math.floor((cx + r + 1) / 256), Y0 = Math.floor((cy - r) / 256), Y1 = Math.floor((cy + r + 1) / 256);
  const L = (X1 - X0 + 1) * 256, H = (Y1 - Y0 + 1) * 256;
  const toile = document.createElement('canvas'); toile.width = L; toile.height = H;
  const ctx = toile.getContext('2d', { willReadFrequently: true });
  const T = 2 ** z, charges = [];
  for (let x = X0; x <= X1; x++) for (let y = Y0; y <= Y1; y++) {
    if (y < 0 || y >= T) continue;
    charges.push((async () => {
      const rep = await fetchDelai(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${(x % T + T) % T}/${y}.png`, 20000);
      if (!rep.ok) throw new Error('relief indisponible');
      const url = URL.createObjectURL(await rep.blob());
      try {
        const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
        ctx.drawImage(img, (x - X0) * 256, (y - Y0) * 256);
      } finally { URL.revokeObjectURL(url); }
    })());
  }
  await Promise.all(charges);
  const px = ctx.getImageData(0, 0, L, H).data;
  const lire = (x, y) => { const i = 4 * (Math.min(H - 1, Math.max(0, y)) * L + Math.min(L - 1, Math.max(0, x))); return px[i] * 256 + px[i + 1] + px[i + 2] / 256 - 32768; };
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = cx - r + (i + 0.5) / n * 2 * r - X0 * 256 - 0.5, y = cy - r + (j + 0.5) / n * 2 * r - Y0 * 256 - 0.5;
    const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b;
    h[j * n + i] = (lire(a, b) * (1 - u) + lire(a + 1, b) * u) * (1 - v) + (lire(a, b + 1) * (1 - u) + lire(a + 1, b + 1) * u) * v;
  }
  return h;
}

// Position d'un point dans la grille, en cases (peut sortir de la grille).
export function caseDe(t, lat, lon) {
  const k = Math.cos(t.lat * Math.PI / 180), [x0, y0] = versMercator(t.lat, t.lon), [x, y] = versMercator(lat, lon);
  return [(0.5 + (x - x0) * k / (2 * t.demi)) * t.n - 0.5, (0.5 - (y - y0) * k / (2 * t.demi)) * t.n - 0.5];
}

// Altitude entre les cases.
export function hauteur(t, i, j) {
  const n = t.n, h = t.h;
  i = Math.min(n - 1.001, Math.max(0, i)); j = Math.min(n - 1.001, Math.max(0, j));
  const a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b, p = b * n + a;
  return (h[p] * (1 - u) + h[p + 1] * u) * (1 - v) + (h[p + n] * (1 - u) + h[p + n + 1] * u) * v;
}

// Pour garder le relief dans le téléphone : un quart de mètre de précision, deux octets par point.
export const compacter = t => ({ lat: t.lat, lon: t.lon, demi: t.demi, n: t.n, ign: t.ign, q: Uint16Array.from(t.h, v => Math.round((v + 500) * 4)) });
export const deplier = c => bornes({ lat: c.lat, lon: c.lon, demi: c.demi, n: c.n, ign: c.ign, h: Float32Array.from(c.q, v => v / 4 - 500) });

// Courbes de niveau (marching squares) : liste de segments [x1, y1, x2, y2], en cases.
export function courbes(t, niveau) {
  const { n, h } = t, s = [];
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i + 1], d = h[(j + 1) * n + i];
    const cas = (a > niveau ? 1 : 0) | (b > niveau ? 2 : 0) | (c > niveau ? 4 : 0) | (d > niveau ? 8 : 0);
    if (!cas || cas === 15) continue;
    const e = () => [i + (niveau - a) / (b - a), j], f = () => [i + 1, j + (niveau - b) / (c - b)], g = () => [i + (niveau - d) / (c - d), j + 1], w = () => [i, j + (niveau - a) / (d - a)];
    const paires = { 1: [[w, e]], 2: [[e, f]], 3: [[w, f]], 4: [[f, g]], 5: [[w, e], [f, g]], 6: [[e, g]], 7: [[w, g]], 8: [[g, w]], 9: [[g, e]], 10: [[e, f], [g, w]], 11: [[g, f]], 12: [[f, w]], 13: [[f, e]], 14: [[e, w]] }[cas];
    for (const [p, q] of paires) s.push([...p(), ...q()]);
  }
  return s;
}

// Fond d'une carte de sommet sans photo : les vraies courbes de niveau du coin, le sommet au milieu, un peu haut.
export function dessinerCourbes(t, largeur, haut) {
  const c = document.createElement('canvas'); c.width = largeur; c.height = haut;
  const x = c.getContext('2d'), e = Math.max(largeur, haut) / t.n * 1.02;
  const g = x.createLinearGradient(0, 0, 0, haut); g.addColorStop(0, '#12263a'); g.addColorStop(1, '#0a141c');
  x.fillStyle = g; x.fillRect(0, 0, largeur, haut);
  x.translate(largeur / 2, haut * 0.42); x.scale(e, e); x.translate(-t.n / 2, -t.n / 2);
  const ecart = Math.max(20, Math.ceil((t.max - t.min) / 22 / 10) * 10);
  for (let z = Math.ceil(t.min / ecart) * ecart, k = 0; z < t.max; z += ecart, k++) {
    const fort = Math.round(z / ecart) % 5 === 0;
    x.strokeStyle = `rgba(150,196,245,${(0.16 + 0.44 * (z - t.min) / (t.max - t.min)).toFixed(3)})`;
    x.lineWidth = (fort ? 2.1 : 1.05) / e; x.lineCap = 'round';
    x.beginPath();
    for (const [a, b, p, q] of courbes(t, z)) { x.moveTo(a, b); x.lineTo(p, q); }
    x.stroke();
  }
  return c.toDataURL('image/jpeg', 0.85);
}
