// Onglet Sortie : fiche de sortie, soleil, temps de marche, météo, « prévenir quelqu'un ».
import { lire, ecrire, id } from './db.js';
import { soleil, fmtHeure, fmtDec, fmtDist, nombre, tempsMarche, fmtDuree, MODES } from './geo.js';
import { $, esc, toast, confirmer, partagerTexte, copier } from './ui.js';
import { centre, position, listeTraces } from './carte.js';
import { chargerMeteo, derniereMeteo, renduMeteo } from './meteo.js';

let sorties = [], active = null, racine = null;

export async function initSortie(el) {
  racine = el;
  sorties = await lire('sorties', []);
  const ida = await lire('sortie-active');
  active = sorties.find(s => s.id === ida) || sorties[sorties.length - 1] || null;
  await rendu();
}

export const sortieActive = () => active;
export async function sauver() { await ecrire('sorties', sorties); if (active) await ecrire('sortie-active', active.id); }

function nouvelle() {
  const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0);
  const f = new Date(d); f.setHours(17, 0, 0, 0);
  const s = { id: id(), nom: 'Nouvelle sortie', debut: local(d), retour: local(f), alerte: local(new Date(f.getTime() + 2 * 3600e3)), lieu: null, itineraire: '', traceId: '', mode: 'pied', participants: '', transport: '', contactNom: '', contactTel: '', notes: '', liste: [] };
  sorties.push(s); active = s; sauver(); rendu();
}

const local = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const lireDate = v => v ? new Date(v) : null;
const fmtQuand = v => { const d = lireDate(v); return d ? `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${fmtHeure(d)}` : '–'; };

async function rendu() {
  const enLigne = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let h = '';
  if (!enLigne && ios) h += `<div class="install"><b>Installe l’appli sur ton iPhone</b>Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ». Elle marchera alors sans réseau.</div>`;
  h += `<div class="entete"><div><h1>Sortie</h1><div class="sous">Prépare ta sortie et préviens quelqu’un.</div></div><button class="btn" id="s-new">+ Nouvelle</button></div>`;
  if (sorties.length > 1) {
    h += `<select id="s-choix" aria-label="Choisir la sortie">${sorties.map(s => `<option value="${s.id}" ${active && s.id === active.id ? 'selected' : ''}>${esc(s.nom)}</option>`).join('')}</select>`;
  }
  if (!active) {
    h += `<div class="bloc"><p>Pas encore de sortie.</p><button class="btn plein large" id="s-new2">Créer ma première sortie</button></div>`;
    racine.innerHTML = h;
    racine.querySelector('#s-new').onclick = nouvelle; racine.querySelector('#s-new2').onclick = nouvelle;
    return;
  }
  const s = active;
  const traces = await listeTraces();
  h += `<div class="bloc">
    <label for="f-nom">Nom</label><input id="f-nom" data-k="nom" value="${esc(s.nom)}">
    <label for="f-debut">Départ</label><input id="f-debut" type="datetime-local" data-k="debut" value="${esc(s.debut)}">
    <label for="f-retour">Retour prévu</label><input id="f-retour" type="datetime-local" data-k="retour" value="${esc(s.retour)}">
    <label for="f-iti">Itinéraire</label><textarea id="f-iti" data-k="itineraire" placeholder="Étapes, refuge, sommet…">${esc(s.itineraire)}</textarea>
    <label for="f-trace">Trace GPX</label><select id="f-trace" data-k="traceId"><option value="">Aucune</option>${traces.map(t => `<option value="${t.id}" ${t.id === s.traceId ? 'selected' : ''}>${esc(t.nom)} (${fmtDist(t.dist)})</option>`).join('')}</select>
    <label for="f-mode">Façon de marcher</label><select id="f-mode" data-k="mode">${Object.entries(MODES).map(([k, m]) => `<option value="${k}" ${k === s.mode ? 'selected' : ''}>${m.nom}</option>`).join('')}</select>
    <div id="s-temps"></div>
    <label>Lieu de départ</label>
    <div class="petit" id="s-lieu">${s.lieu ? `${esc(s.lieu.nom || 'Point choisi')} · ${fmtDec(s.lieu.lat, s.lieu.lon)}` : 'Pas encore choisi'}</div>
    <div class="rang"><button class="btn" id="s-lieu-carte">Centre de la carte</button><button class="btn" id="s-lieu-gps">Ma position</button>${s.traceId ? '<button class="btn" id="s-lieu-trace">Début de la trace</button>' : ''}</div>
    <label for="f-part">Avec qui</label><input id="f-part" data-k="participants" value="${esc(s.participants)}" placeholder="Prénoms">
    <label for="f-trans">Transport</label><input id="f-trans" data-k="transport" value="${esc(s.transport)}" placeholder="Train, car, horaires…">
    <label for="f-notes">Notes</label><textarea id="f-notes" data-k="notes">${esc(s.notes)}</textarea>
  </div>
  <div class="bloc" id="s-soleil"></div>
  <div class="bloc"><h2>Prévenir quelqu’un</h2>
    <p class="petit">Avant de partir, envoie ton plan à un proche qui ne vient pas. S’il n’a pas de nouvelles à l’heure prévue, il appelle les secours.</p>
    <div class="grille2"><div><label for="f-cnom">Son prénom</label><input id="f-cnom" data-k="contactNom" value="${esc(s.contactNom)}"></div>
    <div><label for="f-ctel">Son numéro</label><input id="f-ctel" type="tel" data-k="contactTel" value="${esc(s.contactTel)}"></div></div>
    <label for="f-alerte">Alerte si pas de nouvelles à</label><input id="f-alerte" type="datetime-local" data-k="alerte" value="${esc(s.alerte)}">
    <label>Message</label><div class="bloc" id="s-msg" style="white-space:pre-wrap;font-size:15px;margin:6px 0"></div>
    <div class="rang"><button class="btn plein" id="s-envoyer">Envoyer</button><button class="btn" id="s-copier">Copier</button></div>
  </div>
  <div class="bloc"><h2>Météo</h2><div id="s-meteo"><p class="petit">Chargement…</p></div>
    <div class="rang"><button class="btn" id="s-meteo-maj">Mettre à jour la prévision</button><a class="btn" href="https://meteofrance.com/meteo-montagne" target="_blank" rel="noopener">Bulletin avalanche</a></div>
  </div>
  <div class="rang"><button class="btn danger" id="s-suppr">Supprimer cette sortie</button></div>`;
  racine.innerHTML = h;

  racine.querySelector('#s-new').onclick = nouvelle;
  const choix = racine.querySelector('#s-choix');
  if (choix) choix.onchange = () => { active = sorties.find(x => x.id === choix.value); sauver(); rendu(); };
  racine.querySelectorAll('[data-k]').forEach(i => {
    const ev = i.tagName === 'SELECT' || i.type === 'datetime-local' ? 'change' : 'input';
    i.addEventListener(ev, () => {
      s[i.dataset.k] = i.value;
      if (i.dataset.k === 'retour' && s.retour) s.alerte = local(new Date(new Date(s.retour).getTime() + 2 * 3600e3));
      sauver(); majCalculs();
      if (i.dataset.k === 'nom' && choix) choix.selectedOptions[0].textContent = s.nom;
      if (['traceId', 'retour'].includes(i.dataset.k)) rendu();
    });
  });
  const poserLieu = (lat, lon, nom) => { s.lieu = { lat, lon, nom }; sauver(); rendu(); };
  racine.querySelector('#s-lieu-carte').onclick = () => { const c = centre(); poserLieu(c.lat, c.lon, 'Centre de la carte'); };
  racine.querySelector('#s-lieu-gps').onclick = () => position ? poserLieu(position.lat, position.lon, 'Ma position') : toast('Pas encore de position GPS : active-la sur la carte');
  const lt = racine.querySelector('#s-lieu-trace');
  if (lt) lt.onclick = async () => { const pts = await lire('trace:' + s.traceId, []); if (pts.length) poserLieu(pts[0][0], pts[0][1], 'Début de la trace'); };
  racine.querySelector('#s-envoyer').onclick = () => {
    const txt = message(s);
    const ua = navigator.userAgent;
    if (s.contactTel && /iphone|ipad|android/i.test(ua)) location.href = `sms:${encodeURIComponent(s.contactTel.replace(/\s/g, ''))}${/android/i.test(ua) ? '?' : '&'}body=${encodeURIComponent(txt)}`;
    else partagerTexte(txt, s.nom);
  };
  racine.querySelector('#s-copier').onclick = () => copier(message(s));
  racine.querySelector('#s-suppr').onclick = async () => {
    if (!(await confirmer(`Supprimer « ${s.nom} » et sa liste de matos ?`, 'Supprimer', true))) return;
    sorties = sorties.filter(x => x.id !== s.id); active = sorties[sorties.length - 1] || null; await sauver(); rendu();
  };
  racine.querySelector('#s-meteo-maj').onclick = () => majMeteo(true);
  majCalculs();
  majMeteo(false);
}

function message(s) {
  const lignes = [`Salut ${s.contactNom || ''}`.trim() + ', je pars en sortie : ' + s.nom + '.'];
  lignes.push(`Départ ${fmtQuand(s.debut)}.`);
  lignes.push(`Retour prévu ${fmtQuand(s.retour)}.`);
  if (s.itineraire) lignes.push(`Itinéraire : ${s.itineraire}`);
  if (s.lieu) lignes.push(`Point de départ : ${fmtDec(s.lieu.lat, s.lieu.lon)}`);
  if (s.participants) lignes.push(`Avec : ${s.participants}`);
  if (s.transport) lignes.push(`Transport : ${s.transport}`);
  lignes.push(`Si t’as pas de nouvelles de moi ${fmtQuand(s.alerte)}, appelle le 112 et donne-leur ce message.`);
  return lignes.join('\n');
}

async function majCalculs() {
  const s = active; if (!s) return;
  const msg = racine.querySelector('#s-msg'); if (msg) msg.textContent = message(s);
  const zt = racine.querySelector('#s-temps');
  if (zt) {
    const t = s.traceId ? (await listeTraces()).find(x => x.id === s.traceId) : null;
    zt.innerHTML = t ? `<div class="chiffres"><div><b>${fmtDist(t.dist)}</b><span>distance</span></div><div><b>+${nombre(t.dPlus)} m</b><span>montée</span></div><div><b>${fmtDuree(tempsMarche(t.dist, t.dPlus, t.dMoins, s.mode))}</b><span>de marche, sans les pauses</span></div></div>` : '';
  }
  const zs = racine.querySelector('#s-soleil');
  if (zs) {
    const d = lireDate(s.debut);
    if (!s.lieu || !d) { zs.innerHTML = '<h2>Soleil</h2><p class="petit">Choisis un lieu de départ pour voir les heures de jour.</p>'; return; }
    const fin = lireDate(s.retour) || d;
    let lignes = '';
    for (let j = new Date(d); j <= fin || lignes === ''; j.setDate(j.getDate() + 1)) {
      const so = soleil(j, s.lieu.lat, s.lieu.lon);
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
  if (der) z.innerHTML = renduMeteo(der);
  if (!forcer) { if (!der) z.innerHTML = '<p class="petit">Choisis un lieu de départ, puis mets à jour la prévision (il faut du réseau).</p>'; return; }
  const lieu = s && s.lieu ? s.lieu : position ? { lat: position.lat, lon: position.lon } : null;
  if (!lieu) { toast('Choisis d’abord un lieu de départ'); return; }
  if (!navigator.onLine) { toast('Pas de réseau : la dernière prévision reste affichée'); return; }
  z.innerHTML = '<p class="petit">Chargement…</p>';
  try { z.innerHTML = renduMeteo(await chargerMeteo(lieu.lat, lieu.lon)); }
  catch (e) { z.innerHTML = der ? renduMeteo(der) : ''; toast('Météo indisponible pour le moment'); }
}
