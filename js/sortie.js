// Onglet Sortie : check-list « Prêt à partir ? », fiche de sortie, soleil, temps de marche, météo, « prévenir quelqu'un ».
import { lire, ecrire, effacer, id } from './db.js';
import { soleil, fmtHeure, fmtDec, fmtDist, nombre, tempsMarche, fmtDuree, MODES, distance, regionBERA, saisonBERA, lienBERA } from './geo.js';
import { esc, insecable, toast, confirmer, partagerTexte, copier, lireFichier, imageEnDataURL, ouvrirImage, ouvrirFeuille, fermerFeuille } from './ui.js';
import { centre, position, listeTraces, carteLeaflet, ajouterTracesPretes } from './carte.js';
import { chargerMeteo, derniereMeteo, renduMeteo } from './meteo.js';
import { couvertureTraces } from './zones.js';
import { ouvrirZoneTraces } from './horsligne.js';
import { enSuisse } from './pays.js';
import { chargerSLF, dernierSLF } from './suisse.js';
import { SORTIES_PRETES } from '../data/sorties.js';
import { MODELES, separerBatons } from '../data/listes.js';
import { sommetAPlanter, planterDepuisSortie } from './sommets.js';
import { icone } from './icones.js';

let sorties = [], active = null, racine = null;
let beraOuvert = null; // null : ouvert tant que ce n'est pas fait ; sinon le choix de l'utilisateur
let slfOuvert = false;
let volet = null; // volet choisi à la main ; null : le plus utile selon la date
const COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

export async function initSortie(el) {
  racine = el;
  sorties = await lire('sorties', []);
  for (const s of sorties) if (!Array.isArray(s.traceIds)) s.traceIds = s.traceId ? [s.traceId] : [];
  const ida = await lire('sortie-active');
  active = sorties.find(s => s.id === ida) || sorties[sorties.length - 1] || null;
  if (sorties.map(s => separerBatons(s.liste || [], id)).some(Boolean)) await ecrire('sorties', sorties);
  await rendu();
}

export const sortieActive = () => active;
export async function sauver() {
  await ecrire('sorties', sorties);
  if (active) await ecrire('sortie-active', active.id);
  window.dispatchEvent(new Event('sortie-maj'));
}

// « + Nouvelle » : une fiche vide, ou une sortie déjà préparée (traces, horaires, conseils, liste de matos).
function choisirNouvelle() {
  const c = ouvrirFeuille('Nouvelle sortie', `
    <button class="btn large" id="n-vide">Partir d’une fiche vide</button>
    <h3 style="margin:20px 0 2px">Sorties prêtes</h3>
    <p class="petit">Traces, horaires, conseils et liste de matos déjà remplis. Tu changes ce que tu veux ensuite.</p>
    ${SORTIES_PRETES.map(m => `<div class="prete"><b>${esc(m.nom)}</b><div class="petit">${esc(insecable(m.lieu))}<br>${esc(insecable(m.resume))}</div>
      <label for="n-${m.id}">${m.jours > 1 ? 'Premier jour' : 'Jour'}</label>
      <div class="rang"><input id="n-${m.id}" type="date" value="${local(prochain(m.semaine || 0)).slice(0, 10)}"><button class="btn accent" data-pret="${m.id}">Ajouter</button></div></div>`).join('')}`);
  c.querySelector('#n-vide').onclick = () => { fermerFeuille(); nouvelle(); };
  c.querySelectorAll('[data-pret]').forEach(b => b.onclick = async () => {
    const jour = c.querySelector(`#n-${b.dataset.pret}`).value;
    if (!jour) { toast('Choisis d’abord le jour'); return; }
    b.disabled = true;
    await depuisModele(SORTIES_PRETES.find(m => m.id === b.dataset.pret), jour);
    fermerFeuille();
  });
}

// Le prochain jour de la semaine voulu (0 = dimanche). Le jour même, jusqu'à midi.
function prochain(semaine) {
  const d = new Date(), ecart = (semaine - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + (ecart || (d.getHours() < 12 ? 0 : 7)));
  return d;
}

async function depuisModele(m, jour) {
  const traceIds = await ajouterTracesPretes(m);
  const modele = MODELES.find(x => x.id === m.modele);
  const fin = new Date(`${jour}T12:00`); fin.setDate(fin.getDate() + (m.jours || 1) - 1);
  const dernier = local(fin).slice(0, 10), retour = `${dernier}T${m.retour}`;
  const s = {
    id: id(), prete: m.id, nom: m.nom, debut: `${jour}T${m.depart}`, retour, alerte: m.alerte ? `${dernier}T${m.alerte}` : local(new Date(new Date(retour).getTime() + 2 * 3600e3)), demiTour: `${dernier}T${m.demiTour}`,
    lieu: m.points[0] ? { lat: m.points[0].lat, lon: m.points[0].lon, nom: m.points[0].nom } : null, itineraire: insecable(m.itineraire), traceId: traceIds[0] || '', traceIds, mode: m.mode, participants: '', transport: insecable(m.transport), nuit: insecable(m.nuit), soir: m.soir || '', contactNom: '', contactTel: '', notes: insecable(m.notes),
    liste: modele ? modele.items.map(i => ({ id: id(), nom: i.nom, cat: i.cat, poids: '', fait: false })) : [], pret: {}, beraNote: ''
  };
  sorties.push(s); active = s; beraOuvert = null; slfOuvert = false; volet = null;
  await sauver(); await rendu();
  if (racine.parentElement) racine.parentElement.scrollTop = 0;
  toast('Sortie ajoutée. Il reste à télécharger la carte, en Wi-Fi.', 4500);
}

function nouvelle() {
  const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0);
  const f = new Date(d); f.setHours(17, 0, 0, 0);
  const s = { id: id(), nom: 'Nouvelle sortie', debut: local(d), retour: local(f), alerte: local(new Date(f.getTime() + 2 * 3600e3)), demiTour: '', lieu: null, itineraire: '', traceId: '', traceIds: [], mode: 'pied', participants: '', transport: '', contactNom: '', contactTel: '', notes: '', liste: [], pret: {}, beraNote: '' };
  sorties.push(s); active = s; volet = 'fiche'; sauver(); rendu();
}

// Depuis l'onglet Sommets, « Prochains » : une fiche à son nom, avec la liste de matos qui va avec.
export async function preparerSortie(o) {
  const deja = sorties.find(s => s.objectif === o.id && new Date(s.retour) > new Date());
  if (deja) { active = deja; volet = null; await sauver(); toast('Cette sortie est déjà commencée, la voilà'); return; }
  nouvelle();
  const m = MODELES.find(x => x.id === o.modele);
  Object.assign(active, {
    nom: o.nom, objectif: o.id, notes: o.note || '', lieu: o.lat != null ? { lat: o.lat, lon: o.lon, nom: o.alt ? o.nom : o.ou || o.nom } : null,
    liste: m ? m.items.map(i => ({ id: id(), nom: i.nom, cat: i.cat, poids: '', fait: false })) : []
  });
  await sauver(); toast(m ? 'Sortie créée, avec sa liste de matos. Mets les dates.' : 'Sortie créée. Mets les dates.', 4500);
}

const local = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const lireDate = v => v ? new Date(v) : null;
const fmtQuand = v => { const d = lireDate(v); return d ? `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${fmtHeure(d)}` : '–'; };
const quand = t => { const d = new Date(t); return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric' })} à ${fmtHeure(d)}`; };
// Les soirs passés dehors : du premier jour à la veille du retour. Vide pour une sortie d'un jour.
function soirs(s) {
  const a = lireDate(s.debut), b = lireDate(s.retour), l = [];
  if (!a || !b) return l;
  for (const d = new Date(a.getFullYear(), a.getMonth(), a.getDate()); d < b && d.toDateString() !== b.toDateString() && l.length < 30; d.setDate(d.getDate() + 1)) l.push(new Date(d));
  return l;
}
const modelePret = s => SORTIES_PRETES.find(m => m.id === s.prete) || null;
function depuis(t) {
  const min = (Date.now() - t) / 60000;
  if (min < 2) return 'à l’instant';
  if (min < 60) return `il y a ${Math.round(min)} min`;
  if (min < 36 * 60) return `il y a ${Math.round(min / 60)} h`;
  return `il y a ${Math.round(min / 1440)} jours`;
}

// Point de référence de la sortie : le lieu de départ choisi, sinon le début de la première trace.
async function lieuDe(s) {
  if (!s) return null;
  if (s.lieu) return s.lieu;
  const idt = (s.traceIds || [])[0];
  if (idt) { const pts = await lire('trace:' + idt, []); if (pts.length) return { lat: pts[0][0], lon: pts[0][1], nom: 'Début de la trace' }; }
  return null;
}

async function passeEnSuisse(s) {
  for (const idt of s.traceIds || []) if ((await lire('trace:' + idt, [])).some(p => enSuisse(p[0], p[1]))) return true;
  return !!(s.lieu && enSuisse(s.lieu.lat, s.lieu.lon));
}

// La météo compte surtout au point le plus haut des traces cochées. Sans trace, on prend le lieu de départ.
async function lieuMeteo(s) {
  let haut = null;
  for (const idt of s.traceIds || []) for (const p of await lire('trace:' + idt, [])) if (p[2] != null && (!haut || p[2] > haut[2])) haut = p;
  if (haut) return { lat: haut[0], lon: haut[1], alt: haut[2], nom: 'le point haut de ta trace' };
  const l = await lieuDe(s);
  return l ? { lat: l.lat, lon: l.lon, alt: null, nom: '' } : null;
}

// Sur plusieurs jours, avec une trace cochée par jour : le point haut de chaque jour, et le bout de sa trace, là où on dort.
async function lieuxParJour(s) {
  const n = soirs(s).length + 1, l = [];
  if (n < 2 || (s.traceIds || []).length !== n) return l;
  for (const idt of s.traceIds) {
    const pts = (await lire('trace:' + idt, [])).filter(p => p[2] != null);
    if (!pts.length) return [];
    const lieu = p => ({ lat: p[0], lon: p[1], alt: p[2] });
    l.push({ haut: lieu(pts.reduce((a, p) => p[2] > a[2] ? p : a)), bout: lieu(pts[pts.length - 1]) });
  }
  return l;
}

// La prévision gardée dans le téléphone est-elle celle d'un autre endroit ?
const ailleurs = (m, l) => !!(m && m._lieu && l) && (distance([l.lat, l.lon], [m._lieu.lat, m._lieu.lon]) > 25000 || (l.alt != null && Math.abs((m.elevation ?? l.alt) - l.alt) > 200));

// La veille d'une sortie prête : ce qui reste à faire, les vidéos à regarder tant qu'il y a du réseau.
const lien = ([nom, url]) => `<a class="btn" href="${esc(url)}"${url.startsWith('tel:') ? '' : ' target="_blank" rel="noopener"'}>${esc(nom)}</a>`;
function renduAvant(s) {
  const m = modelePret(s);
  if (!m || !m.avant) return '';
  return `<div class="bloc" id="s-avant"><h2>À faire la veille</h2>
    ${m.avant.map(([t, liens], i) => `<label class="check choix-trace"><input type="checkbox" data-avant="${i}" ${s.avant && s.avant[i] ? 'checked' : ''}><span class="nom">${esc(insecable(t))}</span></label>${liens ? `<div class="rang liens-avant">${liens.map(lien).join('')}</div>` : ''}`).join('')}
    ${m.videos ? `<h3>Vidéos à regarder chez toi</h3><p class="petit">Sur YouTube, il faut du réseau.</p><ul class="liste videos">${m.videos.map(([nom, par, url]) => `<li><a class="grow" href="${esc(url)}" target="_blank" rel="noopener"><b>${esc(nom)}</b><div class="petit">${esc(insecable(par))}</div></a></li>`).join('')}</ul>` : ''}</div>`;
}

// Le plan d'une sortie prête : les étapes de chaque jour, puis ce qu'il faut cocher le matin avant de partir au sommet.
function renduPlan(s) {
  const m = modelePret(s);
  if (!m || !m.plan) return '';
  const jour = n => { const d = lireDate(s.debut); if (!d) return `Jour ${n + 1}`; d.setDate(d.getDate() + n); return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
  return `<div class="bloc" id="s-plan">
    ${m.plan.map((etapes, n) => `<h3 class="plan-jour">${jour(n)}</h3><ul class="plan">${etapes.map(([h, t]) => `<li data-quand="${n}|${esc(h)}"><b>${esc(h)}</b><span>${esc(insecable(t))}</span></li>`).join('')}</ul>`).join('')}
    ${m.feuVert ? `<h3>Avant de partir au sommet</h3><p class="petit">À cocher le matin même. S’il en manque une, pas de sommet.</p>
    ${m.feuVert.map((t, i) => `<label class="check choix-trace"><input type="checkbox" data-vert="${i}" ${cocheAujourdhui(s, i) ? 'checked' : ''}><span class="nom">${esc(insecable(t))}</span></label>`).join('')}
    <p class="feu" id="s-feu"></p>` : ''}
    ${m.neige ? `<h3>La neige sur ta trace</h3><ul class="puces">${m.neige.map(t => `<li>${esc(insecable(t))}</li>`).join('')}</ul>` : ''}
    ${m.demiTourSi ? `<h3>Demi-tour si</h3><ul class="puces">${m.demiTourSi.map(t => `<li>${esc(insecable(t))}</li>`).join('')}</ul>` : ''}</div>`;
}
// Une case cochée la veille ne compte pas : les conditions changent dans la nuit.
const cocheAujourdhui = (s, i) => !!(s.vert && s.vert[i]) && new Date(s.vert[i]).toDateString() === new Date().toDateString();
function majFeu(s) {
  const z = racine.querySelector('#s-feu'), m = modelePret(s); if (!z || !m) return;
  const tout = m.feuVert.every((_, i) => cocheAujourdhui(s, i)), dt = lireDate(s.demiTour);
  z.textContent = tout ? `Tout y est, tu peux monter.${dt ? ` Demi-tour à ${fmtHeure(dt)}, où que tu sois.` : ''}` : '';
}

// Le jour même, l'étape en cours ressort et les étapes passées s'effacent.
function majEtapes(s) {
  const d = lireDate(s.debut); if (!d) return;
  let ici = null;
  racine.querySelectorAll('.plan li').forEach(l => {
    const [n, h] = l.dataset.quand.split('|'), m = /^\D*(\d{1,2})\s*h(?:\s*(\d{2}))?/.exec(h);
    l.classList.remove('passe', 'la');
    if (!m) return;
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + +n, +m[1], +(m[2] || 0));
    if (t.toDateString() !== new Date().toDateString()) { if (t < new Date()) l.classList.add('passe'); return; }
    if (t <= new Date()) { if (ici) ici.classList.replace('la', 'passe'); l.classList.add('la'); ici = l; }
  });
}

const VOLETS = { preparer: 'Préparer', plan: 'Le plan', meteo: 'Météo', fiche: 'Fiche' };
function voletUtile(s) {
  const d = lireDate(s.debut), f = lireDate(s.retour), auj = new Date();
  const m = modelePret(s);
  return m && m.plan && d && f && auj >= new Date(d.getFullYear(), d.getMonth(), d.getDate()) && auj <= f ? 'plan' : 'preparer';
}
function montrerVolet(v) {
  if (!racine.querySelector(`[data-volet="${v}"]`)) v = 'preparer';
  racine.querySelectorAll('[data-volet]').forEach(z => { z.hidden = z.dataset.volet !== v; });
  racine.querySelectorAll('.segments button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v));
  racine.querySelectorAll(`[data-volet="${v}"] textarea[data-k]`).forEach(etirer);
}
// les zones de texte montrent tout leur contenu, sans avoir à défiler dedans
const etirer = z => { if (!z.scrollHeight) return; z.style.height = 'auto'; z.style.height = `${z.scrollHeight + 3}px`; };
// « mar. 29 – mer. 30 décembre », ou « mardi 29 décembre » pour un seul jour
function datesDe(s) {
  const a = lireDate(s.debut), b = lireDate(s.retour); if (!a) return '';
  if (!b || a.toDateString() === b.toDateString()) return a.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const memeMois = a.getMonth() === b.getMonth();
  return `${a.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', ...(memeMois ? {} : { month: 'long' }) })} – ${b.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' })}`;
}

async function rendu() {
  const enLigne = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let h = '';
  if (!enLigne && ios) h += `<div class="install"><b>Installe l’appli sur ton iPhone</b>Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ». Elle marchera alors sans réseau.</div>`;
  h += `<div class="entete"><div><h1>Sortie</h1><div class="sous">${active ? `${sorties.length > 1 ? '' : `${esc(active.nom)}<br>`}<span class="jour">${datesDe(active)}</span>` : 'Prépare ta sortie et préviens quelqu’un.'}</div></div><button class="btn" id="s-new">+ Nouvelle</button></div>`;
  if (sorties.length > 1) {
    h += `<select id="s-choix" aria-label="Choisir la sortie">${sorties.map(s => `<option value="${s.id}" ${active && s.id === active.id ? 'selected' : ''}>${esc(s.nom)}</option>`).join('')}</select>`;
  }
  if (!active) {
    h += `<div class="bloc"><p>Pas encore de sortie. Pars d’une fiche vide, ou d’une sortie déjà préparée.</p><button class="btn plein large" id="s-new2">Créer ma première sortie</button></div>`;
    racine.innerHTML = h;
    racine.querySelector('#s-new').onclick = choisirNouvelle; racine.querySelector('#s-new2').onclick = choisirNouvelle;
    return;
  }
  const s = active;
  const traces = await listeTraces();
  s.traceIds = (s.traceIds || []).filter(t => traces.some(x => x.id === t));
  s.suisse = await passeEnSuisse(s);
  s.debutTrace = s.lieu ? null : await lieuDe(s);
  const nuits = soirs(s).length;
  const plan = renduPlan(s);
  const noms = Object.entries(VOLETS).filter(([k]) => k !== 'plan' || plan);
  h += `<div class="segments" role="tablist">${noms.map(([k, n]) => `<button role="tab" data-v="${k}">${n}</button>`).join('')}</div>
  <div id="s-fini"></div>
  <div class="volet" data-volet="preparer">
  <div class="bloc" id="s-pret"></div>
  ${renduAvant(s)}
  <div class="bloc" id="s-prevenir"><h2>Prévenir quelqu’un</h2>
    <p class="petit">Avant de partir, envoie ton plan à un proche qui ne vient pas. S’il n’a pas de nouvelles à l’heure prévue, il appelle les secours.</p>
    <div class="grille2"><div><label for="f-cnom">Son prénom</label><input id="f-cnom" data-k="contactNom" value="${esc(s.contactNom)}"></div>
    <div><label for="f-ctel">Son numéro</label><input id="f-ctel" type="tel" data-k="contactTel" value="${esc(s.contactTel)}"></div></div>
    ${nuits ? `<label for="f-soir">Alerte si pas de nouvelles le soir à <span class="facultatif">facultatif</span></label><input id="f-soir" type="time" data-k="soir" value="${esc(s.soir || '')}">` : ''}
    <label for="f-alerte">Alerte si pas de nouvelles ${nuits ? 'du retour ' : ''}à</label><input id="f-alerte" type="datetime-local" data-k="alerte" value="${esc(s.alerte)}">
    <label>Message</label><div class="bloc" id="s-msg" style="white-space:pre-wrap;font-size:15px;margin:6px 0"></div>
    <div class="rang"><button class="btn plein" id="s-envoyer">Envoyer</button><button class="btn" id="s-copier">Copier</button></div>
  </div>
  </div>
  ${plan ? `<div class="volet" data-volet="plan">${plan}</div>` : ''}
  <div class="volet" data-volet="meteo">
  <div class="bloc"><h2>Météo</h2><div id="s-meteo"><p class="petit">Chargement…</p></div>
    <div class="rang"><button class="btn" id="s-meteo-maj">Mettre à jour la prévision</button></div>
  </div>
  <div class="bloc" id="s-soleil"></div>
  </div>
  <div class="volet" data-volet="fiche">
  <div class="bloc">
    <label for="f-nom">Nom</label><input id="f-nom" data-k="nom" value="${esc(s.nom)}">
    <label for="f-debut">Départ</label><input id="f-debut" type="datetime-local" data-k="debut" value="${esc(s.debut)}">
    <label for="f-retour">Retour prévu</label><input id="f-retour" type="datetime-local" data-k="retour" value="${esc(s.retour)}">
    <label for="f-dt">Demi-tour au plus tard <span class="facultatif">facultatif</span></label><input id="f-dt" type="datetime-local" data-k="demiTour" value="${esc(s.demiTour || '')}">
    <p class="petit">Affichée sur la carte le jour venu. Pour la calculer : onglet Guide, outil « Heure de demi-tour ».</p>
    <label for="f-iti">Itinéraire</label><textarea id="f-iti" data-k="itineraire" placeholder="Étapes, refuge, sommet…">${esc(s.itineraire)}</textarea>
    ${nuits ? `<label for="f-nuit">Où tu dors</label><textarea id="f-nuit" class="court" data-k="nuit" placeholder="Cabane, bivouac, avec les coordonnées">${esc(s.nuit || '')}</textarea>` : ''}
    <label>Traces de la sortie</label>
    <div id="s-traces">${traces.length ? traces.map(t => `<label class="check choix-trace"><input type="checkbox" style="--coche:${t.couleur}" data-trace="${t.id}" ${s.traceIds.includes(t.id) ? 'checked' : ''}><span class="nom">${esc(t.nom)}</span><span class="poids">${fmtDist(t.dist)}</span></label>`).join('') : '<p class="petit">Aucune trace pour l’instant : importe un GPX depuis la carte (bouton Traces).</p>'}</div>
    <label for="f-mode">Façon de marcher</label><select id="f-mode" data-k="mode">${Object.entries(MODES).map(([k, m]) => `<option value="${k}" ${k === s.mode ? 'selected' : ''}>${m.nom}</option>`).join('')}</select>
    <div id="s-temps"></div>
    <label>Lieu de départ</label>
    <div class="petit" id="s-lieu">${s.lieu ? `${esc(s.lieu.nom || 'Point choisi')} · ${fmtDec(s.lieu.lat, s.lieu.lon)}` : 'Pas encore choisi'}</div>
    <div class="rang"><button class="btn" id="s-lieu-carte">Centre de la carte</button><button class="btn" id="s-lieu-gps">Ma position</button>${s.traceIds.length ? '<button class="btn" id="s-lieu-trace">Début de la trace</button>' : ''}</div>
    <label for="f-part">Avec qui</label><input id="f-part" data-k="participants" value="${esc(s.participants)}" placeholder="Prénoms, ou « seul »">
    <label for="f-trans">Transport</label><textarea id="f-trans" class="court" data-k="transport" placeholder="Train, car, horaires…">${esc(s.transport)}</textarea>
    <label for="f-notes">Notes</label><textarea id="f-notes" data-k="notes">${esc(s.notes)}</textarea>
  </div>
  <div class="rang"><button class="btn danger" id="s-suppr">Supprimer cette sortie</button></div>
  </div>`;
  racine.innerHTML = h;

  racine.querySelector('#s-new').onclick = choisirNouvelle;
  const choix = racine.querySelector('#s-choix');
  if (choix) choix.onchange = () => { active = sorties.find(x => x.id === choix.value); beraOuvert = null; slfOuvert = false; volet = null; sauver(); rendu(); };
  racine.querySelectorAll('.segments button').forEach(b => b.onclick = () => {
    volet = b.dataset.v; montrerVolet(volet);
    // on repart du haut du volet, sans perdre les boutons de vue
    const vue = racine.parentElement, haut = racine.querySelector('.volet:not([hidden])').offsetTop - b.parentElement.offsetHeight - 40;
    if (vue && vue.scrollTop > haut) vue.scrollTop = Math.max(0, haut);
  });
  montrerVolet(volet || voletUtile(s));
  majEtapes(s);
  racine.querySelectorAll('textarea[data-k]').forEach(z => z.addEventListener('input', () => etirer(z)));
  racine.querySelectorAll('[data-k]').forEach(i => {
    const ev = i.tagName === 'SELECT' || i.type === 'datetime-local' || i.type === 'time' ? 'change' : 'input';
    i.addEventListener(ev, () => {
      s[i.dataset.k] = i.value;
      if (i.dataset.k === 'retour' && s.retour) s.alerte = local(new Date(new Date(s.retour).getTime() + 2 * 3600e3));
      sauver(); majCalculs();
      if (i.dataset.k === 'nom' && choix) choix.selectedOptions[0].textContent = s.nom;
      if (['retour', 'debut'].includes(i.dataset.k)) rendu();
    });
  });
  racine.querySelectorAll('[data-avant]').forEach(i => i.onchange = () => { s.avant = { ...(s.avant || {}), [i.dataset.avant]: i.checked }; sauver(); });
  racine.querySelectorAll('[data-vert]').forEach(i => i.onchange = () => {
    s.vert = { ...(s.vert || {}), [i.dataset.vert]: i.checked ? Date.now() : 0 };
    sauver(); majFeu(s);
  });
  majFeu(s);
  racine.querySelectorAll('[data-trace]').forEach(i => i.onchange = () => {
    s.traceIds = [...racine.querySelectorAll('[data-trace]:checked')].map(x => x.dataset.trace);
    s.traceId = s.traceIds[0] || '';
    sauver(); rendu();
  });
  const poserLieu = (lat, lon, nom) => { s.lieu = { lat, lon, nom }; sauver(); rendu(); };
  racine.querySelector('#s-lieu-carte').onclick = () => { const c = centre(); poserLieu(c.lat, c.lon, 'Centre de la carte'); };
  racine.querySelector('#s-lieu-gps').onclick = () => position ? poserLieu(position.lat, position.lon, 'Ma position') : toast('Pas encore de position GPS : active-la sur la carte');
  const lt = racine.querySelector('#s-lieu-trace');
  if (lt) lt.onclick = async () => { const pts = await lire('trace:' + s.traceIds[0], []); if (pts.length) poserLieu(pts[0][0], pts[0][1], 'Début de la trace'); };
  racine.querySelector('#s-envoyer').onclick = () => {
    const txt = message(s);
    s.pret = { ...(s.pret || {}), prevenu: Date.now() };
    sauver(); setTimeout(majPret, 600);
    const ua = navigator.userAgent;
    if (s.contactTel && /iphone|ipad|android/i.test(ua)) location.href = `sms:${encodeURIComponent(s.contactTel.replace(/\s/g, ''))}${/android/i.test(ua) ? '?' : '&'}body=${encodeURIComponent(txt)}`;
    else partagerTexte(txt, s.nom);
  };
  racine.querySelector('#s-copier').onclick = () => copier(message(s));
  racine.querySelector('#s-suppr').onclick = async () => {
    if (!(await confirmer(`Supprimer « ${s.nom} » et sa liste de matos ?`, 'Supprimer', true))) return;
    await effacer('bera:' + s.id); await effacer('slf:' + s.id);
    sorties = sorties.filter(x => x.id !== s.id); active = sorties[sorties.length - 1] || null; await sauver(); rendu();
  };
  racine.querySelector('#s-meteo-maj').onclick = async () => { await majMeteo(true); majPret(); };
  majCalculs();
  majMeteo(false);
  majPret();
  sommetAPlanter(s).then(p => {
    const z = racine.querySelector('#s-fini'); if (!z || !p || active !== s) return;
    z.innerHTML = `<div class="bloc so-prop"><div class="so-prop-tete">${icone('t-drapeau')}<div class="grow"><h2>C’est fait ?</h2><p>Ajoute ${esc(p.nom)} à tes sommets, avec ta photo là-haut.</p></div></div><div class="rang"><button class="btn plein">L’ajouter</button></div></div>`;
    z.querySelector('.btn').onclick = () => planterDepuisSortie(p);
  }).catch(() => {});
}

/* ---------- Check-list « Prêt à partir ? » ---------- */
async function majPret() {
  const z = racine && racine.querySelector('#s-pret');
  if (!z || !active) return;
  const s = active; s.pret = s.pret || {};
  const traces = (await listeTraces()).filter(t => (s.traceIds || []).includes(t.id));
  const lieu = await lieuDe(s);
  const items = [];

  if (traces.length) {
    const couv = await couvertureTraces(traces.map(t => t.id));
    const manque = traces.filter(t => !couv.find(c => c.id === t.id).zone);
    const trous = couv.filter(c => c.zone && c.zone.erreurs > 0);
    const dehors = traces.filter(t => couv.find(c => c.id === t.id).horsCarte);
    const ok = !manque.length && !trous.length && !dehors.length;
    items.push({
      cle: 'carte', auto: true, ok, titre: 'Carte hors ligne',
      detail: ok ? (traces.length > 1 ? 'Téléchargée autour de toutes les traces' : 'Téléchargée autour de la trace')
        : dehors.length && !manque.length ? `« ${dehors[0].nom} » sort de France et de Suisse : là-bas l’appli n’a pas de carte, prends aussi Organic Maps`
        : manque.length === traces.length ? 'Pas encore téléchargée' : manque.length ? `Manque autour de ${manque.map(t => `« ${t.nom} »`).join(', ')}`
          : `${trous[0].zone.erreurs} tuiles manquantes : relance le téléchargement`,
      action: ok || (dehors.length && !manque.length && !trous.length) ? null : 'Télécharger',
      faire: () => ouvrirZoneTraces(carteLeaflet(), manque.length ? manque : traces.filter(t => trous.some(c => c.id === t.id)), { apres: () => majPret() })
    });
  } else {
    items.push({ cle: 'carte', auto: true, ok: false, titre: 'Carte hors ligne', detail: 'Coche les traces de ta sortie dans « Fiche », ou télécharge une zone depuis la carte' });
  }

  const m = await derniereMeteo(), lm = await lieuMeteo(s);
  const loin = ailleurs(m, lm);
  const fraiche = !!(m && m._date && Date.now() - m._date < 24 * 3600e3 && !loin);
  items.push({
    cle: 'meteo', auto: true, ok: fraiche, titre: 'Météo du jour',
    detail: !m || !m._date ? 'Pas encore chargée' : loin ? 'La dernière prévision est pour un autre endroit' : `Mise à jour ${depuis(m._date)}`,
    action: fraiche ? null : 'Mettre à jour',
    faire: async () => { await majMeteo(true); majPret(); }
  });

  const region = lieu ? regionBERA(lieu.lat, lieu.lon) : null;
  if (region && saisonBERA(lireDate(s.debut) || new Date())) {
    const pret = modelePret(s);
    const captures = await lire('bera:' + s.id, []);
    const ouvert = beraOuvert === null ? !s.pret.bera : beraOuvert;
    const resume = [captures.length ? `${captures.length} capture${captures.length > 1 ? 's' : ''}` : '', s.beraNote ? 'notes' : ''].filter(Boolean).join(' et ');
    items.push({
      cle: 'bera', auto: false, ok: !!s.pret.bera, titre: 'Bulletin avalanche (BERA)',
      detail: s.pret.bera && !ouvert && resume ? `Lu · ${resume} à relire` : `${pret && pret.massif ? `Massif : ${pret.massif}. ` : ''}Il paraît vers 16 h pour le lendemain : lis-le la veille au soir`,
      action: s.pret.bera ? (ouvert ? 'Masquer' : 'Voir') : null,
      faire: () => { beraOuvert = !ouvert; majPret(); },
      plus: !ouvert ? '' : `<div class="pret-plus">${pret && pret.regleBera ? `<p class="regle">${esc(pret.regleBera)}</p>` : ''}
        <div class="rang" style="margin-top:0"><a class="btn accent" href="${pret && pret.bulletin ? pret.bulletin.url : lienBERA(region)}" target="_blank" rel="noopener">Ouvrir le BERA</a><button class="btn" id="b-capt">Joindre une capture</button></div>
        ${pret && pret.bulletin ? `<p class="petit">${esc(insecable(pret.bulletin.aide))}</p>` : ''}
        ${captures.length ? `<div class="captures">${captures.map(c => `<figure><img src="${c.data}" data-c="${c.id}" alt="Capture du BERA"><figcaption>${quand(c.date)}<button class="icone-btn" data-supp="${c.id}" aria-label="Retirer cette capture">×</button></figcaption></figure>`).join('')}</div>` : ''}
        <label for="f-bera">À retenir</label>
        <textarea id="f-bera" placeholder="Niveau, pentes à éviter (orientations, altitudes), tendance pour le lendemain">${esc(s.beraNote || '')}</textarea>
        <p class="petit">Sans réseau en route, tu n’auras pas le bulletin suivant : garde la tendance en tête. Les captures restent lisibles hors ligne.</p>
      </div>`
    });
  }

  // Suisse : le bulletin du SLF se lit directement dans l'appli.
  let pts = [];
  for (const t of traces) pts = pts.concat(await lire('trace:' + t.id, []));
  if (!pts.length && lieu) pts.push([lieu.lat, lieu.lon]);
  const depart = lireDate(s.debut);
  if (saisonBERA(depart || new Date()) && pts.some(p => enSuisse(p[0], p[1]))) {
    const b = await dernierSLF(s.id), S = b && b.secteurs[0];
    const bon = !!(S && S.fin && (!depart || (new Date(S.fin) > depart && new Date(S.debut) <= depart)));
    const rien = !!(b && !S);
    items.push({
      cle: 'slf', auto: true, ok: bon || rien, titre: 'Bulletin avalanche suisse (SLF)',
      detail: !b ? 'Il sort vers 17 h pour le lendemain : charge-le la veille au soir'
        : b.vide ? 'Pas de bulletin publié en ce moment' : rien ? 'Ta trace ne passe dans aucun secteur du bulletin'
          : bon ? `Danger ${S.degre || '?'}${S.nuance}, ${S.mot} · ${S.nom}` : `Celui du téléphone s’arrête le ${quand(S.fin)} : recharge-le la veille après 17 h`,
      action: bon ? (slfOuvert ? 'Masquer' : 'Voir') : 'Charger',
      faire: () => { if (bon) { slfOuvert = !slfOuvert; majPret(); } else majSLF(s, pts); },
      plus: !slfOuvert || !S ? '' : `<div class="pret-plus">
        ${b.secteurs.map(x => `<div class="slf"><span class="degre d${x.degre}">${x.degre || '?'}${x.nuance}</span><div class="grow"><b>${esc(x.nom)}</b> : danger ${esc(x.mot)}<div class="petit">Jusqu’au ${quand(x.fin)}</div></div></div>
        ${x.problemes.map(p => `<p><b>${esc(p.nom)}</b>${p.ou ? ` <span class="petit">${esc(p.ou)}</span>` : ''}<br>${esc(p.texte)}</p>`).join('')}`).join('')}
        <div class="rang"><button class="btn" id="slf-maj">Mettre à jour</button><a class="btn" href="https://www.slf.ch/fr/bulletin-davalanches-et-situation-nivologique/" target="_blank" rel="noopener">Bulletin complet</a></div>
        <p class="petit">Source : WSL Institut pour l’étude de la neige et des avalanches SLF, <a href="https://www.slf.ch" target="_blank" rel="noopener">www.slf.ch</a>. Il ne couvre que le côté suisse.</p>
      </div>`
    });
  }

  const liste = s.liste || [];
  const faits = liste.filter(i => i.fait).length;
  const sac = liste.length > 0 && faits === liste.length;
  items.push({
    cle: 'matos', auto: true, ok: sac, titre: 'Sac prêt',
    detail: liste.length ? `${faits} / ${liste.length} objets cochés` : 'La liste de matos est vide',
    action: sac ? null : 'Ouvrir', faire: () => { location.hash = '#matos'; }
  });

  items.push({
    cle: 'prevenu', auto: false, ok: !!s.pret.prevenu, titre: 'Quelqu’un est prévenu',
    detail: s.pret.prevenu ? `Plan envoyé à ${s.contactNom || 'ton proche'}` : `Envoie ton plan à ${s.contactNom || 'un proche qui ne vient pas'}`,
    action: s.pret.prevenu ? null : 'Voir', faire: () => racine.querySelector('#s-prevenir').scrollIntoView({ behavior: 'smooth', block: 'start' })
  });

  items.push({ cle: 'batterie', auto: false, ok: !!s.pret.batterie, titre: 'Téléphone et batterie externe chargés', detail: 'La veille au soir, avec le câble' });

  const n = items.filter(i => i.ok).length, fini = n === items.length;
  z.innerHTML = `<div class="pret-tete"><h2>Prêt à partir ?</h2><span class="pret-compte${fini ? ' fini' : ''}">${n}/${items.length}</span></div>
    ${items.map(i => `<div class="pret${i.ok ? ' ok' : ''}${i.auto ? ' auto' : ''}" data-p="${i.cle}">
      <button class="pret-etat" aria-pressed="${i.ok}" aria-label="${esc(i.titre)}">${COCHE}</button>
      <div class="grow"><b>${esc(i.titre)}</b><div class="petit">${esc(i.detail)}</div></div>
      ${i.action ? `<button class="btn" data-faire="${i.cle}">${esc(i.action)}</button>` : ''}
    </div>${i.plus || ''}`).join('')}
    ${fini ? '<p class="pret-fin">Tout est prêt. Bonne sortie !</p>' : ''}`;

  z.querySelectorAll('.pret').forEach(l => {
    const it = items.find(i => i.cle === l.dataset.p);
    l.querySelector('.pret-etat').onclick = () => {
      if (it.auto) { toast(it.ok ? 'C’est bon pour ça' : 'Ça se cochera tout seul une fois fait'); return; }
      s.pret[it.cle] = s.pret[it.cle] ? false : Date.now();
      l.classList.toggle('ok', !!s.pret[it.cle]); // tout de suite, sans attendre le recalcul
      sauver(); majPret();
    };
    const b = l.querySelector('[data-faire]');
    if (b) b.onclick = () => it.faire();
  });

  const majslf = z.querySelector('#slf-maj');
  if (majslf) majslf.onclick = () => majSLF(s, pts);

  const note = z.querySelector('#f-bera');
  if (note) {
    note.oninput = () => { s.beraNote = note.value; beraOuvert = true; sauver(); };
    note.onchange = () => { if (note.value.trim() && !s.pret.bera) { s.pret.bera = Date.now(); sauver(); majPret(); } };
    z.querySelector('#b-capt').onclick = async () => {
      const fichiers = await lireFichier('image/*', true);
      if (!fichiers.length) return;
      const captures = await lire('bera:' + s.id, []);
      for (const f of fichiers) {
        try { captures.push({ id: id(), date: Date.now(), data: await imageEnDataURL(f) }); }
        catch (e) { toast(`${f.name} : image illisible`); }
      }
      try { await ecrire('bera:' + s.id, captures); }
      catch (e) { toast('Plus assez de place sur le téléphone pour cette capture', 4000); return; }
      s.pret.bera = s.pret.bera || Date.now(); beraOuvert = true; sauver(); majPret();
    };
    z.querySelectorAll('.captures img').forEach(img => img.onclick = async () => {
      const c = (await lire('bera:' + s.id, [])).find(x => x.id === img.dataset.c);
      if (c) ouvrirImage(c.data, `BERA ajouté le ${quand(c.date)}`);
    });
    z.querySelectorAll('[data-supp]').forEach(b => b.onclick = async () => {
      if (!(await confirmer('Retirer cette capture du BERA ?', 'Retirer', true))) return;
      await ecrire('bera:' + s.id, (await lire('bera:' + s.id, [])).filter(x => x.id !== b.dataset.supp));
      majPret();
    });
  }
}

async function majSLF(s, pts) {
  if (!navigator.onLine) { toast('Pas de réseau : le dernier bulletin reste affiché'); return; }
  toast('Chargement du bulletin…');
  try { const b = await chargerSLF(s.id, pts); slfOuvert = b.secteurs.length > 0; toast(b.secteurs.length ? 'Bulletin à jour, gardé hors ligne' : 'Rien pour ta trace dans le bulletin'); }
  catch (e) { toast('Bulletin indisponible pour le moment'); }
  majPret();
}

function message(s) {
  const lignes = [`Salut ${s.contactNom || ''}`.trim() + ', je pars en sortie : ' + s.nom + '.'];
  lignes.push(`Départ ${fmtQuand(s.debut)}.`);
  lignes.push(`Retour prévu ${fmtQuand(s.retour)}.`);
  const nuits = soirs(s);
  if (nuits.length && s.nuit) lignes.push(`Je dors ici : ${s.nuit}.`);
  const champ = (titre, v) => `${titre} :${v.includes('\n') ? '\n' : ' '}${v}`; // un texte de plusieurs lignes commence à la ligne
  if (s.itineraire) lignes.push(champ('Itinéraire', s.itineraire));
  const dep = s.lieu || s.debutTrace;
  if (dep) lignes.push(`Point de départ : ${fmtDec(dep.lat, dep.lon)}`);
  if (s.participants) lignes.push(/^seule?$/i.test(s.participants.trim()) ? `Je pars ${s.participants.trim().toLowerCase()}.` : `Avec : ${s.participants}`);
  if (s.transport) lignes.push(champ('Transport', s.transport));
  // une heure d'alerte par soir passé dehors, puis celle du retour
  const heure = nuits.length && s.soir ? fmtHeure(new Date(`2000-01-01T${s.soir}`)) : '';
  if (heure) lignes.push('Je t’écris le soir en arrivant, et quand je suis redescendu.');
  const quandAlerter = [...(!heure ? [] : nuits.length > 2 ? [`un soir à ${heure}`] : nuits.map(d => `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${heure}`)), fmtQuand(s.alerte)].join(', ou ');
  lignes.push(s.suisse
    ? `Si t’as pas de nouvelles de moi ${quandAlerter}, appelle les secours suisses (Rega) au +41 333 333 333, ou le 112, et donne-leur ce message.`
    : `Si t’as pas de nouvelles de moi ${quandAlerter}, appelle le 112 et donne-leur ce message.`);
  return lignes.join('\n');
}

async function majCalculs() {
  const s = active; if (!s) return;
  const msg = racine.querySelector('#s-msg'); if (msg) msg.textContent = message(s);
  const zt = racine.querySelector('#s-temps');
  if (zt) {
    const toutes = await listeTraces(), ts = (s.traceIds || []).map(i => toutes.find(t => t.id === i)).filter(Boolean);
    const duree = t => fmtDuree(tempsMarche(t.dist, t.dPlus, t.dMoins, s.mode));
    // aller-retour par le même chemin : la descente se calcule à l'envers
    const retourDe = t => tempsMarche(t.dist, t.dMoins, t.dPlus, s.mode);
    const totalAR = t => fmtDuree(tempsMarche(t.dist, t.dPlus, t.dMoins, s.mode) + retourDe(t));
    const nuits = soirs(s);
    if (nuits.length === 1 && ts.length === 2 && ts.every(t => t.ar)) {
      // une trace par jour, aller-retour : la descente de la première se fait le deuxième jour
      const [a, b] = ts, jour = d => new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' });
      const ligne = (titre, texte, temps) => `<li><span class="grow"><b class="jour">${titre}</b><div class="petit">${texte}</div></span><b class="duree">${temps}</b></li>`;
      zt.innerHTML = `<ul class="liste">${ligne(jour(s.debut), `${fmtDist(a.dist)} · +${nombre(a.dPlus)} m`, duree(a))}
        ${ligne(jour(s.retour), `${fmtDist(2 * b.dist + a.dist)} · +${nombre(b.dPlus + b.dMoins + a.dMoins)} m<br>aller ${duree(b)}, retour ${fmtDuree(retourDe(b))}, puis ${fmtDuree(retourDe(a))} pour redescendre`, fmtDuree(tempsMarche(b.dist, b.dPlus, b.dMoins, s.mode) + retourDe(b) + retourDe(a)))}</ul>
        <p class="petit">Temps de marche sans les pauses.</p>`;
    } else if (ts.length === 1 && ts[0].ar) {
      const t = ts[0];
      zt.innerHTML = `<div class="chiffres"><div><b>${duree(t)}</b><span>aller, +${nombre(t.dPlus)} m</span></div><div><b>${fmtDuree(retourDe(t))}</b><span>retour</span></div><div><b>${totalAR(t)}</b><span>en tout, sans les pauses</span></div></div>`;
    } else if (ts.length === 1) {
      const t = ts[0];
      zt.innerHTML = `<div class="chiffres"><div><b>${fmtDist(t.dist)}</b><span>distance</span></div><div><b>+${nombre(t.dPlus)} m</b><span>montée</span></div><div><b>${fmtDuree(tempsMarche(t.dist, t.dPlus, t.dMoins, s.mode))}</b><span>de marche, sans les pauses</span></div></div>`;
    } else if (ts.length > 1) {
      zt.innerHTML = `<ul class="liste">${ts.map(t => `<li><span class="grow"><b style="color:${t.couleur}">${esc(t.nom)}</b><div class="petit">${fmtDist(t.ar ? 2 * t.dist : t.dist)}${t.ar ? ' aller-retour' : ''} · +${nombre(t.dPlus)} m${t.ar ? `<br>aller ${duree(t)}, retour ${fmtDuree(retourDe(t))}` : ''}</div></span><b class="duree">${t.ar ? totalAR(t) : duree(t)}</b></li>`).join('')}</ul>
        <p class="petit">Temps de marche sans les pauses.</p>`;
    } else zt.innerHTML = '';
  }
  const zs = racine.querySelector('#s-soleil');
  if (zs) {
    const d = lireDate(s.debut);
    const lieu = await lieuDe(s);
    if (!lieu || !d) { zs.innerHTML = '<h2>Soleil</h2><p class="petit">Choisis un lieu de départ pour voir les heures de jour.</p>'; return; }
    const fin = lireDate(s.retour) || d;
    let lignes = '';
    for (let j = new Date(d); j <= fin || lignes === '' || j.toDateString() === fin.toDateString(); j.setDate(j.getDate() + 1)) {
      const so = soleil(j, lieu.lat, lieu.lon);
      lignes += `<li><b style="flex:none;width:6.2em">${j.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</b><span class="grow">lever ${fmtHeure(so.lever)} · coucher <b>${fmtHeure(so.coucher)}</b> · nuit ${fmtHeure(so.nuit)}</span></li>`;
      if (lignes.length > 2000) break;
    }
    zs.innerHTML = `<h2>Soleil</h2><ul class="liste">${lignes}</ul><p class="petit">« Nuit » : il fait vraiment noir. En forêt et en hiver, il fait sombre plus tôt : prévois d’arriver au moins 30 min avant le coucher du soleil.</p>`;
  }
}

async function majMeteo(forcer) {
  const z = racine.querySelector('#s-meteo'); if (!z) return;
  const s = active;
  const der = await derniereMeteo();
  const debut = lireDate(s.debut), fin = lireDate(s.retour);
  const lieu = (await lieuMeteo(s)) || (position ? { lat: position.lat, lon: position.lon, alt: null, nom: '' } : null);
  // jamais la météo d'une autre sortie sous celle-ci
  const autre = ailleurs(der, lieu);
  const garde = !der ? `<p class="petit">${lieu ? 'Pas encore de prévision. Mets-la à jour, il faut du réseau.' : 'Choisis un lieu de départ dans « Fiche », puis mets à jour la prévision. Il faut du réseau.'}</p>`
    : autre ? '<p class="petit">La dernière prévision est pour un autre endroit. Mets-la à jour, il faut du réseau.</p>' : renduMeteo(der, debut, fin);
  z.innerHTML = garde;
  if (!forcer) return;
  if (!lieu) { toast('Choisis d’abord un lieu de départ'); return; }
  if (!navigator.onLine) { toast(der && !autre ? 'Pas de réseau : la dernière prévision reste affichée' : 'Pas de réseau : reconnecte-toi pour charger la prévision'); return; }
  z.innerHTML = '<p class="petit">Chargement…</p>';
  try { z.innerHTML = renduMeteo(await chargerMeteo(lieu.lat, lieu.lon, lieu.alt, lieu.nom, await lieuxParJour(s)), debut, fin); }
  catch (e) { z.innerHTML = garde; toast('Météo indisponible pour le moment'); }
}
