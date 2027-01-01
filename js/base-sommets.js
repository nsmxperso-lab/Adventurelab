// Base des sommets (près de 20 000 : Pyrénées, Alpes, Jura, Vosges, Massif central, Corse, et les plus connus du monde).
// Un fichier texte, lu une seule fois et gardé hors ligne avec l'appli. Une ligne par sommet : nom=autre nom, latitude, longitude (× 10 000), altitude.
import { distance } from './geo.js';

export const sansAccent = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

let promesse = null;
export function baseSommets() {
  if (!promesse) {
    promesse = fetch('data/sommets.txt').then(r => { if (!r.ok) throw new Error('liste des sommets indisponible'); return r.text(); }).then(lireBase);
    promesse.catch(() => { promesse = null; });
  }
  return promesse;
}

function lireBase(texte) {
  const liste = [];
  let lieu = '';
  for (const l of texte.split('\n')) {
    if (!l) continue;
    if (l[0] === '#') { lieu = l.slice(1); continue; }
    const [noms, la, lo, alt] = l.split('\t'), n = noms.split('=');
    liste.push({ nom: n[0], cle: n.map(sansAccent).join(' | '), lat: la / 1e4, lon: lo / 1e4, alt: +alt, lieu });
  }
  return liste;
}

const PETITS = new Set(['de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'of', 'the', 'et', 'au', 'aux', 'a']);

// Recherche par nom, sans accents ni petits mots. À nom égal, le plus proche de « ici » passe devant.
// La liste rendue porte « approx » quand aucun nom ne contient tous les mots tapés.
export async function chercherSommets(texte, ici = null, max = 12) {
  const base = await baseSommets(), q = sansAccent(texte);
  let mots = q.split(' ').filter(m => m && !PETITS.has(m));
  if (!mots.length) return [];
  const note = s => {
    const c = ` ${s.cle}`;
    for (const m of mots) if (!c.includes(` ${m}`)) return 0;
    let n = 1;
    if (s.cle.split(' | ').some(x => x === q)) n += 6; else if (s.cle.startsWith(q)) n += 2;
    if (mots.every(m => `${c} `.includes(` ${m} `))) n += 2;
    n += s.alt / 5000;
    if (ici) n += 2.5 / (1 + distance([s.lat, s.lon], [ici.lat, ici.lon]) / 60000);
    return n;
  };
  const trier = () => base.map(s => [note(s), s]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, max).map(x => x[1]);
  let r = trier();
  // rien trouvé : on se contente du début du mot le plus long (« madret », « anetto »…)
  if (!r.length) { const long = mots.slice().sort((a, b) => b.length - a.length)[0]; if (long.length > 4) { mots = [long.slice(0, 4)]; r = trier(); r.approx = true; } }
  return r;
}

// Les sommets à moins de « rayon » mètres d'un point, du plus proche au plus loin.
export async function sommetsProches(lat, lon, rayon) {
  const base = await baseSommets(), dLat = rayon / 111320, dLon = dLat / Math.cos(lat * Math.PI / 180), r = [];
  for (const s of base) {
    if (Math.abs(s.lat - lat) > dLat || Math.abs(s.lon - lon) > dLon) continue;
    const d = distance([lat, lon], [s.lat, s.lon]);
    if (d <= rayon) r.push({ ...s, d });
  }
  return r.sort((a, b) => a.d - b.d);
}

// Les plus hauts sommets dans un rectangle de la carte, sans les empiler les uns sur les autres.
export async function sommetsVisibles(b, max = 60) {
  const base = await baseSommets(), pasLat = (b.n - b.s) / 14, pasLon = (b.e - b.w) / 8, pris = [];
  const ici = base.filter(s => s.lat > b.s && s.lat < b.n && s.lon > b.w && s.lon < b.e).sort((x, y) => y.alt - x.alt);
  for (const s of ici) {
    if (pris.length >= max) break;
    if (!pris.some(p => Math.abs(p.lat - s.lat) < pasLat && Math.abs(p.lon - s.lon) < pasLon)) pris.push(s);
  }
  return pris;
}

// Le massif (ou le pays) d'un point : celui du sommet connu le plus proche.
export async function lieuDuPoint(lat, lon) {
  const p = (await sommetsProches(lat, lon, 30000))[0] || (await sommetsProches(lat, lon, 120000))[0];
  return p ? p.lieu : '';
}
