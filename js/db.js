// Stockage local clé → valeur dans IndexedDB (repli en mémoire si indisponible).
const NOM = 'aventure', STORE = 'kv';
const memoire = new Map();
let dbp = null, indispo = false;

function ouvrir() {
  if (dbp) return dbp;
  dbp = new Promise(res => {
    try {
      const r = indexedDB.open(NOM, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => { indispo = true; res(null); };
    } catch (e) { indispo = true; res(null); }
  });
  return dbp;
}

export async function lire(cle, defaut = null) {
  const db = await ouvrir();
  if (!db) return memoire.has(cle) ? memoire.get(cle) : defaut;
  return new Promise(res => {
    try {
      const r = db.transaction(STORE).objectStore(STORE).get(cle);
      r.onsuccess = () => res(r.result === undefined ? defaut : r.result);
      r.onerror = () => res(defaut);
    } catch (e) { res(defaut); }
  });
}

export async function ecrire(cle, val) {
  const db = await ouvrir();
  if (!db) { memoire.set(cle, val); return; }
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, 'readwrite');
    t.objectStore(STORE).put(val, cle);
    t.oncomplete = () => res();
    t.onerror = t.onabort = () => rej(t.error || new Error('écriture annulée'));
  });
}

export async function effacer(cle) {
  const db = await ouvrir();
  if (!db) { memoire.delete(cle); return; }
  return new Promise(res => {
    const t = db.transaction(STORE, 'readwrite');
    t.objectStore(STORE).delete(cle);
    t.oncomplete = () => res(); t.onerror = () => res();
  });
}

export async function cles(prefixe = '') {
  const db = await ouvrir();
  if (!db) return [...memoire.keys()].filter(k => k.startsWith(prefixe));
  return new Promise(res => {
    const r = db.transaction(STORE).objectStore(STORE).getAllKeys();
    r.onsuccess = () => res(r.result.filter(k => String(k).startsWith(prefixe)));
    r.onerror = () => res([]);
  });
}

export async function tout() {
  const out = {};
  for (const k of await cles('')) out[k] = await lire(k);
  return out;
}

export function horsService() { return indispo; }

export function id() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
