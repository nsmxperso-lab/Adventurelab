// Onglet Matos : liste du sac pour la sortie, et inventaire de mon matos avec les poids.
import { lire, ecrire, id } from './db.js';
import { nombre } from './geo.js';
import { esc, insecable, toast, ouvrirFeuille, fermerFeuille, confirmer } from './ui.js';
import { MODELES, CATEGORIES, separerBatons } from '../data/listes.js';
import { sortieActive, sauver as sauverSortie } from './sortie.js';

let racine = null, inventaire = [], sacOuvert = false, minuteur = null;
const POINTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';

export async function initMatos(el) { racine = el; await rendu(); }
export const rafraichirMatos = () => racine && rendu();

async function liste() {
  const s = sortieActive();
  if (s) { s.liste = s.liste || []; return { items: s.liste, titre: s.nom, sauver: sauverSortie }; }
  const l = await lire('liste-libre', []);
  if (separerBatons(l, id)) await ecrire('liste-libre', l);
  return { items: l, titre: null, sauver: () => ecrire('liste-libre', l) };
}

const kg = g => g >= 1000 ? `${nombre(g / 1000, 1)} kg` : `${nombre(g)} g`;

async function rendu() {
  clearTimeout(minuteur);
  inventaire = await lire('inventaire', []);
  const L = await liste();
  const manque = L.items.filter(i => !i.fait), dedans = L.items.filter(i => i.fait);
  racine.innerHTML = `<div class="entete"><div><h1>Matos</h1><div class="sous">${L.titre ? `Sac pour : ${esc(L.titre)}` : 'Liste libre (crée une sortie pour avoir une liste par sortie)'}</div></div></div>
  ${L.items.length ? `<div class="bloc"><div class="sac-tete" id="m-tete"></div><div class="barre-prog sac"><i id="m-barre"></i></div></div>
    ${manque.length ? `<div class="bloc"><div class="pret-tete"><h2>Il te manque</h2><span class="compte">${manque.length}</span></div><div id="m-manque"></div></div>` : ''}
    ${dedans.length ? `<details class="bloc dedans" ${sacOuvert ? 'open' : ''}><summary><span class="sac-titre">Dans le sac</span><span class="compte">${dedans.length}</span></summary><div id="m-dedans"></div></details>` : ''}
    <div class="rang"><button class="btn" id="m-ajout">+ Objet</button><button class="btn" id="m-modele">+ Liste type</button></div>
    <div class="rang"><button class="btn" id="m-decocher">Tout décocher</button><button class="btn danger" id="m-vider">Vider la liste</button></div>`
    : `<div class="bloc"><p class="vide">Liste vide. Pars d’une liste type, puis adapte-la.</p><div class="rang"><button class="btn plein" id="m-modele">Partir d’une liste type</button><button class="btn" id="m-ajout">+ Objet</button></div></div>`}
  <div class="bloc" style="margin-top:28px"><h2>Mon matos</h2><p class="petit">Ce que tu possèdes, avec le poids : ajoute-le à la liste en un geste.</p>
    <ul class="liste" id="m-inv"></ul>
    <div class="rang"><button class="btn" id="m-inv-ajout">+ Ajouter à mon matos</button></div>
  </div>`;

  const compter = () => {
    const t = racine.querySelector('#m-tete'); if (!t) return;
    const n = L.items.filter(i => i.fait).length, poids = L.items.reduce((a, i) => a + (+i.poids || 0), 0);
    t.innerHTML = `<b>${n}</b><span>${n === L.items.length ? 'objets, tout est dans le sac' : `sur ${L.items.length} dans le sac`}</span>${poids ? `<span class="sac-poids">${kg(poids)}</span>` : ''}`;
    racine.querySelector('#m-barre').style.width = `${100 * n / L.items.length}%`;
  };
  compter();
  const remplir = (zone, items) => {
    if (!zone) return;
    for (const cat of [...CATEGORIES, '']) {
      const ici = items.filter(i => (CATEGORIES.includes(i.cat) ? i.cat : '') === cat);
      if (!ici.length) continue;
      zone.insertAdjacentHTML('beforeend', `<h3 class="sac-cat">${esc(cat || 'Autre')}</h3>`);
      for (const it of ici) {
        const d = document.createElement('div');
        d.className = 'objet';
        d.innerHTML = `<label><input type="checkbox" ${it.fait ? 'checked' : ''}><span>${esc(insecable(it.nom))}</span></label>${it.poids ? `<span class="poids">${kg(+it.poids)}</span>` : ''}<button class="icone-btn" aria-label="Modifier ${esc(it.nom)}">${POINTS}</button>`;
        d.querySelector('input').onchange = async e => {
          it.fait = e.target.checked;
          d.classList.toggle('part', (zone.id === 'm-manque') === it.fait);
          compter();
          // l'objet change de liste un peu après, pour pouvoir en cocher plusieurs de suite sans que tout bouge
          clearTimeout(minuteur); minuteur = setTimeout(rendu, 900);
          await L.sauver();
        };
        d.querySelector('.icone-btn').onclick = () => { clearTimeout(minuteur); editer(it, L); };
        zone.appendChild(d);
      }
    }
  };
  remplir(racine.querySelector('#m-manque'), manque);
  remplir(racine.querySelector('#m-dedans'), dedans);
  const sac = racine.querySelector('.dedans');
  if (sac) sac.ontoggle = () => { sacOuvert = sac.open; };

  racine.querySelector('#m-modele').onclick = () => {
    const c = ouvrirFeuille('Partir d’une liste type', `<p class="petit">Les objets déjà dans ta liste ne sont pas ajoutés deux fois.</p>
      <ul class="liste">${MODELES.map(m => `<li><span class="grow"><b>${esc(m.nom)}</b><div class="petit">${m.items.length} objets</div></span><button class="btn" data-m="${m.id}">Ajouter</button></li>`).join('')}</ul>`);
    c.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => {
      const m = MODELES.find(x => x.id === b.dataset.m);
      const deja = new Set(L.items.map(i => i.nom.toLowerCase()));
      let n = 0;
      for (const it of m.items) if (!deja.has(it.nom.toLowerCase())) {
        const inv = inventaire.find(x => x.nom.toLowerCase() === it.nom.toLowerCase());
        L.items.push({ id: id(), nom: it.nom, cat: it.cat, poids: inv ? inv.poids : '', fait: false }); n++;
      }
      await L.sauver(); fermerFeuille(); toast(`${n} objets ajoutés`); rendu();
    });
  };
  racine.querySelector('#m-ajout').onclick = () => editer(null, L);
  const dec = racine.querySelector('#m-decocher');
  if (dec) dec.onclick = async () => { L.items.forEach(i => i.fait = false); await L.sauver(); rendu(); };
  const vid = racine.querySelector('#m-vider');
  if (vid) vid.onclick = async () => { if (await confirmer('Vider toute la liste ?', 'Vider', true)) { L.items.splice(0); await L.sauver(); rendu(); } };

  const ui = racine.querySelector('#m-inv');
  if (!inventaire.length) ui.innerHTML = '<li class="vide">Rien pour l’instant.</li>';
  for (const it of inventaire) {
    const li = document.createElement('li');
    li.innerHTML = `<span class="grow">${esc(it.nom)}<div class="petit">${esc(it.cat || '')}${it.poids ? ` · ${kg(+it.poids)}` : ''}</div></span><button class="btn" data-a="plus" aria-label="Ajouter à la liste">+ Liste</button><button class="icone-btn" data-a="edit" aria-label="Modifier">✎</button>`;
    li.querySelector('[data-a=plus]').onclick = async () => {
      if (L.items.some(i => i.nom.toLowerCase() === it.nom.toLowerCase())) { toast('Déjà dans la liste'); return; }
      L.items.push({ id: id(), nom: it.nom, cat: it.cat, poids: it.poids, fait: false }); await L.sauver(); toast('Ajouté à la liste'); rendu();
    };
    li.querySelector('[data-a=edit]').onclick = () => editerInventaire(it);
    ui.appendChild(li);
  }
  racine.querySelector('#m-inv-ajout').onclick = () => editerInventaire(null);
}

function formulaire(it) {
  return `<label for="e-nom">Nom</label><input id="e-nom" value="${esc(it ? it.nom : '')}">
    <div class="grille2"><div><label for="e-cat">Catégorie</label><select id="e-cat">${CATEGORIES.map(c => `<option ${it && it.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
    <div><label for="e-poids">Poids (g)</label><input id="e-poids" type="number" inputmode="numeric" min="0" value="${esc(it && it.poids ? it.poids : '')}"></div></div>`;
}

function editer(it, L) {
  const c = ouvrirFeuille(it ? 'Modifier' : 'Ajouter un objet', `${formulaire(it)}
    <div class="rang"><button class="btn plein" id="e-ok">${it ? 'Enregistrer' : 'Ajouter'}</button>${it ? '<button class="btn danger" id="e-suppr">Retirer</button>' : ''}</div>`);
  c.querySelector('#e-ok').onclick = async () => {
    const nom = c.querySelector('#e-nom').value.trim(); if (!nom) return;
    const v = { nom, cat: c.querySelector('#e-cat').value, poids: c.querySelector('#e-poids').value };
    if (it) Object.assign(it, v); else L.items.push({ id: id(), fait: false, ...v });
    await L.sauver(); fermerFeuille(); rendu();
  };
  const s = c.querySelector('#e-suppr');
  if (s) s.onclick = async () => { const i = L.items.indexOf(it); if (i >= 0) L.items.splice(i, 1); await L.sauver(); fermerFeuille(); rendu(); };
}

function editerInventaire(it) {
  const c = ouvrirFeuille(it ? 'Modifier' : 'Ajouter à mon matos', `${formulaire(it)}
    <div class="rang"><button class="btn plein" id="e-ok">Enregistrer</button>${it ? '<button class="btn danger" id="e-suppr">Supprimer</button>' : ''}</div>`);
  c.querySelector('#e-ok').onclick = async () => {
    const nom = c.querySelector('#e-nom').value.trim(); if (!nom) return;
    const v = { nom, cat: c.querySelector('#e-cat').value, poids: c.querySelector('#e-poids').value };
    if (it) Object.assign(it, v); else inventaire.push({ id: id(), ...v });
    await ecrire('inventaire', inventaire); fermerFeuille(); rendu();
  };
  const s = c.querySelector('#e-suppr');
  if (s) s.onclick = async () => { inventaire = inventaire.filter(x => x !== it); await ecrire('inventaire', inventaire); fermerFeuille(); rendu(); };
}
