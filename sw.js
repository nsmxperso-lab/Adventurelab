// Service worker : garde l'appli et les cartes disponibles sans réseau.
const VERSION = 'v2.0.3';
const APP = 'app-' + VERSION;
const NAV = 'navigation';   // tuiles vues en naviguant (plafonné)
const ZONES = 'zones';      // tuiles des zones téléchargées (géré par l'appli)
const MAX_NAV = 4000;

const FICHIERS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'lib/leaflet/leaflet.js', 'lib/leaflet/leaflet.css',
  'lib/leaflet/images/layers.png', 'lib/leaflet/images/layers-2x.png',
  'lib/leaflet/images/marker-icon.png', 'lib/leaflet/images/marker-icon-2x.png', 'lib/leaflet/images/marker-shadow.png',
  'icons/aventure-192.png', 'icons/aventure-512.png', 'icons/aventure-180.png', 'icons/aventure-maskable-512.png',
  'js/app.js', 'js/db.js', 'js/geo.js', 'js/pays.js', 'js/ui.js', 'js/carte.js', 'js/ciel.js', 'js/horsligne.js', 'js/zones.js', 'js/gpx.js', 'js/sortie.js',
  'js/meteo.js', 'js/suisse.js', 'js/matos.js', 'js/sos.js', 'js/guide.js', 'js/outils.js', 'js/reglages.js',
  'js/sommets.js', 'js/sommets-carte.js', 'js/base-sommets.js', 'js/photos.js', 'js/terrain.js', 'js/relief.js', 'js/affiche.js', 'js/inventaire.js', 'js/icones.js',
  'data/guide.js', 'data/listes.js', 'data/sorties.js', 'data/stations.js', 'data/objets.js', 'data/sommets.txt',
  'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2', 'img/topo.svg'
];

self.addEventListener('install', e => {
  // cache: 'reload' : on prend les fichiers frais sur le serveur, pas une vieille copie du navigateur
  e.waitUntil(caches.open(APP).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('app-') && k !== APP) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

function estTuile(url) {
  return (url.hostname === 'data.geopf.fr' && url.pathname.startsWith('/wmts')) || url.hostname === 'wmts.geo.admin.ch';
}

async function tuile(req) {
  const enCache = await caches.match(req.url);
  if (enCache) return enCache;
  try {
    const ac = new AbortController();
    const minuteur = setTimeout(() => ac.abort(), 15000);
    const rep = await fetch(req.url, { mode: 'cors', credentials: 'omit', signal: ac.signal });
    clearTimeout(minuteur);
    if (rep.ok) {
      const c = await caches.open(NAV);
      await c.put(req.url, rep.clone());
      if (Math.random() < 0.03) rogner(c);
    }
    return rep;
  } catch (err) {
    return Response.error();
  }
}

async function rogner(c) {
  const cles = await c.keys();
  if (cles.length > MAX_NAV) {
    for (const k of cles.slice(0, cles.length - MAX_NAV + 400)) await c.delete(k);
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (estTuile(url)) { e.respondWith(tuile(req)); return; }
  if (url.origin !== self.location.origin) return; // météo, avalanches, refuges.info : réseau direct
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('index.html', { ignoreSearch: true }).then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
