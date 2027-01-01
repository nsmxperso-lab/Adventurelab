// Petits outils d'interface : feuille du bas, messages, partage.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Une heure, une altitude ou une distance ne se coupe pas en bout de ligne (« 17 h 05 », « 2 469 m »).
export const insecable = t => String(t ?? '').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/(\d) (?=(?:h|m|km|min|cm)(?![\p{L}\d]))/gu, '$1\u00a0').replace(/(\u00a0h) (?=\d\d(?!\d))/g, '$1\u00a0').replace(/« /g, '«\u00a0').replace(/ (?=[:;!?»])/g, '\u00a0');
export const $ = (sel, racine = document) => racine.querySelector(sel);
export const $$ = (sel, racine = document) => [...racine.querySelectorAll(sel)];

let minuteurToast = null;
export function toast(msg, ms = 2800) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => { t.hidden = true; }, ms);
}

let surFermer = null;
export function ouvrirFeuille(titre, html, { onFermer } = {}) {
  const f = $('#feuille'), v = $('#voile');
  if (surFermer) { const g = surFermer; surFermer = null; try { g(); } catch (e) {} }
  f.innerHTML = `<div class="poignee"></div><div class="titre"><h2>${esc(titre)}</h2><button class="fermer" aria-label="Fermer">×</button></div><div class="corps-feuille"></div>`;
  const corps = $('.corps-feuille', f);
  corps.innerHTML = html;
  $('.fermer', f).onclick = fermerFeuille;
  v.onclick = fermerFeuille;
  v.classList.add('on');
  requestAnimationFrame(() => f.classList.add('on'));
  surFermer = onFermer || null;
  return corps;
}

export function fermerFeuille() {
  $('#feuille').classList.remove('on');
  $('#voile').classList.remove('on');
  if (surFermer) { const g = surFermer; surFermer = null; try { g(); } catch (e) {} }
}

export function confirmer(question, oui = 'Oui', danger = false) {
  return new Promise(res => {
    let reponse = false;
    const c = ouvrirFeuille('Confirmer', `<p>${esc(question)}</p><div class="rang"><button class="btn" data-r="non">Annuler</button><button class="btn ${danger ? 'danger' : 'plein'}" data-r="oui">${esc(oui)}</button></div>`,
      { onFermer: () => res(reponse) });
    c.querySelector('[data-r=non]').onclick = () => { reponse = false; fermerFeuille(); };
    c.querySelector('[data-r=oui]').onclick = () => { reponse = true; fermerFeuille(); };
  });
}

export async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); toast('Copié'); return true; }
  catch (e) { toast('Copie impossible ici'); return false; }
}

export async function partagerTexte(texte, titre = 'Aventure') {
  if (navigator.share) {
    try { await navigator.share({ title: titre, text: texte }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  return copier(texte);
}

// Donne un fichier à l'utilisateur : feuille de partage iOS si possible, sinon téléchargement.
export async function donnerFichier(nom, contenu, type) {
  const blob = new Blob([contenu], { type });
  try {
    const f = new File([blob], nom, { type });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return; } // pas de titre : iOS peut en faire un second fichier, vide
      catch (e) {
        if (e.name !== 'NotAllowedError') throw e;
        // préparation trop longue : iOS veut un nouveau toucher
        const c = ouvrirFeuille('Ton fichier est prêt', `<p>${esc(nom)}</p><div class="rang"><button class="btn plein large">Enregistrer</button></div>`);
        c.querySelector('button').onclick = () => { navigator.share({ files: [f] }).then(fermerFeuille, () => {}); };
        return;
      }
    }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function lireFichier(accept, multiple = false) {
  return new Promise(res => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept; i.multiple = multiple;
    // dans la page : sinon iOS peut oublier le champ pendant qu'on cherche dans Fichiers, et rien ne revient
    document.querySelectorAll('.champ-fichier').forEach(x => x.remove());
    i.className = 'champ-fichier'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
    i.onchange = () => { res([...i.files]); i.remove(); };
    i.oncancel = () => i.remove();
    document.body.appendChild(i);
    i.click();
  });
}

// Image choisie par l'utilisateur -> texte data:… (JPEG, largeur max 1200 px) pour la garder hors ligne.
export async function imageEnDataURL(fichier) {
  try {
    const url = URL.createObjectURL(fichier);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1200 / img.naturalWidth, 4000 / img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return c.toDataURL('image/jpeg', 0.85);
  } catch (e) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(fichier); });
  }
}

// Visionneuse plein écran : toucher l'image pour zoomer, la croix pour fermer.
export function ouvrirImage(src, legende = '') {
  const v = document.createElement('div');
  v.id = 'visionneuse';
  v.innerHTML = `<div class="defile-img"><img alt="${esc(legende)}"></div><div class="barre-img"><span>${esc(legende)}</span><button class="fermer" aria-label="Fermer">×</button></div>`;
  const img = v.querySelector('img');
  img.src = src;
  img.onclick = () => v.classList.toggle('zoom');
  v.querySelector('.fermer').onclick = () => v.remove();
  document.body.appendChild(v);
}
