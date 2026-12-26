// Arte pixel-art del mundo: gatos procedurales según su fenotipo, instalaciones, clima y luz.
import { hashString, timeOfDay } from './core.js';
import { FACILITIES } from './data.js';
import { getStage } from './cats.js';
import { paintBackground } from './backgrounds.js';
import { SCENARIO_MAP, SCENARIOS } from './content.js';

export const VIEW_W = 480, VIEW_H = 270;
const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const frac = (v) => v - Math.floor(v);
const rnd = (i, s = 0) => frac(Math.sin((i + 1) * 127.1 + s * 311.7) * 43758.5453);

// ---------- Paleta felina ----------
const FUR = {
  negro: ['#372f47', '#241d31', '#514566'],
  azul: ['#7b90b6', '#5a6f95', '#9db2d4'],
  chocolate: ['#7a4c31', '#57331f', '#9c684a'],
  lila: ['#bea4c2', '#997c9f', '#dcc4df'],
  canela: ['#ce884f', '#a26235', '#e8a873'],
  crema: ['#efdabd', '#c9ae88', '#fbf0dc'],
  naranja: ['#ee9a42', '#c67328', '#fbbd70'],
  blanco: ['#f5f1e8', '#d3ccbd', '#ffffff'],
};
const EYE_COL = { amb: '#ffb347', cop: '#e58b4a', ver: '#74d66f', azu: '#63b8ff', tur: '#4fd8cc', vio: '#b58cff' };

export function paletteFor(cat) {
  const p = cat.phenotype;
  let pal;
  if (p.hairless) {
    pal = { body: '#eab9a7', dark: '#c98f7d', light: '#f7d4c4', stripe: '#cf9887', paw: '#eab9a7', chest: '#f7d4c4', earIn: '#d4937f', muzzle: '#fae1d4', tail: '#e2aa98', tailTip: '#d4937f' };
  } else if (p.pattern === 'colorpoint') {
    const base = FUR[p.colorKey] || FUR.negro;
    pal = { body: '#f0e2cd', dark: '#d3bf9f', light: '#fcf5e8', stripe: base[1], paw: base[0], chest: '#fdf7ec', earIn: '#e2b9a8', muzzle: '#fdf7ec', tail: base[0], tailTip: base[1], mask: base[0] };
  } else if (p.colorKey === 'blanco') {
    pal = { body: '#f6f2e9', dark: '#d3ccbd', light: '#ffffff', stripe: '#e2dcd0', paw: '#f6f2e9', chest: '#ffffff', earIn: '#f2b8c6', muzzle: '#ffffff', tail: '#f6f2e9', tailTip: '#e8e2d6' };
  } else if (p.colorKey === 'calicó') {
    pal = { body: '#f6f2e9', dark: '#d3ccbd', light: '#ffffff', stripe: '#e9953f', patchA: '#e9953f', patchB: '#3d3342', paw: '#f6f2e9', chest: '#ffffff', earIn: '#f2b8c6', muzzle: '#ffffff', tail: '#e9953f', tailTip: '#3d3342', calico: true };
  } else if (p.colorKey === 'carey') {
    pal = { body: '#5f4038', dark: '#3f2a25', light: '#8a6150', stripe: '#e09045', patchA: '#e09045', paw: '#5f4038', chest: '#e2b070', earIn: '#c08a6c', muzzle: '#e9c08a', tail: '#5f4038', tailTip: '#e09045', calico: true, carey: true };
  } else {
    const base = FUR[p.colorKey] || FUR.negro;
    const darkFur = ['negro', 'azul'].includes(p.colorKey);
    pal = {
      body: base[0], dark: base[1], light: base[2], stripe: base[1], paw: base[0], chest: darkFur ? base[2] : base[2],
      earIn: p.colorKey === 'naranja' || p.colorKey === 'canela' ? '#f7b39a' : '#f2a9b8', muzzle: darkFur ? '#ddd4cb' : base[2],
      tail: base[0], tailTip: darkFur ? base[1] : base[1], stripe: base[1],
    };
  }
  if (!p.hairless && p.colorKey !== 'blanco' && p.pattern !== 'colorpoint' && !pal.calico && p.spots > 0) pal.white = p.spots === 2 ? 0.5 : 0.3;
  pal.eye0 = EYE_COL[p.eyeCodes?.[0]] || '#ffb347';
  pal.eye1 = EYE_COL[p.eyeCodes?.[1]] || pal.eye0;
  return pal;
}

const WHITE_PAW = '#f8f4ec';
const NOSE = '#e8849a';
function earBack(ctx, x, y, w, h, c) { R(ctx, x, y, w, h, c); R(ctx, x - 1, y + h, w + 2, 1, c); }

function paintHead(ctx, pal, p, ox, oy, o = {}) {
  const X = (a, b, w, h, c) => R(ctx, ox + a, oy + b, w, h, c);
  const body = pal.body, dark = pal.dark, earIn = pal.earIn || '#f2a9b8';
  // Orejas
  if (p.hairless) {
    earBack(ctx, ox + 1, oy - 30, 3, 8, body); R(ctx, ox + 2, oy - 28, 1, 4, earIn);
    earBack(ctx, ox + 10, oy - 31, 4, 9, body); R(ctx, ox + 11, oy - 29, 2, 5, earIn);
  } else if (p.folded) {
    X(2, -24, 4, 3, body); X(4, -23, 2, 1, dark); X(9, -25, 5, 4, body); X(10, -24, 3, 1, dark); X(11, -23, 2, 1, dark);
  } else {
    earBack(ctx, ox + 2, oy - 26, 2, 3, body); X(2, -23, 4, 2, body); X(3, -25, 1, 2, earIn);
    earBack(ctx, ox + 10, oy - 28, 3, 3, body); X(9, -25, 5, 2, body); X(11, -27, 1, 2, earIn); X(12, -26, 1, 1, earIn);
    if (p.tufted) { X(11, -31, 2, 3, pal.light); X(2, -29, 2, 3, pal.light); }
    if (p.longhair) { X(9, -28, 5, 2, body); X(1, -25, 2, 3, body); }
  }
  // Cabeza
  X(5, -24, 7, 1, body); X(4, -23, 9, 1, body); X(3, -22, 11, 8, body); X(4, -14, 9, 2, body);
  if (pal.calico) {
    if (pal.carey) { X(2, -21, 4, 6, pal.patchA); X(9, -25, 5, 4, pal.patchA); X(4, -24, 2, 2, pal.patchA); }
    else { X(10, -24, 4, 6, pal.patchA); X(13, -21, 2, 4, pal.patchA); X(2, -20, 4, 5, pal.patchB); X(3, -24, 3, 3, pal.patchB); }
  }
  if (p.pattern === 'colorpoint' && pal.mask) {
    X(3, -23, 11, 6, dark); X(3, -22, 3, 5, dark); X(11, -23, 3, 2, dark); X(4, -24, 4, 1, dark);
    X(9, -17, 6, 4, pal.muzzle); X(12, -18, 3, 2, pal.muzzle);
  }
  if (pal.white >= 0.28 && !p.point && !pal.calico) X(9, -24, 2, 5, WHITE_PAW);
  if (p.hairless) { X(5, -20, 2, 1, dark); X(5, -17, 2, 1, dark); X(8, -22, 4, 1, dark); }
  // Atigrado en la frente
  if (p.tabby && !p.point && !p.hairless) {
    X(6, -24, 1, 3, pal.stripe); X(8, -24, 1, 3, pal.stripe); X(10, -23, 1, 2, pal.stripe); X(3, -21, 2, 1, pal.stripe); X(4, -19, 2, 1, pal.stripe); X(11, -21, 2, 1, pal.stripe);
  }
  if (p.pattern === 'moteado') { X(5, -23, 2, 2, pal.stripe); X(9, -24, 1, 1, pal.stripe); X(11, -17, 2, 1, pal.stripe); }
  if (p.longhair && !p.hairless) { X(1, -16, 2, 3, pal.chest); X(14, -16, 2, 3, pal.chest); X(4, -13, 6, 1, pal.chest); }
  // Ojos
  const style = o.eyes || 'open';
  const eyeDraw = (ex, ey, col) => {
    if (style === 'closed') { X(ex, ey + 1, 3, 1, '#3a2a34'); return; }
    if (style === 'happy') { X(ex, ey + 1, 1, 1, '#3a2a34'); X(ex + 1, ey, 1, 1, '#3a2a34'); X(ex + 2, ey + 1, 1, 1, '#3a2a34'); return; }
    X(ex, ey, 2, 2, col); X(ex + 1, ey + 1, 1, 1, '#2a1f2e'); X(ex, ey - 1, 2, 1, dark); X(ex, ey + 1, 1, 1, '#ffffff');
  };
  eyeDraw(5, -20, pal.eye0); eyeDraw(9, -20, pal.eye1);
  // Hocico
  const muzzle = pal.muzzle || pal.light;
  X(10, -17, 5, 1, muzzle); X(11, -16, 4, 2, muzzle);
  X(12, -17, 2, 1, NOSE); X(12, -16, 1, 1, '#c9657c');
  X(11, -15, 1, 1, '#6b4b52'); X(13, -15, 1, 1, '#6b4b52'); X(12, -14, 1, 1, '#6b4b52');
  // Bigotes
  ctx.globalAlpha = 0.38; X(15, -19, 4, 1, '#ffffff'); X(15, -16, 4, 1, '#ffffff'); ctx.globalAlpha = 1;
  if (!p.hairless && !p.folded) { X(4, -23, 2, 2, body); X(11, -24, 2, 2, body); }
}

function paintTail(ctx, pal, p, pts, thick, mode = 'stand') {
  const bw = thick ? 4 : 3;
  pts.forEach(([px, py, ang], i) => {
    let c;
    if (p.pattern === 'colorpoint') c = i < 2 ? pal.tail : pal.tailTip;
    else if (pal.calico) c = i < 2 ? pal.patchA : (i >= pts.length - 2 ? pal.tailTip : pal.tail);
    else if (pal.carey) c = pal.tail;
    else if (p.tabby && i % 2 === 1) c = pal.stripe;
    else c = i >= pts.length - 1 ? pal.tailTip : pal.tail;
    R(ctx, px, py, bw, bw, c);
    if (thick && i < 2) R(ctx, px + 1, py - 1, 2, 1, pal.light);
  });
}

function paintStanding(ctx, cat, pal, p, t, o) {
  const seed = (hashString(cat.id || 'cat') % 1000) / 1000;
  const walk = !!o.walk;
  const wt = t * 9 + seed * 6.28;
  const bob = walk ? -Math.abs(Math.sin(wt)) * 1.3 : 0;
  const legA = walk ? Math.round(Math.sin(wt) * 1.8) : 0;
  const legB = walk ? -legA : 0;
  const sw = Math.sin(t * 2.6 + seed * 6.28);
  const body = pal.body;
  ctx.save(); ctx.translate(0, bob);
  // Cola
  if (p.bob) { R(ctx, -15, -14, 3, 3, pal.tail); R(ctx, -17, -15, 2, 2, pal.tailTip); }
  else {
    const thick = !!(p.tailFluffy || p.longhair || p.hairless);
    const pts = [[-13, -13], [-16, -14 + sw * 0.6], [-18, -17 + sw * 1.3], [-18, -21 + sw * 2], [-16, -24 + sw * 2.6]];
    if (thick) pts.push([-14, -26 + sw * 3]);
    paintTail(ctx, pal, p, pts.map(([x, y]) => [Math.round(x), Math.round(y)]), thick);
  }
  // Patas lejanas
  R(ctx, -10 + legB, -7, 3, 7, pal.dark); R(ctx, 4 + legB, -7, 3, 7, pal.dark);
  R(ctx, -11 + legB, -2, 5, 2, pal.dark); R(ctx, 4 + legB, -2, 4, 2, pal.dark);
  // Cuerpo
  R(ctx, -11, -15, 16, 2, body); R(ctx, -13, -14, 20, 9, body); R(ctx, -12, -6, 18, 2, body);
  R(ctx, -9, -8, 12, 2, pal.chest); R(ctx, 5, -14, 4, 7, pal.chest);
  if (p.longhair && !p.hairless) { R(ctx, -13, -12, 2, 6, pal.light); R(ctx, 1, -17, 6, 4, body); R(ctx, 6, -12, 3, 5, pal.chest); R(ctx, -7, -10, 5, 3, pal.light); }
  if (pal.calico) {
    if (pal.carey) { R(ctx, -12, -14, 6, 5, pal.patchA); R(ctx, -7, -10, 4, 3, pal.patchA); R(ctx, 0, -15, 4, 3, pal.patchA); }
    else { R(ctx, -13, -15, 7, 7, pal.patchA); R(ctx, -9, -16, 4, 2, pal.patchA); R(ctx, -5, -12, 5, 4, pal.patchB); R(ctx, 0, -15, 3, 3, pal.patchB); }
  }
  if (p.tabby && !p.point && !p.hairless && !pal.calico) {
    for (const sx of [-10, -6, -2, 2]) R(ctx, sx, -15, 1, 5, pal.stripe);
    R(ctx, -12, -11, 20, 1, pal.stripe);
  }
  if (p.pattern === 'moteado' && !pal.calico) { for (const [sx, sy] of [[-9, -13], [-4, -11], [1, -13], [-7, -8], [3, -8], [-1, -15]]) R(ctx, sx, sy, 2, 2, pal.stripe); }
  if (p.hairless) { R(ctx, -9, -13, 8, 1, '#cf9887'); R(ctx, -11, -9, 3, 1, '#cf9887'); R(ctx, -4, -7, 8, 1, '#cf9887'); }
  if (p.pattern === 'colorpoint') { R(ctx, -10, -15, 2, 4, pal.tail); R(ctx, -6, -12, 3, 3, pal.tail); }
  if (pal.white) {
    R(ctx, 4, -15, 5, 7, WHITE_PAW); R(ctx, -8, -8, 10, 2, WHITE_PAW);
    if (pal.white >= 0.45) { R(ctx, -13, -10, 4, 4, WHITE_PAW); R(ctx, -2, -15, 3, 2, WHITE_PAW); }
  }
  // Patas cercanas
  const pawC = p.hairless ? pal.paw : (pal.white || p.point ? WHITE_PAW : pal.paw);
  R(ctx, -7 + legA, -8, 3, 8, body); R(ctx, 3 + legA, -8, 3, 8, body);
  R(ctx, -8 + legA, -2, 5, 2, pawC); R(ctx, 3 + legA, -2, 5, 2, pawC);
  if (p.tabby && !p.point && !pal.calico) { R(ctx, -7 + legA, -5, 3, 1, pal.stripe); R(ctx, 3 + legA, -5, 3, 1, pal.stripe); }
  R(ctx, 3, -16, 5, 3, p.longhair ? pal.light : pal.chest);
  // Cabeza
  paintHead(ctx, pal, p, 0, 0, { eyes: o.eyes || 'open' });
  ctx.restore();
}

function paintSitting(ctx, cat, pal, p, t, o) {
  const seed = (hashString(cat.id || 'cat') % 1000) / 1000;
  const sw = Math.sin(t * 2.1 + seed * 6.28);
  const body = pal.body;
  const oy = o.headDy || 0;
  // Cola enroscada
  if (p.bob) { R(ctx, -12, -4, 4, 3, pal.tail); R(ctx, -15, -4, 3, 2, pal.tailTip); }
  else {
    const thick = !!(p.tailFluffy || p.longhair || p.hairless);
    const pts = [[-10, -6], [-13, -4], [-15, -2], [-12, -1 + sw * 0.3], [-8, -1], [-4, -1], [0, -1], [3, -1 + sw * 0.4]];
    if (p.hairless) pts.length = 5;
    paintTail(ctx, pal, p, pts, thick);
  }
  // Grupa y cuerpo sentado
  R(ctx, -9, -11, 12, 2, body); R(ctx, -11, -10, 15, 8, body); R(ctx, -10, -3, 13, 2, body);
  R(ctx, -7, -7, 7, 5, pal.light);
  R(ctx, 0, -14, 6, 11, body); R(ctx, 1, -13, 5, 8, pal.chest);
  // Manchas / rayas en la grupa
  if (pal.calico) {
    if (pal.carey) { R(ctx, -11, -9, 5, 5, pal.patchA); R(ctx, -4, -6, 4, 3, pal.patchA); }
    else { R(ctx, -11, -10, 6, 6, pal.patchA); R(ctx, -3, -8, 4, 5, pal.patchB); }
  } else if (p.tabby && !p.point && !p.hairless) {
    R(ctx, -9, -9, 1, 5, pal.stripe); R(ctx, -6, -9, 1, 5, pal.stripe); R(ctx, -3, -8, 1, 4, pal.stripe); R(ctx, -5, -14, 1, 4, pal.stripe); R(ctx, -1, -14, 1, 4, pal.stripe);
  } else if (p.pattern === 'moteado') { R(ctx, -8, -7, 2, 2, pal.stripe); R(ctx, -4, -5, 2, 2, pal.stripe); R(ctx, -1, -15, 2, 2, pal.stripe); }
  if (p.hairless) { R(ctx, -8, -7, 6, 1, '#cf9887'); R(ctx, -10, -4, 3, 1, '#cf9887'); }
  if (pal.white) { R(ctx, 1, -11, 5, 6, WHITE_PAW); R(ctx, -7, -3, 7, 2, WHITE_PAW); }
  if (p.longhair && !p.hairless) { R(ctx, -12, -9, 2, 6, pal.light); R(ctx, -3, -14, 9, 3, pal.light); R(ctx, 6, -10, 3, 6, pal.chest); }
  // Patas delanteras
  const pawC = p.hairless ? pal.paw : (pal.white || p.point ? WHITE_PAW : pal.paw);
  R(ctx, 0, -8, 3, 8, body); R(ctx, 4, -8, 3, 8, body);
  R(ctx, 0, -2, 4, 2, pawC); R(ctx, 4, -2, 4, 2, pawC);
  // Cabeza
  ctx.save(); ctx.translate(1, -1 + oy);
  paintHead(ctx, pal, p, 0, 0, { eyes: o.eyes || 'open' });
  ctx.restore();
}

function paintSleeping(ctx, cat, pal, p, t, o) {
  const seed = (hashString(cat.id || 'cat') % 1000) / 1000;
  const br = Math.sin(t * 1.5 + seed * 6.28);
  const body = pal.body;
  ctx.save(); ctx.translate(0, Math.round(br * 0.5));
  // Cola enrollada
  if (!p.bob) {
    const thick = !!(p.tailFluffy || p.longhair);
    const pts = [[-15, -5], [-16, -3], [-13, -2], [-9, -1], [-5, -1], [-1, -1], [3, -1]];
    paintTail(ctx, pal, p, pts, thick);
  }
  // Cuerpo enroscado
  R(ctx, -12, -16, 15, 2, body); R(ctx, -15, -14, 23, 5, body); R(ctx, -16, -9, 29, 6, body); R(ctx, -13, -3, 25, 2, body);
  if (p.longhair && !p.hairless) { R(ctx, -15, -18, 3, 3, pal.light); R(ctx, -9, -18, 4, 3, pal.light); R(ctx, -2, -18, 3, 2, pal.light); R(ctx, -17, -11, 2, 5, pal.light); }
  if (pal.calico) {
    if (pal.carey) { R(ctx, -14, -14, 7, 5, pal.patchA); R(ctx, -7, -9, 5, 4, pal.patchA); }
    else { R(ctx, -15, -14, 8, 7, pal.patchA); R(ctx, -7, -11, 6, 6, pal.patchB); }
  } else if (p.tabby && !p.point && !p.hairless) {
    for (const sx of [-12, -8, -4, 0]) R(ctx, sx, -15, 2, 4, pal.stripe);
    R(ctx, -14, -8, 23, 1, pal.stripe);
  } else if (p.pattern === 'moteado') { for (const [sx, sy] of [[-12, -12], [-6, -10], [0, -12], [-9, -5], [-2, -6]]) R(ctx, sx, sy, 2, 2, pal.stripe); }
  if (p.hairless) { R(ctx, -12, -12, 9, 1, '#cf9887'); R(ctx, -13, -7, 5, 1, '#cf9887'); }
  if (pal.white) { R(ctx, -12, -4, 22, 2, WHITE_PAW); R(ctx, 6, -9, 7, 4, WHITE_PAW); }
  if (p.longhair) R(ctx, 2, -14, 8, 2, pal.light);
  // Cabeza apoyada
  R(ctx, 6, -15, 8, 2, body); R(ctx, 4, -13, 11, 8, body); R(ctx, 5, -5, 9, 1, pal.chest || body);
  // Orejas semi-erguidas
  if (p.folded) { R(ctx, 4, -14, 4, 2, body); R(ctx, 11, -15, 4, 3, body); R(ctx, 12, -14, 2, 1, pal.dark); }
  else { earBack(ctx, 3, -17, 3, 4, body); R(ctx, 4, -16, 1, 2, pal.earIn || '#f2a9b8'); earBack(ctx, 11, -19, 3, 5, body); R(ctx, 12, -18, 1, 3, pal.earIn || '#f2a9b8'); }
  if (p.hairless) { R(ctx, 3, -19, 3, 6, body); R(ctx, 11, -21, 4, 7, body); R(ctx, 4, -17, 1, 3, pal.earIn); R(ctx, 12, -19, 2, 4, pal.earIn); }
  if (pal.calico) R(ctx, 11, -15, 4, 4, pal.carey ? pal.patchA : pal.patchB);
  // Ojos cerrados y hocico
  R(ctx, 6, -10, 3, 1, '#3a2a34'); R(ctx, 11, -10, 3, 1, '#3a2a34');
  R(ctx, 11, -8, 4, 1, pal.muzzle || pal.light); R(ctx, 13, -8, 2, 1, NOSE); R(ctx, 12, -7, 1, 1, '#6b4b52');
  R(ctx, 6, -12, 1, 2, body); R(ctx, 12, -12, 1, 2, body);
  ctx.restore();
}

function catBlink(cat, t) {
  const seed = (hashString(cat.id || 'cat') % 100) / 100;
  return ((t + seed * 4) % 4.6) < 0.15;
}

// Dibuja un gato en coordenadas locales (origen = pies, mirando a la derecha si facing=1).
export function paintCatLocal(ctx, cat, state, t, opts = {}) {
  const p = cat.phenotype;
  const pal = paletteFor(cat);
  const face = opts.facing !== undefined ? opts.facing : (cat.facing === -1 ? -1 : 1);
  const now = state?.totalMinutes ?? 0;
  const happy = !!(cat.react && now < cat.react.until && ['💕', '🍪', '😋', '🧶', '✨'].includes(cat.react.icon)) && !opts.neutral;
  let pose = opts.pose;
  if (!pose) {
    if (cat.phase === 'travel') pose = 'walk';
    else if (cat.phase === 'perform') {
      if (cat.activity === 'sleep') pose = 'sleep';
      else if (cat.activity === 'play' || cat.activity === 'social' || cat.activity === 'conflict' || cat.activity === 'mate') pose = 'play';
      else pose = 'sit';
    } else pose = 'stand';
  }
  const eyes = opts.eyes || (happy ? 'happy' : 'open');
  ctx.save();
  ctx.scale(face, 1);
  if (pose === 'sleep') paintSleeping(ctx, cat, pal, p, t, {});
  else if (pose === 'walk') paintStanding(ctx, cat, pal, p, t, { walk: true, eyes: eyes === 'happy' ? 'happy' : (catBlink(cat, t) ? 'closed' : eyes) });
  else if (pose === 'play') paintStanding(ctx, cat, pal, p, t, { walk: true, eyes: 'happy' });
  else if (pose === 'sit') paintSitting(ctx, cat, pal, p, t, { eyes: eyes === 'happy' ? 'happy' : (catBlink(cat, t) ? 'closed' : eyes), headDy: cat.activity === 'eat' || cat.activity === 'drink' ? 2 : 0 });
  else paintStanding(ctx, cat, pal, p, t, { walk: false, eyes: eyes === 'happy' ? 'happy' : (catBlink(cat, t) ? 'closed' : eyes) });
  ctx.restore();
}

export function catVisualScale(cat, state) {
  const stage = getStage(cat, state);
  return stage.scale * (0.98 + 0.05 * ((cat.weightFactor ?? 1) - 1) * 2);
}

// Dibuja un gato en el mundo (coordenadas lógicas).
export function drawCat(ctx, cat, state, t, opts = {}) {
  if (opts.isGhost) {
    // Silueta para el visitante que busca pareja en la puerta
    const s = 1.05;
    ctx.save(); ctx.translate(cat.x, cat.y); ctx.scale(s, s); ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(15,10,30,.35)'; ctx.beginPath(); ctx.ellipse(0, 1, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
    paintCatLocal(ctx, cat, state, t, { pose: 'sit', facing: cat.x > 240 ? -1 : 1 });
    ctx.restore();
    return;
  }
  const s = catVisualScale(cat, state);
  ctx.save();
  ctx.fillStyle = 'rgba(18,10,32,.28)';
  ctx.beginPath(); ctx.ellipse(cat.x + 1, cat.y + 1.5, 9.5 * s, 3.2 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(cat.x, cat.y); ctx.scale(s, s);
  paintCatLocal(ctx, cat, state, t, opts);
  ctx.restore();
}

// Retrato para fichas y tarjetas (canvas propio).
export function drawCatPortrait(canvas, cat, state, t = 0, opts = {}) {
  const size = opts.size || 76;
  canvas.width = size * 2; canvas.height = size * 2;
  canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, size, size);
  if (!cat?.phenotype) return;
  const stage = getStage(cat, state);
  const k = Math.min(2.4, (size * 0.66) / (27 * stage.scale));
  // pedestal
  ctx.fillStyle = opts.bg || 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.ellipse(size / 2, size * 0.82, size * 0.34, size * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(10,6,24,.35)'; ctx.beginPath(); ctx.ellipse(size / 2, size * 0.82, size * 0.25, size * 0.065, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(size / 2 + 2 * k, size * 0.83); ctx.scale(k, k);
  paintCatLocal(ctx, cat, state, t, { pose: opts.pose || 'sit', facing: 1, neutral: opts.neutral });
  ctx.restore();
}

// ---------- Instalaciones ----------
export const FACILITY_BOUNDS = {
  cama: { w: 48, h: 26 }, sofa: { w: 56, h: 26 }, rascador: { w: 32, h: 48 }, 'arbol-gatos': { w: 56, h: 64 },
  estanteria: { w: 44, h: 58 }, juguete: { w: 42, h: 26 }, comedero: { w: 38, h: 16 }, bebedero: { w: 38, h: 16 },
  arenero: { w: 46, h: 20 }, transportadora: { w: 46, h: 36 }, casita: { w: 52, h: 46 }, plataforma: { w: 50, h: 36 },
  tunel: { w: 50, h: 24 }, manta: { w: 40, h: 14 }, refugio: { w: 62, h: 48 }, 'estacion-veterinaria': { w: 54, h: 48 },
};

function drawBar(ctx, x, y, w, ratio, color, bg = 'rgba(20,12,34,.72)') {
  R(ctx, x - 1, y - 1, w + 2, 6, bg);
  R(ctx, x, y, w, 4, 'rgba(255,255,255,.14)');
  const fw = Math.round(w * Math.max(0, Math.min(1, ratio)));
  if (fw > 0) { R(ctx, x, y, fw, 4, color); R(ctx, x, y, fw, 1, 'rgba(255,255,255,.35)'); }
}

function paintFacilityBody(ctx, f, t) {
  const lvl = f.level || 1;
  switch (f.type) {
    case 'cama': {
      R(ctx, -23, -24, 5, 18, '#8a5a3c'); R(ctx, -23, -24, 2, 18, '#a87450'); R(ctx, -20, -24, 2, 18, '#6d452c');
      R(ctx, -22, -8, 44, 5, '#7a4a2e'); R(ctx, -20, -6, 40, 2, '#a0633e');
      R(ctx, -19, -17, 38, 10, '#fff0da'); R(ctx, -19, -9, 38, 2, '#e8cfb0');
      R(ctx, -17, -15, 11, 6, '#ffffff'); R(ctx, -17, -11, 11, 1, '#e2d4c4');
      R(ctx, -4, -18, 22, 10, '#e8735f'); R(ctx, -4, -9, 22, 2, '#c9564b'); R(ctx, 0, -18, 3, 9, '#f59a86'); R(ctx, 6, -18, 3, 9, '#f59a86');
      R(ctx, -21, -3, 4, 3, '#5a3622'); R(ctx, 17, -3, 4, 3, '#5a3622');
      if (lvl >= 2) { R(ctx, -15, -21, 28, 4, '#ffd166'); R(ctx, -15, -21, 28, 1, '#fff0b8'); R(ctx, 10, -22, 4, 3, '#e8a0a8'); }
      if (lvl >= 3) { R(ctx, -12, -27, 3, 3, '#ffe9a0'); R(ctx, 13, -29, 3, 3, '#ffe9a0'); R(ctx, -19, -29, 2, 2, '#fff3c9'); }
      break;
    }
    case 'sofa': {
      R(ctx, -26, -22, 52, 9, '#e6996f'); R(ctx, -25, -23, 50, 2, '#f7b48e'); R(ctx, -25, -14, 50, 2, '#c97348');
      R(ctx, -27, -17, 8, 14, '#d9855c'); R(ctx, 19, -17, 8, 14, '#d9855c'); R(ctx, -27, -17, 2, 14, '#f0a67e'); R(ctx, 19, -17, 2, 14, '#f0a67e');
      R(ctx, -19, -12, 38, 9, '#efaa80'); R(ctx, -19, -7, 38, 1, '#d58c5e'); R(ctx, -1, -12, 2, 8, '#d58c5e');
      R(ctx, -19, -5, 38, 3, '#c97348');
      R(ctx, -14, -21, 11, 8, '#7fe0c3'); R(ctx, -13, -20, 9, 5, '#a8f0da'); R(ctx, -14, -21, 11, 1, '#c4f7e8');
      R(ctx, 12, -21, 9, 8, '#ffd166'); R(ctx, 13, -20, 7, 5, '#ffe6a3');
      R(ctx, -24, -3, 5, 3, '#5a3622'); R(ctx, 19, -3, 5, 3, '#5a3622');
      if (lvl >= 2) { R(ctx, -8, -21, 12, 3, '#c9564b'); R(ctx, -5, -21, 2, 8, '#fee2d0'); R(ctx, 0, -21, 2, 8, '#fee2d0'); }
      break;
    }
    case 'rascador': {
      R(ctx, -13, -5, 26, 5, '#6d5a82'); R(ctx, -12, -7, 24, 2, '#9382ab'); R(ctx, -13, -1, 26, 1, '#4e3f61');
      R(ctx, -3, -46, 6, 40, '#d8b079'); R(ctx, -3, -46, 2, 40, '#efcf9e'); R(ctx, 1, -46, 2, 40, '#b58a55');
      for (let y = -42; y < -8; y += 7) R(ctx, -2, y, 5, 1, '#c39a63');
      R(ctx, -10, -40, 11, 6, '#a98a6a'); R(ctx, 1, -40, 11, 6, '#c9a47a'); R(ctx, -10, -41, 21, 1, '#efcf9e');
      R(ctx, -13, -33, 10, 4, '#8f7aa6'); R(ctx, -12, -27, 3, 3, '#7fd8ee');
      R(ctx, 8, -46, 2, 8, '#e8dcc8'); R(ctx, 6, -39, 5, 5, '#ff8e8e'); R(ctx, 8, -38, 2, 2, '#ffd166');
      if (lvl >= 2) { R(ctx, -9, -44, 8, 3, '#8fd67a'); R(ctx, -8, -45, 6, 1, '#b4ed9f'); R(ctx, 5, -30, 5, 4, '#ffd166'); }
      if (lvl >= 3) { R(ctx, 3, -50, 6, 4, '#ffd166'); R(ctx, 4, -51, 4, 1, '#fff0b8'); R(ctx, 5, -50, 2, 2, '#e87a7a'); }
      break;
    }
    case 'arbol-gatos': {
      R(ctx, -24, -5, 48, 5, '#5f4d7a'); R(ctx, -22, -8, 44, 3, '#8f7aa6'); R(ctx, -24, -1, 48, 1, '#44355c');
      R(ctx, -4, -62, 8, 56, '#d8b079'); R(ctx, -4, -62, 2, 56, '#efcf9e'); R(ctx, 2, -62, 2, 56, '#b58a55');
      for (let y = -54; y < -6; y += 9) R(ctx, -2, y, 6, 1, '#c39a63');
      // casita
      R(ctx, -16, -58, 32, 17, '#b8553f'); R(ctx, -16, -58, 32, 2, '#d8705a'); R(ctx, -14, -62, 28, 5, '#8f3e2e'); R(ctx, -10, -65, 20, 4, '#a84a36');
      R(ctx, -7, -50, 11, 9, '#3d2b2f'); R(ctx, -6, -49, 9, 2, '#5a4338'); R(ctx, -3, -47, 3, 3, '#ffd166');
      R(ctx, 7, -53, 7, 7, '#ffd166'); R(ctx, 7, -53, 7, 1, '#b9862f'); R(ctx, 10, -53, 1, 7, '#b9862f'); R(ctx, 7, -50, 7, 1, '#b9862f');
      // plataformas
      R(ctx, -20, -44, 40, 5, '#c9a47a'); R(ctx, -20, -45, 40, 1, '#efcf9e'); R(ctx, -20, -40, 40, 1, '#9c7a56');
      R(ctx, -21, -26, 21, 5, '#c9a47a'); R(ctx, -21, -27, 21, 1, '#efcf9e'); R(ctx, -21, -22, 21, 1, '#9c7a56');
      R(ctx, 2, -34, 19, 5, '#c9a47a'); R(ctx, 2, -35, 19, 1, '#efcf9e'); R(ctx, 2, -30, 19, 1, '#9c7a56');
      // juguetes
      R(ctx, 14, -40, 2, 7, '#e8dcc8'); R(ctx, 13, -34, 5, 5, '#7fd8ee'); R(ctx, 14, -33, 2, 2, '#d0f2ff');
      R(ctx, -17, -34, 2, 8, '#e8dcc8'); R(ctx, -19, -27, 6, 4, '#ff9ec4');
      R(ctx, 18, -22, 2, 14, '#5a4030'); R(ctx, 16, -23, 6, 3, '#ffd166');
      if (lvl >= 2) { R(ctx, -20, -19, 12, 3, '#7cb58f'); R(ctx, -14, -28, 2, 9, '#e8dcc8'); R(ctx, -15, -19, 4, 3, '#ff7a7a'); }
      if (lvl >= 3) { R(ctx, 10, -60, 3, 15, '#5a4030'); R(ctx, 13, -60, 10, 6, '#ffd166'); R(ctx, 16, -58, 3, 2, '#fff0b8'); }
      break;
    }
    case 'estanteria': {
      R(ctx, -18, -6, 36, 6, '#8d6748'); R(ctx, -18, -7, 36, 1, '#b08a66');
      R(ctx, -18, -24, 36, 5, '#9a7250'); R(ctx, -18, -25, 36, 1, '#c19a72'); R(ctx, -18, -44, 36, 5, '#9a7250'); R(ctx, -18, -45, 36, 1, '#c19a72');
      R(ctx, -18, -42, 3, 36, '#c9a47a'); R(ctx, 15, -42, 3, 36, '#c9a47a'); R(ctx, -18, -42, 1, 36, '#efcf9e'); R(ctx, 15, -42, 1, 36, '#efcf9e');
      for (const ry of [-35, -17]) { R(ctx, -14, ry, 5, 1, '#efcf9e'); R(ctx, 9, ry, 5, 1, '#efcf9e'); }
      // planta
      R(ctx, -14, -36, 9, 9, '#b8553f'); R(ctx, -14, -36, 9, 2, '#d8705a'); R(ctx, -12, -43, 6, 7, '#5aa858'); R(ctx, -15, -41, 4, 4, '#7fc97a'); R(ctx, -7, -45, 4, 5, '#6dbb6a'); R(ctx, -11, -47, 3, 4, '#8fd67a');
      // libros
      R(ctx, 2, -36, 4, 11, '#ef7c7a'); R(ctx, 6, -34, 4, 9, '#7cc8ee'); R(ctx, 10, -37, 4, 12, '#ffd166'); R(ctx, 2, -36, 1, 11, 'rgba(255,255,255,.3)');
      // gato de porcelana
      R(ctx, -11, -59, 10, 9, '#b9c2d2'); R(ctx, -12, -61, 3, 4, '#b9c2d2'); R(ctx, -3, -61, 3, 4, '#b9c2d2'); R(ctx, -8, -56, 1, 1, '#4a5568'); R(ctx, -5, -56, 1, 1, '#4a5568'); R(ctx, -11, -50, 10, 1, '#8d99ad');
      // caja y mariposa
      R(ctx, 4, -52, 11, 7, '#e8735f'); R(ctx, 4, -53, 2, 2, '#e8735f'); R(ctx, 13, -53, 2, 2, '#e8735f'); R(ctx, 8, -50, 3, 2, '#ffd166');
      if (lvl >= 2) { R(ctx, -17, -18, 9, 7, '#7fe0c3'); R(ctx, -15, -16, 5, 3, '#c4f7e8'); R(ctx, 6, -22, 10, 4, '#c7a0ea'); R(ctx, 8, -22, 6, 1, '#e8d4ff'); }
      if (lvl >= 3) { R(ctx, 1, -66, 8, 3, '#ffd166'); R(ctx, 3, -67, 4, 1, '#fff0b8'); R(ctx, 4, -64, 2, 2, '#ffd166'); }
      break;
    }
    case 'juguete': {
      R(ctx, -19, -16, 31, 14, '#62b6cb'); R(ctx, -19, -17, 31, 3, '#8fd8e8'); R(ctx, -17, -13, 27, 9, '#4b9cb3'); R(ctx, -19, -3, 31, 2, '#3a8299');
      R(ctx, -12, -11, 16, 6, '#a8e0ec'); R(ctx, -8, -11, 3, 3, '#4b9cb3'); R(ctx, -2, -11, 3, 3, '#4b9cb3'); R(ctx, -7, -8, 6, 2, '#4b9cb3');
      R(ctx, 10, -7, 9, 7, '#8fd67a'); R(ctx, 12, -9, 5, 2, '#b4ed9f'); R(ctx, 13, -5, 3, 2, '#5aa858');
      R(ctx, -23, -9, 9, 7, '#ff8e8e'); R(ctx, -21, -12, 5, 3, '#ffb3b3'); R(ctx, -21, -7, 5, 2, '#e86a6a');
      R(ctx, -5, -25, 8, 8, '#ffd166'); R(ctx, -3, -27, 4, 2, '#ffe6a3'); R(ctx, -3, -22, 4, 3, '#f0a93a'); R(ctx, 1, -28, 2, 4, '#ffd166');
      R(ctx, 5, -22, 12, 6, '#e8dcc8'); R(ctx, 5, -20, 12, 1, '#b9aa94'); R(ctx, 14, -25, 3, 4, '#e8dcc8'); R(ctx, 9, -21, 2, 2, '#5a4a44'); R(ctx, 17, -19, 4, 1, '#b9aa94');
      R(ctx, -12, -6, 2, 2, '#ffd166'); R(ctx, 2, -7, 2, 2, '#ff8e8e'); R(ctx, 6, -4, 2, 2, '#7fe0c3');
      if (lvl >= 2) { R(ctx, 16, -14, 6, 6, '#c7a0ea'); R(ctx, 18, -15, 3, 2, '#e8d4ff'); }
      if (lvl >= 3) { R(ctx, -15, -27, 9, 5, '#62b6cb'); R(ctx, -13, -26, 5, 3, '#a8e0ec'); R(ctx, 4, -32, 7, 6, '#ff8e8e'); R(ctx, 6, -34, 3, 3, '#ffb3b3'); }
      break;
    }
    case 'comedero':
    case 'bebedero': {
      const food = f.type === 'comedero';
      const caps = f.capacity || 4, fill = f.fill ?? 0;
      R(ctx, -18, -6, 36, 2, food ? '#c98d4a' : '#5b8fb8'); R(ctx, -16, -4, 32, 1, 'rgba(0,0,0,.18)');
      R(ctx, -14, -11, 28, 8, food ? '#8fa4b8' : '#5b8fb8'); R(ctx, -16, -8, 4, 4, food ? '#6e8196' : '#3f6d94'); R(ctx, 12, -8, 4, 4, food ? '#6e8196' : '#3f6d94');
      R(ctx, -15, -12, 30, 2, food ? '#d9e5ee' : '#a8d6f2'); R(ctx, -12, -13, 24, 1, food ? '#f0a24a' : '#7fd0ee');
      R(ctx, -12, -10, 24, 3, food ? '#e2a84b' : '#3f78a8');
      if (fill > 0) {
        if (food) {
          const lvl = Math.ceil(fill / caps * 3);
          R(ctx, -10, -12, 20, 2, '#7a4a2c');
          if (lvl >= 2) R(ctx, -8, -13, 16, 1, '#a8683e');
          if (lvl >= 3) { R(ctx, -5, -14, 10, 1, '#c98850'); R(ctx, -7, -14, 2, 1, '#8a552f'); R(ctx, 6, -13, 2, 1, '#8a552f'); }
          R(ctx, -9, -12, 2, 1, '#8a552f'); R(ctx, -3, -12, 2, 1, '#5e3720'); R(ctx, 3, -12, 2, 1, '#8a552f');
        } else {
          const wy = Math.round(1 + Math.sin(t * 3) * 0.6);
          R(ctx, -10, -11 + wy * 0.5, 20, 2, '#49b3ee'); R(ctx, -8, -11 + wy * 0.5, 8, 1, '#c9f0ff'); R(ctx, 2, -10 + wy * 0.5, 5, 1, '#8fd8f8');
          if (fill < caps) { R(ctx, 8, -12, 4, 2, '#3f78a8'); }
        }
      }
      break;
    }
    case 'arenero': {
      const caps = f.capacity || 4, dirt = f.dirt || 0;
      R(ctx, -21, -5, 42, 5, '#6d9bc0'); R(ctx, -23, -14, 46, 10, '#8fb6d9'); R(ctx, -23, -15, 46, 2, '#c2ddf0');
      R(ctx, -24, -14, 5, 10, '#6d9bc0'); R(ctx, 19, -14, 5, 10, '#6d9bc0'); R(ctx, -24, -15, 5, 2, '#9cc0e0'); R(ctx, 19, -15, 5, 2, '#9cc0e0');
      R(ctx, -19, -13, 38, 5, '#ecd9b0'); R(ctx, -17, -14, 34, 1, '#fbf0d2');
      for (let i = 0; i < 14; i++) R(ctx, -17 + Math.floor(rnd(i, 2) * 34), -12 + Math.floor(rnd(i, 3) * 3), 2, 1, '#d6bf94');
      const lumps = dirt > 0 ? Math.ceil(dirt / caps * 5) : 0;
      for (let i = 0; i < lumps; i++) { const lx = -14 + (i * 7) % 28, ly = -13 + (i * 3) % 3; R(ctx, lx, ly, 4, 3, '#7a5a3c'); R(ctx, lx + 1, ly - 1, 2, 1, '#5e4430'); }
      // Palita
      R(ctx, 20, -26, 2, 12, '#e8dcc8'); R(ctx, 16, -28, 8, 4, '#c9a47a'); R(ctx, 17, -27, 6, 2, '#8fb6d9');
      if (lvl >= 2 || f.arenaBonus) { R(ctx, -20, -17, 18, 2, '#fff0da'); for (let x = -18; x < -4; x += 4) R(ctx, x, -17, 1, 2, '#e2c9a0'); }
      break;
    }
    case 'transportadora': {
      R(ctx, -20, -26, 40, 26, '#8d7eb5'); R(ctx, -20, -28, 40, 4, '#b1a3d6'); R(ctx, -16, -30, 32, 3, '#7a6aa2'); R(ctx, -20, -26, 3, 26, '#a99bd0'); R(ctx, 17, -26, 3, 26, '#6d5f96');
      R(ctx, -10, -36, 20, 4, '#7a6aa2'); R(ctx, -10, -34, 3, 5, '#7a6aa2'); R(ctx, 7, -34, 3, 5, '#7a6aa2'); R(ctx, -12, -37, 24, 2, '#a99bd0');
      R(ctx, -20, -23, 6, 9, '#3d3558'); R(ctx, 14, -23, 6, 9, '#3d3558');
      R(ctx, -12, -23, 24, 19, '#3d3558'); R(ctx, -12, -23, 24, 2, '#2c2742');
      for (const gy of [-16, -10]) R(ctx, -12, gy, 24, 1, '#8d7eb5');
      for (const gx of [-4, 3]) R(ctx, gx, -23, 2, 19, '#8d7eb5');
      R(ctx, -10, -7, 20, 4, '#e8a0a8'); R(ctx, -10, -7, 20, 1, '#f7c4ca'); R(ctx, -8, -14, 3, 2, '#ffd166');
      R(ctx, -19, -3, 6, 3, '#5a4a80'); R(ctx, 13, -3, 6, 3, '#5a4a80');
      if (lvl >= 2) { R(ctx, -22, -19, 4, 10, '#7fe0c3'); R(ctx, 18, -19, 4, 10, '#7fe0c3'); }
      if (lvl >= 3) { R(ctx, -6, -42, 12, 4, '#ffd166'); R(ctx, -3, -44, 6, 2, '#fff0b8'); }
      break;
    }
    case 'casita': {
      R(ctx, -20, -26, 40, 25, '#c98d58'); R(ctx, -20, -26, 40, 3, '#e0aa72');
      for (const px of [-12, -3, 6, 14]) R(ctx, px, -23, 1, 21, '#a86e40');
      R(ctx, -26, -27, 52, 7, '#8f4f38'); R(ctx, -26, -27, 52, 2, '#b8684a'); R(ctx, -22, -31, 44, 5, '#a65c40'); R(ctx, -16, -36, 32, 6, '#8f4f38'); R(ctx, -16, -36, 32, 2, '#b8684a'); R(ctx, -19, -39, 38, 3, '#a65c40'); R(ctx, -19, -39, 38, 1, '#c9775a');
      R(ctx, -8, -21, 16, 20, '#3d2b2f'); R(ctx, -8, -21, 16, 3, '#5a3e3a'); R(ctx, -5, -24, 10, 3, '#3d2b2f');
      R(ctx, -3, -17, 6, 3, '#ffd166'); R(ctx, -1, -17, 2, 3, '#b9862f');
      R(ctx, 10, -19, 8, 8, '#8fd3ff'); R(ctx, 13, -19, 1, 8, '#ffffff'); R(ctx, 10, -16, 8, 1, '#ffffff'); R(ctx, 9, -20, 10, 2, '#7a4a2e');
      R(ctx, -24, -3, 7, 3, '#7a4a2e'); R(ctx, 17, -3, 7, 3, '#7a4a2e');
      R(ctx, 18, -44, 2, 14, '#5a3a2a'); R(ctx, 20, -44, 10, 6, '#ffd166'); R(ctx, 23, -42, 3, 2, '#fff0b8');
      if (lvl >= 2) { R(ctx, -26, -36, 5, 12, '#7fb58f'); R(ctx, -27, -37, 7, 2, '#a4d8b4'); R(ctx, 21, -35, 5, 11, '#7fb58f'); }
      if (lvl >= 3) { R(ctx, -4, -46, 8, 4, '#e8735f'); R(ctx, -4, -46, 8, 1, '#f79a8a'); R(ctx, -1, -48, 2, 2, '#e8735f'); R(ctx, -14, -22, 3, 2, '#ffd166'); R(ctx, 8, -11, 3, 3, '#ff9ec4'); }
      break;
    }
    case 'plataforma': {
      R(ctx, -21, -4, 9, 4, '#6b4630'); R(ctx, 12, -4, 9, 4, '#6b4630'); R(ctx, -19, -13, 4, 9, '#8a5a3c'); R(ctx, 15, -13, 4, 9, '#8a5a3c');
      R(ctx, -24, -16, 48, 4, '#7cb58f'); R(ctx, -24, -18, 48, 2, '#a8e0b8'); R(ctx, -24, -12, 48, 2, '#5c9470');
      R(ctx, -15, -27, 6, 9, '#8a5a3c'); R(ctx, 9, -27, 6, 9, '#8a5a3c'); R(ctx, -15, -27, 2, 9, '#b07e56'); R(ctx, 9, -27, 2, 9, '#b07e56');
      R(ctx, -22, -33, 44, 6, '#7cb58f'); R(ctx, -22, -35, 44, 2, '#b4ecc4'); R(ctx, -22, -27, 44, 2, '#5c9470');
      R(ctx, -5, -31, 8, 3, '#e8f5ec'); R(ctx, -7, -33, 3, 2, '#e8f5ec'); R(ctx, 3, -33, 3, 2, '#e8f5ec'); R(ctx, -4, -34, 6, 1, '#e8f5ec');
      R(ctx, -24, -22, 3, 3, '#ffd166'); R(ctx, 21, -22, 3, 3, '#ff9ec4');
      if (lvl >= 2) { R(ctx, -27, -33, 4, 20, '#9a7250'); for (let y = -29; y < -14; y += 5) R(ctx, -27, y, 4, 1, '#c9a47a'); R(ctx, 23, -33, 4, 20, '#9a7250'); for (let y = -29; y < -14; y += 5) R(ctx, 23, y, 4, 1, '#c9a47a'); }
      if (lvl >= 3) { R(ctx, -10, -43, 3, 10, '#8a5a3c'); R(ctx, 7, -43, 3, 10, '#8a5a3c'); R(ctx, -15, -47, 30, 5, '#d9855c'); R(ctx, -15, -49, 30, 2, '#f2a87e'); R(ctx, -15, -43, 30, 1, '#b5663f'); R(ctx, -4, -46, 8, 1, '#ffd166'); }
      break;
    }
    case 'tunel': {
      R(ctx, -22, -19, 40, 15, '#e6846e'); R(ctx, -22, -21, 40, 3, '#f9a08a'); R(ctx, -22, -6, 40, 2, '#bf6250');
      for (let x = -16; x <= 12; x += 7) { R(ctx, x, -20, 2, 14, '#bf6250'); R(ctx, x + 2, -20, 1, 14, '#f7b09c'); }
      R(ctx, 9, -18, 8, 12, '#3d2b33'); R(ctx, 11, -20, 6, 3, '#3d2b33'); R(ctx, 14, -21, 4, 2, '#3d2b33'); R(ctx, 12, -14, 2, 2, '#ffd166'); R(ctx, 16, -14, 2, 2, '#ffd166'); R(ctx, 14, -9, 3, 2, '#e8a0a8');
      R(ctx, -25, -5, 7, 4, '#c9a47a'); R(ctx, 16, -5, 7, 4, '#c9a47a'); R(ctx, -25, -5, 7, 1, '#e3c294'); R(ctx, 16, -5, 7, 1, '#e3c294');
      R(ctx, -18, -28, 12, 4, '#ffd166'); R(ctx, -16, -30, 8, 2, '#ffe6a3'); R(ctx, 4, -28, 7, 5, '#8fd67a');
      if (lvl >= 2) { R(ctx, -21, -26, 2, 5, '#5a4030'); R(ctx, -23, -27, 6, 3, '#7fd8ee'); R(ctx, 18, -26, 2, 6, '#5a4030'); R(ctx, 16, -30, 6, 5, '#ff9ec4'); }
      if (lvl >= 3) { R(ctx, 20, -37, 3, 13, '#5a4030'); R(ctx, 23, -37, 10, 6, '#7fe0c3'); R(ctx, 26, -35, 3, 2, '#d0fff3'); }
      break;
    }
    case 'manta': {
      R(ctx, -19, -10, 38, 8, '#d9a5c7'); R(ctx, -19, -12, 33, 3, '#f0c4de'); R(ctx, -19, -3, 38, 2, '#b984a6');
      R(ctx, -11, -10, 4, 7, '#f7e3ef'); R(ctx, 5, -10, 5, 7, '#f7e3ef'); R(ctx, -2, -9, 3, 6, '#e8b8d4');
      for (let x = -20; x <= 19; x += 6) R(ctx, x, -2, 2, 2, '#f0c4de');
      R(ctx, 6, -14, 7, 3, '#ffd166'); R(ctx, 8, -16, 3, 2, '#ffe9a8');
      if (lvl >= 2) { for (let x = -17; x <= 17; x += 7) R(ctx, x, -8, 3, 3, '#f7e3ef'); }
      if (lvl >= 3) { for (let x = -20; x <= 20; x += 8) R(ctx, x, -14, 3, 2, '#fff0b8'); }
      break;
    }
    case 'refugio': {
      R(ctx, -26, -30, 52, 27, '#7d9b76'); R(ctx, -30, -30, 60, 6, '#94b58c'); R(ctx, -24, -35, 48, 5, '#64815e'); R(ctx, -18, -40, 36, 5, '#7d9b76'); R(ctx, -18, -40, 36, 1, '#9fc298'); R(ctx, -12, -44, 24, 4, '#64815e');
      R(ctx, -26, -28, 6, 25, '#64815e'); R(ctx, 20, -28, 6, 25, '#64815e'); R(ctx, -26, -28, 1, 25, '#86a67f'); R(ctx, 20, -28, 1, 25, '#55704f');
      for (let y = -25; y < -6; y += 6) R(ctx, -29, y, 4, 1, '#c9a47a');
      R(ctx, -13, -27, 26, 24, '#334233'); R(ctx, -11, -29, 22, 2, '#334233'); R(ctx, -13, -14, 26, 11, '#2a372a');
      R(ctx, -11, -8, 22, 4, '#e8a0a8'); R(ctx, -11, -8, 22, 1, '#f7c4ca'); R(ctx, -9, -12, 8, 4, '#7fe0c3');
      R(ctx, 4, -44, 2, 15, '#5a3a2a'); R(ctx, 6, -44, 11, 7, '#ffd166'); R(ctx, 10, -42, 3, 2, '#fff0b8');
      R(ctx, 14, -24, 5, 7, '#ffd166'); R(ctx, 13, -26, 7, 2, '#8a6a3a'); R(ctx, 15, -19, 3, 2, '#8a6a3a');
      R(ctx, -29, -3, 9, 3, '#55704f'); R(ctx, 20, -3, 9, 3, '#55704f');
      if (lvl >= 2) { R(ctx, -30, -19, 4, 10, '#ffd166'); R(ctx, 26, -19, 4, 10, '#ffd166'); R(ctx, -28, -34, 6, 3, '#7fe0c3'); R(ctx, 22, -34, 6, 3, '#ff9ec4'); }
      if (lvl >= 3) { R(ctx, -18, -48, 36, 3, '#ffd166'); R(ctx, -18, -48, 36, 1, '#fff0b8'); R(ctx, -22, -49, 3, 4, '#e8735f'); R(ctx, 19, -49, 3, 4, '#e8735f'); }
      break;
    }
    case 'estacion-veterinaria': {
      R(ctx, -22, -35, 44, 32, '#6fc4bb'); R(ctx, -22, -37, 44, 4, '#9fe0d8'); R(ctx, -22, -5, 44, 3, '#4f9e96'); R(ctx, 18, -33, 3, 28, '#4f9e96');
      // Monitor con latido
      R(ctx, -19, -32, 26, 16, '#20343a'); R(ctx, -17, -30, 22, 12, '#164e4a');
      ctx.strokeStyle = '#5cf0c8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-16, -23); ctx.lineTo(-12, -23); ctx.lineTo(-10, -27); ctx.lineTo(-8, -19); ctx.lineTo(-5, -25); ctx.lineTo(-2, -23); ctx.lineTo(4, -23); ctx.stroke();
      R(ctx, -14, -19, 2, 2, 'rgba(92,240,200,.5)'); R(ctx, -8, -19, 2, 2, 'rgba(92,240,200,.5)'); R(ctx, 10, -32, 10, 16, '#d9f5f1');
      for (let y = -29; y < -19; y += 5) { R(ctx, 11, y, 8, 3, '#bfe8e1'); R(ctx, 14, y + 1, 3, 1, '#4f9e96'); }
      R(ctx, -22, -13, 40, 7, '#bfe8e1'); R(ctx, -20, -11, 4, 3, '#ff7a7a'); R(ctx, 10, -11, 5, 3, '#5cf0c8');
      // Cruz
      R(ctx, 10, -43, 8, 3, '#ffffff'); R(ctx, 12, -46, 4, 9, '#ff7a8a'); R(ctx, 11, -43, 6, 3, '#ff7a8a');
      // Suero
      R(ctx, -27, -44, 2, 12, '#8fa4b8'); R(ctx, -31, -48, 10, 6, '#e8f5f2'); R(ctx, -29, -42, 3, 9, '#e8f5f2'); R(ctx, -29, -42, 3, 4, '#7fd8ee'); R(ctx, -28, -33, 1, 12, '#7fd8ee');
      R(ctx, 18, -44, 3, 10, '#8fa4b8'); R(ctx, 14, -46, 12, 4, '#ffd166'); R(ctx, 16, -45, 4, 2, '#fff3c9');
      R(ctx, -22, -2, 6, 2, '#4f9e96'); R(ctx, 16, -2, 6, 2, '#4f9e96');
      if (lvl >= 2) { R(ctx, 8, -50, 14, 3, '#ffffff'); R(ctx, 13, -48, 4, 2, '#7fe0c3'); R(ctx, -14, -50, 4, 2, '#ff7a8a'); }
      if (lvl >= 3) { R(ctx, 22, -52, 3, 10, '#4f9e96'); R(ctx, 19, -54, 9, 3, '#7fe0c3'); R(ctx, -24, -39, 2, 4, '#ffd166'); }
      break;
    }
    default: R(ctx, -16, -12, 32, 12, '#8d7eb5');
  }
}

// Dibuja una instalación (f.x, f.y = base central). Incluye barra de estado, nivel y avisos.
export function drawFacility(ctx, f, state, t, opts = {}) {
  const def = FACILITIES[f.type]; if (!def) return;
  const b = FACILITY_BOUNDS[f.type] || { w: 40, h: 30 };
  ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y));
  paintFacilityBody(ctx, f, t);
  if (!opts.ghost) {
    const lvl = f.level || 1;
    // Nivel: pepitas doradas
    if (lvl > 1) {
      const w = lvl * 5 - 1;
      for (let i = 0; i < lvl; i++) { R(ctx, -Math.floor(w / 2) + i * 5, -b.h - 5, 4, 4, '#5a3a20'); R(ctx, -Math.floor(w / 2) + i * 5, -b.h - 5, 4, 2, '#ffd166'); }
    }
    // Barras de estado para consumibles
    if (f.type === 'comedero' || f.type === 'bebedero' || f.type === 'arenero') {
      const caps = f.capacity || 4;
      const y = -b.h - (lvl > 1 ? 12 : 7);
      if (f.type === 'arenero') {
        const dirt = f.dirt || 0; const ratio = 1 - dirt / caps;
        drawBar(ctx, -16, y, 32, Math.max(0, ratio), dirt >= caps ? '#ff6e6e' : dirt / caps > 0.5 ? '#ffb347' : '#7fe0c3');
        if (dirt >= caps) drawAlert(ctx, 12, -b.h - 2, '!', '#ff6e6e', t);
      } else {
        const fill = f.fill ?? 0; const ratio = fill / caps; const empty = fill <= 0;
        const col = empty ? '#ff6e6e' : f.type === 'comedero' ? '#ffb347' : '#61b8e8';
        drawBar(ctx, -16, y, 32, ratio, col);
        if (empty) drawAlert(ctx, 12, -b.h - 2, '!', '#ff6e6e', t);
        else if (f.type === 'comedero' && fill === 1) drawAlert(ctx, 12, -b.h - 2, '·', '#ffb347', t);
      }
    }
    if (f.type === 'estacion-veterinaria') {
      const pulse = 0.55 + 0.45 * Math.sin(t * 4);
      ctx.fillStyle = `rgba(120,255,220,${0.12 + pulse * 0.1})`; ctx.beginPath(); ctx.ellipse(-6, -24, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (opts.selected) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.lineDashOffset = -t * 12;
      ctx.strokeRect(-b.w / 2 - 4, -b.h - 18, b.w + 8, b.h + 22); ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

function drawAlert(ctx, x, y, ch, color, t) {
  const bob = Math.sin(t * 5) * 1.2;
  R(ctx, x - 6, y - 6 + bob, 12, 12, 'rgba(20,12,34,.7)');
  R(ctx, x - 5, y - 5 + bob, 10, 10, color);
  R(ctx, x - 4, y - 4 + bob, 8, 2, 'rgba(255,255,255,.35)');
  ctx.fillStyle = '#2a1630'; ctx.font = 'bold 9px "Pixelify Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(ch, x, y + 0.5 + bob);
}

// ---------- Interacción con el mundo ----------
export function hitTestCat(state, wx, wy, extra = []) {
  const list = [...state.cats, ...extra];
  const sorted = [...list].sort((a, b) => b.y - a.y);
  for (const cat of sorted) {
    const s = catVisualScale(cat, state);
    const dx = (wx - cat.x) / (10 * s + 5), dy = (wy - (cat.y - 11 * s)) / (15 * s + 4);
    if (dx * dx + dy * dy <= 1) return cat;
  }
  return null;
}

export function hitTestFacility(state, wx, wy) {
  const sorted = [...state.facilities].sort((a, b) => b.y - a.y);
  for (const f of sorted) {
    const b = FACILITY_BOUNDS[f.type] || { w: 40, h: 30 };
    if (wx >= f.x - b.w / 2 - 2 && wx <= f.x + b.w / 2 + 2 && wy >= f.y - b.h - 4 && wy <= f.y + 5) return f;
  }
  return null;
}

// ---------- Fondos animados, clima, ambiente y luz ----------
const bgCache = new Map();
function backgroundFor(scenarioId) {
  let c = bgCache.get(scenarioId);
  if (!c) {
    c = document.createElement('canvas'); c.width = VIEW_W * 2; c.height = VIEW_H * 2;
    const x = c.getContext('2d'); x.scale(2, 2); x.imageSmoothingEnabled = false;
    paintBackground(x, scenarioId);
    bgCache.set(scenarioId, c);
  }
  return c;
}

function drawAurora(ctx, t, strength = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const cols = ['#5cf0b0', '#7d8cff', '#ff8ad8', '#5ce0e8'];
  for (let k = 0; k < 4; k++) {
    const baseY = 14 + k * 11, amp = 8 + k * 3, ph = k * 1.7, col = cols[k];
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      for (let x = -10; x <= 490; x += 10) {
        const y = baseY + Math.sin(x * 0.018 + t * 0.8 + ph + band * 0.5) * amp + Math.sin(x * 0.05 - t * 0.6 + k) * 3;
        if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = col; ctx.globalAlpha = (0.10 + 0.05 * band) * strength * (0.65 + 0.35 * Math.sin(t * 1.2 + k));
      ctx.lineWidth = 6 - band * 1.5; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.stroke();
    }
  }
  ctx.restore();
}

function drawGlow(ctx, x, y, r, color, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

function drawFlame(ctx, x, y, t, s = 1) {
  const f = Math.sin(t * 11 + x) * 0.6;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  R(ctx, x - 3 * s, y - 5 * s, 6 * s, 6 * s, '#ff8a3c'); R(ctx, x - 2 * s, y - 8 * s - f, 4 * s, 4 * s, '#ffb347'); R(ctx, x - 1 * s, y - 10 * s - f, 2 * s, 3 * s, '#fff0a8');
  ctx.restore();
  drawGlow(ctx, x, y - 4, 20 * s, 'rgba(255,170,80,.55)', 0.6 + 0.15 * Math.sin(t * 9 + x));
}

function drawBackdropFx(ctx, state, t) {
  const sc = state.scenarioId;
  if (sc === 'casa') {
    drawGlow(ctx, 238, 36, 70, 'rgba(255,220,140,.5)', 0.22 + 0.04 * Math.sin(t * 2));
    // motas en la ventana
    ctx.save(); ctx.globalAlpha = 0.6;
    for (let i = 0; i < 9; i++) { const x = 34 + rnd(i, 1) * 78 + Math.sin(t * 0.4 + i) * 5, y = 38 + ((rnd(i, 2) * 56 + t * 3.5) % 56); R(ctx, Math.round(x), Math.round(y), 1, 1, '#fff6d8'); }
    ctx.restore();
  } else if (sc === 'callejon') {
    const flick = (Math.sin(t * 13) > 0.92 || Math.sin(t * 3.1) > 0.985) ? 0.35 : 1;
    drawGlow(ctx, 432, 50, 42, 'rgba(255,110,180,.55)', 0.34 * flick);
    drawGlow(ctx, 360, 224, 44, 'rgba(255,130,190,.4)', 0.12 * flick);
  } else if (sc === 'cementerio') {
    drawGlow(ctx, 402, 134, 28, 'rgba(170,150,255,.6)', 0.35 + 0.1 * Math.sin(t * 2));
    for (const [lx, ly] of [[132, 112], [226, 118], [332, 116]]) drawGlow(ctx, lx + 3, ly + 4, 16, 'rgba(255,190,100,.6)', 0.3 + 0.1 * Math.sin(t * 4 + lx));
  } else if (sc === 'polo-norte') {
    drawAurora(ctx, t, 0.9 + (WEATHER_BOOST.aurora || 0));
    drawGlow(ctx, 412, 140, 26, 'rgba(255,210,120,.5)', 0.3 + 0.08 * Math.sin(t * 5));
  } else if (sc === 'parque') {
    for (let i = 0; i < 5; i++) { const ph = (t * 0.9 + i * 0.2) % 1; const x = 420 + Math.round((i - 2) * 2 + Math.sin(ph * 9 + i) * 5), y = 106 + Math.round(ph * 28); R(ctx, x, y, 2, 2, 'rgba(210,245,255,.8)'); }
    drawGlow(ctx, 150, 212, 34, 'rgba(220,245,255,.5)', 0.16 + 0.05 * Math.sin(t * 2.5));
  } else if (sc === 'castillo') {
    drawFlame(ctx, 148, 62, t, 1); drawFlame(ctx, 360, 62, t + 1.3, 1);
    for (let i = 0; i < 5; i++) drawFlame(ctx, 238 + i * 11, 10, t + i * 0.7, 0.55);
    drawGlow(ctx, 256, 24, 90, 'rgba(255,200,120,.5)', 0.16 + 0.04 * Math.sin(t * 3));
  } else if (sc === 'cielo') {
    for (let i = 0; i < 7; i++) { const ph = (t * 1.3 + rnd(i, 1)) % 1; const x = 436 + Math.round(rnd(i, 2) * 8 + Math.sin(t * 2 + i) * 2), y = 130 + Math.round(ph * 34); R(ctx, x, y, 2, 3, 'rgba(255,255,255,.75)'); }
    drawGlow(ctx, 444, 168, 30, 'rgba(190,230,255,.55)', 0.22 + 0.06 * Math.sin(t * 2));
    drawGlow(ctx, 130, 120, 46, 'rgba(255,220,250,.4)', 0.14 + 0.05 * Math.sin(t * 1.4 + 1));
  } else if (sc === 'infierno') {
    drawGlow(ctx, 162, 128, 80, 'rgba(255,130,50,.6)', 0.26 + 0.1 * Math.sin(t * 1.8));
    drawGlow(ctx, 300, 252, 52, 'rgba(255,130,50,.65)', 0.22 + 0.08 * Math.sin(t * 2.3 + 1));
    drawGlow(ctx, 60, 200, 44, 'rgba(255,120,40,.6)', 0.18 + 0.07 * Math.sin(t * 2 + 2));
    ctx.save(); ctx.globalAlpha = 0.55;
    for (let i = 0; i < 8; i++) { const ph = (t * 0.08 + rnd(i, 1)) % 1; R(ctx, 140 + Math.round(rnd(i, 2) * 50), 141 + Math.round(ph * 4), 6, 1, '#ffe08a'); }
    ctx.restore();
  } else if (sc === 'hospital') {
    drawGlow(ctx, 262, 48, 44, 'rgba(120,255,225,.55)', 0.2 + 0.08 * Math.sin(t * 3));
    drawGlow(ctx, 90, 100, 54, 'rgba(190,245,255,.45)', 0.14 + 0.04 * Math.sin(t * 2));
  }
}
const WEATHER_BOOST = {};

function drawSparkles(ctx, t, count, colors, x0 = 0, y0 = 0, w = 480, h = 270) {
  for (let i = 0; i < count; i++) {
    const a = 0.5 + 0.5 * Math.sin(t * (0.8 + rnd(i, 1) * 1.6) + rnd(i, 2) * 6.28);
    if (a < 0.15) continue;
    const x = Math.round(x0 + rnd(i, 3) * w), y = Math.round(y0 + rnd(i, 4) * h), c = colors[i % colors.length];
    const s = a > 0.72 ? 2 : 1;
    ctx.globalAlpha = a * 0.9; R(ctx, x, y, s, s, c);
    if (s > 1) { ctx.globalAlpha = a * 0.45; R(ctx, x - 2, y, 1, 1, c); R(ctx, x + 3, y, 1, 1, c); R(ctx, x, y - 2, 1, 1, c); R(ctx, x, y + 3, 1, 1, c); }
  }
  ctx.globalAlpha = 1;
}

function drawLeaves(ctx, t, count, cols, areaY = [150, 250], speed = 16, alpha = 0.9, size = 3) {
  for (let i = 0; i < count; i++) {
    const sx = 0.55 + rnd(i, 1) * 0.7, dir = i % 2 ? 1 : -1;
    const x = ((rnd(i, 2) * 540 + dir * t * speed * sx) % 540 + 540) % 540 - 30;
    const y = areaY[0] + rnd(i, 3) * (areaY[1] - areaY[0]) + Math.sin(t * 1.3 + i * 2.1) * 6;
    const rot = Math.sin(t * 3 * sx + i) * 0.5;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(-size, -Math.max(1, size * 0.45 + Math.sin(t * 2 + i) * 0.8), size * 2, Math.max(2, size * 0.9 + Math.sin(t * 2 + i) * 1.2)); ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function weatherRain(ctx, t, count, alpha, speed, len = 10) {
  ctx.strokeStyle = `rgba(195,228,255,${alpha})`; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const y = ((rnd(i, 2) * 300 + t * speed * (0.78 + rnd(i, 3) * 0.5)) % 320) - 24;
    const x = (((rnd(i, 1) * 540 - t * 62 * (0.6 + rnd(i, 4))) % 540) + 540) % 540 - 24;
    ctx.moveTo(x, y); ctx.lineTo(x - len * 0.32, y + len);
  }
  ctx.stroke();
}

function drawWeatherFx(ctx, state, t, enabled, sc) {
  const w = state.weather;
  switch (w) {
    case 'sol': {
      drawGlow(ctx, 408, 20, 130, 'rgba(255,235,170,.6)', 0.3 + 0.04 * Math.sin(t * 1.5));
      if (enabled) drawSparkles(ctx, t, 10, ['#fff6c8', '#ffe08a', '#ffffff'], 20, 40, 440, 150);
      break;
    }
    case 'nubes': {
      ctx.fillStyle = 'rgba(40,50,90,.08)';
      for (let i = 0; i < 3; i++) { const x = ((t * (5 + i * 2) + i * 190) % 700) - 110; ctx.beginPath(); ctx.ellipse(x, 185 + i * 18, 90, 24, 0, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'lluvia': {
      ctx.fillStyle = 'rgba(50,70,120,.14)'; ctx.fillRect(0, 0, 480, 270);
      if (enabled) { weatherRain(ctx, t, 70, 0.5, 250, 11); weatherRain(ctx, t + 0.4, 34, 0.3, 330, 14); }
      break;
    }
    case 'tormenta': {
      ctx.fillStyle = 'rgba(24,22,66,.26)'; ctx.fillRect(0, 0, 480, 270);
      if (enabled) { weatherRain(ctx, t, 95, 0.55, 340, 14); weatherRain(ctx, t + 0.3, 45, 0.3, 430, 17); }
      const cycle = (t * 0.9) % 3.2; const flash = cycle < 0.28 ? Math.sin(cycle / 0.28 * Math.PI) : 0;
      if (flash > 0.02) { ctx.fillStyle = `rgba(230,235,255,${flash * 0.55})`; ctx.fillRect(0, 0, 480, 270); }
      break;
    }
    case 'nieve': {
      ctx.fillStyle = 'rgba(200,225,255,.08)'; ctx.fillRect(0, 0, 480, 270);
      if (enabled) for (let i = 0; i < 62; i++) {
        const sp = 16 + rnd(i, 1) * 26, x = ((rnd(i, 2) * 520 + Math.sin(t * 0.9 + i) * 22 + t * 8) % 520) - 15, y = ((rnd(i, 3) * 280 + t * sp) % 290) - 10;
        const s = rnd(i, 4) > 0.72 ? 2 : 1; ctx.globalAlpha = 0.55 + rnd(i, 5) * 0.4; R(ctx, Math.round(x), Math.round(y), s, s, '#ffffff');
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'ventisca': {
      ctx.fillStyle = 'rgba(210,232,255,.16)'; ctx.fillRect(0, 0, 480, 270);
      if (enabled) {
        ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let i = 0; i < 80; i++) { const y = ((rnd(i, 2) * 280 + t * (18 + rnd(i, 3) * 26)) % 290) - 10; const x = ((rnd(i, 1) * 560 + t * (150 + rnd(i, 4) * 160)) % 560) - 30; ctx.moveTo(x, y); ctx.lineTo(x - 12 - rnd(i, 5) * 8, y + 1.5); }
        ctx.stroke();
      }
      break;
    }
    case 'niebla': {
      for (let i = 0; i < 6; i++) {
        const x = ((t * (6 + i * 2) + i * 150) % 720) - 120, y = 96 + (i % 3) * 46 + Math.sin(t * 0.3 + i) * 6;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 130); g.addColorStop(0, 'rgba(210,212,240,.15)'); g.addColorStop(1, 'rgba(210,212,240,0)');
        ctx.fillStyle = g; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.24); ctx.translate(-x, -y); ctx.fillRect(x - 140, y - 140, 280, 280); ctx.restore();
      }
      break;
    }
    case 'aurora': {
      ctx.fillStyle = 'rgba(20,30,70,.12)'; ctx.fillRect(0, 0, 480, 270);
      drawAurora(ctx, t, 1.55);
      break;
    }
    case 'calor': {
      ctx.fillStyle = 'rgba(255,140,60,.10)'; ctx.fillRect(0, 0, 480, 270);
      drawGlow(ctx, 240, 270, 240, 'rgba(255,150,70,.5)', 0.16 + 0.05 * Math.sin(t * 2));
      if (enabled) for (let i = 0; i < 26; i++) { const x = rnd(i, 1) * 480 + Math.sin(t * 2 + i) * 6, y = 250 - ((t * (12 + rnd(i, 2) * 16) + rnd(i, 3) * 120) % 130); R(ctx, Math.round(x), Math.round(y), 1, 2, 'rgba(255,220,160,.35)'); }
      break;
    }
    case 'ceniza': {
      ctx.fillStyle = 'rgba(255,110,50,.08)'; ctx.fillRect(0, 0, 480, 270);
      if (enabled) for (let i = 0; i < 50; i++) {
        const sp = 14 + rnd(i, 1) * 22, x = ((rnd(i, 2) * 520 + Math.sin(t * 0.7 + i) * 14 - t * 6) % 520 + 520) % 520 - 15, y = ((rnd(i, 3) * 280 + t * sp) % 290) - 10;
        const hot = i % 6 === 0; R(ctx, Math.round(x), Math.round(y), hot ? 2 : 1, hot ? 2 : 1, hot ? 'rgba(255,170,80,.8)' : 'rgba(190,180,190,.55)');
      }
      break;
    }
    case 'brisa': {
      if (enabled) {
        drawLeaves(ctx, t, 8, ['#8fd67a', '#ffd166', '#c7a0ea', '#ff9ec4', '#9fe0c8'], [90, 250], 24, 0.75, 2);
        ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let i = 0; i < 5; i++) { const y = 80 + i * 38, x = ((t * (40 + i * 9) + i * 120) % 600) - 80; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20, y - 5, x + 44, y); }
        ctx.stroke();
      }
      break;
    }
    case 'magia': {
      if (enabled) drawSparkles(ctx, t, 34, ['#ffd6f7', '#fff0b8', '#bff3ff', '#e0c6ff', '#ffb8de'], 0, 10, 480, 240);
      ctx.fillStyle = 'rgba(230,170,255,.06)'; ctx.fillRect(0, 0, 480, 270);
      break;
    }
    case 'arcoiris': {
      const cols = ['#ff9aa2', '#ffb36b', '#ffe66b', '#9ff0a8', '#8fd3ff', '#b9a8ff'];
      ctx.save(); ctx.globalAlpha = 0.28 + 0.05 * Math.sin(t * 1.2);
      cols.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(376, 300, 228 + i * 9, Math.PI * 1.08, Math.PI * 1.52); ctx.stroke(); });
      ctx.restore();
      if (enabled) drawSparkles(ctx, t, 10, ['#ffffff', '#fff0b8'], 0, 60, 480, 110);
      break;
    }
    default: break;
  }
}

function drawAmbient(ctx, state, t) {
  const list = state._ambient || [];
  for (const kind of list) {
    switch (kind) {
      case 'motas': case 'polvo':
        for (let i = 0; i < 14; i++) { const x = (rnd(i, 1) * 480 + Math.sin(t * 0.5 + i) * 12 + t * 4) % 480, y = 60 + rnd(i, 2) * 170 - ((t * 5 + i * 20) % 60); const a = 0.25 + 0.3 * Math.sin(t * 1.5 + i * 1.7); if (a > 0.08) { ctx.globalAlpha = a; R(ctx, Math.round(x), Math.round(y), 2, 2, i % 3 ? '#fff3d0' : '#ffffff'); } }
        ctx.globalAlpha = 1; break;
      case 'hojas': drawLeaves(ctx, t, 9, ['#8fd67a', '#e8c05a', '#ffb86b', '#7fc97a'], [60, 250], 18, 0.9, 3); break;
      case 'papeles': drawLeaves(ctx, t, 5, ['#f3ead6', '#d9d2c4', '#fff6e0'], [170, 250], 22, 0.85, 4); break;
      case 'mariposas':
        for (let i = 0; i < 6; i++) {
          const x = 40 + rnd(i, 1) * 400 + Math.sin(t * (0.5 + rnd(i, 2) * 0.4) + i) * 48, y = 120 + rnd(i, 3) * 90 + Math.sin(t * 1.3 + i * 2) * 16;
          const flap = Math.abs(Math.sin(t * 9 + i * 1.3)), c = ['#ffb3d9', '#ffe08a', '#b9c8ff', '#b8f0d0', '#ffc28a'][i % 5];
          const w = 2 + Math.round(flap * 2.2);
          R(ctx, Math.round(x) - w, Math.round(y) - 1, w, 3, c); R(ctx, Math.round(x) + 1, Math.round(y) - 1, w, 3, c); R(ctx, Math.round(x), Math.round(y), 1, 3, '#5a4450');
        }
        break;
      case 'plumas':
        for (let i = 0; i < 7; i++) { const x = ((rnd(i, 1) * 540 + Math.sin(t * 0.8 + i) * 26 + t * 8) % 540) - 30, y = ((rnd(i, 2) * 200 + t * (12 + rnd(i, 3) * 10)) % 240) + 20; ctx.save(); ctx.globalAlpha = 0.8; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.sin(t * 1.5 + i) * 0.7); R(ctx, -3, -1, 7, 2, '#ffffff'); R(ctx, -3, 0, 7, 1, '#d9e4f2'); ctx.restore(); }
        break;
      case 'destellos': case 'chispas': case 'magia':
        drawSparkles(ctx, t, 24, ['#ffe9a0', '#ffffff', '#bff3ff', '#ffd6f7'], 10, 30, 460, 210); break;
      case 'ascuas':
        for (let i = 0; i < 26; i++) { const x = rnd(i, 1) * 480 + Math.sin(t * 1.2 + i) * 14, y = 270 - ((t * (16 + rnd(i, 2) * 26) + rnd(i, 3) * 270) % 290); const a = 0.4 + 0.5 * Math.sin(t * 4 + i * 2); if (a > 0.12) { ctx.globalAlpha = a; R(ctx, Math.round(x), Math.round(y), i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1, i % 2 ? '#ffb347' : '#ff7a3c'); } }
        ctx.globalAlpha = 1; break;
      case 'humo':
        for (let i = 0; i < 5; i++) { const x = 100 + i * 70 + Math.sin(t * 0.4 + i) * 12, y = 250 - ((t * (8 + i * 2) + i * 40) % 260); ctx.globalAlpha = 0.09; ctx.fillStyle = '#3a2a34'; ctx.beginPath(); ctx.ellipse(x, y, 18 + (270 - y) * 0.06, 12, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1; break;
      case 'vapor':
        for (let i = 0; i < 5; i++) { const x = 90 + i * 10 + Math.sin(t * 0.7 + i) * 8, y = 250 - ((t * (14 + i * 3) + i * 34) % 90); ctx.globalAlpha = 0.15 * (1 - ((250 - y) / 100)); ctx.fillStyle = '#e8e4f2'; ctx.beginPath(); ctx.ellipse(x, y, 8 + i, 5, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1; break;
      case 'fuegos':
        for (let i = 0; i < 10; i++) { const x = rnd(i, 1) * 480 + Math.sin(t * 0.5 + i * 2) * 30, y = 70 + rnd(i, 2) * 100 + Math.cos(t * 0.7 + i) * 14; const a = 0.35 + 0.45 * Math.sin(t * 2.2 + i * 1.9); if (a > 0.1) { drawGlow(ctx, x, y, 7, i % 2 ? 'rgba(180,170,255,.9)' : 'rgba(150,240,220,.9)', a * 0.8); R(ctx, Math.round(x), Math.round(y), 1, 1, '#f2f0ff'); } }
        break;
      case 'murcielagos':
        for (let i = 0; i < 3; i++) { const x = ((t * (26 + i * 8) + i * 190) % 560) - 40, y = 46 + i * 22 + Math.sin(t * 2.2 + i * 2) * 10; const f = Math.abs(Math.sin(t * 8 + i)); R(ctx, Math.round(x) - 4, Math.round(y) - Math.round(f * 2), 4, 2, '#1a1535'); R(ctx, Math.round(x), Math.round(y), 2, 2, '#1a1535'); R(ctx, Math.round(x) + 2, Math.round(y) - Math.round(f * 2), 4, 2, '#1a1535'); }
        break;
      case 'aurora': drawAurora(ctx, t, 0.8); break;
      default: break;
    }
  }
}

function drawLighting(ctx, state, t, sc) {
  const hour = timeOfDay(state) / 60;
  const indoor = sc.weatherAffect < 0.7;
  const wf = indoor ? 0.6 : 1;
  if (hour >= 20.5 || hour < 5.5) {
    ctx.fillStyle = `rgba(18,16,62,${0.40 * wf})`; ctx.fillRect(0, 0, 480, 270);
  } else if (hour < 7.5) {
    const k = 1 - Math.abs(hour - 6.4) / 1.2;
    const a = Math.max(0, Math.min(1, k)) * 0.55 * (indoor ? 0.5 : 1);
    const g = ctx.createLinearGradient(0, 0, 0, 270); g.addColorStop(0, `rgba(255,160,120,${0.22 * a + 0.08})`); g.addColorStop(1, 'rgba(255,190,120,.04)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 480, 270);
  } else if (hour >= 18.5) {
    const k = Math.min(1, (hour - 18.5) / 1.4);
    const a = (0.28 - k * 0.12) * wf;
    const g = ctx.createLinearGradient(0, 0, 0, 270); g.addColorStop(0, `rgba(255,120,100,${a + 0.08})`); g.addColorStop(0.6, `rgba(255,160,110,${a * 0.5})`); g.addColorStop(1, 'rgba(90,60,140,.05)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 480, 270);
    if (k > 0.5) { ctx.fillStyle = `rgba(20,18,66,${(k - 0.5) * 0.5 * wf})`; ctx.fillRect(0, 0, 480, 270); }
  } else {
    ctx.fillStyle = 'rgba(255,236,190,.04)'; ctx.fillRect(0, 0, 480, 270);
  }
  // Viñeta suave
  const v = ctx.createRadialGradient(240, 145, 110, 240, 145, 300);
  v.addColorStop(0, 'rgba(10,6,24,0)'); v.addColorStop(1, 'rgba(10,6,24,.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 480, 270);
}

// ---------- Composición completa del mundo ----------
function drawCatBubble(ctx, x, y, icon) {
  const bx = Math.round(x - 8), by = Math.round(y);
  R(ctx, bx + 1, by + 1, 16, 15, 'rgba(20,12,34,.35)');
  R(ctx, bx + 1, by, 14, 15, '#fff7e8'); R(ctx, bx, by + 1, 16, 13, '#fff7e8');
  R(ctx, bx + 1, by, 14, 1, '#3b2558'); R(ctx, bx + 1, by + 14, 14, 1, '#3b2558');
  R(ctx, bx, by + 1, 1, 13, '#3b2558'); R(ctx, bx + 15, by + 1, 1, 13, '#3b2558');
  R(ctx, bx + 7, by + 15, 2, 2, '#3b2558'); R(ctx, bx + 7, by + 14, 2, 1, '#fff7e8');
  R(ctx, bx + 7, by + 16, 1, 1, '#3b2558');
  ctx.save();
  ctx.font = '10px "Pixelify Sans", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2a1630'; ctx.fillText(icon, bx + 8, by + 7);
  ctx.restore();
}

function drawCatNameTag(ctx, x, y, text, accent = '#ffcf6b') {
  ctx.save();
  ctx.font = 'bold 9px "Pixelify Sans", "Trebuchet MS", sans-serif';
  const w = Math.max(24, Math.ceil(ctx.measureText(text).width) + 10);
  const bx = Math.round(x - w / 2), by = Math.round(y);
  R(ctx, bx - 1, by - 1, w + 2, 15, 'rgba(16,9,28,.9)');
  R(ctx, bx, by, w, 13, accent); R(ctx, bx, by, w, 2, 'rgba(255,255,255,.4)');
  R(ctx, bx, by + 11, w, 2, 'rgba(160,90,20,.35)');
  ctx.fillStyle = '#231338'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, by + 7.5);
  ctx.restore();
}

// Dibuja el mundo completo (fondo, instalaciones, gatos, clima, luz y burbujas).
// opts: { selectedCatId, selectedFacilityId, dimFacilityId, particles }
export function drawWorld(ctx, state, t, opts = {}) {
  const sc = SCENARIO_MAP[state.scenarioId] || SCENARIOS[0];
  const particles = opts.particles !== false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.drawImage(backgroundFor(sc.id), 0, 0, VIEW_W, VIEW_H);
  drawBackdropFx(ctx, state, t);
  if (particles) drawAmbient(ctx, { _ambient: sc.ambient || [] }, t);

  const list = [];
  for (const f of state.facilities) list.push({ y: f.y, kind: 'f', f });
  for (const c of state.cats) list.push({ y: c.y, kind: 'c', c });
  list.sort((a, b) => a.y - b.y || (a.kind === 'f' ? -1 : 1));

  const highlights = [];
  for (const item of list) {
    if (item.kind === 'f') {
      const f = item.f;
      if (opts.dimFacilityId && f.id === opts.dimFacilityId) {
        ctx.save(); ctx.globalAlpha = 0.3;
        drawFacility(ctx, f, state, t, { ghost: true });
        ctx.restore();
        continue;
      }
      drawFacility(ctx, f, state, t, { selected: opts.selectedFacilityId === f.id });
    } else {
      const c = item.c;
      const sel = opts.selectedCatId === c.id;
      const s = catVisualScale(c, state);
      if (sel) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,207,107,.95)'; ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 2]); ctx.lineDashOffset = -t * 10;
        ctx.beginPath(); ctx.ellipse(c.x, c.y + 1, 14 * s, 5 * s, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      drawCat(ctx, c, state, t);
      const now = state.totalMinutes ?? 0;
      const reacting = c.react && now < c.react.until;
      const bubble = reacting ? c.react.icon : ((c.phase === 'perform' || c.phase === 'travel') && c.thought ? c.thought : null);
      // Las burbujas de los gatos no seleccionados solo se muestran al actuar, para no saturar la escena.
      if (sel || (reacting || (c.phase === 'perform' && c.thought))) highlights.push({ c, sel, bubble, reacting });
    }
  }

  drawWeatherFx(ctx, state, t, particles, sc);
  drawLighting(ctx, state, t, sc);

  for (const h of highlights) {
    const c = h.c, s = catVisualScale(c, state);
    const sleeping = c.phase === 'perform' && c.activity === 'sleep';
    if (h.sel) drawCatNameTag(ctx, c.x, c.y - (sleeping ? 22 : 40) * s - 10, `${c.sex === 'f' ? '♀' : '♂'} ${c.name}`);
    if (h.bubble) {
      const bob = Math.sin(t * 4 + c.x * 0.1) * 1.2;
      const top = c.y - (sleeping ? 16 : 34) * s - 14 + (h.reacting ? -16 : 0);
      drawCatBubble(ctx, c.x, top + bob, h.bubble);
    }
  }
  ctx.restore();
}
