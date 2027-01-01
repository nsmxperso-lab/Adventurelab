// Inventaire : tout son matos dans une grille, comme dans un jeu. Chaque objet gagne en grade avec les sorties, pas avec son prix.
import { lire, ecrire, id } from './db.js';
import { nombre } from './geo.js';
import { esc, insecable, toast, ouvrirFeuille, fermerFeuille, confirmer, lireFichier } from './ui.js';
import { garderPhoto, lirePhoto, jeterPhoto, vignette, cadreur, CADRE } from './photos.js';
import { icone } from './icones.js';
import { TYPES, typeDe, demandes, aPosseder } from '../data/objets.js';
import { MODELES, CATEGORIES } from '../data/listes.js';
import { listeSommets } from './sommets.js';

let objets = [], racine = null, filtre = '', enSac = false, sacCourant = null;
export const kg = g => g >= 1000 ? `${nombre(g / 1000, 1)} kg` : `${nombre(g)} g`;

// Grades : nombre de sorties où l'objet était dans le sac.
const GRADES = [[0, 'Neuf'], [1, 'Rodé'], [3, 'Fidèle'], [6, 'Vétéran'], [10, 'Légendaire']];
const grade = n => { let g = 0; GRADES.forEach(([s], i) => { if (n >= s) g = i; }); return g; };
const ETATS = { bon: 'Bon état', use: 'Usé', reparer: 'À réparer', prete: 'Prêté' };

// Les anciens objets n'avaient qu'un nom, une catégorie et un poids.
export async function lireInventaire() {
  objets = await lire('inventaire', []);
  for (const o of objets) if (o.type === undefined) o.type = typeDe(`${o.nom} ${o.modele || ''}`);
  return objets;
}
const sauver = () => ecrire('inventaire', objets);

// Qui était de quelle sortie ? Un objet mis dans le sac depuis l'inventaire est suivi exactement ; sinon on se fie à son type.
async function usages() {
  const par = new Map(), noter = (o, cle, nom) => { if (!o) return; if (!par.has(o.id)) par.set(o.id, new Map()); par.get(o.id).set(cle, nom); };
  const vus = new Set(), depuis = (o, jour) => !o.depuis || !jour || jour >= o.depuis;
  const attribuer = (cle, nom, jour, elements) => {
    for (const e of elements) {
      const exact = e.inv && objets.find(o => o.id === e.inv);
      if (exact) { noter(exact, cle, nom); continue; }
      const types = demandes(e.nom).flat(); if (!types.length) { const t = typeDe(e.nom); if (t) types.push(t); }
      for (const t of types) noter(objets.find(o => o.type === t && depuis(o, jour)), cle, nom);
    }
  };
  for (const s of await lire('sorties', [])) {
    if (!s.retour || new Date(s.retour) > new Date()) continue;
    const f = (s.liste || []).filter(i => i.fait); if (!f.length) continue;
    vus.add(s.id); attribuer(s.id, s.nom, s.retour.slice(0, 10), f);
  }
  for (const s of listeSommets()) if (s.sac && s.sac.length && !vus.has(s.sortieId)) attribuer(s.sortieId || s.id, s.nom, s.date, s.sac.map(nom => ({ nom })));
  return par;
}

const visuel = o => o.vignette ? `<img src="${o.vignette}" alt="">` : icone((TYPES[o.type] || { ic: 'objet' }).ic);
const dansSac = o => !!(sacCourant && sacCourant.items.some(i => i.fait && (i.inv === o.id || (!i.inv && o.type && demandes(i.nom).flat().includes(o.type) && objets.find(x => x.type === o.type) === o))));

export async function renduInventaire(el, sac) {
  racine = el; sacCourant = sac;
  await lireInventaire();
  const U = await usages(), cats = [...CATEGORIES, ''].filter(c => objets.some(o => (CATEGORIES.includes(o.cat) ? o.cat : '') === c));
  if (filtre && !cats.includes(filtre)) filtre = '';
  const ordre = c => { const i = CATEGORIES.indexOf(c); return i < 0 ? 99 : i; };
  const vus = objets.filter(o => !filtre || o.cat === filtre).sort((a, b) => ordre(a.cat) - ordre(b.cat));
  const poids = objets.reduce((a, o) => a + (+o.poids || 0), 0), prix = objets.reduce((a, o) => a + (+o.prix || 0), 0);
  const aPrendre = await duSac();
  const vides = objets.length ? (4 - (vus.length + 1) % 4) % 4 : 11;
  racine.innerHTML = `${aPrendre.length ? `<div class="bloc so-prop"><div class="so-prop-tete">${icone('sac')}<div class="grow"><h2>${aPrendre.length} objets à reprendre</h2><p>Ils étaient cochés dans le sac de tes sorties. Tu choisis ceux que tu gardes.</p></div></div><div class="rang"><button class="btn plein" id="in-reprendre">Les ajouter</button></div></div>` : ''}
    ${objets.length ? `<div class="bloc in-tete"><div><b>${objets.length}</b><span>objet${objets.length > 1 ? 's' : ''}</span></div>${poids ? `<div><b>${nombre(poids / 1000, 1)}<small>kg</small></b><span>pesés</span></div>` : ''}${prix ? `<div><b>${nombre(prix)}<small>€</small></b><span>dépensés</span></div>` : ''}
      <button class="btn ${enSac ? 'plein' : ''}" id="in-sac" aria-pressed="${enSac}">${enSac ? 'Terminé' : 'Faire mon sac'}</button></div>
    ${enSac ? `<p class="in-aide">${esc(insecable(`Touche ce que tu ${sac.finie ? 'avais emporté' : 'emportes'}${sac.titre ? ` pour « ${sac.titre} »` : ''}.`))} <b id="in-poids"></b></p>` : ''}
    ${cats.length > 1 ? `<div class="in-filtres"><button data-f="" aria-pressed="${!filtre}">Tout</button>${cats.filter(Boolean).map(c => `<button data-f="${esc(c)}" aria-pressed="${filtre === c}">${esc(c)}</button>`).join('')}</div>` : ''}` : ''}
    <div class="in-grille ${enSac ? 'en-sac' : ''}">${vus.map(o => { const n = U.has(o.id) ? U.get(o.id).size : 0, g = grade(n); return `<button class="in-case g${g} ${dansSac(o) ? 'pris' : ''} ${o.etat === 'reparer' ? 'casse' : o.etat === 'prete' ? 'prete' : ''}" data-o="${o.id}" aria-label="${esc(o.nom)}, ${GRADES[g][1]}">${visuel(o)}<span>${esc(TYPES[o.type] && o.nom === TYPES[o.type].nom ? TYPES[o.type].court || o.nom : o.nom)}</span>${g ? `<i>${'<u></u>'.repeat(g)}</i>` : ''}<em><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></em></button>`; }).join('')}<button class="in-case plus" id="in-plus" aria-label="Ajouter un objet"><b>+</b></button>${'<div class="in-case vide"></div>'.repeat(vides)}</div>
    <div class="rang"><button class="btn" id="in-coller">Coller une liste</button></div>
    <h2 class="so-titre">Prêt pour</h2><div class="in-sets">${MODELES.filter(x => x.id !== 'journee').map(x => { const e = equipement(x), n = e.filter(y => y.objet).length; return `<button class="bloc in-set" data-set="${x.id}"><span class="in-jauge" style="--p:${(100 * n / e.length).toFixed(0)}"><b>${n}</b><small>/${e.length}</small></span><span class="grow"><b>${esc(x.court || x.nom)}</b><span class="petit">${n === e.length ? 'Tu as tout' : `Il manque : ${e.filter(y => !y.objet).slice(0, 3).map(y => esc(y.nom.toLowerCase())).join(', ')}${e.length - n > 3 ? '…' : ''}`}</span></span></button>`; }).join('')}</div>`;

  const q = i => racine.querySelector('#' + i);
  if (q('in-reprendre')) q('in-reprendre').onclick = () => reprendre(aPrendre);
  if (q('in-sac')) q('in-sac').onclick = () => { enSac = !enSac; refaire(); };
  q('in-plus').onclick = () => editer(null);
  q('in-coller').onclick = coller;
  racine.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtre = b.dataset.f; refaire(); });
  racine.querySelectorAll('[data-set]').forEach(b => b.onclick = () => ouvrirEquipement(MODELES.find(x => x.id === b.dataset.set)));
  racine.querySelectorAll('[data-o]').forEach(b => b.onclick = async () => {
    const o = objets.find(x => x.id === b.dataset.o);
    if (!enSac) { fiche(o, U.get(o.id)); return; }
    await basculerSac(o); b.classList.toggle('pris', dansSac(o)); majPoids();
  });
  majPoids();
}
const refaire = () => renduInventaire(racine, sacCourant);
function majPoids() {
  const z = racine.querySelector('#in-poids'); if (!z) return;
  const dedans = sacCourant.items.filter(i => i.fait), g = dedans.reduce((a, i) => a + (+i.poids || 0), 0);
  z.textContent = `${dedans.length} objet${dedans.length > 1 ? 's' : ''}${g ? `, ${kg(g)}` : ''}`;
}

// Mettre ou retirer un objet du sac de la sortie. S'il répond à une ligne de la liste (« Duvet »), c'est cette ligne qui se coche.
async function basculerSac(o) {
  const L = sacCourant.items, la = L.find(i => i.fait && (i.inv === o.id || (!i.inv && demandes(i.nom).flat().includes(o.type))));
  if (la) { if (la.ajout) L.splice(L.indexOf(la), 1); else { la.fait = false; delete la.inv; } }
  else {
    const attend = o.type && L.find(i => !i.fait && demandes(i.nom).flat().length === 1 && demandes(i.nom).flat()[0] === o.type);
    if (attend) Object.assign(attend, { fait: true, inv: o.id, poids: attend.poids || o.poids || '' });
    else L.push({ id: id(), nom: o.modele ? `${o.nom} (${o.modele})` : o.nom, cat: o.cat, poids: o.poids || '', fait: true, inv: o.id, ajout: true });
  }
  await sacCourant.sauver();
}

/* ---------- Fiche d'un objet ---------- */
function fiche(o, sorties) {
  const n = sorties ? sorties.size : 0, g = grade(n), suite = GRADES[g + 1], dedans = dansSac(o);
  const c = ouvrirFeuille(o.nom, `<div class="in-fiche g${g}"><div class="in-visuel">${visuel(o)}</div>
      <div class="in-nom">${o.modele ? `<p>${esc(o.modele)}</p>` : ''}<b class="in-grade">${GRADES[g][1]}<i>${'<u></u>'.repeat(g)}${'<u class="non"></u>'.repeat(4 - g)}</i></b>
      <span class="petit">${n ? `${n} sortie${n > 1 ? 's' : ''}` : 'Pas encore sorti'}${suite ? `, ${GRADES[g + 1][1]} à ${suite[0]}` : ''}</span></div></div>
    ${o.poids || o.prix || (o.etat && o.etat !== 'bon') ? `<div class="chiffres">${o.poids ? `<div><b>${kg(+o.poids)}</b><span>poids</span></div>` : ''}${o.prix ? `<div><b>${nombre(+o.prix, 2)} €</b><span>payé</span></div>` : ''}${o.prix && n ? `<div><b>${nombre(o.prix / n, 1)} €</b><span>par sortie</span></div>` : ''}${o.etat && o.etat !== 'bon' ? `<div><b>${ETATS[o.etat]}</b><span>état</span></div>` : ''}</div>` : ''}
    ${n ? `<p class="in-sorties">${[...sorties.values()].map(x => `<span>${icone('t-massifs')}${esc(x)}</span>`).join('')}</p>` : ''}
    ${o.note ? `<p>${esc(o.note)}</p>` : ''}
    <div class="rang">${sacCourant.finie ? '' : `<button class="btn ${dedans ? '' : 'plein'}" data-a="sac">${dedans ? 'Retirer du sac' : 'Mettre dans le sac'}</button>`}<button class="btn" data-a="edit">Modifier</button></div>`);
  if (!sacCourant.finie) c.querySelector('[data-a=sac]').onclick = async () => { await basculerSac(o); fermerFeuille(); toast(dedans ? 'Retiré du sac' : 'Dans le sac'); refaire(); };
  c.querySelector('[data-a=edit]').onclick = () => editer(o);
}

async function editer(o, depart = {}) {
  const neuf = !o; o = o || { id: id(), nom: '', modele: '', cat: '', type: '', poids: '', prix: '', etat: 'bon', note: '', depuis: new Date().toISOString().slice(0, 10), ...depart };
  let photo = o.photo || null, src = photo ? await lirePhoto(photo) : null, lireCadre = null, jetee = null, type = o.type, choisi = !neuf;
  const c = ouvrirFeuille(neuf ? 'Nouvel objet' : 'Modifier', `
    <div class="in-form"><div class="in-visuel" id="ie-vue"></div><div class="grow"><label for="ie-nom">Nom</label><input id="ie-nom" value="${esc(o.nom)}" placeholder="Duvet, frontale…" autocomplete="off"><label for="ie-mod">Modèle <span class="facultatif">facultatif</span></label><input id="ie-mod" value="${esc(o.modele || '')}" autocomplete="off"></div></div>
    <div id="ie-cadre"></div>
    <div class="rang"><button class="btn" id="ie-photo">${photo ? 'Changer la photo' : 'Mettre une photo'}</button><button class="btn" id="ie-retirer" ${photo ? '' : 'hidden'}>Retirer</button></div>
    <div class="grille2"><div><label for="ie-type">Type</label><select id="ie-type"><option value="">Autre</option>${Object.entries(TYPES).sort((a, b) => a[1].nom.localeCompare(b[1].nom, 'fr')).map(([k, t]) => `<option value="${k}">${esc(t.nom)}</option>`).join('')}</select></div>
    <div><label for="ie-etat">État</label><select id="ie-etat">${Object.entries(ETATS).map(([k, v]) => `<option value="${k}" ${o.etat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div><label for="ie-poids">Poids (g)</label><input id="ie-poids" type="number" inputmode="numeric" min="0" value="${esc(o.poids || '')}"></div>
    <div><label for="ie-prix">Prix payé (€)</label><input id="ie-prix" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(o.prix || '')}"></div></div>
    <label for="ie-note">Note <span class="facultatif">facultatif</span></label><input id="ie-note" value="${esc(o.note || '')}">
    <div class="rang"><button class="btn plein large" id="ie-ok">${neuf ? 'Ajouter' : 'Valider'}</button></div>${neuf ? '' : '<div class="rang"><button class="btn danger large" id="ie-suppr">Supprimer</button></div>'}`);
  const v = i => c.querySelector('#' + i);
  const majVue = () => { v('ie-vue').innerHTML = src ? `<img src="${src}" alt="">` : icone((TYPES[type] || { ic: 'objet' }).ic); v('ie-type').value = type; };
  v('ie-nom').oninput = () => { if (!choisi) { type = typeDe(v('ie-nom').value); majVue(); } };
  v('ie-type').onchange = () => { type = v('ie-type').value; choisi = true; if (!v('ie-nom').value.trim() && TYPES[type]) v('ie-nom').value = TYPES[type].nom; majVue(); };
  majVue();
  const cadrer = async depart => { lireCadre = await cadreur(v('ie-cadre'), src, depart, 'carre'); };
  if (src) cadrer(o.cadre);
  v('ie-photo').onclick = async () => {
    const [f] = await lireFichier('image/*'); if (!f) return;
    try { const p = await garderPhoto(f, 900); if (photo && photo !== o.photo) await jeterPhoto(photo); else if (photo) jetee = photo; photo = p; src = await lirePhoto(p); majVue(); await cadrer(CADRE); v('ie-retirer').hidden = false; v('ie-photo').textContent = 'Changer la photo'; }
    catch (e) { toast('Cette photo ne peut pas être lue ici', 4000); }
  };
  v('ie-retirer').onclick = () => { if (photo === o.photo) jetee = photo; photo = null; src = null; lireCadre = null; v('ie-cadre').innerHTML = ''; v('ie-retirer').hidden = true; v('ie-photo').textContent = 'Mettre une photo'; majVue(); };
  v('ie-ok').onclick = async () => {
    const nom = v('ie-nom').value.trim(); if (!nom) { toast('Il manque le nom'); return; }
    const n = s => { const x = parseFloat(String(s).replace(',', '.')); return x > 0 ? x : ''; };
    const d = { ...o, nom, modele: v('ie-mod').value.trim(), type, cat: (TYPES[type] && TYPES[type].cat) || o.cat || 'Papiers et divers', poids: n(v('ie-poids').value), prix: n(v('ie-prix').value), etat: v('ie-etat').value, note: v('ie-note').value.trim() };
    if (photo) { const cadre = lireCadre ? lireCadre() : CADRE; Object.assign(d, { photo, cadre, vignette: await vignette(src, cadre, 200) }); } else { delete d.photo; delete d.cadre; delete d.vignette; }
    if (jetee) await jeterPhoto(jetee);
    // le premier de son type a sûrement fait les sorties d'avant ; pas celui qu'on rachète, ni celui qu'on louait
    if (neuf && !objets.some(x => x.type === type) && !(await lire('inventaire-ignores', [])).includes(type)) delete d.depuis;
    const i = objets.findIndex(x => x.id === o.id);
    if (i < 0) objets.push(d); else objets[i] = d;
    await sauver(); fermerFeuille(); refaire();
  };
  const s = v('ie-suppr');
  if (s) s.onclick = async () => {
    if (!(await confirmer(`Retirer « ${o.nom} » de ton inventaire ?`, 'Supprimer', true))) return;
    if (o.photo) await jeterPhoto(o.photo);
    objets = objets.filter(x => x.id !== o.id); await sauver(); refaire();
  };
}

/* ---------- Remplir : depuis les sorties, ou une liste collée ---------- */
async function duSac() {
  const non = await lire('inventaire-ignores', []), types = new Map();
  for (const s of await lire('sorties', [])) for (const i of s.liste || []) {
    if (!i.fait || i.inv) continue;
    for (const t of aPosseder(i.nom)) if (!types.has(t)) types.set(t, { nom: TYPES[t].nom, type: t, cat: TYPES[t].cat, poids: demandes(i.nom).length === 1 ? i.poids || '' : '' });
  }
  return [...types.values()].filter(x => !non.includes(x.type) && !objets.some(o => o.type === x.type));
}
function reprendre(liste) {
  const c = ouvrirFeuille('Ce qui est à toi', `<p class="petit">Décoche ce qui n’est pas à toi, prêté ou loué.</p>${liste.map((o, i) => `<label class="check in-choix"><input type="checkbox" data-i="${i}" checked>${icone(TYPES[o.type].ic)}<span class="nom">${esc(o.nom)}</span></label>`).join('')}<div class="rang"><button class="btn plein large" id="ir-ok">Ajouter à l’inventaire</button></div>`);
  c.querySelector('#ir-ok').onclick = async () => {
    const non = await lire('inventaire-ignores', []);
    c.querySelectorAll('[data-i]').forEach(i => { const o = liste[+i.dataset.i]; if (i.checked) objets.push({ id: id(), modele: '', prix: '', etat: 'bon', note: '', ...o }); else non.push(o.type); });
    await ecrire('inventaire-ignores', non); await sauver(); fermerFeuille(); refaire();
  };
}

// « Duvet : Forclaz MT500, 1,2 kg, 80 € » → un objet. Une ligne par objet.
export function lireLigne(l) {
  l = l.replace(/^[\s•*–\-\d.)]*(?=[^\s•*–\-.)\d])/, '').trim();
  if (!l || /:$/.test(l)) return null;
  let prix = '', poids = '';
  l = l.replace(/[,;(]?\s*(\d+(?:[.,]\d+)?)\s*(?:€|euros?)\)?/i, (_, n) => { prix = parseFloat(n.replace(',', '.')); return ''; })
    .replace(/[,;(]?\s*(\d+(?:[.,]\d+)?)\s*(kg|g)(?![a-zà-ÿ])\)?/i, (_, n, u) => { n = parseFloat(n.replace(',', '.')); poids = Math.round(u.toLowerCase() === 'kg' ? n * 1000 : n); return ''; });
  let [nom, ...reste] = l.split(/\s*:\s+|\s+[–—]\s+/), modele = reste.join(' ').replace(/^[\s,;]+|[\s,;]+$/g, '');
  nom = nom.replace(/[\s,;:]+$/, '');
  if (!modele) { const m = /^(.*?)\s*\((.+)\)$/.exec(nom); if (m) { nom = m[1]; modele = m[2]; } }
  if (!nom) return null;
  const type = typeDe(nom) || typeDe(modele);
  return { nom: nom[0].toUpperCase() + nom.slice(1), modele, type, cat: type ? TYPES[type].cat : 'Papiers et divers', poids, prix };
}
function coller() {
  const c = ouvrirFeuille('Coller une liste', `<p class="petit">Un objet par ligne. Tu peux mettre le modèle, le poids et le prix : « Duvet : Forclaz MT500, 1,2 kg, 80 € ». Un objet que tu as déjà est complété, pas ajouté en double.</p>
    <textarea id="ic-t" rows="9" placeholder="Duvet : Forclaz MT500, 80 €&#10;Frontale&#10;Couteau : Opinel n° 8"></textarea><p class="petit" id="ic-n"></p><div class="rang">${navigator.clipboard && navigator.clipboard.readText ? '<button class="btn" id="ic-coller">Coller</button>' : ''}<button class="btn plein" id="ic-ok" disabled>Ajouter</button></div>`);
  const t = c.querySelector('#ic-t'), ok = c.querySelector('#ic-ok'), lireTout = () => t.value.split('\n').map(lireLigne).filter(Boolean);
  const maj = () => { const n = lireTout().length; ok.disabled = !n; ok.textContent = n ? `Ajouter ${n} objet${n > 1 ? 's' : ''}` : 'Ajouter'; };
  t.oninput = maj;
  const b = c.querySelector('#ic-coller');
  if (b) b.onclick = async () => { try { t.value = await navigator.clipboard.readText(); maj(); } catch (e) { t.focus(); toast('Appuie longtemps dans le cadre, puis « Coller »', 4000); } };
  ok.onclick = async () => {
    let plus = 0, maj2 = 0;
    for (const n of lireTout()) {
      const meme = objets.find(o => n.type ? o.type === n.type && (!o.modele || !n.modele || o.modele.toLowerCase() === n.modele.toLowerCase()) : o.nom.toLowerCase() === n.nom.toLowerCase());
      if (meme) { for (const k of ['modele', 'poids', 'prix']) if (n[k]) meme[k] = n[k]; maj2++; } else { objets.push({ id: id(), etat: 'bon', note: '', ...n }); plus++; }
    }
    await sauver(); fermerFeuille(); toast([plus ? `${plus} ajouté${plus > 1 ? 's' : ''}` : '', maj2 ? `${maj2} complété${maj2 > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ')); refaire();
  };
}

/* ---------- « Prêt pour » : ce qu'il faut pour chaque type de sortie, et ce qui manque ---------- */
function equipement(modele) {
  const vus = new Map();
  for (const i of modele.items) for (const d of demandes(i.nom)) {
    const l = [].concat(d), cle = l.join();
    if (!vus.has(cle)) vus.set(cle, { types: l, nom: l.map(t => TYPES[t].nom).join(' ou '), ic: TYPES[l[0]].ic, court: TYPES[l[0]].court || TYPES[l[0]].nom, objet: objets.find(o => l.includes(o.type) && o.etat !== 'prete') });
  }
  return [...vus.values()];
}
// Pour « Prochains » : où en est le matos pour ce type de sortie ?
export async function etatMatos(idModele) {
  const x = MODELES.find(y => y.id === idModele); if (!x) return null;
  await lireInventaire();
  const e = equipement(x), manque = e.filter(y => !y.objet);
  return { n: e.length - manque.length, total: e.length, manque, note: x.note || '' };
}
export const possede = nom => demandes(nom).every(d => objets.some(o => [].concat(d).includes(o.type) && o.etat !== 'prete'));

function ouvrirEquipement(modele) {
  const e = equipement(modele), manque = e.filter(x => !x.objet), ai = e.filter(x => x.objet);
  const grille = l => `<div class="in-grille">${l.map(x => x.objet ? `<button class="in-case" data-ai="${x.objet.id}">${visuel(x.objet)}<span>${esc(x.court)}</span></button>` : `<button class="in-case manque" data-manque="${x.types[0]}" aria-label="Il manque : ${esc(x.nom)}">${icone(x.ic)}<span>${esc(x.court)}</span></button>`).join('')}</div>`;
  const c = ouvrirFeuille(modele.court || modele.nom, `${modele.note ? `<div class="note">${esc(insecable(modele.note))}</div>` : ''}
    ${manque.length ? `<h3>Il te manque ${manque.length} chose${manque.length > 1 ? 's' : ''}</h3><p class="petit">Touche un objet quand tu l’as.</p>${grille(manque)}` : '<p class="pret-fin">Tu as tout pour partir.</p>'}
    ${ai.length ? `<h3 style="margin-top:18px">Tu as</h3>${grille(ai)}` : ''}`);
  c.querySelectorAll('[data-manque]').forEach(b => b.onclick = () => { const t = b.dataset.manque; editer(null, { type: t, nom: TYPES[t].nom, cat: TYPES[t].cat }); });
  c.querySelectorAll('[data-ai]').forEach(b => b.onclick = async () => { const o = objets.find(x => x.id === b.dataset.ai); fiche(o, (await usages()).get(o.id)); });
}
