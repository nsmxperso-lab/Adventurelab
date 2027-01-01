// La montagne en 3D : une maquette du vrai relief, avec la trace qui se dessine jusqu'au sommet. WebGL direct, sans bibliothèque.
// Noir et blanc pour la montagne, une seule couleur pour la trace.
import { terrain, caseDe, hauteur, compacter, deplier } from './terrain.js';
import { lire, ecrire } from './db.js';
import { distance, nombre, fmtDist, lon2x, lat2y } from './geo.js';
import { urlTuile } from './zones.js';
import { aUneCarte } from './pays.js';
import { esc, toast } from './ui.js';
import { icone } from './icones.js';

const N = 440, EXAG = 1.35; // points par côté ; relief un peu accentué, sinon il paraît plat sur un téléphone

/* ---------- Petites matrices (rangées par colonnes, comme WebGL les veut) ---------- */
const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; return r; };
const perspective = (angle, ratio, pres, loin) => { const f = 1 / Math.tan(angle / 2), d = 1 / (pres - loin); return new Float32Array([f / ratio, 0, 0, 0, 0, f, 0, 0, 0, 0, (loin + pres) * d, -1, 0, 0, 2 * loin * pres * d, 0]); };
function regarder(oeil, cible) {
  const n = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = n(oeil.map((v, i) => v - cible[i])), x = n(croix([0, 1, 0], z)), y = croix(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -sc(x, oeil), -sc(y, oeil), -sc(z, oeil), 1]);
}

/* ---------- Quel morceau de montagne ? ---------- */
// Un disque autour de la trace et du sommet, avec de la marge : les bords se fondent dans la nuit.
function emprise(s, traces) {
  const pts = [[s.lat, s.lon], ...traces.flat()];
  if (pts.length < 2) return { lat: s.lat, lon: s.lon, demi: 3600 };
  let S = 90, n = -90, w = 180, e = -180;
  for (const p of pts) { S = Math.min(S, p[0]); n = Math.max(n, p[0]); w = Math.min(w, p[1]); e = Math.max(e, p[1]); }
  let lat = (S + n) / 2, lon = (w + e) / 2;
  const voulu = Math.max(...pts.map(p => distance([lat, lon], p))) / 0.74, demi = Math.min(10500, Math.max(2600, voulu));
  if (voulu > demi) { const u = demi / voulu * 0.7; lat = s.lat + (lat - s.lat) * u; lon = s.lon + (lon - s.lon) * u; } // très longue trace : on garde le côté du sommet
  return { lat, lon, demi };
}

async function chargerTerrain(s, traces) {
  const e = emprise(s, traces), cle = s.garder && await lire(s.garder);
  if (cle && cle.n === N && Math.abs(cle.lat - e.lat) < 1e-4 && Math.abs(cle.lon - e.lon) < 1e-4 && Math.abs(cle.demi - e.demi) < 30) return adoucir(deplier(cle));
  const t = await terrain(e.lat, e.lon, e.demi, N);
  if (s.garder) ecrire(s.garder, compacter(t)).catch(() => {});
  return adoucir(t);
}
// Les altitudes viennent par endroits de courbes de niveau : sans lissage, les pentes font des marches d'escalier. Les crêtes et les bosses gardent leur hauteur.
function adoucir(t) {
  const { n, h } = t, f = h.slice(), g = new Float32Array(n * n), K = [0.06, 0.24, 0.4, 0.24, 0.06];
  for (const [src, dst, dx, dy] of [[h, g, 1, 0], [g, f, 0, 1]]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += K[k + 2] * src[Math.min(n - 1, Math.max(0, j + k * dy)) * n + Math.min(n - 1, Math.max(0, i + k * dx))]; dst[j * n + i] = s; }
  for (let i = 0; i < n * n; i++) { const d = h[i] - f[i]; h[i] = f[i] + d * Math.min(1, Math.max(0.1, (Math.abs(d) - 1.5) / 5)); }
  return t;
}

/* ---------- Habillage de la maquette ---------- */
// Lumière rasante du nord-ouest, creux assombris et crêtes éclaircies.
function ombrage(t) {
  const { n, h } = t, pas = 2 * t.demi / n, o = new Float32Array(n * n), flou = h.slice(), R = 7;
  for (const [dx, dy] of [[1, 0], [0, 1]]) { // flou en deux passes, pour comparer chaque point à ses environs
    const src = flou.slice();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let k = -R; k <= R; k++) s += src[Math.min(n - 1, Math.max(0, j + k * dy)) * n + Math.min(n - 1, Math.max(0, i + k * dx))]; flou[j * n + i] = s / (2 * R + 1); }
  }
  const L = [[-0.62, 0.52, -0.58, 0.78], [0.5, 0.6, -0.62, 0.14], [-0.3, 0.9, 0.3, 0.16]];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = h[j * n + Math.max(0, i - 1)], b = h[j * n + Math.min(n - 1, i + 1)], c = h[Math.max(0, j - 1) * n + i], d = h[Math.min(n - 1, j + 1) * n + i];
    const gx = (b - a) / (2 * pas) * 1.7, gz = (d - c) / (2 * pas) * 1.7, l = Math.hypot(gx, 1, gz);
    let v = 0; for (const [x, y, z, p] of L) v += p * Math.max(0, (-gx * x + y - gz * z) / l);
    o[j * n + i] = Math.max(0.03, v + Math.max(-0.28, Math.min(0.3, (h[j * n + i] - flou[j * n + i]) / (pas * 5.5))));
  }
  return o;
}
const entre = (a, n, x, y) => { x = Math.min(n - 1.001, Math.max(0, x)); y = Math.min(n - 1.001, Math.max(0, y)); const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, p = j * n + i; return (a[p] * (1 - u) + a[p + 1] * u) * (1 - v) + (a[p + n] * (1 - u) + a[p + n + 1] * u) * v; };

function habitNuit(t, o) {
  const T = 1280, c = document.createElement('canvas'); c.width = c.height = T;
  const x = c.getContext('2d'), im = x.createImageData(T, T), px = im.data, n = t.n, e = n / T, mParPx = 2 * t.demi / T, ampl = t.max - t.min || 1;
  const ecart = Math.max(10, Math.ceil(ampl / 26 / 10) * 10);
  const COULEURS = [[13, 19, 25], [58, 70, 80], [150, 163, 174], [240, 244, 248]];
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const a = i * e - 0.5, b = j * e - 0.5, z = entre(t.h, n, a, b), u = Math.min(0.9999, Math.max(0, (z - t.min) / ampl)) * 3, k = Math.floor(u), f = u - k, l = entre(o, n, a, b);
    const force = 0.2 + 1.08 * l, zx = entre(t.h, n, a + e, b) - z, zy = entre(t.h, n, a, b + e) - z, pente = Math.max(0.35, Math.hypot(zx, zy));
    const q = z / ecart, d = Math.abs(q - Math.round(q)) * ecart / pente, trait = Math.max(0, 1 - d / (Math.round(q) % 5 ? 0.62 : 1)) * (Math.round(q) % 5 ? 0.13 : 0.26) * Math.min(1, pente / (mParPx * 0.06));
    const p = 4 * (j * T + i);
    for (let r = 0; r < 3; r++) { const v = (COULEURS[k][r] * (1 - f) + COULEURS[k + 1][r] * f) * force; px[p + r] = v + ((l > 0.5 ? 20 : 205) - v) * trait; }
    px[p + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}

// Photo aérienne posée sur le relief (France et Suisse).
async function habitPhoto(t, o) {
  const k = Math.cos(t.lat * Math.PI / 180); let z = 15;
  while (2 * t.demi / (156543.03 * k / 2 ** z) > 1900) z--;
  const m = 2 ** z * 256, cx = lon2x(t.lon, z) * 256, cy = lat2y(t.lat, z) * 256, r = t.demi / k / 40075016.686 * m, T = Math.min(2048, Math.ceil(2 * r));
  const c = document.createElement('canvas'); c.width = c.height = T;
  const x = c.getContext('2d'), e = T / (2 * r); x.fillStyle = '#26323a'; x.fillRect(0, 0, T, T);
  const taches = []; let ratees = 0;
  for (let i = Math.floor((cx - r) / 256); i <= Math.floor((cx + r) / 256); i++) for (let j = Math.floor((cy - r) / 256); j <= Math.floor((cy + r) / 256); j++) taches.push(new Promise(fini => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { x.drawImage(im, (i * 256 - cx + r) * e, (j * 256 - cy + r) * e, 256 * e + 0.6, 256 * e + 0.6); fini(); };
    im.onerror = () => { ratees++; fini(); };
    im.src = urlTuile('photos', z, i, j);
  }));
  await Promise.all(taches);
  if (ratees > taches.length / 2) throw new Error('photos aériennes indisponibles');
  // le relief par-dessus, en transparence
  const s = document.createElement('canvas'); s.width = s.height = t.n;
  const sx = s.getContext('2d'), im = sx.createImageData(t.n, t.n);
  for (let i = 0; i < t.n * t.n; i++) { const v = (o[i] - 0.52) * 1.25; im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = v > 0 ? 255 : 0; im.data[4 * i + 3] = Math.min(150, Math.abs(v) * (v > 0 ? 130 : 300)); }
  sx.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, T, T);
  return c;
}

/* ---------- Programmes ---------- */
const SOL = ['attribute vec3 p;attribute vec2 u;uniform mat4 m;varying vec2 t;void main(){t=u;gl_Position=m*vec4(p,1.);}', 'precision mediump float;varying vec2 t;uniform sampler2D s;void main(){float a=1.-smoothstep(.8,.995,length(t-.5)*2.);if(a<.01)discard;gl_FragColor=vec4(texture2D(s,t).rgb*a,a);}'];
// Trait épais : chaque bout de trace est un rectangle qui fait toujours face à l'écran.
const TRAIT = ['attribute vec3 a;attribute vec3 b;attribute vec3 c;uniform mat4 m;uniform vec2 v;uniform float l;varying float d;void main(){vec4 p=m*vec4(a,1.),q=m*vec4(b,1.);vec2 k=normalize(q.xy/q.w*v-p.xy/p.w*v+vec2(1e-5,0.))*c.y;p.xy+=(vec2(-k.y,k.x)*c.x-k*c.y*.5)*l/v*p.w;p.z-=.0012*p.w;d=c.z;gl_Position=p;}', 'precision mediump float;varying float d;uniform float t;uniform vec4 c;void main(){if(d>t)discard;gl_FragColor=c;}'];

function programme(gl, [vs, fs]) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

/* ---------- La vue ---------- */
export async function ouvrirRelief(s) {
  const z = document.createElement('div'); z.id = 'relief';
  const rejouer = s.traces.length > 0;
  z.innerHTML = `<canvas aria-label="Maquette en 3D de ${esc(s.nom)}"></canvas>
    <div class="re-tete" hidden></div><div class="re-som som ${s.etat}"><div class="som-rond">${s.vignette ? `<img src="${s.vignette}" alt="">` : icone(s.genre === 'aventure' ? 't-pas' : 't-massifs')}</div><i class="som-trait"></i><i class="som-pied"></i></div>
    <div class="re-haut"><div><b>${esc(s.nom)}</b><span>${[s.alt ? `${nombre(s.alt)} m` : '', s.lieu || s.ou].filter(Boolean).map(esc).join(' · ')}</span></div><button class="re-x" aria-label="Fermer">×</button></div>
    <div class="re-compte" hidden><b></b><small>m</small><span></span></div>
    <div class="re-bas">${rejouer ? `<button class="btn plein" id="re-jouer">${icone('play')} Revivre la montée</button>` : ''}<button class="btn" id="re-habit" hidden>Photo aérienne</button></div>
    <p class="re-attente">Chargement du relief…</p>`;
  document.body.appendChild(z);
  requestAnimationFrame(() => z.classList.add('on'));
  const q = k => z.querySelector(k);
  let vivant = true, gl = null;
  const fermer = () => { vivant = false; z.classList.remove('on'); window.removeEventListener('resize', tailler); setTimeout(() => z.remove(), 250); if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  q('.re-x').onclick = fermer;

  let t;
  try { t = await chargerTerrain(s, s.traces); } catch (e) { fermer(); throw e; }
  if (!vivant) return;
  const toile = q('canvas');
  gl = toile.getContext('webgl2', { antialias: true }) || toile.getContext('webgl', { antialias: true });
  if (!gl) { fermer(); throw new Error('pas de 3D sur cet appareil'); }
  toile.addEventListener('webglcontextlost', () => { if (vivant) fermer(); }); // iOS peut reprendre la mémoire quand l'appli passe derrière
  if (!(window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext)) gl.getExtension('OES_element_index_uint');

  /* la maquette : x vers l'est, z vers le sud, y vers le haut ; un côté mesure 2 */
  const n = t.n, ech = EXAG / t.demi, bas = t.min, Y = h => (h - bas) * ech, X = i => (i + 0.5) / n * 2 - 1;
  const o = ombrage(t), sol = new Float32Array(n * n * 5);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) sol.set([X(i), Y(t.h[j * n + i]), X(j), (i + 0.5) / n, (j + 0.5) / n], (j * n + i) * 5);
  const idx = new Uint32Array((n - 1) * (n - 1) * 6);
  for (let j = 0, k = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx[k++] = a; idx[k++] = a + n; idx[k++] = a + 1; idx[k++] = a + 1; idx[k++] = a + n; idx[k++] = a + n + 1; }

  /* la trace, collée au relief */
  const route = []; let parcouru = 0;
  for (const tr of s.traces) {
    let av = null;
    for (const p of tr) {
      const [i, j] = caseDe(t, p[0], p[1]), dedans = i > 0.5 && j > 0.5 && i < n - 1.5 && j < n - 1.5;
      if (av) {
        const d = distance(av.p, p), pas = Math.max(1, Math.ceil(Math.hypot(i - av.i, j - av.j) / 0.7));
        for (let k = 1; k <= pas; k++) {
          const u = k / pas, a = av.i + (i - av.i) * u, b = av.j + (j - av.j) * u, h = hauteur(t, a, b);
          parcouru += d / pas;
          if (dedans || av.dedans) route.push({ x: X(a), y: Y(h) + 0.0035, z: X(b), m: parcouru, alt: p[2] != null && av.p[2] != null ? av.p[2] + (p[2] - av.p[2]) * u : h });
        }
      }
      av = { i, j, p, dedans };
    }
  }
  const total = route.length ? route[route.length - 1].m - route[0].m : 0, m0 = route.length ? route[0].m : 0;
  const traits = [], itr = [];
  for (let k = 1; k < route.length; k++) {
    const a = route[k - 1], b = route[k], da = (a.m - m0) / total, db = (b.m - m0) / total, v = traits.length / 9;
    if (b.m - a.m > 400) continue; // un trou dans la trace
    traits.push(a.x, a.y, a.z, b.x, b.y, b.z, 1, 1, da, a.x, a.y, a.z, b.x, b.y, b.z, -1, 1, da, b.x, b.y, b.z, a.x, a.y, a.z, 1, -1, db, b.x, b.y, b.z, a.x, a.y, a.z, -1, -1, db);
    itr.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  const [ci, cj] = caseDe(t, s.lat, s.lon), som = [X(ci), Y(hauteur(t, ci, cj)), X(cj)];

  const tampon = (type, d) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, d, gl.STATIC_DRAW); return b; };
  const pSol = programme(gl, SOL), pTrait = programme(gl, TRAIT);
  const bSol = tampon(gl.ARRAY_BUFFER, sol), bIdx = tampon(gl.ELEMENT_ARRAY_BUFFER, idx), bTr = tampon(gl.ARRAY_BUFFER, new Float32Array(traits)), bItr = tampon(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(itr));
  const texture = gl.createTexture();
  const habiller = c => {
    gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    const puissance2 = window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext;
    if (puissance2) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, puissance2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  };
  const nuit = habitNuit(t, o); let photo = null, enPhoto = false;
  habiller(nuit);

  /* la caméra tourne autour d'une cible. cap 0 : on regarde vers le nord. */
  const bord = [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const r = a * Math.PI / 180; return [a, hauteur(t, (0.5 + 0.38 * Math.sin(r)) * n, (0.5 + 0.38 * Math.cos(r)) * n)]; }).sort((a, b) => a[1] - b[1])[0][0];
  const capDepart = route.length && Math.hypot(som[0] - route[0].x, som[2] - route[0].z) > 0.25 ? Math.atan2(route[0].x - som[0], route[0].z - som[2]) * 180 / Math.PI + 24 : bord; // dos au départ, face au sommet
  // sans trace, on se met du côté le plus bas : la montagne se dresse en face
  const centre = route.length ? [som[0] * 0.45, 0, som[2] * 0.45] : [som[0], 0, som[2]];
  const large = { cap: capDepart, site: 31, loin: 3.5, cible: [centre[0], som[1] * 0.42, centre[2]] };
  const cam = { ...large, cible: large.cible.slice() }, but = { ...large, cible: large.cible.slice() };
  let tourne = true, mat = null, oeil = null, W = 0, H = 0, dpr = 1;
  function tailler() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = z.clientWidth; H = z.clientHeight;
    toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr); gl.viewport(0, 0, toile.width, toile.height);
  }
  window.addEventListener('resize', tailler); tailler();

  const doigts = new Map(); let bouge = 0;
  toile.onpointerdown = e => { toile.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); bouge = 0; tourne = false; };
  toile.onpointermove = e => {
    if (!doigts.has(e.pointerId)) return;
    const av = [...doigts.values()].map(p => p.slice()); doigts.set(e.pointerId, [e.clientX, e.clientY]); const ap = [...doigts.values()];
    const mi = l => [l.reduce((a, p) => a + p[0], 0) / l.length, l.reduce((a, p) => a + p[1], 0) / l.length], dx = mi(ap)[0] - mi(av)[0], dy = mi(ap)[1] - mi(av)[1];
    bouge += Math.abs(dx) + Math.abs(dy);
    if (ap.length > 1) {
      const ec = l => Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]); but.loin = Math.min(5.5, Math.max(0.7, but.loin * ec(av) / Math.max(1, ec(ap))));
      const r = but.cap * Math.PI / 180, k = but.loin / H * 0.9; // à deux doigts, on se déplace
      but.cible[0] = Math.max(-1, Math.min(1, but.cible[0] - (dx * Math.cos(r) + dy * Math.sin(r)) * k)); but.cible[2] = Math.max(-1, Math.min(1, but.cible[2] - (-dx * Math.sin(r) + dy * Math.cos(r)) * k));
    } else if (!joue) { but.cap -= dx * 0.32; but.site = Math.min(82, Math.max(7, but.site + dy * 0.22)); }
  };
  toile.onpointerup = toile.onpointercancel = e => { doigts.delete(e.pointerId); if (joue && !doigts.size && bouge < 8) arreter(); };
  toile.addEventListener('wheel', e => { e.preventDefault(); but.loin = Math.min(5.5, Math.max(0.7, but.loin * Math.exp(e.deltaY * 0.0012))); tourne = false; }, { passive: false });

  /* rejouer la montée */
  const tete = q('.re-tete'), marque = q('.re-som'), compte = q('.re-compte'), bJouer = q('#re-jouer');
  const DUREE = Math.min(17000, Math.max(8000, 6500 + total * 0.6));
  let joue = null, avance = 1;
  const ou = u => { const m1 = m0 + u * total; let a = 0, b = route.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (route[c].m <= m1) a = c; else b = c; } const f = Math.min(1, Math.max(0, (m1 - route[a].m) / (route[b].m - route[a].m || 1))), A = route[a], B = route[b]; return { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f, z: A.z + (B.z - A.z) * f, alt: A.alt + (B.alt - A.alt) * f }; };
  function lancer() {
    joue = { t0: performance.now() + 900 }; avance = 0; tourne = false;
    z.classList.add('joue'); marque.classList.remove('plante'); marque.classList.add('avant'); tete.hidden = false; compte.hidden = false;
    const p = ou(0); Object.assign(but, { cap: capDepart, site: 30, loin: 2.1, cible: [p.x, p.y, p.z] });
  }
  function arreter(fini = false) {
    joue = null; avance = 1; tete.hidden = true; z.classList.remove('joue'); marque.classList.remove('avant');
    if (fini) { marque.classList.add('plante'); setTimeout(() => marque.classList.remove('plante'), 2600); } else compte.hidden = true;
    Object.assign(but, fini ? { loin: 1.9, site: 24, cible: [som[0], som[1] * 0.9, som[2]] } : { ...large, cible: large.cible.slice() }); tourne = true;
    if (bJouer) bJouer.lastChild.textContent = ' Encore une fois';
  }
  if (bJouer) bJouer.onclick = lancer;

  const bHabit = q('#re-habit');
  if (aUneCarte(s.lat, s.lon)) {
    bHabit.hidden = false;
    bHabit.onclick = async () => {
      if (enPhoto) { habiller(nuit); enPhoto = false; bHabit.textContent = 'Photo aérienne'; return; }
      bHabit.disabled = true; bHabit.textContent = 'Chargement…';
      try { photo = photo || await habitPhoto(t, o); if (vivant) { habiller(photo); enPhoto = true; bHabit.textContent = 'Noir et blanc'; } }
      catch (e) { toast(navigator.onLine ? 'Photos aériennes indisponibles' : 'Il faut du réseau pour les photos aériennes'); bHabit.textContent = 'Photo aérienne'; }
      bHabit.disabled = false;
    };
  }

  const versEcran = p => { const w = mat[3] * p[0] + mat[7] * p[1] + mat[11] * p[2] + mat[15]; return [(mat[0] * p[0] + mat[4] * p[1] + mat[8] * p[2] + mat[12]) / w, (mat[1] * p[0] + mat[5] * p[1] + mat[9] * p[2] + mat[13]) / w].map((v, i) => i ? (1 - v) / 2 * H : (v + 1) / 2 * W); };
  // un point est-il caché par la montagne ? on remonte vers l'œil en regardant si le relief passe au-dessus
  const cache = p => { for (let k = 1; k <= 26; k++) { const u = k * 0.022, x = p[0] + (oeil[0] - p[0]) * u, y = p[1] + (oeil[1] - p[1]) * u, w = p[2] + (oeil[2] - p[2]) * u; if (Math.abs(x) > 1 || Math.abs(w) > 1) return false; if (Y(hauteur(t, (x + 1) / 2 * n - 0.5, (w + 1) / 2 * n - 0.5)) > y + 0.006) return true; } return false; };

  const A = (p, nom) => gl.getAttribLocation(p, nom), U = (p, nom) => gl.getUniformLocation(p, nom);
  let dernier = performance.now();
  function image(maintenant) {
    if (!vivant) return;
    requestAnimationFrame(image);
    const dt = Math.min(60, maintenant - dernier); dernier = maintenant;
    if (joue) {
      avance = Math.min(1, Math.max(0, (maintenant - joue.t0) / DUREE));
      const p = ou(avance), e = avance * avance * (3 - 2 * avance);
      but.cible = [p.x + (som[0] - p.x) * 0.1, p.y + (som[1] - p.y) * 0.12, p.z + (som[2] - p.z) * 0.1]; but.cap = capDepart + 62 * e; but.loin = 2.1 - 0.5 * e; but.site = 30 - 5 * e;
      compte.querySelector('b').textContent = nombre(Math.round(p.alt)); compte.querySelector('span').textContent = fmtDist(avance * total);
      if (avance >= 1 && maintenant > joue.t0 + DUREE + 250) { compte.querySelector('b').textContent = nombre(s.alt || Math.round(p.alt)); arreter(true); }
    } else if (tourne) but.cap += dt * 0.0055;
    const k = 1 - Math.exp(-dt / (joue ? 420 : 170));
    for (const c of ['cap', 'site', 'loin']) cam[c] += (but[c] - cam[c]) * k;
    for (let i = 0; i < 3; i++) cam.cible[i] += (but.cible[i] - cam.cible[i]) * k;
    const a = cam.cap * Math.PI / 180, b = cam.site * Math.PI / 180, ratio = W / H, recul = cam.loin * (ratio < 0.75 ? 1.22 : ratio < 1 ? 1.08 : 1);
    oeil = [cam.cible[0] + recul * Math.sin(a) * Math.cos(b), cam.cible[1] + recul * Math.sin(b), cam.cible[2] + recul * Math.cos(a) * Math.cos(b)];
    const plancher = Math.abs(oeil[0]) < 1 && Math.abs(oeil[2]) < 1 ? Y(hauteur(t, (oeil[0] + 1) / 2 * n, (oeil[2] + 1) / 2 * n)) + 0.06 : 0.02;
    if (oeil[1] < plancher) oeil[1] = plancher; // jamais sous la montagne
    mat = mul(perspective(0.66, ratio, 0.05, 20), regarder(oeil, cam.cible));

    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.useProgram(pSol); gl.uniformMatrix4fv(U(pSol, 'm'), false, mat); gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindBuffer(gl.ARRAY_BUFFER, bSol); gl.enableVertexAttribArray(A(pSol, 'p')); gl.vertexAttribPointer(A(pSol, 'p'), 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(A(pSol, 'u')); gl.vertexAttribPointer(A(pSol, 'u'), 2, gl.FLOAT, false, 20, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    gl.disableVertexAttribArray(A(pSol, 'p')); gl.disableVertexAttribArray(A(pSol, 'u'));
    if (itr.length) {
      gl.useProgram(pTrait); gl.uniformMatrix4fv(U(pTrait, 'm'), false, mat); gl.uniform2f(U(pTrait, 'v'), W / 2, H / 2); gl.uniform1f(U(pTrait, 't'), avance);
      gl.bindBuffer(gl.ARRAY_BUFFER, bTr); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bItr);
      for (const [nom, d] of [['a', 0], ['b', 12], ['c', 24]]) { gl.enableVertexAttribArray(A(pTrait, nom)); gl.vertexAttribPointer(A(pTrait, nom), 3, gl.FLOAT, false, 36, d); }
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      const passe = (l, c) => { gl.uniform1f(U(pTrait, 'l'), l); gl.uniform4fv(U(pTrait, 'c'), c); gl.drawElements(gl.TRIANGLES, itr.length, gl.UNSIGNED_INT, 0); };
      gl.depthFunc(gl.GREATER); passe(1.5, [0.35, 0.66, 1, 0.3]); gl.depthFunc(gl.LEQUAL); // derrière la montagne : un filet
      passe(6.5, [0, 0.34, 0.72, 0.16]); passe(4, [0, 0.38, 0.85, 0.34]); passe(2.3, [0.04, 0.42, 0.92, 1]); passe(0.95, [0.72, 0.88, 1, 1]);
      for (const nom of ['a', 'b', 'c']) gl.disableVertexAttribArray(A(pTrait, nom));
    }
    const e = versEcran(som); marque.style.transform = `translate(${e[0].toFixed(1)}px,${e[1].toFixed(1)}px)`; marque.style.opacity = cache([som[0], som[1] + 0.012, som[2]]) ? 0.35 : 1;
    if (joue && route.length) { const p = ou(avance), f = versEcran([p.x, p.y, p.z]); tete.style.transform = `translate(${f[0].toFixed(1)}px,${f[1].toFixed(1)}px)`; tete.style.opacity = cache([p.x, p.y + 0.008, p.z]) ? 0.4 : 1; }
  }
  q('.re-attente').remove(); z.classList.add('pret');
  requestAnimationFrame(image);
}
