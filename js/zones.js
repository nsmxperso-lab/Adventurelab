// Zones hors ligne : téléchargement des cartes (IGN en France, swisstopo en Suisse) et des cabanes / points d'eau (refuges.info).
import { lon2x, lat2y, distance } from './geo.js';
import { lire, ecrire, effacer, id } from './db.js';
import { carteSuisse, enSuisse, aUneCarte } from './pays.js';

// ko = poids moyen d'une tuile, pour l'estimation avant téléchargement
export const COUCHES = {
  plan: { nom: 'Plan', layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', fmt: 'image/png', tms: 'PM_0_19', ko: 22, min: 0, max: 16, ch: { layer: 'ch.swisstopo.pixelkarte-farbe', ext: 'jpeg', ko: 30 } },
  photos: { nom: 'Photos aériennes', layer: 'ORTHOIMAGERY.ORTHOPHOTOS', fmt: 'image/jpeg', tms: 'PM_0_19', ko: 30, min: 12, max: 16, ch: { layer: 'ch.swisstopo.swissimage', ext: 'jpeg', ko: 24 } },
  pentes: { nom: 'Pentes (avalanche)', layer: 'GEOGRAPHICALGRIDSYSTEMS.SLOPES.MOUNTAIN', fmt: 'image/png', tms: 'PM_0_16', ko: 9, min: 12, max: 16, ch: { layer: 'ch.swisstopo.hangneigung-ueber_30', ext: 'png', ko: 2 } }
};
const HOTE_CH = 'https://wmts.geo.admin.ch/';

// Adresse IGN d'une tuile. Ne pas changer l'ordre des paramètres : c'est aussi la clé des cartes déjà téléchargées.
const urlIGN = (k, z, x, y) => {
  const c = COUCHES[k];
  return `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${c.layer}&STYLE=normal&TILEMATRIXSET=${c.tms}&TILEMATRIX=${z}&TILEROW=${y}&TILECOL=${x}&FORMAT=${c.fmt}`;
};
// La bonne carte selon l'endroit : swisstopo dès que la tuile touche la Suisse, IGN partout ailleurs.
export function urlTuile(k, z, x, y) {
  const c = COUCHES[k].ch;
  return carteSuisse(z, x, y) ? `${HOTE_CH}1.0.0/${c.layer}/default/current/3857/${z}/${x}/${y}.${c.ext}` : urlIGN(k, z, x, y);
}
const poids = (k, url) => url.startsWith(HOTE_CH) ? COUCHES[k].ch.ko : COUCHES[k].ko;

export function tuilesZone(b, minZ, maxZ, couches) {
  const liste = [], parCouche = {};
  let ko = 0;
  for (const k of couches) {
    const c = COUCHES[k]; parCouche[k] = 0;
    for (let z = Math.max(minZ, c.min); z <= Math.min(maxZ, c.max); z++) {
      const x0 = Math.floor(lon2x(b.w, z)), x1 = Math.floor(lon2x(b.e, z));
      const y0 = Math.floor(lat2y(b.n, z)), y1 = Math.floor(lat2y(b.s, z));
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const u = urlTuile(k, z, x, y); liste.push(u); parCouche[k]++; ko += poids(k, u); }
    }
  }
  return { liste, parCouche, mo: ko / 1024 };
}

export function estimation(b, minZ, maxZ, couches) {
  const { liste, mo } = tuilesZone(b, minZ, maxZ, couches);
  return { n: liste.length, mo };
}

// Emprise (rectangle) d'une ou plusieurs listes de points [lat, lon, …], élargie de margeM mètres.
export function emprise(listes, margeM = 0) {
  let s = 90, n = -90, w = 180, e = -180;
  for (const pts of listes) for (const p of pts) { s = Math.min(s, p[0]); n = Math.max(n, p[0]); w = Math.min(w, p[1]); e = Math.max(e, p[1]); }
  const dLat = margeM / 111320, dLon = margeM / (111320 * Math.cos((s + n) / 2 * Math.PI / 180));
  return { s: s - dLat, n: n + dLat, w: w - dLon, e: e + dLon };
}

// Tuiles d'un couloir de margeM mètres de chaque côté des traces.
// Jusqu'au zoom 13 on prend tout le rectangle (vue d'ensemble), au-delà seulement le couloir.
export function tuilesCouloir(listes, margeM, minZ, maxZ, couches) {
  const b = emprise(listes, margeM);
  const echant = [];
  const pas = Math.min(150, margeM / 2);
  for (const pts of listes) {
    for (let i = 0; i < pts.length; i++) {
      echant.push(pts[i]);
      if (i) {
        const d = distance(pts[i - 1], pts[i]), k = Math.floor(d / pas);
        for (let j = 1; j < k; j++) echant.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * j / k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * j / k]);
      }
    }
  }
  const liste = [], parCouche = {};
  let ko = 0;
  for (const k of couches) {
    const c = COUCHES[k]; parCouche[k] = 0;
    for (let z = Math.max(minZ, c.min); z <= Math.min(maxZ, c.max); z++) {
      const vues = new Set();
      const ajouter = (x, y) => { const cle = x + '/' + y; if (!vues.has(cle)) { vues.add(cle); const u = urlTuile(k, z, x, y); liste.push(u); parCouche[k]++; ko += poids(k, u); } };
      if (z <= 13) {
        const x0 = Math.floor(lon2x(b.w, z)), x1 = Math.floor(lon2x(b.e, z)), y0 = Math.floor(lat2y(b.n, z)), y1 = Math.floor(lat2y(b.s, z));
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) ajouter(x, y);
        continue;
      }
      for (const p of echant) {
        const tuileM = 40075016.686 * Math.cos(p[0] * Math.PI / 180) / 2 ** z;
        const r = margeM / tuileM, x = lon2x(p[1], z), y = lat2y(p[0], z);
        for (let xi = Math.floor(x - r); xi <= Math.floor(x + r); xi++) for (let yi = Math.floor(y - r); yi <= Math.floor(y + r); yi++) ajouter(xi, yi);
      }
    }
  }
  return { liste, parCouche, b, n: liste.length, mo: ko / 1024 };
}

// Quelles traces ont leur carte hors ligne ? Une trace est couverte par une zone faite pour elle,
// ou par une zone rectangulaire qui contient tous ses points.
// Avant la version 1.3, la carte était blanche côté suisse : ces zones-là ne comptent pas pour une trace qui y passe.
export async function couvertureTraces(ids) {
  const toutes = (await lire('zones', [])).filter(z => z.maxZ >= 15);
  const res = [];
  for (const idt of ids) {
    const pts = await lire('trace:' + idt, []);
    const zones = toutes.filter(z => z.suisse || !pts.some(p => enSuisse(p[0], p[1])));
    const pourElle = zones.filter(z => z.traces && z.traces.includes(idt));
    let zone = pourElle.find(z => !z.erreurs) || pourElle[pourElle.length - 1];
    if (!zone) {
      const pas = Math.max(1, Math.floor(pts.length / 200));
      zone = pts.length ? zones.find(z => !z.traces && pts.every((p, i) => i % pas || (p[0] >= z.b.s && p[0] <= z.b.n && p[1] >= z.b.w && p[1] <= z.b.e))) : null;
    }
    res.push({ id: idt, zone: zone || null, horsCarte: pts.some(p => !aUneCarte(p[0], p[1])) });
  }
  return res;
}

const pause = ms => new Promise(r => setTimeout(r, ms));

// swisstopo est gratuit mais demande de rester sous 600 requêtes par minute : on espace les téléchargements.
let prochainCH = 0;
async function tourSuisse() {
  const maintenant = Date.now(), t = Math.max(maintenant, prochainCH);
  prochainCH = t + 110;
  if (t > maintenant) await pause(t - maintenant);
}

// fetch avec délai maximum : une requête bloquée ne doit pas figer le téléchargement
export async function fetchDelai(url, ms = 20000, opts = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ac.signal }); } finally { clearTimeout(t); }
}

// Part de la zone où l'appli a vraiment une carte : 0 (rien) à 1 (partout).
export function partCouverte(b) {
  let n = 0;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) if (aUneCarte(b.s + (b.n - b.s) * i / 8, b.w + (b.e - b.w) * j / 8)) n++;
  return n / 81;
}

export async function telechargerZone({ nom, b, minZ, maxZ, couches, liste: fournie, traces, marge }, progres, arret) {
  const liste = fournie || tuilesZone(b, minZ, maxZ, couches).liste;
  const cache = await caches.open('zones');
  const file = liste.slice();
  let fait = 0, vides = 0, erreurs = 0, octets = 0;
  async function ouvrier() {
    while (file.length) {
      if (arret && arret.stop) return;
      const u = file.shift();
      try {
        if (!(await cache.match(u))) {
          const deja = await caches.match(u);
          if (deja) await cache.put(u, deja);
          else {
            let rep = null, code = 0;
            for (let essai = 0; essai < 3 && !rep; essai++) {
              try {
                if (u.startsWith(HOTE_CH)) await tourSuisse();
                if (arret && arret.stop) return;
                const r = await fetchDelai(u, 20000, { mode: 'cors', credentials: 'omit' });
                code = r.status;
                if (r.ok) rep = r; else if (r.status === 404 || r.status === 400) break; else await pause(600 * (essai + 1));
              } catch (e) { await pause(600 * (essai + 1)); }
            }
            if (rep) { const blob = await rep.clone().blob(); octets += blob.size; await cache.put(u, rep); }
            else if (code === 404 || code === 400) vides++;
            else erreurs++;
          }
        }
      } catch (e) { erreurs++; }
      fait++;
      progres(fait, liste.length, erreurs);
    }
  }
  await Promise.all(Array.from({ length: 6 }, ouvrier));
  if (arret && arret.stop) return null;
  let pois = 0;
  try { pois = await chargerPois(b); } catch (e) { pois = -1; }
  const zone = { id: id(), nom, b, minZ, maxZ, couches, n: liste.length, vides, erreurs, mo: octets / 1048576, pois, suisse: true, date: Date.now() };
  if (traces) { zone.traces = traces; zone.marge = marge; }
  await ecrire('zone-tuiles:' + zone.id, liste);
  const zones = await lire('zones', []);
  zones.push(zone);
  await ecrire('zones', zones);
  return zone;
}

export async function supprimerZone(idz) {
  const zones = await lire('zones', []);
  const autres = new Set();
  for (const z of zones) if (z.id !== idz) for (const u of await lire('zone-tuiles:' + z.id, [])) autres.add(u);
  const c = await caches.open('zones');
  for (const u of await lire('zone-tuiles:' + idz, [])) if (!autres.has(u)) await c.delete(u);
  await effacer('zone-tuiles:' + idz);
  await ecrire('zones', zones.filter(z => z.id !== idz));
}

// Cabanes, refuges, points d'eau… (données refuges.info, licence CC BY-SA)
export async function chargerPois(b) {
  const f = v => v.toFixed(4);
  const url = `https://www.refuges.info/api/bbox?bbox=${f(b.w)},${f(b.s)},${f(b.e)},${f(b.n)}&type_points=all&format=geojson`;
  const r = await fetchDelai(url, 20000);
  if (!r.ok) throw new Error('refuges.info indisponible');
  const j = await r.json();
  const tous = await lire('pois', {});
  let n = 0;
  for (const ft of j.features || []) {
    const p = simplifier(ft);
    if (p) { tous[p.id] = p; n++; }
  }
  await ecrire('pois', tous);
  return n;
}

function simplifier(ft) {
  const p = ft.properties || {}, c = ft.geometry && ft.geometry.coordinates;
  if (!c) return null;
  const infos = Object.values(p.info_comp || {})
    .filter(x => x && x.valeur && x.valeur !== 'Non' && x.valeur !== '0' && x.valeur !== 'Inconnu')
    .map(x => x.valeur === 'Oui' ? x.nom : `${x.nom} : ${x.valeur}`);
  return {
    id: p.id ?? ft.id, nom: p.nom || 'Sans nom', type: (p.type && p.type.valeur) || '',
    alt: p.coord ? p.coord.alt : null, places: p.places ? p.places.valeur : null,
    etat: (p.etat && p.etat.valeur) || '', infos, lien: p.lien || '', lat: c[1], lon: c[0]
  };
}

export async function place() {
  try {
    const e = await navigator.storage.estimate();
    return { utilise: e.usage / 1048576, total: e.quota / 1048576 };
  } catch (e) { return null; }
}
