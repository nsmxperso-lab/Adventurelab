// Onglet Matos : liste du sac pour la sortie, et inventaire de mon matos avec les poids.
import { lire, ecrire, id } from './db.js';
import { nombre } from './geo.js';
import { esc, toast, ouvrirFeuille, fermerFeuille, confirmer } from './ui.js';
import { MODELES, CATEGORIES } from '../data/listes.js';
import { sortieActive, sauver as sauverSortie } from './sortie.js';

let racine = null, inventaire = [];

export async function initMatos(el) { racine = el; await rendu(); }
export const rafraichirMatos = () => racine && rendu();

async function liste() {
  const s = sortieActive();
  if (s) { s.liste = s.liste || []; return { items: s.liste, titre: s.nom, sauver: sauverSortie }; }
  const l = await lire('liste-libre', []);
  return { items: l, titre: null, sauver: () => ecrire('liste-libre', l) };
}

const kg = g => g >= 1000 ? `${nombre(g / 1000, 1)} kg` : `${nombre(g)} g`;

async function rendu() {
  inventaire = await lire('inventaire', []);
  const L = await liste();
  const fait = L.items.filter(i => i.fait).length;
  const poids = L.items.reduce((a, i) => a + (+i.poids || 0), 0);
  let h = `<div class="entete"><div><h1>Matos</h1><div class="sous">${L.titre ? `Sac pour : ${esc(L.titre)}` : 'Liste libre (crée une sortie pour avoir une liste par sortie)'}</div></div></div>
  <div class="bloc">
    <div class="chiffres"><div><b>${fait} / ${L.items.length}</b><span>dans le sac</span></div><div><b>${poids ? kg(poids) : '–'}</b><span>poids noté</span></div></div>
    <div class="barre-prog"><i style="width:${L.items.length ? 100 * fait / L.items.length : 0}%"></i></div>
    <div class="rang"><button class="btn plein" id="m-modele">Partir d’une liste type</button><button class="btn" id="m-ajout">+ Objet</button></div>
    <div id="m-liste"></div>
    ${L.items.length ? '<div class="rang"><button class="btn" id="m-decocher">Tout décocher</button><button class="btn danger" id="m-vider">Vider la liste</button></div>' : ''}
  </div>
  <div class="bloc"><h2>Mon matos</h2><p class="petit">Ce que tu possèdes, avec le poids : ajoute-le à la liste en un geste.</p>
    <ul class="liste" id="m-inv"></ul>
    <div class="rang"><button class="btn" id="m-inv-ajout">+ Ajouter à mon matos</button></div>
  </div>`;
  racine.innerHTML = h;

  const zl = racine.querySelector('#m-liste');
  if (!L.items.length) zl.innerHTML = '<p class="vide">Liste vide. Pars d’une liste type, puis adapte-la.</p>';
  for (const cat of [...CATEGORIES, '']) {
    const items = L.items.filter(i => (CATEGORIES.includes(i.cat) ? i.cat : '') === cat);
    if (!items.length) continue;
    const bloc = document.createElement('div');
    bloc.innerHTML = `<h3 style="margin:14px 0 2px">${esc(cat || 'Autre')}</h3>`;
    for (const it of items) {
      const d = document.createElement('div');
      d.className = 'check' + (it.fait ? ' fait' : '');
      d.innerHTML = `<input type="checkbox" ${it.fait ? 'checked' : ''} aria-label="Dans le sac"><span class="nom">${esc(it.nom)}</span><button class="icone-btn poids" style="width:auto;font-size:13px">${it.poids ? kg(+it.poids) : 'poids'}</button>`;
      d.querySelector('input').onchange = async e => { it.fait = e.target.checked; await L.sauver(); rendu(); };
      d.querySelector('.poids').onclick = () => editer(it, L);
      d.querySelector('.nom').onclick = () => editer(it, L);
      bloc.appendChild(d);
    }
    zl.appendChild(bloc);
  }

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
