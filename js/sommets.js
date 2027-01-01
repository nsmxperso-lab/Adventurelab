// Onglet Sommets : ce qui est fait (photo, carte, montée en 3D), les prochains sommets et aventures, la progression et les trophées.
// Les points ne récompensent jamais la prise de risque : on compte des mètres montés, et un demi-tour vaut autant qu'un sommet.
import { lire, ecrire, effacer, id } from './db.js';
import { nombre, distance, fmtDist, cap, cardinal } from './geo.js';
import { esc, insecable, toast, ouvrirFeuille, fermerFeuille, confirmer, lireFichier, ouvrirImage } from './ui.js';
import { centre, position, surPosition, definirCible } from './carte.js';
import { chercherSommets, sommetsProches, lieuDuPoint } from './base-sommets.js';
import { garderPhoto, lirePhoto, jeterPhoto, vignette, cadreur, CADRE } from './photos.js';
import { dessinerSommets, allerAuSommet, surSommet, montrerAutour } from './sommets-carte.js';
import { enFrance, enSuisse } from './pays.js';
import { icone } from './icones.js';
import { etatMatos } from './inventaire.js';
import { typeDe, TYPES } from '../data/objets.js';
import { MODELES } from '../data/listes.js';

// Une fiche : etat 'fait', 'demi' (demi-tour) ou 'objectif' ; genre 'aventure' quand ce n'est pas un sommet (pas d'altitude, parfois pas de lieu).
let sommets = [], racine = null, defileListe = 0, volet = 'faits';
export const listeSommets = () => sommets;
const estSommet = s => s.genre !== 'aventure';
const passes = () => sommets.filter(s => s.etat !== 'objectif').sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.cree - a.cree);
const prochains = () => sommets.filter(s => s.etat === 'objectif').sort((a, b) => (a.rang ?? 1e9) - (b.rang ?? 1e9) || a.cree - b.cree);

const jourLong = d => d ? new Date(`${d}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const jourCourt = d => d ? new Date(`${d}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const aujourdhui = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const m = v => `${nombre(v)}\u00a0m`;

/* ---------- Démarrage ---------- */
export async function demarrerSommets() {
  sommets = await lire('sommets', []);
  surSommet(s => { if (s.id) location.hash = `#sommets/${s.id}`; else ouvrirSommetConnu(s); });
  dessinerSommets(sommets);
  surPosition(p => { if (!demarrerSommets.t || Date.now() - demarrerSommets.t > 15000) { demarrerSommets.t = Date.now(); verifierArrivee(p); } });
}

async function sauver() {
  await ecrire('sommets', sommets);
  dessinerSommets(sommets);
  window.dispatchEvent(new Event('sommets-maj'));
}

export async function montrerSommets(el, param) {
  racine = el;
  const vue = el.parentElement, s = param && sommets.find(x => x.id === param);
  if (!racine.dataset.fiche) defileListe = vue.scrollTop;
  racine.dataset.fiche = s ? s.id : '';
  if (s) { await renduFiche(s); vue.scrollTop = 0; } else { await renduListe(); vue.scrollTop = defileListe; }
}
const rafraichir = () => racine && (racine.dataset.fiche && sommets.some(s => s.id === racine.dataset.fiche) ? renduFiche(sommets.find(s => s.id === racine.dataset.fiche)) : renduListe());

/* ---------- Progression : des mètres, pas des points ---------- */
// Les étapes de la voie normale, côté Népal. On y « monte » avec le dénivelé cumulé de ses sorties.
const ETAPES = [['Katmandou', 1400], ['Lukla', 2860], ['Namche Bazar', 3440], ['Camp de base', 5364], ['Camp 1', 6065], ['Camp 2', 6400], ['Camp 3', 7200], ['Camp 4', 7950], ['Everest', 8849]];
const EVEREST = 8849;

export function metresMontes(liste = sommets) {
  const par = new Map(); // deux sommets dans la même sortie : la montée ne compte qu'une fois
  for (const s of liste) if (s.etat !== 'objectif' && s.dPlus > 0) { const k = s.sortieId || s.id; par.set(k, Math.max(par.get(k) || 0, s.dPlus)); }
  return [...par.values()].reduce((a, v) => a + v, 0);
}

function everest(total) {
  const tour = Math.floor(total / EVEREST), ici = total - tour * EVEREST;
  const W = 360, H = 196, X0 = 92, X1 = 338, Y0 = H - 14, Y1 = 20;
  const Y = z => Y0 - z / EVEREST * (Y0 - Y1);
  // une arête qui monte, avec ses ressauts ; les étapes tombent dessus à la bonne altitude
  const arete = [[0, 0], [.03, 420], [.06, 900], [.09, 1400], [.13, 1900], [.16, 2500], [.2, 2860], [.235, 3050], [.28, 3440], [.33, 4200], [.37, 4500], [.43, 5050], [.47, 5364], [.52, 5560], [.575, 6065], [.63, 6240], [.675, 6400], [.72, 6850], [.755, 7200], [.8, 7500], [.85, 7950], [.89, 8300], [.93, 8600], [.965, 8849]];
  const P = ([x, z]) => [X0 + x * (X1 - X0), Y(z)], txt = l => l.map(p => p.map(v => v.toFixed(1)).join()).join('L');
  const pts = arete.map(P), fait = [];
  for (let i = 0; i < arete.length; i++) {
    if (arete[i][1] <= ici) { fait.push(P(arete[i])); continue; }
    if (i) { const [a, b] = [arete[i - 1], arete[i]], u = (ici - a[1]) / (b[1] - a[1]); if (u > 0) fait.push(P([a[0] + (b[0] - a[0]) * u, ici])); }
    break;
  }
  const la = fait[fait.length - 1] || P([0, 0]);
  const suivante = ETAPES.find(e => e[1] > ici), derniere = [...ETAPES].reverse().find(e => e[1] <= ici);
  const ou = z => P(arete.find(a => a[1] === z));
  const noms = new Set([suivante && suivante[0], 'Camp de base', 'Everest']);
  const reperes = ETAPES.map(([n, z]) => {
    const [x, y] = ou(z), ok = z <= ici, proche = suivante && n === suivante[0];
    return `<circle cx="${x}" cy="${y}" r="${proche ? 4 : 2.6}" class="${ok ? 'ok' : proche ? 'vise' : ''}"/>${noms.has(n) ? `<text x="${proche ? Math.min(x - 9, la[0] - (y > la[1] - 13 ? 14 : -99)) : x - 9}" y="${y + (n === 'Everest' ? 1 : 3.5)}" class="${proche ? 'vise' : ''}">${n} <tspan>${nombre(z)}</tspan></text>` : ''}`;
  }).join('');
  const pied = `${X1 + 4},${Y(7600)}L${W},${Y(7250)}L${W},${H}L${X0 - 92},${H}L${X0 - 92},${Y(0)}`;
  return `<div class="bloc everest">
    <div class="ev-tete"><div><b>${nombre(total)}<small>m</small></b><span>montés depuis le début</span></div>${tour ? `<em>${tour} Everest</em>` : `<em>${nombre(100 * ici / EVEREST)} %</em>`}</div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Progression sur l’Everest : ${nombre(ici)} m sur ${nombre(EVEREST)}">
      <path class="ev-masse" d="M${txt(pts)}L${pied}Z"/>
      <path class="ev-reste" d="M${txt(pts)}"/>
      ${fait.length > 1 ? `<path class="ev-lueur" d="M${txt(fait)}"/><path class="ev-fait" d="M${txt(fait)}"/>` : ''}
      ${reperes}
      <circle class="ev-onde" cx="${la[0]}" cy="${la[1]}" r="6"/><circle class="ev-la" cx="${la[0]}" cy="${la[1]}" r="5"/>
    </svg>
    <p>${total ? `${derniere ? `Tu as passé ${derniere[0]}. ` : ''}Prochaine étape : <b>${suivante[0]}</b>, encore ${m(suivante[1] - ici)}.` : 'Chaque mètre monté pendant tes sorties te fait avancer sur la voie de l’Everest.'}</p></div>`;
}

/* ---------- Trophées ---------- */
const saison = d => { const [, a, j] = d.split('-').map(Number), x = a * 100 + j; return x >= 1221 || x < 320 ? 'hiver' : x < 621 ? 'printemps' : x < 922 ? 'été' : 'automne'; };
const plusTot = (l, f) => l.filter(f).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))[0];
const rang = (l, n) => l.slice().sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))[n - 1];
const TROPHEES = [
  { id: 'premier', nom: 'Premier sommet', ic: 't-drapeau', quoi: 'Atteindre un sommet. N’importe lequel.', ok: F => rang(F, 1) },
  { id: 'z2000', nom: 'Deux mille', txt: '2000', quoi: 'Un sommet à plus de 2 000 m.', ok: F => plusTot(F, s => s.alt >= 2000) },
  { id: 'hiver', nom: 'Hivernale', ic: 't-flocon', quoi: 'Un sommet en hiver, entre le 21 décembre et le 19 mars.', ok: F => plusTot(F, s => s.date && saison(s.date) === 'hiver') },
  { id: 'nuit', nom: 'Nuit là-haut', ic: 't-lune', quoi: 'Un sommet avec une nuit en cabane ou dehors.', ok: F => plusTot(F, s => s.nuits > 0) },
  { id: 'mille', nom: 'Mille mètres', ic: 't-monter', quoi: '1 000 m de montée ou plus dans la même sortie.', ok: (F, D, T, A) => plusTot([...F, ...D, ...A], s => s.dPlus >= 1000) },
  { id: 'photo', nom: 'La preuve', ic: 't-photo', quoi: 'Une photo de toi au sommet.', ok: F => plusTot(F, s => s.photo) },
  { id: 'demi', nom: 'Bonne décision', ic: 't-demi', quoi: 'Noter une sortie où tu as fait demi-tour. Savoir s’arrêter compte autant qu’arriver en haut.', ok: (F, D) => rang(D, 1) },
  { id: 'equipe', nom: 'À plusieurs', ic: 't-equipe', quoi: 'Un sommet avec quelqu’un.', ok: F => plusTot(F, s => s.avec) },
  { id: 'z3000', nom: 'Trois mille', txt: '3000', quoi: 'Un sommet à plus de 3 000 m.', ok: F => plusTot(F, s => s.alt >= 3000) },
  { id: 'revanche', nom: 'Revanche', ic: 't-revanche', quoi: 'Réussir un sommet où tu avais fait demi-tour.', ok: (F, D) => plusTot(F, s => D.some(d => (d.date || '') < (s.date || '') && distance([d.lat, d.lon], [s.lat, s.lon]) < 400)) },
  { id: 'promis', nom: 'Promis, tenu', ic: 't-etoile', quoi: 'Faire un sommet ou une aventure qui était dans tes Prochains.', ok: (F, D, T, A) => plusTot([...F, ...A], s => s.prevu) },
  { id: 'aventure', nom: 'Autre chose', ic: 't-pas', quoi: 'Finir une aventure qui n’est pas un sommet.', ok: (F, D, T, A) => rang(A, 1) },
  { id: 'cinq', nom: 'Cinq sommets', txt: '5', quoi: 'Cinq sommets différents.', ok: F => rang(differents(F), 5) },
  { id: 'etranger', nom: 'Hors de France', ic: 't-monde', quoi: 'Un sommet à l’étranger, ou sur la frontière suisse.', ok: F => plusTot(F, s => !enFrance(s.lat, s.lon) || enSuisse(s.lat, s.lon)) },
  { id: 'massifs', nom: 'Trois massifs', ic: 't-massifs', quoi: 'Des sommets dans trois massifs ou pays différents.', ok: F => { const vus = new Map(); for (const s of F.slice().sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))) if (s.lieu && !vus.has(s.lieu)) vus.set(s.lieu, s); return [...vus.values()][2]; } },
  { id: 'saisons', nom: 'Quatre saisons', ic: 't-saisons', quoi: 'Un sommet en hiver, au printemps, en été et en automne.', ok: F => { const vus = new Map(); for (const s of F.filter(x => x.date).sort((a, b) => a.date.localeCompare(b.date))) if (!vus.has(saison(s.date))) vus.set(saison(s.date), s); return [...vus.values()][3]; } },
  { id: 'camp', nom: 'Camp de base', ic: 't-camp', quoi: '5 364 m montés en tout : l’altitude du camp de base de l’Everest.', ok: (F, D, T) => T >= 5364 && { date: '' } },
  { id: 'z4000', nom: 'Quatre mille', txt: '4000', quoi: 'Un sommet à plus de 4 000 m.', ok: F => plusTot(F, s => s.alt >= 4000) },
  { id: 'dix', nom: 'Dix sommets', txt: '10', quoi: 'Dix sommets différents.', ok: F => rang(differents(F), 10) },
  { id: 'everest', nom: 'Un Everest', ic: 't-couronne', quoi: '8 849 m montés en tout.', ok: (F, D, T) => T >= EVEREST && { date: '' } }
];
const differents = F => F.filter((s, i) => F.findIndex(x => distance([x.lat, x.lon], [s.lat, s.lon]) < 120) === i);

export function trophees(liste = sommets) {
  const F = liste.filter(s => s.etat === 'fait' && estSommet(s)), A = liste.filter(s => s.etat === 'fait' && !estSommet(s)), D = liste.filter(s => s.etat === 'demi'), T = metresMontes(liste);
  return TROPHEES.map(t => { const r = t.ok(F, D, T, A); return { ...t, gagne: !!r, sommet: r && r.id ? r : null }; });
}

// Un écusson : hexagone arrondi, plein quand il est gagné.
const ecusson = (t, classe = '') => `<span class="ecusson ${t.gagne ? 'gagne' : ''} ${classe}"><svg viewBox="0 0 100 110" aria-hidden="true"><path d="M44 4.5a12 12 0 0 1 12 0l32 18.5a12 12 0 0 1 6 10.4v43.2a12 12 0 0 1-6 10.4l-32 18.5a12 12 0 0 1-12 0L12 87a12 12 0 0 1-6-10.4V33.4A12 12 0 0 1 12 23Z"/><path class="lisere" d="M45.5 12.2a9 9 0 0 1 9 0l27.5 16a9 9 0 0 1 4.5 7.8v38a9 9 0 0 1-4.5 7.8l-27.5 16a9 9 0 0 1-9 0l-27.5-16a9 9 0 0 1-4.5-7.8V36a9 9 0 0 1 4.5-7.8Z"/></svg>${t.txt ? `<b class="${t.txt.length > 2 ? 'long' : ''}">${t.txt}</b>` : icone(t.ic)}</span>`;

function ouvrirTrophee(t) {
  const c = ouvrirFeuille(t.nom, `<div class="tro-detail">${ecusson(t, 'grand')}<p>${esc(insecable(t.quoi))}</p>${t.gagne ? `<p class="petit">${t.sommet ? `Gagné avec ${esc(t.sommet.nom)}${t.sommet.date ? `, le ${jourLong(t.sommet.date)}` : ''}.` : 'Gagné.'}</p>` : '<p class="petit">Pas encore gagné.</p>'}</div>`);
  return c;
}

/* ---------- Les trois volets ---------- */
const VOLETS = { faits: 'Faits', prochains: 'Prochains', progres: 'Progression' };
async function renduListe() {
  const P = passes(), F = P.filter(s => s.etat === 'fait' && estSommet(s)), O = prochains(), lieux = new Set(F.map(s => s.lieu).filter(Boolean));
  const sous = {
    faits: F.length ? `${F.length} sommet${F.length > 1 ? 's' : ''}${lieux.size ? ` · ${lieux.size === 1 ? [...lieux][0] : `${lieux.size} massifs`}` : ''}` : 'Ceux que tu as faits, avec ta photo.',
    prochains: O.length ? `Le prochain : ${O[0].nom}` : 'Ce que tu veux faire ensuite.',
    progres: 'Ta montée totale et tes trophées.'
  }[volet];
  racine.className = 'contenu';
  racine.innerHTML = `<div class="entete"><div><h1>Sommets</h1><div class="sous">${esc(sous)}</div></div>${volet === 'progres' ? '' : '<button class="btn plein" id="so-plus">+ Ajouter</button>'}</div>
    <div class="segments" role="tablist">${Object.entries(VOLETS).map(([k, n]) => `<button role="tab" data-v="${k}" aria-selected="${volet === k}">${n}${k === 'prochains' && O.length ? ` <small>${O.length}</small>` : ''}</button>`).join('')}</div><div id="so-volet"></div>`;
  const z = racine.querySelector('#so-volet');
  racine.querySelectorAll('.segments button').forEach(b => b.onclick = () => { if (volet === b.dataset.v) return; volet = b.dataset.v; racine.parentElement.scrollTop = 0; renduListe(); });
  const plus = racine.querySelector('#so-plus'); if (plus) plus.onclick = () => ajouter(volet === 'prochains' ? 'objectif' : 'fait');
  await { faits: voletFaits, prochains: voletProchains, progres: voletProgres }[volet](z);
  z.querySelectorAll('[data-so]').forEach(b => b.onclick = () => { location.hash = `#sommets/${b.dataset.so}`; });
  remplirFonds(z);
}

async function voletFaits(z) {
  const P = passes();
  z.innerHTML = `<div id="so-props"></div>${P.length ? `<div class="so-grille">${P.map((s, i) => carteSommet(s, i === 0)).join('')}</div>` : ''}
    ${P.length ? '' : `<div class="bloc so-vide">${icone('t-drapeau')}<h2>Plante ton premier drapeau</h2><p>Ajoute un sommet que tu as fait, avec ta photo là-haut. Il s’affiche ensuite sur la carte.</p></div>`}
    <div class="rang"><button class="btn" id="so-autour">Chercher des sommets sur la carte</button></div>`;
  z.querySelector('#so-autour').onclick = chercherSurCarte;
  await renduPropositions();
}
function chercherSurCarte() { montrerAutour(true); location.hash = '#carte'; toast('Touche un triangle pour ajouter ce sommet', 4000); }

function voletProgres(z) {
  const T = trophees();
  z.innerHTML = `${everest(metresMontes())}<div class="bloc"><div class="pret-tete"><h2>Trophées</h2><span class="compte">${T.filter(t => t.gagne).length}/${T.length}</span></div>
    <div class="tro-grille">${T.map(t => `<button data-tro="${t.id}">${ecusson(t)}<span>${esc(insecable(t.nom))}</span></button>`).join('')}</div></div>
    <p class="petit">Rien ici ne récompense le danger, la vitesse ou le fait d’être seul : un demi-tour compte autant qu’un sommet.</p>`;
  z.querySelectorAll('[data-tro]').forEach(b => b.onclick = () => ouvrirTrophee(T.find(t => t.id === b.dataset.tro)));
}

function carteSommet(s, grande) {
  return `<button class="so-carte ${grande ? 'grande' : ''} ${s.etat}" data-so="${s.id}"><img data-fond="${s.id}" alt="">
    ${s.etat === 'demi' ? '<i class="so-etat">Demi-tour</i>' : ''}
    <span class="so-bas"><span class="so-nom">${esc(s.nom)}</span><span class="so-info">${esc([jourCourt(s.date), s.lieu].filter(Boolean).join(' · '))}</span></span>
    ${s.alt ? `<b class="so-alt">${nombre(s.alt)}<small>m</small></b>` : ''}</button>`;
}

/* ---------- Prochains : sommets et aventures, dans l'ordre qu'on veut ---------- */
const iconeModele = s => ({ alpinisme: 'piolet', bivouac: 'tente', hiver: 'tente', 'cabane-hiver': 'duvet', 'journee-hiver': 'raquettes', voyage: 'sac' }[s.modele] || (estSommet(s) ? 't-massifs' : 't-pas'));
async function voletProchains(z) {
  const O = prochains();
  if (!O.length) {
    z.innerHTML = `<div class="bloc so-vide">${icone('t-massifs')}<h2>C’est quoi la suite ?</h2><p>Mets ici les sommets et les aventures qui te font envie : un 3 000, une traversée, une cascade de glace, un voyage. Les sommets s’affichent en pointillés sur la carte en attendant.</p><div class="rang"><button class="btn plein" id="pr-1">Ajouter le premier</button></div></div>`;
    z.querySelector('#pr-1').onclick = () => ajouter('objectif');
    return;
  }
  const M = new Map(); for (const s of O) if (s.modele) M.set(s.id, await etatMatos(s.modele));
  z.innerHTML = `<ol class="pr-liste">${O.map((s, i) => { const e = M.get(s.id); return `<li data-id="${s.id}"><button class="pr-corps" data-so="${s.id}"><span class="pr-img">${s.lat != null || s.photo ? `<img data-fond="${s.id}" alt="">` : ''}${icone(iconeModele(s))}<b>${i + 1}</b></span>
      <span class="grow"><b class="pr-nom">${esc(s.nom)}</b><span class="petit">${esc([s.alt ? m(s.alt) : '', s.lieu || s.ou].filter(Boolean).join(' · ') || (estSommet(s) ? '' : 'Aventure'))}</span>
      ${s.quand || e ? `<span class="pr-tags">${s.quand ? `<i class="vif">${esc(s.quand)}</i>` : ''}${e ? `<i>${e.n === e.total ? 'Matos complet' : `Matos ${e.n}/${e.total}`}</i>` : ''}</span>` : ''}</span></button>
      <button class="pr-poignee" aria-label="Déplacer ${esc(s.nom)}, flèches haut et bas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg></button></li>`; }).join('')}</ol>
    ${O.length > 1 ? '<p class="petit">Fais glisser les trois traits pour changer l’ordre.</p>' : ''}<div class="rang"><button class="btn" id="so-autour">Chercher des sommets sur la carte</button></div>`;
  z.querySelector('#so-autour').onclick = chercherSurCarte;
  glisser(z.querySelector('.pr-liste'), async (de, vers) => {
    O.splice(vers, 0, O.splice(de, 1)[0]); O.forEach((s, i) => { s.rang = i; });
    await sauver(); renduListe();
  });
}

// Une liste qu'on réordonne au doigt, par sa poignée.
function glisser(ol, fin) {
  const li = [...ol.children];
  li.forEach((el, de) => {
    const p = el.querySelector('.pr-poignee');
    p.onkeydown = e => { const v = de + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0); if (v !== de && v >= 0 && v < li.length) { e.preventDefault(); fin(de, v); } };
    p.onpointerdown = e => {
      e.preventDefault(); p.setPointerCapture(e.pointerId); el.classList.add('tenu');
      const y0 = e.clientY, H = el.offsetHeight + 10; let vers = de;
      p.onpointermove = ev => {
        const dy = ev.clientY - y0; el.style.transform = `translateY(${dy}px)`;
        vers = Math.max(0, Math.min(li.length - 1, de + Math.round(dy / H)));
        li.forEach((x, i) => { if (x !== el) x.style.transform = i > de && i <= vers ? `translateY(${-H}px)` : i < de && i >= vers ? `translateY(${H}px)` : ''; });
      };
      p.onpointerup = p.onpointercancel = ev => { p.onpointermove = p.onpointerup = p.onpointercancel = null; el.classList.remove('tenu'); li.forEach(x => { x.style.transform = ''; }); if (ev.type === 'pointerup' && vers !== de) fin(de, vers); };
    };
  });
}

// L'image de fond d'un sommet : sa photo, sinon les courbes de niveau de l'endroit.
async function imageDe(s) {
  if (s.photo) { const p = await lirePhoto(s.photo); if (p) return { src: p, x: s.cadre ? s.cadre.x : 0.5, y: s.cadre ? s.cadre.y : 0.5 }; }
  if (s.lat == null) return null;
  let f = await lire('fond:' + s.id);
  if (!f && navigator.onLine) {
    try { const t = await import('./terrain.js'); f = t.dessinerCourbes(await t.terrain(s.lat, s.lon, 2600, 200), 900, 1000); await ecrire('fond:' + s.id, f); } catch (e) { /* sans réseau : le fond uni suffit */ }
  }
  return f ? { src: f, x: 0.5, y: 0.42 } : null;
}
async function remplirFonds(zone) {
  for (const img of zone.querySelectorAll('[data-fond]')) {
    const s = sommets.find(x => x.id === img.dataset.fond); if (!s) continue;
    const f = await imageDe(s); if (!f || !img.isConnected) continue;
    img.classList.toggle('courbes', !s.photo); img.src = f.src; img.style.objectPosition = `${100 * f.x}% ${100 * f.y}%`; img.classList.add('la');
  }
}

/* ---------- « Tu l'as fait ? » : les sorties finies qui montaient à un sommet, ou préparées depuis « Prochains » ---------- */
async function depuisSortie(s) {
  const toutes = await lire('traces', []), ids = (s.traceIds || []).filter(t => toutes.some(x => x.id === t));
  const debut = new Date(s.debut), retour = new Date(s.retour), nuits = Math.max(0, Math.round((new Date(retour.toDateString()) - new Date(debut.toDateString())) / 864e5)) || 0;
  const etapes = nuits && ids.length === nuits + 1; // une trace par jour ; sinon seule compte celle qui monte au sommet, pas le plan B
  const jourDe = n => new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + n, 12).toISOString().slice(0, 10);
  const commun = {
    nuits, avec: /^seule?$/i.test((s.participants || '').trim()) ? '' : (s.participants || ''), sortieId: s.id,
    sac: (s.liste || []).filter(i => i.fait).map(i => i.nom), cree: Date.now()
  };
  let haut = null, jour = 0;
  for (const [i, idt] of ids.entries()) for (const p of await lire('trace:' + idt, [])) if (p[2] != null && (!haut || p[2] > haut[2])) { haut = p; jour = i; }
  const utiles = etapes ? ids : haut ? [ids[jour]] : [], montee = utiles.length ? { traceIds: utiles, ...monteeDe(utiles.map(i => toutes.find(t => t.id === i))) } : { traceIds: [], dPlus: null, dist: null };
  const o = s.objectif && sommets.find(x => x.id === s.objectif && x.etat === 'objectif');
  if (o) return { ...o, ...commun, ...montee, etat: 'fait', prevu: true, date: jourDe(etapes ? jour : nuits) };
  if (!haut) return null;
  let c; try { c = (await sommetsProches(haut[0], haut[1], 300))[0]; } catch (e) { return null; }
  if (!c) return null;
  return { id: id(), nom: c.nom, lat: c.lat, lon: c.lon, alt: c.alt, lieu: c.lieu, etat: 'fait', note: '', ...commun, ...montee, date: jourDe(etapes ? jour : 0) };
}
// Montée et distance de la sortie ; un aller-retour compte aussi les remontées du retour.
const monteeDe = ts => ({ dPlus: Math.round(ts.reduce((a, t) => a + t.dPlus + (t.ar ? t.dMoins : 0), 0)), dist: Math.round(ts.reduce((a, t) => a + t.dist * (t.ar ? 2 : 1), 0)) });

// Une sortie finie, dont le sommet n'est ni ajouté ni écarté.
export async function sommetAPlanter(s) {
  if (!s || !s.debut || !s.retour || new Date(s.retour) > new Date() || sommets.some(x => x.sortieId === s.id) || (await lire('sommets-ignores', [])).includes(s.id)) return null;
  const p = await depuisSortie(s);
  // déjà ajouté à la main, ces jours-là
  return p && sommets.some(x => x.etat !== 'objectif' && x.date >= s.debut.slice(0, 10) && x.date <= s.retour.slice(0, 10) && (x.nom === p.nom || (x.lat != null && p.lat != null && distance([x.lat, x.lon], [p.lat, p.lon]) < 400))) ? null : p;
}
async function renduPropositions() {
  const z = racine.querySelector('#so-props'); if (!z) return;
  const P = (await Promise.all((await lire('sorties', [])).map(sommetAPlanter))).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));
  if (!z.isConnected) return;
  z.innerHTML = P.map((p, i) => `<div class="bloc so-prop"><div class="so-prop-tete">${icone('t-drapeau')}<div class="grow"><h2>${esc(p.nom)}${p.alt ? `, ${m(p.alt)}` : ''}</h2><p>D’après ta sortie du ${jourLong(p.date)}${p.dPlus ? ` : +${m(p.dPlus)}` : ''}${p.nuits ? `, ${p.nuits} nuit${p.nuits > 1 ? 's' : ''}` : ''}. ${estSommet(p) ? 'Tu es allé jusqu’en haut ?' : 'Tu l’as fait ?'}</p></div></div>
    <div class="rang"><button class="btn plein" data-oui="${i}">Oui</button>${estSommet(p) ? `<button class="btn" data-demi="${i}">Demi-tour avant</button>` : ''}<button class="btn" data-non="${i}">Pas fait</button></div></div>`).join('');
  z.querySelectorAll('[data-oui]').forEach(b => b.onclick = () => formulaire(P[+b.dataset.oui]));
  z.querySelectorAll('[data-demi]').forEach(b => b.onclick = () => { const p = P[+b.dataset.demi]; formulaire({ ...p, id: p.prevu ? id() : p.id, prevu: false, etat: 'demi', dPlus: null, dist: null }); }); // l'objectif reste dans « Prochains »
  z.querySelectorAll('[data-non]').forEach(b => b.onclick = async () => { await ecrire('sommets-ignores', [...await lire('sommets-ignores', []), P[+b.dataset.non].sortieId]); renduPropositions(); });
}
export const planterDepuisSortie = p => { volet = 'faits'; formulaire(p); };

/* ---------- Ajouter : chercher un sommet, ou écrire une aventure ---------- */
function ajouter(etat) {
  const ici = position || centre(), futur = etat === 'objectif';
  const c = ouvrirFeuille(futur ? 'C’est quoi la suite ?' : 'Quel sommet ?', `
    <input id="so-q" type="search" placeholder="${futur ? 'Un sommet, ou une aventure' : 'Nom du sommet'}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search">
    <div class="so-resultats"><div id="so-libre"></div>
    <div><p class="petit" id="so-aide"></p><ul class="liste so-trouves" id="so-liste"></ul></div></div>
    <button class="btn large" id="so-main" style="margin-top:12px">${futur ? 'Ce sommet n’est pas dans la liste' : 'Il n’est pas dans la liste'}</button>`);
  const q = c.querySelector('#so-q'), ul = c.querySelector('#so-liste'), aide = c.querySelector('#so-aide'), libre = c.querySelector('#so-libre');
  const autour = position ? 'Les sommets autour de toi' : 'Les sommets autour de ce que montre la carte';
  let tour = 0;
  const maj = async () => {
    const n = ++tour, t = q.value.trim();
    libre.innerHTML = t.length > 1 ? `<button class="so-libre">${icone('t-pas')}<span class="grow"><b>${esc(t)}</b><span class="petit">${futur ? 'Ajouter comme aventure' : 'Ce n’est pas un sommet : l’ajouter comme aventure'}</span></span></button>` : '';
    if (t.length > 1) libre.firstElementChild.onclick = () => { const s = neuve({ nom: t[0].toUpperCase() + t.slice(1), genre: 'aventure', alt: null, lat: null, lon: null, lieu: '' }, etat); if (futur) formulaireProchain(s); else formulaire(s); };
    try {
      const l = t.length > 1 ? await chercherSommets(t, ici, 8) : (await sommetsProches(ici.lat, ici.lon, 15000)).sort((a, b) => b.alt - a.alt).slice(0, 8);
      if (n !== tour) return;
      // le nom tapé est celui d'un sommet : les sommets d'abord ; sinon l'aventure d'abord
      libre.parentElement.classList.toggle('sommet-dabord', t.length > 1 && l.length > 0 && !l.approx);
      aide.textContent = t.length > 1 ? (!l.length ? 'Aucun sommet à ce nom-là.' : l.approx ? 'Des sommets au nom proche' : 'Sommets à ce nom-là') : l.length ? autour : '';
      ul.innerHTML = l.map((s, i) => `<li><button data-i="${i}"><span class="grow"><b>${esc(s.nom)}</b><span class="petit">${esc(s.lieu)} · à ${fmtDist(distance([ici.lat, ici.lon], [s.lat, s.lon]))}</span></span><b class="so-z">${m(s.alt)}</b></button></li>`).join('');
      ul.querySelectorAll('button').forEach(b => b.onclick = () => choisir(l[+b.dataset.i], etat));
    } catch (e) { aide.textContent = 'Liste des sommets indisponible : ouvre l’appli une fois avec du réseau, ou place-le toi-même.'; }
  };
  q.oninput = maj; maj();
  c.querySelector('#so-main').onclick = () => placerALaMain(etat, q.value.trim());
}
const neuve = (s, etat) => ({ id: id(), note: '', ...s, etat, date: etat === 'objectif' ? '' : aujourdhui(), nuits: 0, avec: '', traceIds: [], dPlus: null, dist: null, cree: Date.now() });

function choisir(s, etat) {
  const meme = x => x.lat != null && distance([x.lat, x.lon], [s.lat, s.lon]) < 60, vise = sommets.find(x => x.etat === 'objectif' && meme(x));
  if (etat === 'objectif') { if (vise) { fermerFeuille(); toast('Il est déjà dans tes prochains'); location.hash = `#sommets/${vise.id}`; } else formulaireProchain(neuve({ nom: s.nom, lat: s.lat, lon: s.lon, alt: s.alt, lieu: s.lieu }, etat)); return; }
  formulaire(vise ? { ...vise, etat, prevu: true, date: aujourdhui() } : neuve({ nom: s.nom, lat: s.lat, lon: s.lon, alt: s.alt, lieu: s.lieu }, etat));
}

function placerALaMain(etat, nom) {
  const c = ouvrirFeuille('Placer un sommet', `
    <p class="petit">Il sera placé ${position ? 'à ta position GPS' : 'au centre de la carte : déplace-la d’abord au bon endroit'}.</p>
    <label for="sm-nom">Nom</label><input id="sm-nom" value="${esc(nom)}">
    <label for="sm-alt">Altitude (m)</label><input id="sm-alt" type="number" inputmode="numeric" value="${position && position.alt ? Math.round(position.alt) : ''}">
    <div class="rang"><button class="btn plein large" id="sm-ok">Continuer</button></div>`);
  c.querySelector('#sm-ok').onclick = async () => {
    const n = c.querySelector('#sm-nom').value.trim(), alt = Math.round(+c.querySelector('#sm-alt').value), ici = position || centre();
    if (!n || !alt) { toast('Il manque le nom ou l’altitude'); return; }
    let lieu = ''; try { lieu = await lieuDuPoint(ici.lat, ici.lon); } catch (e) {}
    choisir({ nom: n, lat: +ici.lat.toFixed(5), lon: +ici.lon.toFixed(5), alt, lieu }, etat);
  };
}

// Un triangle touché sur la carte : un sommet connu, pas encore à toi.
function ouvrirSommetConnu(s) {
  const d = position ? `<p class="petit">À ${fmtDist(distance([position.lat, position.lon], [s.lat, s.lon]))}, vers le ${cardinal(cap([position.lat, position.lon], [s.lat, s.lon]))}</p>` : '';
  const c = ouvrirFeuille(s.nom, `<div class="chiffres"><div><b>${m(s.alt)}</b><span>${esc(s.lieu)}</span></div></div>${d}
    <div class="rang"><button class="btn plein" data-a="vise">Mettre dans Prochains</button><button class="btn" data-a="fait">Je l’ai fait</button></div><div class="rang"><button class="btn" data-a="cap">Y aller</button></div>`);
  c.querySelector('[data-a=vise]').onclick = () => choisir(s, 'objectif');
  c.querySelector('[data-a=fait]').onclick = () => choisir(s, 'fait');
  c.querySelector('[data-a=cap]').onclick = () => { definirCible(s.lat, s.lon, s.nom); fermerFeuille(); };
}

/* ---------- Photo d'une fiche : choisir, cadrer, remplacer ---------- */
async function blocPhoto(z, s, texte) {
  let photo = s.photo || null, src = photo ? await lirePhoto(photo) : null, lireCadre = null;
  const jetees = [];
  const dessiner = async () => {
    lireCadre = null;
    if (!src) z.innerHTML = `<button class="so-photo-vide" data-a="choisir">${icone('t-photo')}<b>${texte()[0]}</b><span>${texte()[1]}</span></button>`;
    else {
      z.innerHTML = '<div data-cadre></div><p class="petit" style="text-align:center">Dans le rond : ce qui s’affiche sur la carte.</p><div class="rang"><button class="btn" data-a="choisir">Changer</button><button class="btn" data-a="retirer">Retirer</button></div>';
      lireCadre = await cadreur(z.querySelector('[data-cadre]'), src, s.cadre && photo === s.photo ? s.cadre : CADRE);
      z.querySelector('[data-a=retirer]').onclick = () => { jetees.push(photo); photo = null; src = null; dessiner(); };
    }
    z.querySelector('[data-a=choisir]').onclick = async () => {
      const [f] = await lireFichier('image/*'); if (!f) return;
      try { const p = await garderPhoto(f); if (photo) jetees.push(photo); photo = p; src = await lirePhoto(p); dessiner(); }
      catch (e) { toast('Cette photo ne peut pas être lue ici', 4000); }
    };
  };
  await dessiner();
  return {
    dessiner,
    async poser(r) { // range le résultat dans la fiche, et jette les photos remplacées
      if (photo) { const cadre = lireCadre ? lireCadre() : CADRE; Object.assign(r, { photo, cadre, vignette: await vignette(src, cadre) }); }
      else { delete r.photo; delete r.cadre; delete r.vignette; }
      for (const p of jetees) await jeterPhoto(p);
    }
  };
}
async function ranger(r) {
  const i = sommets.findIndex(x => x.id === r.id);
  if (i < 0) sommets.push(r); else sommets[i] = r;
  await sauver();
}

/* ---------- Formulaire : ce qui est fait ---------- */
// Les traces à proposer pour un sommet : celles qui passent à moins de 5 km, les autres jours de la même sortie, et celles déjà cochées.
async function tracesPour(s) {
  const toutes = await lire('traces', []), deja = new Set(s.traceIds || []);
  if (s.lat == null) return toutes; // une aventure sans lieu : impossible de trier
  const pres = new Set();
  for (const t of toutes) if ((await lire('trace:' + t.id, [])).some(p => distance([p[0], p[1]], [s.lat, s.lon]) < 5000)) pres.add(t.id);
  for (const o of await lire('sorties', [])) if ((o.traceIds || []).some(t => pres.has(t))) for (const t of o.traceIds) deja.add(t);
  return toutes.filter(t => pres.has(t.id) || deja.has(t.id));
}
async function formulaire(s) {
  const neuf = !sommets.some(x => x.id === s.id && x.etat === s.etat), traces = await tracesPour(s), sommet = estSommet(s);
  let etat = s.etat;
  const c = ouvrirFeuille(s.nom, `
    ${sommet ? `<div class="segments" role="tablist">${[['fait', 'Jusqu’en haut'], ['demi', 'Demi-tour']].map(([k, n]) => `<button role="tab" data-e="${k}">${n}</button>`).join('')}</div>` : ''}
    <div id="sf-photo"></div>
    <div class="grille2"><div><label for="sf-date">Jour</label><input id="sf-date" type="date" value="${esc(s.date || aujourdhui())}" max="${aujourdhui()}"></div>
    <div><label for="sf-nuits">Nuits sur place</label><input id="sf-nuits" type="number" inputmode="numeric" min="0" max="60" value="${s.nuits || 0}"></div>
    <div><label for="sf-dp">Montée (m)</label><input id="sf-dp" type="number" inputmode="numeric" min="0" value="${s.dPlus ?? ''}" placeholder="En tout"></div>
    <div><label for="sf-km">Distance (km)</label><input id="sf-km" type="number" inputmode="decimal" min="0" step="0.1" value="${s.dist ? (s.dist / 1000).toFixed(1) : ''}"></div></div>
    ${traces.length ? `<label>Ta trace</label><div>${traces.map(t => `<label class="check choix-trace"><input type="checkbox" style="--coche:${t.couleur}" data-tr="${t.id}" ${(s.traceIds || []).includes(t.id) ? 'checked' : ''}><span class="nom">${esc(t.nom)}</span><span class="poids">${fmtDist(t.dist)}</span></label>`).join('')}</div><p class="petit">Elle sert à calculer la montée et à la rejouer en 3D.</p>` : ''}
    <label for="sf-avec">Avec qui <span class="facultatif">facultatif</span></label><input id="sf-avec" value="${esc(s.avec || '')}">
    <label for="sf-note">Note <span class="facultatif">facultatif</span></label><textarea id="sf-note" placeholder="Ce que tu veux garder">${esc(s.note || '')}</textarea>
    <div class="rang"><button class="btn plein large" id="sf-ok">${neuf ? 'Enregistrer' : 'Valider'}</button></div>
    ${neuf ? '' : '<div class="rang"><button class="btn danger large" id="sf-suppr">Supprimer</button></div>'}`);
  const v = i => c.querySelector('#' + i);
  const ph = await blocPhoto(v('sf-photo'), s, () => [etat === 'demi' || !sommet ? 'Ajouter une photo' : 'Ta photo au sommet', 'Elle s’affichera sur la carte']);
  const majEtat = () => c.querySelectorAll('[data-e]').forEach(b => b.setAttribute('aria-selected', b.dataset.e === etat));
  c.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { etat = b.dataset.e; majEtat(); if (!c.querySelector('[data-cadre]')) ph.dessiner(); });
  majEtat();
  c.querySelectorAll('[data-tr]').forEach(i => i.onchange = () => {
    const ts = [...c.querySelectorAll('[data-tr]:checked')].map(x => traces.find(t => t.id === x.dataset.tr));
    if (!ts.length) return;
    const r = monteeDe(ts); v('sf-dp').value = r.dPlus; v('sf-km').value = (r.dist / 1000).toFixed(1);
  });
  v('sf-ok').onclick = async () => {
    v('sf-ok').disabled = true;
    const avant = new Set(trophees().filter(t => t.gagne).map(t => t.id)), metres = metresMontes();
    const dp = parseInt(v('sf-dp').value, 10), km = parseFloat(v('sf-km').value.replace(',', '.')), jour = v('sf-date').value || aujourdhui();
    const r = { ...s, etat, date: jour > aujourdhui() ? aujourdhui() : jour, nuits: Math.max(0, +v('sf-nuits').value || 0), dPlus: dp > 0 ? dp : null, dist: km > 0 ? Math.round(km * 1000) : null, avec: v('sf-avec').value.trim(), note: v('sf-note').value.trim() };
    if (traces.length) r.traceIds = [...c.querySelectorAll('[data-tr]:checked')].map(x => x.dataset.tr);
    try { await ph.poser(r); await ranger(r); } catch (e) { console.error(e); toast('Plus assez de place sur le téléphone', 4000); v('sf-ok').disabled = false; return; }
    fermerFeuille(); volet = 'faits'; rafraichir();
    if (neuf) victoire(r, trophees().filter(t => t.gagne && !avant.has(t.id)), metres, metresMontes()); else toast('Enregistré');
  };
  if (v('sf-suppr')) v('sf-suppr').onclick = () => supprimer(s);
}

/* ---------- Formulaire : un prochain sommet, une prochaine aventure ---------- */
function saisons() { // les quatre saisons à venir, en commençant par celle d'aujourd'hui
  const d = new Date(), l = [], noms = { hiver: 'Hiver', 'printemps': 'Printemps', 'été': 'Été', automne: 'Automne' };
  for (let i = 0; l.length < 4 && i < 400; i += 20) { const x = new Date(d.getTime() + i * 864e5), n = saison(x.toISOString().slice(0, 10)), t = `${noms[n]} ${x.getFullYear() + (n === 'hiver' && x.getMonth() === 11 ? 1 : 0)}`; if (!l.includes(t)) l.push(t); }
  return l;
}
async function formulaireProchain(s) {
  const neuf = !sommets.some(x => x.id === s.id), sommet = estSommet(s);
  let lieu = s.lat != null ? { lat: s.lat, lon: s.lon } : null;
  const c = ouvrirFeuille(neuf ? s.nom : 'Modifier', `
    ${sommet ? '' : `<label for="sp-nom">Nom</label><input id="sp-nom" value="${esc(s.nom)}">
    <label for="sp-ou">Où <span class="facultatif">facultatif</span></label><input id="sp-ou" value="${esc(s.ou || '')}" placeholder="Village, massif, pays…" autocomplete="off"><div id="sp-lieux"></div><p class="petit" id="sp-place"></p>`}
    <label for="sp-quand">Quand <span class="facultatif">facultatif</span></label><input id="sp-quand" value="${esc(s.quand || '')}" placeholder="Un mois, une date, une saison" autocomplete="off">
    <div class="puces-choix">${[...saisons(), 'Un jour'].map(x => `<button data-q="${x}">${x}</button>`).join('')}</div>
    <label for="sp-modele">Type de sortie <span class="facultatif">facultatif</span></label><select id="sp-modele"><option value="">Pas encore choisi</option>${MODELES.map(x => `<option value="${x.id}" ${s.modele === x.id ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select>
    <p class="petit" id="sp-matos">L’appli compare avec ton inventaire et te dit ce qui te manque.</p>
    <label for="sp-note">Note <span class="facultatif">facultatif</span></label><textarea id="sp-note" placeholder="Ce qu’il faut apprendre, réserver, demander…">${esc(s.note || '')}</textarea>
    <div id="sp-photo"></div>
    <div class="rang"><button class="btn plein large" id="sp-ok">${neuf ? 'Ajouter à mes prochains' : 'Valider'}</button></div>
    ${neuf ? '' : '<div class="rang"><button class="btn danger large" id="sp-suppr">Supprimer</button></div>'}`);
  const v = i => c.querySelector('#' + i);
  const ph = await blocPhoto(v('sp-photo'), s, () => ['Une image qui donne envie', 'Facultatif']);
  c.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { v('sp-quand').value = b.dataset.q; });
  const majMatos = async () => { const e = v('sp-modele').value && await etatMatos(v('sp-modele').value); v('sp-matos').textContent = e ? (e.n === e.total ? 'Tu as déjà tout le matos.' : `Tu as ${e.n} choses sur ${e.total}. Il manque : ${e.manque.slice(0, 4).map(x => x.nom.toLowerCase()).join(', ')}${e.manque.length > 4 ? '…' : '.'}`) : 'L’appli compare avec ton inventaire et te dit ce qui te manque.'; };
  v('sp-modele').onchange = majMatos; majMatos();
  if (!sommet) {
    const dire = () => { v('sp-place').textContent = lieu ? 'Elle s’affichera sur la carte.' : 'Choisis un lieu dans la liste pour la voir sur la carte.'; };
    let tour = 0, minuteur = null;
    v('sp-ou').oninput = () => {
      lieu = null; dire(); clearTimeout(minuteur);
      const t = v('sp-ou').value.trim(), n = ++tour;
      if (t.length < 3 || !navigator.onLine) { v('sp-lieux').innerHTML = ''; return; }
      minuteur = setTimeout(async () => {
        let l = []; try { l = ((await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=fr&format=json&name=${encodeURIComponent(t)}`)).json()).results || []); } catch (e) { /* le lieu reste un simple texte */ }
        if (n !== tour) return;
        const meme = x => [x.name, x.admin2, x.country].join(); l = l.filter((x, i) => l.findIndex(y => meme(y) === meme(x)) === i);
        v('sp-lieux').innerHTML = l.map((x, i) => `<button class="so-libre" data-l="${i}"><span class="grow"><b>${esc(x.name)}</b><span class="petit">${esc([x.admin2, x.country].filter(y => y && y !== x.name).join(', '))}</span></span></button>`).join('');
        v('sp-lieux').querySelectorAll('button').forEach(b => b.onclick = () => { const x = l[+b.dataset.l]; lieu = { lat: +x.latitude.toFixed(5), lon: +x.longitude.toFixed(5) }; v('sp-ou').value = [x.name, x.country !== 'France' && x.country !== x.name ? x.country : ''].filter(Boolean).join(', '); v('sp-lieux').innerHTML = ''; dire(); });
      }, 350);
    };
    dire();
  }
  v('sp-ok').onclick = async () => {
    const r = { ...s, quand: v('sp-quand').value.trim(), modele: v('sp-modele').value, note: v('sp-note').value.trim() };
    if (!sommet) {
      r.nom = v('sp-nom').value.trim() || s.nom; r.ou = v('sp-ou').value.trim(); r.lat = lieu ? lieu.lat : null; r.lon = lieu ? lieu.lon : null;
      if (lieu && (lieu.lat !== s.lat || lieu.lon !== s.lon)) { await effacer('fond:' + s.id); await effacer('relief:' + s.id); }
    }
    if (neuf) r.rang = prochains().length;
    try { await ph.poser(r); await ranger(r); } catch (e) { console.error(e); toast('Plus assez de place sur le téléphone', 4000); return; }
    fermerFeuille(); volet = 'prochains';
    toast(neuf ? 'Ajouté à tes prochains' : 'Enregistré');
    if (/^#sommets/.test(location.hash)) rafraichir(); else location.hash = '#sommets';
  };
  if (v('sp-suppr')) v('sp-suppr').onclick = () => supprimer(s);
}

async function supprimer(s) {
  if (!(await confirmer(`Supprimer « ${s.nom} »${s.photo || (s.photos || []).length ? ' et ses photos' : ''} ?`, 'Supprimer', true))) return;
  for (const p of [s.photo, ...(s.photos || [])].filter(Boolean)) await jeterPhoto(p);
  await effacer('fond:' + s.id); await effacer('relief:' + s.id);
  sommets = sommets.filter(x => x.id !== s.id);
  if (s.sortieId) await ecrire('sommets-ignores', [...await lire('sommets-ignores', []), s.sortieId]); // ne pas le reproposer aussitôt
  await sauver();
  if (location.hash === '#sommets') rafraichir(); else location.hash = '#sommets';
}

/* ---------- Le moment où on plante le drapeau ---------- */
function victoire(s, gagnes, avant, apres) {
  const z = document.createElement('div'), demi = s.etat === 'demi', sommet = estSommet(s);
  z.id = 'victoire'; z.className = demi ? 'demi' : '';
  z.innerHTML = `<div class="vi-corps">
      <div class="vi-rond"><i></i><i></i><div>${s.vignette ? `<img src="${s.vignette}" alt="">` : icone(demi ? 't-demi' : sommet ? 't-massifs' : 't-pas')}</div></div>
      <p class="vi-sur">${demi ? 'Demi-tour' : sommet ? 'Sommet atteint' : 'Aventure terminée'}</p><h2>${esc(s.nom)}</h2>
      ${s.alt ? '<b class="vi-alt"><span id="vi-n">0</span><small>m</small></b>' : ''}
      ${demi ? '<p class="vi-txt">Bonne décision. La montagne sera encore là.</p>' : ''}
      ${gagnes.length ? `<div class="vi-tro">${gagnes.slice(0, 8).map((t, i) => `<div style="--r:${i}">${ecusson(t)}<span>${esc(insecable(t.nom))}</span></div>`).join('')}</div>` : ''}
      ${apres > avant ? `<p class="vi-txt">+${m(apres - avant)} vers l’Everest</p>` : ''}
    </div><div class="vi-bas">${s.lat != null ? '<button class="btn plein large" data-a="carte">Le voir sur la carte</button>' : ''}<button class="btn large" data-a="fin">Fermer</button></div>`;
  document.body.appendChild(z);
  requestAnimationFrame(() => z.classList.add('on'));
  const n = z.querySelector('#vi-n'), t0 = performance.now(), duree = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 1500;
  const compter = t => { const u = Math.min(1, Math.max(0, (t - t0 - 350) / duree)), e = 1 - (1 - u) ** 3; n.textContent = nombre(Math.round(s.alt * e)); if (u < 1 && z.isConnected) requestAnimationFrame(compter); };
  if (n) requestAnimationFrame(compter);
  const finir = () => { z.classList.remove('on'); setTimeout(() => z.remove(), 260); };
  z.querySelector('[data-a=fin]').onclick = finir;
  if (s.lat != null) z.querySelector('[data-a=carte]').onclick = () => { finir(); voirSurLaCarte(s, true); };
}

function voirSurLaCarte(s, planter = false) {
  if (location.hash === '#carte') allerAuSommet(s, planter); else { location.hash = '#carte'; setTimeout(() => allerAuSommet(s, planter), 250); }
}

/* ---------- Fiche d'un sommet ou d'une aventure ---------- */
async function renduFiche(s) {
  const T = trophees().filter(t => t.gagne && t.sommet && t.sommet.id === s.id), photos = s.photos || [], futur = s.etat === 'objectif', lieu = s.lat != null, rejouer = (s.traceIds || []).length > 0;
  const chiffres = [[s.dPlus ? `+${m(s.dPlus)}` : '', 'de montée'], [s.dist ? fmtDist(s.dist) : '', 'de marche'], [s.nuits ? String(s.nuits) : '', s.nuits > 1 ? 'nuits' : 'nuit'], [position && lieu ? fmtDist(distance([position.lat, position.lon], [s.lat, s.lon])) : '', 'd’ici']].filter(x => x[0]);
  const sac = [...new Set((s.sac || []).map(typeDe).filter(Boolean))], e = futur && s.modele ? await etatMatos(s.modele) : null;
  racine.className = 'contenu fiche';
  racine.innerHTML = `<div class="fi-hero ${s.photo ? '' : 'courbes'}">${lieu || s.photo ? `<img data-fond="${s.id}" alt="">` : ''}
      <div class="fi-haut"><button id="fi-retour" aria-label="Retour"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button id="fi-modif">Modifier</button></div>
      <div class="fi-titre"><p>${esc([s.etat === 'demi' ? 'Demi-tour' : futur ? s.quand || 'À faire' : '', s.date ? jourLong(s.date) : '', s.lieu || s.ou].filter(Boolean).join(' · '))}</p><h1>${esc(s.nom)}</h1>${s.alt ? `<b>${nombre(s.alt)}<small>m</small></b>` : ''}</div></div>
    <div class="fi-corps">
      ${futur ? '<div class="rang"><button class="btn plein" id="fi-preparer">Préparer la sortie</button><button class="btn" id="fi-fait">Je l’ai fait</button></div>' : !s.photo ? `<button class="btn plein large" id="fi-photo">${icone('t-photo')} ${estSommet(s) && s.etat === 'fait' ? 'Ajouter ta photo au sommet' : 'Ajouter une photo'}</button>` : ''}
      ${chiffres.length ? `<div class="chiffres">${chiffres.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>` : ''}
      ${s.note ? `<p class="fi-note">${esc(s.note)}</p>` : ''}
      ${lieu ? `<button class="fi-relief" id="fi-3d"><span>${icone('play')}</span><span class="grow"><b>${rejouer ? 'Revivre la montée en 3D' : estSommet(s) ? 'Voir la montagne en 3D' : 'Voir le coin en 3D'}</b><small>${rejouer ? 'Ta trace se dessine sur le vrai relief' : 'Le vrai relief, à faire tourner du doigt'}</small></span></button>` : ''}
      <div class="rang">${lieu ? '<button class="btn" id="fi-carte">Sur la carte</button>' : ''}${futur ? (lieu ? '<button class="btn" id="fi-cap">Y aller</button>' : '') : '<button class="btn" id="fi-partager">Image à partager</button>'}</div>
      ${s.avec ? `<p class="fi-avec">Avec ${esc(s.avec)}</p>` : ''}
      ${e ? `<h2>${e.manque.length ? `Il te manque ${e.manque.length} chose${e.manque.length > 1 ? 's' : ''}` : 'Ton matos est complet'}</h2>${e.manque.length ? `<div class="in-grille">${e.manque.map(x => `<div class="in-case manque">${icone(x.ic)}<span>${esc(x.court)}</span></div>`).join('')}</div>` : ''}${e.note ? `<div class="note">${esc(insecable(e.note))}</div>` : ''}` : ''}
      ${futur ? '' : `<h2>Photos</h2><div class="fi-photos">${photos.map(p => `<button data-ph="${p.id}" aria-label="Voir la photo"><img alt=""></button>`).join('')}<button class="plus" id="fi-plus" aria-label="Ajouter des photos">+</button></div>`}
      ${T.length ? `<h2>Gagné ici</h2><div class="tro-grille">${T.map(t => `<button data-tro="${t.id}">${ecusson(t)}<span>${esc(insecable(t.nom))}</span></button>`).join('')}</div>` : ''}
      ${sac.length ? `<h2>Dans ton sac</h2><div class="fi-sac">${sac.map(k => `<span title="${esc(TYPES[k].nom)}">${icone(TYPES[k].ic)}<small>${esc(TYPES[k].court || TYPES[k].nom)}</small></span>`).join('')}</div>` : ''}
    </div>`;
  const quand = (i, f) => { const b = racine.querySelector('#' + i); if (b) b.onclick = f; };
  quand('fi-retour', () => { volet = futur ? 'prochains' : 'faits'; location.hash = '#sommets'; });
  quand('fi-modif', () => futur ? formulaireProchain(s) : formulaire(s));
  quand('fi-carte', () => voirSurLaCarte(s));
  quand('fi-3d', () => ouvrirEn3D(s));
  quand('fi-photo', () => formulaire(s));
  quand('fi-fait', () => formulaire({ ...s, etat: 'fait', prevu: true, date: aujourdhui() }));
  quand('fi-preparer', async () => { await (await import('./sortie.js')).preparerSortie(s); location.hash = '#sortie'; });
  quand('fi-cap', () => { definirCible(s.lat, s.lon, s.nom); voirSurLaCarte(s); });
  quand('fi-partager', async () => (await import('./affiche.js')).ouvrirAffiche(s, await imageDe(s), await pointsDe(s)));
  quand('fi-plus', async () => {
    const fs = await lireFichier('image/*', true);
    for (const f of fs) try { s.photos = [...(s.photos || []), await garderPhoto(f)]; } catch (x) { toast(`${f.name} : photo illisible`); }
    if (fs.length) { await sauver(); renduFiche(s); }
  });
  racine.querySelectorAll('[data-tro]').forEach(b => b.onclick = () => ouvrirTrophee(T.find(t => t.id === b.dataset.tro)));
  racine.querySelectorAll('[data-ph]').forEach(async b => {
    const p = photos.find(x => x.id === b.dataset.ph), d = await lirePhoto(p);
    if (!d) { b.remove(); return; }
    b.firstElementChild.src = d;
    b.onclick = () => {
      const c = ouvrirFeuille('Photo', `<img class="fi-grande" src="${d}" alt=""><div class="rang"><button class="btn" data-a="voir">Plein écran</button><button class="btn danger" data-a="jeter">Supprimer</button></div>`);
      c.querySelector('[data-a=voir]').onclick = () => { fermerFeuille(); ouvrirImage(d, `${s.nom}, ${jourLong(s.date)}`); };
      c.querySelector('[data-a=jeter]').onclick = async () => { s.photos = s.photos.filter(x => x.id !== p.id); await jeterPhoto(p); await sauver(); fermerFeuille(); renduFiche(s); };
    };
  });
  const hero = racine.querySelector('.fi-hero img');
  if (s.photo && hero) hero.onclick = async () => ouvrirImage(await lirePhoto(s.photo), [s.nom, jourLong(s.date)].filter(Boolean).join(', '));
  remplirFonds(racine);
}

async function pointsDe(s) {
  const l = [];
  for (const t of s.traceIds || []) { const p = await lire('trace:' + t, []); if (p.length > 1) l.push(p); }
  return l;
}
async function ouvrirEn3D(s) {
  const b = racine.querySelector('#fi-3d'); if (b) b.disabled = true;
  try { await (await import('./relief.js')).ouvrirRelief({ ...s, traces: await pointsDe(s), garder: 'relief:' + s.id }); }
  catch (e) { console.error(e); const z = document.getElementById('relief'); if (z) z.remove(); toast(navigator.onLine ? 'Le relief ne répond pas pour le moment' : 'La première fois, il faut du réseau pour charger le relief', 4500); }
  if (b) b.disabled = false;
}

/* ---------- « Tu y es » : au sommet, l'appli propose de planter le drapeau ---------- */
let vuIci = '';
async function verifierArrivee(p) {
  const z = document.getElementById('so-ici'); if (!z || p.prec > 60) return;
  const pres = x => distance([x.lat, x.lon], [p.lat, p.lon]) < 90 + p.prec;
  const o = sommets.find(x => x.etat === 'objectif' && estSommet(x) && pres(x));
  let c = o; if (!c) try { c = (await sommetsProches(p.lat, p.lon, 90 + p.prec))[0]; } catch (e) { return; }
  if (!c || sommets.some(x => x.etat === 'fait' && x.date === aujourdhui() && x.lat != null && distance([x.lat, x.lon], [c.lat, c.lon]) < 150)) { z.hidden = true; vuIci = ''; return; }
  if (vuIci === c.nom) return;
  vuIci = c.nom; z.hidden = false;
  z.innerHTML = `${icone('t-drapeau')}<span class="grow"><b>${esc(c.nom)}</b><small>Tu y es, ${m(c.alt)}</small></span><button class="btn plein">Planter</button><button class="icone-btn" aria-label="Fermer">×</button>`;
  z.querySelector('.btn').onclick = async () => {
    z.hidden = true;
    // pendant une sortie préparée : on reprend sa trace, sa montée et son sac
    const t = Date.now(), s = (await lire('sorties', [])).find(x => x.debut && x.retour && new Date(x.debut) <= t && new Date(x.retour) >= t), f = s && await depuisSortie(s);
    if (f && f.lat != null && distance([f.lat, f.lon], [c.lat, c.lon]) < 300) formulaire({ ...f, date: aujourdhui() }); else choisir(c, 'fait');
  };
  z.querySelector('.icone-btn').onclick = () => { z.hidden = true; };
}
