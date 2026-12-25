// Onglet SOS : position à donner aux secours, appel 112, SMS, signaux de détresse, fiche médicale.
import { lire, ecrire } from './db.js';
import { fmtDec, fmtDMS, nombre, lv95 } from './geo.js';
import { enSuisse } from './pays.js';
import { $, esc, toast, copier, ouvrirFeuille, fermerFeuille } from './ui.js';
import { position, centre, demarrerGPS, surPosition } from './carte.js';

let racine = null, fiche = null;

export async function initSOS(el) {
  racine = el;
  fiche = await lire('sos-fiche', { nom: '', groupe: '', allergies: '', traitements: '', infos: '', contacts: [] });
  rendu();
  surPosition(majPosition);
  $('#flash-stop').onclick = arreterSignaux;
}

export function montrerSOS() { if (!position) demarrerGPS(false); majPosition(); }

function rendu() {
  const c1 = fiche.contacts.filter(c => c.tel);
  racine.innerHTML = `
  <div class="entete"><div><h1 style="color:var(--sos)">SOS</h1><div class="sous">Garde ton calme. Mets-toi à l’abri si tu peux, puis appelle.</div></div></div>
  <a class="gros112" href="tel:112">Appeler le 112</a>
  <p class="petit">Le 112 marche dans toute l’Europe, et peut passer par le réseau d’un autre opérateur s’il y en a un.</p>
  <div id="sos-ch"></div>
  <div class="note"><b>Aucun réseau ?</b> Sur iPhone 14 ou plus récent, appelle quand même le 112 : si l’appel ne passe pas, l’iPhone propose d’écrire aux secours par satellite. Mets-toi dehors, avec le ciel et l’horizon dégagés (pas sous les arbres), et suis les flèches pour viser le satellite. Teste la démo avant de partir : Réglages, Appel d’urgence.</div>
  <div class="bloc"><h2>Ma position</h2>
    <div id="sos-pos" class="coords">Recherche du GPS…</div>
    <div class="rang"><button class="btn" id="sos-copier">Copier</button><button class="btn" id="sos-maj">Actualiser</button></div>
    <div class="rang">${c1.length ? c1.map((c, i) => `<button class="btn plein" data-sms="${i}">SMS à ${esc(c.nom || c.tel)}</button>`).join('') : ''}<button class="btn" id="sos-sms">Envoyer ma position par SMS</button></div>
  </div>
  <div class="bloc"><h2>Quoi dire aux secours</h2>
    <ol style="padding-left:20px;margin:6px 0">
      <li>Qui tu es, et le numéro qui appelle.</li>
      <li>Où tu es : les coordonnées ci-dessus, et ce que tu vois (sommet, cabane, sentier).</li>
      <li>Ce qui s’est passé, combien de personnes, leur état (conscient, respire, saigne).</li>
      <li>La météo sur place et ce que vous avez (abri, vêtements, frontale).</li>
      <li>Ne raccroche pas le premier. Garde ton téléphone allumé et chaud.</li>
    </ol>
  </div>
  <div class="bloc"><h2>Signaux</h2>
    <p class="petit">Signal de détresse en montagne : 6 signaux par minute (un toutes les 10 secondes), une minute de pause, et on recommence. Réponse des secours : 3 signaux par minute.</p>
    <div class="rang"><button class="btn plein" id="sig-son">Son de détresse</button><button class="btn" id="sig-morse">SOS en morse (son)</button></div>
    <div class="rang"><button class="btn" id="sig-flash">Écran SOS clignotant</button><button class="btn" id="sig-lampe">Écran blanc (lampe)</button></div>
    <p class="petit">Pour le son : enlève le mode silencieux et monte le volume à fond. Un sifflet porte plus loin et use moins la batterie.</p>
  </div>
  <div class="bloc"><h2>Signes pour l’hélicoptère</h2>
    <div class="grille2" style="text-align:center">
      <div>${bonhomme('oui')}<b>OUI</b><div class="petit">On a besoin d’aide (bras en Y)</div></div>
      <div>${bonhomme('non')}<b>NON</b><div class="petit">Pas besoin d’aide</div></div>
    </div>
    <p class="petit">Reste immobile dans la position, face à l’hélicoptère. Range ce qui peut s’envoler et ne t’approche jamais tant que l’équipage ne te fait pas signe.</p>
  </div>
  <div class="bloc"><h2>Ma fiche</h2>
    <p class="petit">Pour les secours si tu ne peux pas parler. Reste uniquement dans ton téléphone.</p>
    <div id="sos-fiche"></div>
    <div class="rang"><button class="btn" id="sos-edit">Modifier ma fiche et mes contacts</button></div>
  </div>`;
  majPosition(); majFiche();
  racine.querySelector('#sos-copier').onclick = () => position && copier(texteSOS());
  racine.querySelector('#sos-maj').onclick = () => { demarrerGPS(false); toast('Recherche de la position…'); };
  racine.querySelector('#sos-sms').onclick = () => sms('');
  racine.querySelectorAll('[data-sms]').forEach(b => b.onclick = () => sms(c1[+b.dataset.sms].tel));
  racine.querySelector('#sig-son').onclick = () => signalSon('alpin');
  racine.querySelector('#sig-morse').onclick = () => signalSon('morse');
  racine.querySelector('#sig-flash').onclick = () => signalFlash();
  racine.querySelector('#sig-lampe').onclick = () => lampe('blanc');
  racine.querySelector('#sos-edit').onclick = editerFiche;
}

function bonhomme(t) {
  const bras = t === 'oui' ? '<path d="M50 42 L26 14 M50 42 L74 14"/>' : '<path d="M50 42 L78 18 M50 42 L22 70"/>';
  return `<svg viewBox="0 0 100 120" width="96" height="116" aria-hidden="true" style="stroke:var(--encre);stroke-width:6;stroke-linecap:round;fill:none"><circle cx="50" cy="22" r="10" style="stroke:none;fill:var(--encre)"/>${bras}<path d="M50 36 V78 M50 78 L36 112 M50 78 L64 112"/></svg>`;
}

function texteSOS() {
  if (!position) return '';
  return `SOS, j’ai besoin d’aide. Ma position : ${fmtDec(position.lat, position.lon)} (${fmtDMS(position.lat, position.lon)})${position.alt != null ? `, altitude ${Math.round(position.alt)} m` : ''}, précision ${Math.round(position.prec)} m. Carte : ${enSuisse(position.lat, position.lon) ? `https://maps.google.com/?q=${position.lat.toFixed(5)},${position.lon.toFixed(5)}` : `https://www.geoportail.gouv.fr/carte?c=${position.lon.toFixed(5)},${position.lat.toFixed(5)}&z=16`}`;
}

function sms(tel) {
  if (!position) { toast('Pas encore de position : attends le GPS'); return; }
  const ua = navigator.userAgent, sep = /android/i.test(ua) ? '?' : '&';
  location.href = `sms:${encodeURIComponent((tel || '').replace(/\s/g, ''))}${sep}body=${encodeURIComponent(texteSOS())}`;
}

// En Suisse, l'hélicoptère de secours a son propre numéro.
function majSuisse() {
  const z = racine.querySelector('#sos-ch'); if (!z) return;
  let ici = position;
  try { if (!ici) ici = centre(); } catch (e) { return; }
  const ch = enSuisse(ici.lat, ici.lon);
  if (z.dataset.ch === String(ch)) return;
  z.dataset.ch = String(ch);
  z.innerHTML = ch ? `<div class="bloc"><h2>En Suisse</h2>
    <a class="btn danger large" href="tel:1414">Hélico de secours (Rega) : 1414</a>
    <p class="petit">Tu es en Suisse ou tout près de la frontière. Côté suisse, le 1414 appelle directement l’hélicoptère, même avec une carte SIM française. S’il ne passe pas, appelle le 112.</p></div>` : '';
}

function majPosition() {
  const z = racine && racine.querySelector('#sos-pos'); if (!z) return;
  majSuisse();
  if (!position) { z.innerHTML = 'Recherche du GPS…<small>Mets-toi à découvert, ça peut prendre une minute.</small>'; return; }
  const age = Math.max(0, Math.round((Date.now() - position.t) / 1000));
  const ch = enSuisse(position.lat, position.lon) ? lv95(position.lat, position.lon) : null;
  z.innerHTML = `${fmtDec(position.lat, position.lon)}<small>${fmtDMS(position.lat, position.lon)}</small>${ch ? `<small>Suisse : ${nombre(ch.e)} / ${nombre(ch.n)}</small>` : ''}
    <small>${position.alt != null ? `Altitude ${nombre(position.alt)} m · ` : ''}précision ±${nombre(position.prec)} m · il y a ${age < 60 ? age + ' s' : Math.round(age / 60) + ' min'}</small>`;
}

function majFiche() {
  const z = racine.querySelector('#sos-fiche');
  const l = [['Nom', fiche.nom], ['Groupe sanguin', fiche.groupe], ['Allergies', fiche.allergies], ['Traitements', fiche.traitements], ['À savoir', fiche.infos]].filter(x => x[1]);
  z.innerHTML = (l.length ? `<ul class="liste">${l.map(([k, v]) => `<li><span class="petit" style="width:7.5em;flex:none">${k}</span><span class="grow">${esc(v)}</span></li>`).join('')}</ul>` : '<p class="vide">Fiche vide.</p>')
    + (fiche.contacts.length ? `<h3 style="margin-top:8px">Contacts d’urgence</h3><ul class="liste">${fiche.contacts.map(c => `<li><span class="grow">${esc(c.nom)}</span><a class="btn" href="tel:${esc(c.tel.replace(/\s/g, ''))}">${esc(c.tel)}</a></li>`).join('')}</ul>` : '');
}

function editerFiche() {
  const champs = [['nom', 'Nom et prénom'], ['groupe', 'Groupe sanguin (si tu le connais)'], ['allergies', 'Allergies'], ['traitements', 'Traitements en cours'], ['infos', 'Autre chose à savoir']];
  const contacts = fiche.contacts.concat([{ nom: '', tel: '' }, { nom: '', tel: '' }]).slice(0, Math.max(2, fiche.contacts.length + 1));
  const c = ouvrirFeuille('Ma fiche', `${champs.map(([k, n]) => `<label for="fi-${k}">${n}</label><input id="fi-${k}" value="${esc(fiche[k])}">`).join('')}
    <h3 style="margin-top:14px">Contacts d’urgence</h3>
    ${contacts.map((ct, i) => `<div class="grille2"><input data-cn="${i}" placeholder="Prénom" value="${esc(ct.nom)}"><input data-ct="${i}" type="tel" placeholder="Numéro" value="${esc(ct.tel)}"></div><div style="height:8px"></div>`).join('')}
    <div class="rang"><button class="btn plein large" id="fi-ok">Enregistrer</button></div>`);
  c.querySelector('#fi-ok').onclick = async () => {
    for (const [k] of champs) fiche[k] = c.querySelector('#fi-' + k).value.trim();
    fiche.contacts = contacts.map((_, i) => ({ nom: c.querySelector(`[data-cn="${i}"]`).value.trim(), tel: c.querySelector(`[data-ct="${i}"]`).value.trim() })).filter(x => x.tel);
    await ecrire('sos-fiche', fiche); fermerFeuille(); rendu();
  };
}

/* ---------- Signaux ---------- */
let ctx = null, minuteurs = [], verrou = null;

function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function bip(t0, duree, freq = 2900) {
  const c = audio(), o = c.createOscillator(), g = c.createGain();
  o.type = 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.8, t0 + 0.02);
  g.gain.setValueAtTime(0.8, t0 + duree - 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
  o.connect(g); g.connect(c.destination);
  o.start(t0); o.stop(t0 + duree + 0.05);
}

const MORSE = [1, 1, 1, 3, 3, 3, 1, 1, 1]; // S O S en unités (point = 1, trait = 3)
const U = 0.22;

async function garderEcran() { try { if ('wakeLock' in navigator) verrou = await navigator.wakeLock.request('screen'); } catch (e) {} }

function signalSon(type) {
  arreterSignaux();
  const c = audio();
  garderEcran();
  const cycle = () => {
    const t = c.currentTime + 0.1;
    let duree;
    if (type === 'alpin') { for (let i = 0; i < 6; i++) bip(t + i * 10, 2); duree = 120; }
    else {
      let x = t;
      MORSE.forEach((u, i) => { bip(x, u * U); x += u * U + U; if (i === 2 || i === 5) x += 2 * U; });
      duree = x - t + 7 * U;
    }
    minuteurs.push(setTimeout(cycle, duree * 1000));
  };
  cycle();
  ouvrirFlash(type === 'alpin' ? 'Son de détresse en cours' : 'SOS en morse en cours', false);
}

function signalFlash() {
  arreterSignaux();
  garderEcran();
  ouvrirFlash('', true);
  const f = $('#flash');
  const seq = [];
  MORSE.forEach((u, i) => { seq.push([true, u]); seq.push([false, i === 2 || i === 5 ? 3 : 1]); });
  seq[seq.length - 1][1] = 7;
  let k = 0;
  const pas = () => {
    const [on, u] = seq[k % seq.length]; k++;
    f.classList.toggle('blanc', on);
    minuteurs.push(setTimeout(pas, u * 300));
  };
  pas();
}

export function lampe(couleur) {
  arreterSignaux();
  garderEcran();
  ouvrirFlash('', true);
  $('#flash').classList.add(couleur);
}

function ouvrirFlash(texte, plein) {
  const f = $('#flash');
  f.classList.add('on');
  f.classList.remove('blanc', 'rouge');
  f.style.background = plein ? '' : 'rgba(0,0,0,.85)';
  $('#flash-stop').textContent = texte ? `${texte} · Arrêter` : 'Arrêter';
}

export function arreterSignaux() {
  minuteurs.forEach(clearTimeout); minuteurs = [];
  if (ctx) { ctx.close(); ctx = null; }
  const f = $('#flash'); f.classList.remove('on', 'blanc', 'rouge'); f.style.background = '';
  if (verrou) { verrou.release().catch(() => {}); verrou = null; }
}
