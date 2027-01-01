// Photos gardées dans le téléphone : réduites à l'import, puis recadrées en rond pour la carte.
import { ecrire, lire, effacer, id } from './db.js';

export const chargerImage = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('image illisible')); i.src = src; });

function toile(l, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(l)); c.height = Math.max(1, Math.round(h)); return c; }

// Fichier choisi → { id, l, h }. L'image elle-même est rangée à part, sous « photo:id ».
export async function garderPhoto(fichier, max = 1600) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = await chargerImage(url), k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = toile(img.naturalWidth * k, img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const p = { id: id(), l: c.width, h: c.height };
    await ecrire('photo:' + p.id, c.toDataURL('image/jpeg', 0.84));
    return p;
  } finally { URL.revokeObjectURL(url); }
}
export const lirePhoto = p => lire('photo:' + p.id);
export const jeterPhoto = p => effacer('photo:' + p.id);

// Cadrage : x et y sont le centre du rond (en part de l'image), z le zoom (1 = le plus grand rond possible).
export const CADRE = { x: 0.5, y: 0.5, z: 1 };
function borner(c, l, h) {
  const cote = Math.min(l, h) / c.z, mx = cote / 2 / l, my = cote / 2 / h;
  return { z: c.z, x: Math.min(1 - mx, Math.max(mx, c.x)), y: Math.min(1 - my, Math.max(my, c.y)) };
}

// Carré découpé autour du cadrage, pour la carte et les listes.
export async function vignette(src, cadre = CADRE, taille = 176) {
  const img = await chargerImage(src), l = img.naturalWidth, h = img.naturalHeight;
  const c = borner(cadre, l, h), cote = Math.min(l, h) / c.z, t = toile(taille, taille), x = t.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, c.x * l - cote / 2, c.y * h - cote / 2, cote, cote, 0, 0, taille, taille);
  return t.toDataURL('image/jpeg', 0.88);
}

// Cadreur : la photo se déplace avec le doigt, se pince pour zoomer. Renvoie une fonction qui donne le cadrage choisi.
export async function cadreur(zone, src, depart = CADRE, forme = 'rond') {
  const img = await chargerImage(src), l = img.naturalWidth, h = img.naturalHeight;
  let c = borner({ ...CADRE, ...depart }, l, h);
  zone.innerHTML = `<div class="cadreur ${forme}"><img alt="" draggable="false"><span></span></div><input type="range" class="glissiere" min="0" max="100" aria-label="Zoom">`;
  const boite = zone.querySelector('.cadreur'), vue = zone.querySelector('img'), g = zone.querySelector('input');
  vue.src = src;
  const ZMAX = 6, versZoom = v => ZMAX ** (v / 100), versGlissiere = z => 100 * Math.log(z) / Math.log(ZMAX);
  const poser = () => {
    c = borner(c, l, h);
    const V = boite.clientWidth || 300, e = V / (Math.min(l, h) / c.z);
    vue.style.width = `${l * e}px`; vue.style.height = `${h * e}px`;
    vue.style.transform = `translate(${V / 2 - c.x * l * e}px,${V / 2 - c.y * h * e}px)`;
    g.value = versGlissiere(c.z);
  };
  const doigts = new Map();
  boite.onpointerdown = e => { boite.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); };
  boite.onpointermove = e => {
    if (!doigts.has(e.pointerId)) return;
    const avant = [...doigts.values()].map(p => p.slice());
    doigts.set(e.pointerId, [e.clientX, e.clientY]);
    const apres = [...doigts.values()], V = boite.clientWidth, ech = V / (Math.min(l, h) / c.z);
    const milieu = p => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]), m0 = milieu(avant), m1 = milieu(apres);
    c.x -= (m1[0] - m0[0]) / (l * ech); c.y -= (m1[1] - m0[1]) / (h * ech);
    if (apres.length > 1) {
      const ecart = p => Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
      c.z = Math.min(ZMAX, Math.max(1, c.z * ecart(apres) / Math.max(1, ecart(avant))));
    }
    poser();
  };
  boite.onpointerup = boite.onpointercancel = e => doigts.delete(e.pointerId);
  g.oninput = () => { c.z = versZoom(+g.value); poser(); };
  poser(); requestAnimationFrame(poser);
  return () => ({ x: +c.x.toFixed(4), y: +c.y.toFixed(4), z: +c.z.toFixed(3) });
}
