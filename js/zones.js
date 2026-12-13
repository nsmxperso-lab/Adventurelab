// Zones hors ligne : téléchargement des tuiles IGN et des cabanes / points d'eau (refuges.info).
import { lon2x, lat2y } from './geo.js';
import { lire, ecrire, effacer, id } from './db.js';

export const COUCHES = {
  plan: { nom: 'Plan IGN', layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', fmt: 'image/png', tms: 'PM_0_19', ko: 22, min: 0, max: 16 },
  photos: { nom: 'Photos aériennes', layer: 'ORTHOIMAGERY.ORTHOPHOTOS', fmt: 'image/jpeg', tms: 'PM_0_19', ko: 30, min: 12, max: 16 },
  pentes: { nom: 'Pentes (avalanche)', layer: 'GEOGRAPHICALGRIDSYSTEMS.SLOPES.MOUNTAIN', fmt: 'image/png', tms: 'PM_0_16', ko: 9, min: 12, max: 16 }
};

export function gabarit(k) {
  const c = COUCHES[k];
  return `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${c.layer}&STYLE=normal&TILEMATRIXSET=${c.tms}&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=${c.fmt}`;
}
const urlTuile = (k, z, x, y) => gabarit(k).replace('{z}', z).replace('{y}', y).replace('{x}', x);

export function tuilesZone(b, minZ, maxZ, couches) {
  const liste = [], parCouche = {};
  for (const k of couches) {
    const c = COUCHES[k]; parCouche[k] = 0;
    for (let z = Math.max(minZ, c.min); z <= Math.min(maxZ, c.max); z++) {
      const x0 = Math.floor(lon2x(b.w, z)), x1 = Math.floor(lon2x(b.e, z));
      const y0 = Math.floor(lat2y(b.n, z)), y1 = Math.floor(lat2y(b.s, z));
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { liste.push(urlTuile(k, z, x, y)); parCouche[k]++; }
    }
  }
  return { liste, parCouche };
}

export function estimation(b, minZ, maxZ, couches) {
  const { liste, parCouche } = tuilesZone(b, minZ, maxZ, couches);
  let ko = 0;
  for (const k in parCouche) ko += parCouche[k] * COUCHES[k].ko;
  return { n: liste.length, mo: ko / 1024 };
}

const pause = ms => new Promise(r => setTimeout(r, ms));

// fetch avec délai maximum : une requête bloquée ne doit pas figer le téléchargement
export async function fetchDelai(url, ms = 20000, opts = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ac.signal }); } finally { clearTimeout(t); }
}

export async function telechargerZone({ nom, b, minZ, maxZ, couches }, progres, arret) {
  const { liste } = tuilesZone(b, minZ, maxZ, couches);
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
  const zone = { id: id(), nom, b, minZ, maxZ, couches, n: liste.length, vides, erreurs, mo: octets / 1048576, pois, date: Date.now() };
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
