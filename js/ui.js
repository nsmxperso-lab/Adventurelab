// Petits outils d'interface : feuille du bas, messages, partage.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
      await navigator.share({ files: [f], title: nom });
      return;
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
    i.onchange = () => res([...i.files]);
    i.click();
  });
}
