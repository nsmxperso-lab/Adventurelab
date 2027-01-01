// Une image à partager : la photo en plein cadre, le nom, l'altitude, et le profil de la montée. Blanc sur la photo, le bleu seulement pour la trace.
import { nombre, fmtDist } from './geo.js';
import { ouvrirFeuille, donnerFichier } from './ui.js';
import { chargerImage } from './photos.js';
import { stats } from './gpx.js';

const FORMATS = { story: ['Story', 1080, 1920], post: ['Post', 1080, 1350] };

export async function ouvrirAffiche(s, fond, traces) {
  let format = 'story', image = null;
  const c = ouvrirFeuille('Image à partager', `<div class="segments" role="tablist">${Object.entries(FORMATS).map(([k, [n]]) => `<button role="tab" data-f="${k}">${n}</button>`).join('')}</div>
    <img class="af-vue" alt="Aperçu de l’image"><div class="rang"><button class="btn plein large" id="af-ok" disabled>Partager ou enregistrer</button></div>
    ${fond && !s.photo ? '<p class="petit">Ajoute ta photo au sommet pour la mettre en fond.</p>' : ''}`);
  const vue = c.querySelector('.af-vue'), ok = c.querySelector('#af-ok');
  const maj = async () => {
    c.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-selected', b.dataset.f === format));
    ok.disabled = true;
    const toile = await dessiner(s, fond, traces, ...FORMATS[format].slice(1));
    const blob = await new Promise(r => toile.toBlob(r, 'image/jpeg', 0.93));
    if (!vue.isConnected) return;
    if (vue.src) URL.revokeObjectURL(vue.src);
    vue.src = URL.createObjectURL(blob);
    image = blob; ok.disabled = false; // prête avant l'appui : iOS n'ouvre le partage que juste après un geste
  };
  c.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { format = b.dataset.f; maj(); });
  ok.onclick = () => image && donnerFichier(`${s.nom.replace(/[\\/:*?"<>|]/g, ' ')}.jpg`, image, 'image/jpeg');
  await maj();
}

async function dessiner(s, fond, traces, L, H) {
  await Promise.all(['700 100px "Barlow Condensed"', '600 40px "Barlow Condensed"'].map(f => document.fonts.load(f, s.nom + ' 0123456789 m')));
  const t = document.createElement('canvas'); t.width = L; t.height = H;
  const x = t.getContext('2d'), M = 76, story = H / L > 1.5, pied = H - (story ? 250 : 84); // en story, le bas est couvert par l'interface
  x.fillStyle = '#0a141c'; x.fillRect(0, 0, L, H);
  if (fond) {
    // le visage (là où la photo est cadrée) reste au-dessus du texte : on zoome un peu s'il le faut pour le remonter
    const im = await chargerImage(fond.src), e0 = Math.max(L / im.naturalWidth, H / im.naturalHeight), vise = H * (story ? 0.35 : 0.29);
    const e = e0 * (s.photo ? Math.min(1.4, Math.max(1, (H - vise) / (im.naturalHeight * e0 * Math.max(0.05, 1 - fond.y)))) : 1), l = im.naturalWidth * e, h = im.naturalHeight * e;
    const borne = (v, max) => Math.min(0, Math.max(max, v));
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, borne(L / 2 - fond.x * l, L - l), borne(vise - fond.y * h, H - h), l, h);
  }
  let g = x.createLinearGradient(0, H * 0.42, 0, H); g.addColorStop(0, 'rgba(3,8,13,0)'); g.addColorStop(0.45, 'rgba(3,8,13,.55)'); g.addColorStop(1, 'rgba(3,8,13,.9)'); x.fillStyle = g; x.fillRect(0, 0, L, H);
  g = x.createLinearGradient(0, 0, 0, H * 0.24); g.addColorStop(0, 'rgba(3,8,13,.5)'); g.addColorStop(1, 'rgba(3,8,13,0)'); x.fillStyle = g; x.fillRect(0, 0, L, H);
  const police = (p, t) => { x.font = `${p} ${t}px "Barlow Condensed"`; };
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';

  // en haut : où et quand
  const haut = story ? 262 : 112;
  police(600, 42); x.fillText([s.lieu || s.ou || '', s.etat === 'demi' ? 'demi-tour' : ''].filter(Boolean).join(', '), M, haut);
  if (s.date) { const [a, m, j] = s.date.split('-'); x.textAlign = 'right'; x.fillText(`${j}.${m}.${a}`, L - M, haut); x.textAlign = 'left'; }

  // en bas : les chiffres, puis le nom et l'altitude au-dessus
  let y = pied;
  const infos = [s.dPlus ? `+${nombre(s.dPlus)} m` : '', s.dist ? fmtDist(s.dist) : '', s.nuits ? `${s.nuits} nuit${s.nuits > 1 ? 's' : ''}` : ''].filter(Boolean);
  if (infos.length) { police(600, 44); x.globalAlpha = 0.92; x.fillText(infos.join('   ·   '), M, y); x.globalAlpha = 1; y -= 74; }
  const p = profil(traces);
  if (p) { const h = story ? 190 : 140; tracer(x, p, M, y - h, L - 2 * M, h); y -= h + 48; }
  let taille = story ? 142 : 128; const nom = s.nom; do { police(700, taille); taille -= 4; } while (x.measureText(nom).width > L - 2 * M && taille > 60);
  x.fillText(nom, M - 3, y); y -= taille * 0.9 + 8;
  if (s.alt) { police(700, 236); const a = nombre(s.alt); x.fillText(a, M - 8, y); const w = x.measureText(a).width; police(600, 100); x.fillText('m', M + w + 10, y); }
  return t;
}

// Altitudes le long de toutes les traces mises bout à bout.
function profil(traces) {
  const pts = []; let m = 0;
  for (const t of traces) { const st = stats(t); t.forEach((q, i) => { if (q[2] != null) pts.push([m + st.cumul[i], q[2]]); }); m += st.dist; }
  return pts.length > 8 ? pts : null;
}
function tracer(x, p, X, Y, L, H) {
  const d0 = p[0][0], d1 = p[p.length - 1][0]; let min = Infinity, max = -Infinity;
  for (const q of p) { min = Math.min(min, q[1]); max = Math.max(max, q[1]); }
  const U = d => X + (d - d0) / (d1 - d0) * (L - 14), V = z => Y + H - (z - min) / (max - min || 1) * H;
  const chemin = () => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(U(q[0]), V(q[1])) : x.moveTo(U(q[0]), V(q[1]))); };
  x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  chemin(); x.lineTo(U(d1), Y + H); x.lineTo(X, Y + H); x.closePath(); const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, 'rgba(20,110,230,.45)'); g.addColorStop(1, 'rgba(20,110,230,0)'); x.fillStyle = g; x.fill();
  chemin(); x.strokeStyle = 'rgba(0,87,183,.55)'; x.lineWidth = 20; x.stroke(); x.strokeStyle = '#2f8cff'; x.lineWidth = 7; x.stroke();
  const haut = p.reduce((a, q) => q[1] > a[1] ? q : a);
  x.beginPath(); x.arc(U(haut[0]), V(haut[1]), 15, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 7; x.strokeStyle = '#0057b7'; x.stroke();
  x.restore();
}
