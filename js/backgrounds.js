// Fondos pixel-art de los nueve escenarios del refugio.
// Todo se dibuja en un lienzo lógico de 480x270; el render lo escala sin suavizado.
import { hashString, mulberry32 } from './core.js';

const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const E = (ctx, x, y, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
const P = (ctx, pts, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); };

function vgrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function rgrad(ctx, cx, cy, r, stops) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}
function stars(ctx, rng, n, maxY = 140, colors = ['#ffffff', '#ffe9b0', '#c9d6ff']) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rng() * 480), y = Math.floor(rng() * maxY), s = rng() < 0.14 ? 2 : 1;
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    R(ctx, x, y, s, s, colors[Math.floor(rng() * colors.length)]);
  }
  ctx.globalAlpha = 1;
}
function cloud(ctx, x, y, s, c = '#ffffff', shade = '#e2e9f5') {
  R(ctx, x + 6 * s, y, 12 * s, 4 * s, c); R(ctx, x + 12 * s, y - 3 * s, 12 * s, 7 * s, c);
  R(ctx, x, y + 3 * s, 34 * s, 5 * s, c); R(ctx, x + 4 * s, y + 8 * s, 26 * s, 2 * s, shade);
  R(ctx, x + 16 * s, y - 5 * s, 6 * s, 2 * s, c);
}
function tree(ctx, x, baseY, h, c1, c2, trunk = '#6b4a32') {
  R(ctx, x - 2, baseY - h * 0.5, 4, h * 0.5, trunk);
  E(ctx, x, baseY - h * 0.62, h * 0.3, h * 0.26, c2);
  E(ctx, x - h * 0.15, baseY - h * 0.55, h * 0.23, h * 0.2, c1);
  E(ctx, x + h * 0.18, baseY - h * 0.55, h * 0.22, h * 0.2, c1);
  E(ctx, x, baseY - h * 0.8, h * 0.2, h * 0.17, c1);
}
function frameWindow(ctx, x, y, w, h, skyTop, skyBot, frame = '#fff4e2', sill = '#b97e50') {
  R(ctx, x - 6, y - 6, w + 12, h + 12, sill);
  R(ctx, x - 4, y - 4, w + 8, h + 8, frame);
  vgrad(ctx, x, y, w, h, [[0, skyTop], [1, skyBot]]);
}
function plankFloor(ctx, rng, top, y1, base, dark, light, step = 27) {
  R(ctx, 0, top, 480, 270 - top, base);
  for (let y = top + 10, row = 0; y < 270; y += 12, row++) {
    R(ctx, 0, y, 480, 1, dark);
    for (let x = (row % 2) * step; x < 480; x += step * 2) {
      R(ctx, x + Math.floor(rng() * 14), y + 2, 1, 10, dark);
      if (rng() < 0.35) R(ctx, x + Math.floor(rng() * 20), y + 4 + Math.floor(rng() * 5), 8 + Math.floor(rng() * 14), 1, light);
    }
  }
}

// ---------- CASA ----------
function paintCasa(ctx) {
  const rng = mulberry32(hashString('casa'));
  vgrad(ctx, 0, 0, 480, 152, [[0, '#f7dfbd'], [1, '#edc898']]);
  for (let x = 0; x < 480; x += 28) { R(ctx, x, 0, 9, 118, 'rgba(255,255,255,.14)'); R(ctx, x + 14, 20, 3, 3, 'rgba(200,150,100,.25)'); }
  R(ctx, 0, 116, 480, 36, '#d9a878');
  R(ctx, 0, 112, 480, 5, '#b97e50'); R(ctx, 0, 146, 480, 7, '#8f5a35'); R(ctx, 0, 146, 480, 2, '#b57a48');
  for (let x = 8; x < 480; x += 46) { R(ctx, x, 120, 2, 26, '#c28c5e'); R(ctx, x + 4, 120, 1, 26, 'rgba(255,255,255,.25)'); }
  // Ventana izquierda con paisaje
  frameWindow(ctx, 28, 30, 92, 70, '#8fd3ff', '#d6f2ff');
  R(ctx, 60, 42, 12, 12, '#ffe08a'); R(ctx, 76, 46, 18, 5, '#e9f6ff'); R(ctx, 36, 76, 76, 20, '#6dbb6a');
  E(ctx, 52, 86, 22, 9, '#5aa858'); E(ctx, 100, 88, 18, 8, '#7fc97a');
  R(ctx, 72, 30, 4, 70, '#fff4e2'); R(ctx, 28, 62, 92, 4, '#fff4e2');
  R(ctx, 18, 102, 112, 8, '#b97e50'); R(ctx, 18, 109, 112, 2, '#8f5a35');
  R(ctx, 8, 14, 132, 4, '#7a4b2c'); R(ctx, 6, 11, 6, 9, '#8a5732'); R(ctx, 136, 11, 6, 9, '#8a5732');
  // Cortinas
  R(ctx, 18, 22, 14, 80, '#e8735f'); R(ctx, 32, 22, 6, 80, '#c95a4a'); R(ctx, 22, 26, 3, 70, '#f59a86');
  R(ctx, 114, 22, 14, 80, '#e8735f'); R(ctx, 114, 22, 6, 80, '#c95a4a'); R(ctx, 122, 26, 3, 70, '#f59a86');
  R(ctx, 18, 58, 18, 4, '#ffd166'); R(ctx, 108, 58, 18, 4, '#ffd166');
  // Cuadros
  R(ctx, 296, 32, 44, 38, '#c8963e'); R(ctx, 300, 36, 36, 30, '#7fb3c9'); R(ctx, 300, 58, 36, 8, '#6d9e6a');
  E(ctx, 318, 50, 7, 6, '#fff1d6'); R(ctx, 311, 43, 3, 5, '#fff1d6'); R(ctx, 322, 43, 3, 5, '#fff1d6');
  R(ctx, 348, 44, 30, 26, '#8f5a35'); R(ctx, 351, 47, 24, 20, '#f6d7a8'); E(ctx, 363, 57, 5, 4, '#c98d58');
  // Estantería con plantas
  R(ctx, 390, 82, 84, 5, '#9a6a44'); R(ctx, 396, 87, 4, 8, '#7a4b2c'); R(ctx, 464, 87, 4, 8, '#7a4b2c');
  R(ctx, 398, 70, 12, 12, '#b8553f'); E(ctx, 404, 62, 8, 8, '#5aa858'); E(ctx, 398, 60, 5, 6, '#7fc97a'); E(ctx, 411, 64, 5, 5, '#6dbb6a');
  R(ctx, 420, 74, 5, 8, '#7cc8ee'); R(ctx, 426, 72, 5, 10, '#ffd166'); R(ctx, 432, 75, 5, 7, '#e8735f'); R(ctx, 440, 70, 14, 12, '#f3e3c8'); R(ctx, 444, 64, 6, 7, '#8a5a3c');
  // Lámpara colgante
  R(ctx, 238, 0, 2, 22, '#6b4630'); R(ctx, 228, 22, 22, 4, '#b5764a'); R(ctx, 232, 26, 14, 6, '#c98d58'); R(ctx, 235, 32, 8, 4, '#ffe08a');
  // Banderines
  ctx.strokeStyle = '#9a6a44'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(128, 16); ctx.quadraticCurveTo(190, 34, 250, 18); ctx.stroke();
  const flagCols = ['#e8735f', '#ffd166', '#7fe0c3', '#7cc8ee', '#f59ac0'];
  for (let i = 0; i < 8; i++) {
    const fx = 136 + i * 14, fy = 18 + Math.sin((i + 1) / 8 * Math.PI) * 9;
    P(ctx, [[fx, fy], [fx + 9, fy], [fx + 4.5, fy + 9]], flagCols[i % flagCols.length]);
  }
  // Suelo de madera y alfombra
  plankFloor(ctx, rng, 150, 270, '#c98a58', '#ad7042', '#dba273');
  E(ctx, 240, 212, 150, 38, '#b96a76'); E(ctx, 240, 212, 143, 34, '#e8a0a8'); E(ctx, 240, 212, 126, 28, '#f3c9b8');
  E(ctx, 240, 212, 112, 23, '#e8a0a8'); E(ctx, 240, 212, 98, 19, '#f6dccb');
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; R(ctx, 240 + Math.round(Math.cos(a) * 134) - 2, 212 + Math.round(Math.sin(a) * 31) - 1, 4, 2, '#f6dccb'); }
}

// ---------- CALLEJÓN ----------
function paintCallejon(ctx) {
  const rng = mulberry32(hashString('callejon'));
  vgrad(ctx, 0, 0, 480, 152, [[0, '#ffb366'], [0.45, '#ff8f70'], [0.8, '#a56a9e'], [1, '#6e4f8c']]);
  E(ctx, 96, 116, 30, 30, '#ffe39a'); E(ctx, 96, 116, 42, 42, 'rgba(255,225,150,.22)');
  cloud(ctx, 150, 44, 2, '#ffd0b0', '#e89a8a'); cloud(ctx, 330, 26, 2, '#ffd9c4', '#f0a898');
  // Skyline lejano
  for (let i = 0; i < 9; i++) {
    const w = 34 + Math.floor(rng() * 26), x = 120 + i * 30, h = 40 + Math.floor(rng() * 60);
    R(ctx, x, 150 - h, w, h, i % 2 ? '#5f4677' : '#6d4f85');
    for (let k = 0; k < 6; k++) if (rng() < 0.45) R(ctx, x + 4 + Math.floor(rng() * (w - 10)), 150 - h + 6 + Math.floor(rng() * (h - 14)), 4, 5, '#ffd58a');
  }
  // Edificio izquierdo de ladrillo
  R(ctx, 0, 0, 104, 152, '#7a4a55'); R(ctx, 0, 0, 104, 5, '#5c3540'); R(ctx, 100, 0, 4, 152, '#5c3540');
  for (let y = 12; y < 152; y += 10) { R(ctx, 0, y, 100, 1, '#63394a'); for (let x = (y / 10 % 2) * 10; x < 100; x += 22) R(ctx, x, y, 1, 10, '#63394a'); }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const wx = 14 + c * 40, wy = 18 + r * 42, lit = (r * 2 + c) % 3 !== 1;
    R(ctx, wx - 3, wy - 3, 28, 30, '#4f2c38'); R(ctx, wx, wy, 22, 24, lit ? '#ffd58a' : '#3a2c4e');
    if (lit) { R(ctx, wx, wy + 14, 22, 10, '#f0a860'); R(ctx, wx + 2, wy + 18, 8, 10, '#7a4a55'); }
    R(ctx, wx + 10, wy, 2, 24, '#4f2c38'); R(ctx, wx - 4, wy + 24, 30, 3, '#4f2c38');
  }
  R(ctx, 84, 10, 3, 140, '#3a2c4e'); R(ctx, 80, 40, 12, 4, '#3a2c4e'); R(ctx, 80, 96, 12, 4, '#3a2c4e');
  // Edificio derecho con neón
  R(ctx, 384, 0, 96, 152, '#5a3a58'); R(ctx, 384, 0, 4, 152, '#3f2940'); R(ctx, 384, 0, 96, 6, '#3f2940');
  for (let y = 14; y < 152; y += 12) { R(ctx, 388, y, 92, 1, '#4a2f4a'); for (let x = 392 + (y / 12 % 2) * 12; x < 480; x += 26) R(ctx, x, y, 1, 12, '#4a2f4a'); }
  R(ctx, 404, 30, 60, 44, '#241a33'); R(ctx, 406, 32, 56, 40, '#2e2144');
  R(ctx, 410, 36, 48, 3, '#ff5fa2'); R(ctx, 410, 65, 48, 3, '#ff5fa2'); R(ctx, 410, 36, 3, 32, '#ff5fa2'); R(ctx, 455, 36, 3, 32, '#ff5fa2');
  // Carita de gato neón
  R(ctx, 424, 46, 16, 12, '#ff8ac2'); R(ctx, 424, 43, 4, 5, '#ff8ac2'); R(ctx, 436, 43, 4, 5, '#ff8ac2');
  R(ctx, 424, 48, 16, 3, '#2e2144'); R(ctx, 427, 51, 2, 2, '#2e2144'); R(ctx, 435, 51, 2, 2, '#2e2144'); R(ctx, 431, 54, 2, 2, '#ffd1e6');
  R(ctx, 424, 58, 4, 2, '#ff8ac2'); R(ctx, 436, 58, 4, 2, '#ff8ac2'); R(ctx, 432, 58, 1, 3, '#ff8ac2');
  R(ctx, 420, 80, 28, 14, '#3a2c4e'); for (let x = 424; x < 446; x += 6) R(ctx, x, 83, 2, 8, '#5a4a6e');
  R(ctx, 440, 16, 30, 36, '#3a2c4e'); R(ctx, 443, 20, 24, 12, '#ffd58a'); R(ctx, 443, 36, 24, 12, '#ffcf7a');
  // Cuerda de ropa tendida
  ctx.strokeStyle = '#3a2c4e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(104, 24); ctx.quadraticCurveTo(240, 58, 384, 22); ctx.stroke();
  const clothes = [[150, 38, '#7fe0c3', 16, 20], [188, 45, '#ff8e8e', 18, 16], [232, 48, '#ffd166', 14, 22], [272, 46, '#9db3e8', 18, 18], [316, 40, '#f6b0d0', 14, 18]];
  for (const [x, y, c, w, h] of clothes) { R(ctx, x, y, w, h, c); R(ctx, x - 3, y, 4, 5, c); R(ctx, x + w - 1, y, 4, 5, c); R(ctx, x, y + h - 2, w, 2, 'rgba(0,0,0,.15)'); R(ctx, x + 2, y - 2, 2, 2, '#c9a47a'); R(ctx, x + w - 4, y - 2, 2, 2, '#c9a47a'); }
  // Asfalto
  R(ctx, 0, 150, 480, 120, '#4b475c'); R(ctx, 0, 150, 480, 4, '#6c6780'); R(ctx, 0, 154, 480, 2, '#3a374b');
  for (let i = 0; i < 70; i++) R(ctx, Math.floor(rng() * 480), 158 + Math.floor(rng() * 110), 2 + Math.floor(rng() * 3), 1, rng() < 0.5 ? '#55516a' : '#403d52');
  ctx.strokeStyle = '#3a374b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(120, 160); ctx.lineTo(150, 190); ctx.lineTo(132, 212); ctx.lineTo(160, 244); ctx.stroke();
  // Charco con reflejo del neón
  E(ctx, 360, 224, 46, 13, '#36334a'); E(ctx, 360, 225, 42, 10, '#55618e'); E(ctx, 360, 226, 30, 6, '#6f86b8');
  R(ctx, 342, 222, 14, 2, '#ff8ac2'); R(ctx, 366, 225, 18, 2, '#ffd58a'); R(ctx, 352, 229, 8, 2, '#9fe8ff');
  E(ctx, 250, 190, 26, 8, '#3d3a50'); E(ctx, 250, 190, 20, 5, '#4d5a86');
  // Cartón junto al muro
  R(ctx, 16, 128, 34, 24, '#b98a5a'); R(ctx, 16, 128, 34, 3, '#d0a06c'); R(ctx, 26, 136, 14, 10, '#8a633c'); R(ctx, 16, 152, 34, 3, '#6e4f36');
  // Cubo de basura lateral
  R(ctx, 62, 118, 30, 34, '#4f8a7a'); R(ctx, 60, 114, 34, 6, '#66a694'); R(ctx, 66, 122, 2, 26, '#3d6f62'); R(ctx, 86, 122, 2, 26, '#3d6f62'); R(ctx, 68, 132, 18, 3, '#3d6f62');
}

// ---------- CEMENTERIO ----------
function paintCementerio(ctx) {
  const rng = mulberry32(hashString('cementerio'));
  vgrad(ctx, 0, 0, 480, 152, [[0, '#151236'], [0.45, '#2c2560'], [0.8, '#4d3a86'], [1, '#6a4a96']]);
  stars(ctx, rng, 95, 132);
  // Luna con halo
  E(ctx, 396, 44, 46, 46, 'rgba(220,210,255,.08)'); E(ctx, 396, 44, 32, 32, 'rgba(240,232,255,.12)');
  E(ctx, 396, 44, 24, 24, '#f6efc8'); E(ctx, 407, 39, 20, 20, '#2c2560');
  R(ctx, 382, 46, 3, 3, '#d9d0a8'); R(ctx, 389, 55, 2, 2, '#d9d0a8');
  // Colinas y árboles retorcidos
  E(ctx, 90, 156, 150, 46, '#1d1842'); E(ctx, 370, 160, 160, 40, '#1d1842');
  const tree = (bx, dir) => {
    ctx.strokeStyle = '#120f2e'; ctx.lineCap = 'square';
    const seg = (x1, y1, x2, y2, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    seg(bx, 152, bx + dir * 4, 104, 7); seg(bx + dir * 4, 104, bx + dir * 14, 66, 5); seg(bx + dir * 14, 66, bx + dir * 6, 40, 3);
    seg(bx + dir * 2, 118, bx - dir * 18, 88, 4); seg(bx - dir * 18, 88, bx - dir * 34, 80, 2); seg(bx - dir * 18, 88, bx - dir * 22, 66, 2);
    seg(bx + dir * 10, 84, bx + dir * 32, 62, 3); seg(bx + dir * 32, 62, bx + dir * 46, 58, 2); seg(bx + dir * 30, 62, bx + dir * 34, 44, 2);
    seg(bx + dir * 6, 54, bx + dir * 22, 34, 2); seg(bx + dir * 6, 54, bx - dir * 4, 32, 2);
  };
  tree(30, 1); tree(452, -1);
  // Mausoleo
  R(ctx, 356, 92, 92, 60, '#433c6e'); R(ctx, 352, 86, 100, 8, '#59528a'); R(ctx, 368, 72, 68, 16, '#4d457c');
  P(ctx, [[364, 72], [402, 52], [440, 72]], '#59528a'); R(ctx, 398, 42, 8, 14, '#8a82b8'); R(ctx, 394, 46, 16, 4, '#8a82b8');
  R(ctx, 360, 98, 6, 54, '#5a528d'); R(ctx, 438, 98, 6, 54, '#5a528d'); R(ctx, 372, 98, 6, 54, '#342e5c'); R(ctx, 426, 98, 6, 54, '#342e5c');
  // Puerta arqueada con luz espectral
  R(ctx, 390, 118, 24, 34, '#241f48'); R(ctx, 388, 114, 28, 6, '#241f48'); R(ctx, 392, 120, 20, 30, '#3c3570'); R(ctx, 394, 122, 16, 28, '#1a1638');
  R(ctx, 400, 130, 4, 16, '#b9a8ff'); E(ctx, 402, 134, 7, 7, 'rgba(160,140,255,.35)');
  // Tumbas
  const tomb = (x, y, w, h, c) => {
    R(ctx, x, y, w, h, c); R(ctx, x - 3, y + h - 3, w + 6, 5, '#2a2450'); R(ctx, x, y, 2, h, 'rgba(255,255,255,.12)');
    if (x % 3 === 0) { R(ctx, x + w / 2 - 1, y + 5, 2, 10, '#2a2450'); R(ctx, x + w / 2 - 4, y + 8, 8, 2, '#2a2450'); }
  };
  tomb(118, 118, 20, 32, '#514a82'); tomb(144, 128, 26, 24, '#5a5390'); tomb(180, 114, 18, 38, '#4b4479');
  tomb(206, 130, 22, 22, '#5a5390'); tomb(238, 122, 16, 30, '#514a82'); tomb(320, 124, 24, 28, '#4b4479'); tomb(344, 136, 16, 16, '#5a5390');
  P(ctx, [[265, 152], [274, 128], [283, 152]], '#4b4479'); R(ctx, 270, 140, 8, 2, '#2a2450'); R(ctx, 273, 132, 2, 8, '#2a2450');
  // Farolillos entre las tumbas
  for (const [lx, ly] of [[132, 112], [226, 118], [332, 116]]) { R(ctx, lx, ly, 6, 8, '#ffb85c'); R(ctx, lx + 1, ly - 2, 4, 2, '#6b5a3c'); R(ctx, lx + 1, ly + 1, 2, 4, '#fff0b8'); E(ctx, lx + 3, ly + 4, 6, 6, 'rgba(255,190,90,.22)'); }
  // Suelo del cementerio
  R(ctx, 0, 150, 480, 120, '#2f2c4f'); R(ctx, 0, 150, 480, 4, '#45406f');
  for (let i = 0; i < 120; i++) R(ctx, Math.floor(rng() * 480), 156 + Math.floor(rng() * 110), 2 + Math.floor(rng() * 3), 1, rng() < 0.5 ? '#3b3861' : '#272444');
  // Sendero de losas
  for (let i = 0; i < 8; i++) { const y = 166 + i * 13, x = 40 + i * 6 + Math.sin(i * 1.2) * 16; E(ctx, x + 20, y, 24 - i, 6, '#3d3966'); E(ctx, x + 20, y - 1, 20 - i, 4, '#4b4679'); }
  // Tumbas en primer plano
  R(ctx, 428, 200, 26, 30, '#3d3866'); R(ctx, 426, 226, 30, 5, '#2a2548'); R(ctx, 440, 206, 2, 14, '#2a2548'); R(ctx, 435, 211, 12, 2, '#2a2548');
  // Ramas y hierba
  for (let i = 0; i < 26; i++) { const x = Math.floor(rng() * 480), y = 160 + Math.floor(rng() * 104); R(ctx, x, y, 1, 3, '#3e5160'); R(ctx, x + 2, y + 1, 1, 2, '#34475a'); }
  // Niebla baja
  E(ctx, 90, 172, 130, 12, 'rgba(170,160,230,.10)'); E(ctx, 380, 196, 150, 14, 'rgba(170,160,230,.09)'); E(ctx, 220, 250, 180, 14, 'rgba(170,160,230,.09)');
}

// ---------- POLO NORTE ----------
function paintPoloNorte(ctx) {
  const rng = mulberry32(hashString('polo-norte'));
  vgrad(ctx, 0, 0, 480, 152, [[0, '#12275c'], [0.5, '#2a589e'], [0.85, '#6ba2d8'], [1, '#a9d4f0']]);
  stars(ctx, rng, 70, 100);
  E(ctx, 78, 34, 15, 15, '#f4f0dc'); E(ctx, 86, 30, 12, 12, '#1d3a78');
  // Montañas nevadas
  P(ctx, [[0, 152], [0, 112], [38, 76], [64, 98], [96, 64], [140, 110], [168, 92], [212, 130], [260, 152]], '#5f7fbd');
  P(ctx, [[38, 76], [52, 96], [44, 94], [38, 88], [30, 98], [24, 92]], '#eef5ff'); P(ctx, [[96, 64], [112, 86], [102, 84], [96, 78], [86, 90], [78, 84]], '#eef5ff');
  P(ctx, [[212, 152], [260, 100], [298, 122], [342, 72], [392, 106], [430, 84], [480, 118], [480, 152]], '#6f8fc9');
  P(ctx, [[342, 72], [360, 96], [350, 94], [342, 86], [332, 98], [324, 92]], '#f2f8ff'); P(ctx, [[430, 84], [446, 102], [436, 100], [430, 94], [420, 104], [412, 98]], '#f2f8ff');
  E(ctx, 244, 152, 150, 30, '#dbe8f8'); E(ctx, 70, 158, 130, 22, '#e7f1fd');
  // Pinos nevados a la izquierda
  const pine = (x, base, h) => {
    for (let k = 0; k < 3; k++) {
      const y = base - k * h * 0.28, w = h * 0.46 * (1 - k * 0.2);
      P(ctx, [[x, y - h * 0.46], [x + w, y], [x - w, y]], k ? '#2f615c' : '#3a7269');
      P(ctx, [[x, y - h * 0.46], [x + w * 0.42, y - h * 0.18], [x, y - h * 0.28], [x - w * 0.5, y - h * 0.1]], '#eef5ff');
    }
    R(ctx, x - 3, base - 6, 6, 8, '#5a4030');
  };
  pine(22, 156, 72); pine(52, 160, 52); pine(80, 154, 40); pine(150, 152, 34);
  // Iglú
  E(ctx, 416, 152, 46, 40, '#ffffff'); R(ctx, 370, 150, 92, 6, '#dbe8f8');
  for (let r = 0; r < 6; r++) { const y = 116 + r * 7; R(ctx, 376 + r * 4, y, 80 - r * 8, 1, '#c3d8ef'); for (let x = 382 + r * 4 + (r % 2) * 10; x < 454 - r * 4; x += 20) R(ctx, x, y, 1, 7, '#c3d8ef'); }
  E(ctx, 396, 152, 15, 20, '#3d6aa8'); R(ctx, 384, 144, 24, 8, '#3d6aa8'); E(ctx, 394, 138, 16, 14, 'rgba(120,200,255,.25)');
  R(ctx, 410, 136, 7, 9, '#ffd166'); R(ctx, 412, 138, 3, 5, '#fff3c4');
  R(ctx, 454, 108, 2, 20, '#5a4030'); R(ctx, 449, 104, 12, 5, '#7d9bd6');
  // Suelo helado
  R(ctx, 0, 150, 480, 120, '#e9f3ff'); R(ctx, 0, 150, 480, 4, '#ffffff'); R(ctx, 0, 154, 480, 2, '#c6dcf2');
  for (let i = 0; i < 18; i++) { const x = Math.floor(rng() * 480), y = 162 + Math.floor(rng() * 100); E(ctx, x, y, 26 + rng() * 40, 5 + rng() * 5, 'rgba(190,215,245,.4)'); }
  // Lago helado
  E(ctx, 150, 214, 82, 24, '#9fd0f0'); E(ctx, 150, 212, 76, 20, '#c2e5fb'); E(ctx, 150, 210, 66, 15, '#d9f0ff');
  R(ctx, 104, 208, 26, 2, '#ffffff'); R(ctx, 150, 220, 34, 2, '#eef9ff'); R(ctx, 186, 204, 18, 2, '#ffffff'); R(ctx, 124, 226, 20, 1, '#8fc4ea');
  // Pesca sobre hielo
  E(ctx, 268, 210, 10, 4, '#3d6aa8'); R(ctx, 266, 196, 2, 14, '#8a6a48'); R(ctx, 268, 193, 10, 2, '#8a6a48'); R(ctx, 277, 195, 1, 14, '#d9e5f2');
  // Copos y huellitas
  for (let i = 0; i < 12; i++) { const x = 40 + i * 12, y = 236 + Math.sin(i) * 6; E(ctx, x, y, 2, 1.4, '#b9d4ee'); }
}

// ---------- PARQUE ----------
function paintParque(ctx) {
  const rng = mulberry32(hashString('parque'));
  vgrad(ctx, 0, 0, 480, 152, [[0, '#6fbfef'], [0.6, '#b5e4ff'], [1, '#e6f8ff']]);
  E(ctx, 412, 34, 34, 34, 'rgba(255,240,170,.35)'); E(ctx, 412, 34, 20, 20, '#ffe98a');
  cloud(ctx, 46, 30, 2, '#ffffff', '#d8ecf8'); cloud(ctx, 190, 18, 1.4, '#ffffff', '#d8ecf8'); cloud(ctx, 288, 44, 1.8, '#ffffff', '#d8ecf8');
  // Pájaros
  const bird = (x, y) => { R(ctx, x, y, 3, 1, '#4a5a6a'); R(ctx, x - 2, y - 1, 2, 1, '#4a5a6a'); R(ctx, x + 3, y - 1, 2, 1, '#4a5a6a'); };
  bird(150, 38); bird(164, 30); bird(138, 28);
  // Colinas y árboles del fondo
  E(ctx, 70, 158, 150, 50, '#7fc97a'); E(ctx, 400, 160, 170, 44, '#74c070');
  for (let i = 0; i < 10; i++) { const x = 14 + i * 51 + (i % 2) * 8; tree(ctx, x, 152, 60 + (i % 3) * 12, '#5aa858', '#72bd68', '#7a5638'); }
  E(ctx, 250, 154, 190, 16, '#6dbb6a');
  // Fuente
  R(ctx, 404, 138, 56, 14, '#b9c4cc'); R(ctx, 400, 134, 64, 7, '#dbe3e8'); R(ctx, 406, 146, 52, 3, '#98a6b0');
  R(ctx, 425, 108, 14, 28, '#cfd8de'); R(ctx, 422, 116, 20, 5, '#dbe3e8');
  R(ctx, 412, 100, 40, 8, '#dbe3e8'); R(ctx, 416, 98, 32, 3, '#f2f7fa'); R(ctx, 428, 92, 8, 8, '#cfd8de'); R(ctx, 430, 86, 4, 7, '#eef5f8');
  R(ctx, 408, 136, 48, 4, '#7fd0ee'); R(ctx, 414, 134, 6, 3, '#c2ecfb'); R(ctx, 444, 135, 5, 2, '#c2ecfb');
  R(ctx, 418, 108, 2, 10, '#bfe6f7'); R(ctx, 428, 106, 2, 12, '#d6f2fc'); R(ctx, 440, 108, 2, 10, '#bfe6f7');
  // Farola
  R(ctx, 22, 92, 5, 60, '#3d5a4c'); R(ctx, 18, 150, 13, 4, '#2f473c'); R(ctx, 14, 80, 21, 14, '#fff3b0'); R(ctx, 16, 82, 17, 10, '#ffe98a'); P(ctx, [[10, 80], [24, 70], [38, 80]], '#3d5a4c'); E(ctx, 24, 88, 18, 14, 'rgba(255,240,160,.25)');
  // Césped
  R(ctx, 0, 150, 480, 120, '#7cc978'); R(ctx, 0, 150, 480, 4, '#93db8c');
  for (let i = 0; i < 40; i++) { const x = Math.floor(rng() * 480), y = 160 + Math.floor(rng() * 104); R(ctx, x, y, 2 + Math.floor(rng() * 3), 2, 'rgba(90,170,90,.35)'); R(ctx, x + 1, y - 2, 1, 2, 'rgba(60,140,70,.4)'); }
  // Sendero de piedras
  for (let i = 0; i < 11; i++) { const y = 166 + i * 10, x = 60 + i * 36; E(ctx, x, y, 20, 5, '#e8d8b0'); E(ctx, x, y - 1, 18, 4, '#f6ead0'); }
  // Parterre de flores
  for (let i = 0; i < 26; i++) {
    const x = 350 + Math.floor(rng() * 120), y = 186 + Math.floor(rng() * 52);
    if (Math.hypot(x - 365, y - 225) < 24) continue;
    R(ctx, x, y, 1, 4, '#4f9e5a'); const c = ['#ff8e9e', '#ffd166', '#ffffff', '#c7a0ea', '#ff9f5a'][i % 5];
    R(ctx, x - 1, y - 2, 3, 2, c); R(ctx, x, y - 3, 1, 1, '#ffe98a');
  }
  E(ctx, 60, 236, 48, 10, '#6dbb6a'); E(ctx, 420, 250, 54, 10, '#6dbb6a');
  // Arbusto
  E(ctx, 462, 176, 18, 14, '#5aa858'); E(ctx, 452, 180, 12, 10, '#6fc46a'); R(ctx, 458, 170, 3, 3, '#ff8e9e'); R(ctx, 464, 174, 3, 3, '#ffd166');
}

// ---------- CASTILLO ----------
function paintCastillo(ctx) {
  const rng = mulberry32(hashString('castillo'));
  R(ctx, 0, 0, 480, 152, '#a8947e');
  // Muros de piedra
  for (let y = 0, row = 0; y < 152; y += 19, row++) {
    R(ctx, 0, y, 480, 1, '#8c7864');
    for (let x = (row % 2) * 26; x < 480; x += 52) { R(ctx, x, y, 1, 19, '#8c7864'); if (rng() < 0.35) R(ctx, x + 4 + Math.floor(rng() * 36), y + 3 + Math.floor(rng() * 10), 10, 5, 'rgba(255,255,255,.06)'); }
  }
  // Columnas laterales
  for (const px of [0, 458]) { R(ctx, px, 0, 22, 152, '#c2b098'); R(ctx, px + 2, 0, 4, 152, '#dccdb8'); R(ctx, px + 16, 0, 5, 152, '#9c8872'); R(ctx, px - 2, 0, 26, 10, '#b5a28a'); R(ctx, px - 2, 138, 26, 12, '#b5a28a'); }
  // Ventanales góticos
  const gwin = (x) => {
    R(ctx, x - 6, 26, 64, 96, '#cbb9a0'); R(ctx, x - 2, 20, 56, 6, '#cbb9a0'); P(ctx, [[x - 2, 20], [x + 26, 4], [x + 54, 20]], '#cbb9a0');
    P(ctx, [[x + 2, 22], [x + 26, 10], [x + 50, 22], [x + 50, 114], [x + 2, 114]], '#221d4e');
    R(ctx, x + 4, 96, 44, 16, '#3b3470'); R(ctx, x + 10, 88, 4, 10, '#191536'); R(ctx, x + 36, 88, 4, 10, '#191536'); R(ctx, x + 22, 78, 8, 34, '#191536');
    R(ctx, x + 24, 30, 2, 84, '#8f7d68'); R(ctx, x + 2, 66, 48, 2, '#8f7d68'); R(ctx, x + 24, 30, 3, 84, '#cbb9a0'); R(ctx, x + 2, 66, 48, 3, '#cbb9a0');
    R(ctx, x + 40, 34, 3, 3, '#ffe9b0'); R(ctx, x + 12, 42, 2, 2, '#ffe9b0'); R(ctx, x + 18, 56, 2, 2, '#c9d6ff');
    R(ctx, x - 10, 122, 72, 8, '#b5a28a'); R(ctx, x - 10, 129, 72, 3, '#8c7864');
  };
  gwin(48); gwin(382);
  // Estandartes
  const banner = (x, c, emblem) => {
    R(ctx, x - 12, 18, 42, 5, '#d9a441'); R(ctx, x - 10, 23, 38, 62, c); R(ctx, x - 10, 23, 4, 62, 'rgba(255,255,255,.14)'); R(ctx, x + 24, 23, 4, 62, 'rgba(0,0,0,.18)');
    P(ctx, [[x - 10, 85], [x + 9, 74], [x + 28, 85], [x + 28, 92], [x - 10, 92]], c); R(ctx, x - 13, 90, 44, 3, '#d9a441');
    E(ctx, x + 9, 50, 12, 12, 'rgba(0,0,0,.15)'); R(ctx, x + 5, 44, 8, 2, '#f6d67a'); R(ctx, x + 3, 40, 3, 4, '#f6d67a'); R(ctx, x + 12, 40, 3, 4, '#f6d67a'); R(ctx, x + 6, 48, 2, 2, c); R(ctx, x + 10, 48, 2, 2, c); R(ctx, x + 8, 52, 2, 2, '#f6d67a');
    if (emblem) R(ctx, x + 1, 58, 16, 2, '#f6d67a');
  };
  banner(228, '#a8323e', true); banner(300, '#3d5a8c', false);
  // Antorchas
  for (const tx of [148, 360]) { R(ctx, tx - 4, 62, 8, 4, '#5a4636'); R(ctx, tx - 2, 66, 4, 14, '#6e5644'); R(ctx, tx - 6, 58, 12, 5, '#4a3a2c'); }
  // Lámpara de araña
  R(ctx, 256, 0, 3, 14, '#5a4636'); R(ctx, 240, 14, 36, 4, '#d9a441'); R(ctx, 232, 18, 52, 3, '#b9862f');
  for (let i = 0; i < 5; i++) { const x = 236 + i * 11; R(ctx, x, 10, 4, 9, '#fff3d0'); R(ctx, x - 1, 8, 6, 2, '#d9a441'); R(ctx, x + 1, 5, 2, 3, '#ffcf6b'); }
  R(ctx, 256, 18, 2, 8, '#d9a441'); R(ctx, 252, 26, 10, 5, '#ffd166');
  // Suelo de losas y alfombra
  R(ctx, 0, 150, 480, 120, '#8b7a68'); R(ctx, 0, 150, 480, 4, '#b3a08a');
  for (let y = 154, row = 0; y < 270; y += 22, row++) for (let x = (row % 2) * 30 - 30; x < 480; x += 60) { ctx.strokeStyle = '#756553'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, 60, 22); if ((Math.floor(x / 60) + row) % 3 === 0) R(ctx, x + 2, y + 2, 56, 19, 'rgba(255,255,255,.04)'); }
  R(ctx, 186, 150, 108, 120, '#8f2f3a'); R(ctx, 186, 150, 6, 120, '#d9a441'); R(ctx, 288, 150, 6, 120, '#d9a441'); R(ctx, 204, 150, 72, 120, '#a83a44');
  for (let y = 166; y < 270; y += 26) { R(ctx, 204, y, 72, 2, '#d9a441'); P(ctx, [[232, y + 8], [244, y + 14], [232, y + 20], [220, y + 14]], '#d9a441'); R(ctx, 230, y + 12, 4, 4, '#8f2f3a'); }
  // Escudo y lanza decorativos en la pared
  E(ctx, 298, 150, 14, 16, '#5d4a72'); R(ctx, 297, 134, 2, 30, '#e3d8c4'); P(ctx, [[297, 128], [301, 136], [297, 134], [293, 136]], '#cfd6e0');
}

// ---------- CIELO ----------
function paintCielo(ctx) {
  const rng = mulberry32(hashString('cielo'));
  vgrad(ctx, 0, 0, 480, 152, [[0, '#ffc6e6'], [0.4, '#e4bcf7'], [0.75, '#bcd6ff'], [1, '#d8ecff']]);
  stars(ctx, rng, 45, 90, ['#ffffff', '#fff1b8', '#ffd6f2']);
  // Arcoíris tenue
  ['#ff9aa2', '#ffd166', '#9ff0b8', '#8fd3ff', '#b9a8ff'].forEach((c, i) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.22; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(70, 190, 150 + i * 8, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke(); });
  ctx.globalAlpha = 1;
  // Nubes
  cloud(ctx, 40, 94, 2.2, '#fff6fc', '#f0d4f0'); cloud(ctx, 300, 24, 2.2, '#ffffff', '#f2dcf7'); cloud(ctx, 420, 84, 1.6, '#fff6fc', '#f0d4f0');
  // Isla flotante derecha
  P(ctx, [[392, 112], [470, 108], [480, 120], [480, 140], [452, 148], [440, 170], [424, 152], [402, 146], [388, 128]], '#b48fd8');
  P(ctx, [[392, 112], [470, 108], [480, 120], [480, 126], [388, 130]], '#d9c0f2');
  E(ctx, 436, 112, 44, 8, '#a4f0d4'); E(ctx, 436, 110, 38, 5, '#c4f7e2');
  R(ctx, 420, 78, 4, 30, '#7a5a9a'); E(ctx, 422, 74, 16, 12, '#b9a0e8'); E(ctx, 410, 78, 10, 8, '#d0bcf5'); E(ctx, 432, 78, 9, 8, '#c3aaf0');
  R(ctx, 448, 88, 3, 20, '#7a5a9a'); E(ctx, 449, 84, 11, 9, '#f7b8d8'); E(ctx, 443, 88, 7, 6, '#ffd1e8');
  for (let i = 0; i < 5; i++) R(ctx, 398 + i * 16, 116 + (i % 2) * 2, 3, 4, i % 2 ? '#ffd166' : '#ff9ec4');
  // Cascada
  R(ctx, 438, 132, 10, 30, '#9fe0ff'); R(ctx, 440, 132, 3, 30, '#ffffff'); R(ctx, 446, 138, 2, 22, '#cdf1ff');
  E(ctx, 444, 164, 16, 5, 'rgba(190,235,255,.65)'); E(ctx, 444, 168, 10, 3, 'rgba(255,255,255,.7)');
  // Isla flotante izquierda
  P(ctx, [[0, 118], [24, 110], [74, 114], [94, 126], [78, 140], [62, 162], [48, 146], [28, 142], [0, 136]], '#b48fd8');
  P(ctx, [[0, 118], [24, 110], [74, 114], [94, 126], [80, 128], [0, 128]], '#d9c0f2');
  E(ctx, 40, 114, 42, 7, '#a4f0d4'); E(ctx, 40, 112, 36, 4, '#c4f7e2');
  R(ctx, 30, 82, 4, 28, '#7a5a9a'); E(ctx, 32, 78, 15, 12, '#b9a0e8'); E(ctx, 20, 82, 9, 8, '#d0bcf5'); E(ctx, 42, 82, 9, 8, '#c3aaf0');
  R(ctx, 14, 96, 3, 16, '#7a5a9a'); R(ctx, 10, 94, 12, 4, '#ffd166');
  // Nubes bajas
  cloud(ctx, 350, 190, 1.8, 'rgba(255,255,255,.55)', 'rgba(230,210,245,.4)'); cloud(ctx, 20, 238, 1.6, 'rgba(255,255,255,.45)', 'rgba(230,210,245,.3)');
  // Suelo de nubes y mármol
  R(ctx, 0, 150, 480, 120, '#ecdcff'); R(ctx, 0, 150, 480, 4, '#fbf2ff'); R(ctx, 0, 154, 480, 2, '#cdb8ec');
  for (let y = 162, row = 0; y < 270; y += 26, row++) for (let x = (row % 2) * 32 - 32; x < 480; x += 64) {
    if ((Math.floor((x + 32) / 64) + row) % 2 === 0) R(ctx, x + 1, y + 1, 62, 24, '#e3d0fb');
    R(ctx, x + (row % 3) * 20 + 10, y + 8 + (row % 2) * 8, 3, 3, '#ffffff'); R(ctx, x + (row % 2) * 30 + 28, y + 16, 2, 2, '#ffd6f2');
  }
  // Charquitos de nube
  E(ctx, 90, 250, 70, 12, 'rgba(255,255,255,.55)'); E(ctx, 400, 258, 80, 12, 'rgba(255,255,255,.5)'); E(ctx, 240, 172, 60, 6, 'rgba(255,255,255,.35)');
  // Farolillos flotantes
  for (const [x, y, c] of [[120, 120, '#ffd166'], [212, 70, '#ffb3d9'], [338, 136, '#9fe8ff'], [146, 160, '#ffd166']]) { R(ctx, x, y, 6, 8, c); R(ctx, x + 1, y - 2, 4, 2, '#fff3d0'); R(ctx, x + 1, y + 1, 2, 4, '#fff9e0'); E(ctx, x + 3, y + 4, 8, 8, 'rgba(255,240,200,.2)'); }
}

// ---------- INFIERNO ----------
function paintInfierno(ctx) {
  const rng = mulberry32(hashString('infierno'));
  vgrad(ctx, 0, 0, 480, 152, [[0, '#190b15'], [0.45, '#4c1622'], [0.8, '#8f2a22'], [1, '#d0522a']]);
  // Volcán
  P(ctx, [[60, 152], [150, 58], [176, 58], [196, 80], [232, 112], [290, 152]], '#2b1721');
  P(ctx, [[150, 58], [176, 58], [168, 66], [158, 66]], '#3a1e2a');
  E(ctx, 163, 58, 13, 5, '#ff9a3c'); E(ctx, 163, 56, 8, 3, '#ffd166');
  const lavaPath = (pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
  lavaPath([[160, 62], [166, 86], [142, 104], [156, 124], [140, 142], [148, 152]], '#ff7a2a', 4);
  lavaPath([[168, 62], [176, 88], [196, 100], [188, 122], [212, 140], [216, 152]], '#ff8f3a', 3);
  lavaPath([[160, 62], [166, 86], [142, 104], [156, 124], [140, 142], [148, 152]], '#ffd166', 1.5);
  E(ctx, 160, 58, 40, 30, 'rgba(255,140,60,.22)');
  // Montañas y nubes de humo
  P(ctx, [[290, 152], [334, 94], [360, 112], [402, 66], [442, 106], [480, 88], [480, 152]], '#241420');
  P(ctx, [[402, 66], [418, 90], [408, 86], [402, 80], [392, 92], [384, 86]], '#5a2630');
  cloud(ctx, 60, 30, 2, '#3a1c28', '#2a131d'); cloud(ctx, 300, 16, 2.2, '#331925', '#24111a'); cloud(ctx, 220, 44, 1.4, '#3a1c28', '#2a131d');
  // Grietas luminosas en los riscos
  P(ctx, [[0, 152], [0, 96], [26, 118], [40, 146], [30, 152]], '#1c0f17'); P(ctx, [[480, 152], [480, 104], [452, 124], [444, 152]], '#1c0f17');
  for (const pts of [[[8, 100], [16, 118], [10, 136], [20, 148]], [[462, 110], [474, 128], [466, 146]]]) lavaPath(pts, '#ff8a3c', 2);
  // Río de lava en la lejanía
  R(ctx, 0, 140, 480, 12, '#c2441f'); R(ctx, 0, 141, 480, 4, '#ff8a3c'); R(ctx, 0, 143, 480, 2, '#ffd166');
  for (let i = 0; i < 16; i++) R(ctx, Math.floor(rng() * 470), 141 + Math.floor(rng() * 4), 8 + Math.floor(rng() * 14), 1, '#ffe08a');
  // Suelo de basalto
  R(ctx, 0, 150, 480, 120, '#382731'); R(ctx, 0, 150, 480, 4, '#4d333f');
  for (let i = 0; i < 90; i++) R(ctx, Math.floor(rng() * 480), 158 + Math.floor(rng() * 106), 3 + Math.floor(rng() * 8), 2, rng() < 0.5 ? '#2f2029' : '#44303c');
  // Grietas de lava serpenteantes
  lavaPath([[24, 172], [60, 186], [48, 206], [84, 224], [70, 248], [96, 266]], '#2a161c', 6);
  lavaPath([[24, 172], [60, 186], [48, 206], [84, 224], [70, 248], [96, 266]], '#ff7a2a', 3);
  lavaPath([[24, 172], [60, 186], [48, 206], [84, 224], [70, 248], [96, 266]], '#ffd166', 1);
  lavaPath([[392, 164], [420, 180], [410, 198], [446, 214], [438, 240], [462, 262]], '#2a161c', 6);
  lavaPath([[392, 164], [420, 180], [410, 198], [446, 214], [438, 240], [462, 262]], '#ff8a3c', 3);
  lavaPath([[392, 164], [420, 180], [410, 198], [446, 214], [438, 240], [462, 262]], '#ffe08a', 1);
  lavaPath([[160, 190], [196, 200], [224, 196], [252, 208], [284, 204]], '#ff7a2a', 2);
  lavaPath([[160, 190], [196, 200], [224, 196], [252, 208], [284, 204]], '#ffd166', 0.8);
  // Rocas de obsidiana
  P(ctx, [[330, 160], [346, 142], [364, 160]], '#1b1018'); P(ctx, [[356, 162], [368, 150], [382, 162]], '#241620');
  P(ctx, [[120, 164], [132, 150], [146, 164]], '#1b1018'); R(ctx, 130, 154, 2, 6, '#5a3a4a');
  // Charcos de lava
  E(ctx, 300, 252, 40, 9, '#8f2e1c'); E(ctx, 300, 252, 34, 6, '#ff7a2a'); E(ctx, 294, 251, 16, 3, '#ffd166');
  E(ctx, 150, 168, 22, 5, 'rgba(255,140,60,.25)');
}

// ---------- HOSPITAL ----------
function paintHospital(ctx) {
  const rng = mulberry32(hashString('hospital'));
  R(ctx, 0, 0, 480, 152, '#e9f7f5'); R(ctx, 0, 0, 480, 30, '#c9ebe7'); R(ctx, 0, 30, 480, 3, '#a5ded8');
  for (let x = 20; x < 480; x += 40) R(ctx, x, 0, 2, 30, 'rgba(255,255,255,.35)');
  R(ctx, 0, 94, 480, 58, '#8fd3cd'); R(ctx, 0, 92, 480, 4, '#5db5ae'); R(ctx, 0, 146, 480, 7, '#4a9e98');
  for (let x = 0; x < 480; x += 24) R(ctx, x, 96, 2, 50, '#7cc6c0'); for (let y = 118; y < 146; y += 24) R(ctx, 0, y, 480, 2, '#7cc6c0');
  // Ventana
  R(ctx, 344, 12, 104, 78, '#ffffff'); R(ctx, 348, 16, 96, 70, '#8fd3ff');
  vgrad(ctx, 348, 16, 96, 70, [[0, '#87cdf7'], [1, '#d9f2ff']]); R(ctx, 396, 38, 14, 14, '#ffe58a'); cloud(ctx, 358, 30, 1.2, '#ffffff', '#d9ecf7'); E(ctx, 400, 88, 50, 14, '#7fc97a');
  R(ctx, 396, 16, 3, 70, '#ffffff'); R(ctx, 348, 50, 96, 3, '#ffffff'); R(ctx, 340, 88, 112, 7, '#d0e9e6');
  for (let x = 350; x < 440; x += 8) R(ctx, x, 13, 5, 6, '#bfe4e1');
  // Cruz médica
  R(ctx, 240, 26, 44, 44, '#ffffff'); R(ctx, 240, 26, 44, 4, '#cdeeea'); R(ctx, 258, 33, 8, 30, '#45b8ae'); R(ctx, 247, 44, 30, 8, '#45b8ae'); R(ctx, 259, 34, 3, 28, '#7fe0d6'); R(ctx, 248, 45, 28, 3, '#7fe0d6');
  // Reloj
  E(ctx, 186, 46, 16, 16, '#4a6a6e'); E(ctx, 186, 46, 13, 13, '#ffffff'); R(ctx, 185, 36, 2, 11, '#33474a'); R(ctx, 186, 45, 8, 2, '#33474a'); R(ctx, 185, 45, 3, 3, '#e87474');
  // Póster
  R(ctx, 300, 34, 38, 48, '#fff6d8'); R(ctx, 300, 34, 38, 7, '#ffd166'); E(ctx, 319, 58, 9, 8, '#f0a860'); R(ctx, 310, 50, 4, 5, '#f0a860'); R(ctx, 324, 50, 4, 5, '#f0a860'); R(ctx, 315, 56, 2, 2, '#5a3a2a'); R(ctx, 321, 56, 2, 2, '#5a3a2a'); R(ctx, 308, 70, 22, 2, '#c9b88a'); R(ctx, 311, 75, 16, 2, '#c9b88a');
  // Vitrina de instrumental
  R(ctx, 14, 66, 108, 86, '#b9e4e0'); R(ctx, 18, 70, 100, 46, '#e6fbf9'); R(ctx, 18, 70, 100, 6, '#8fd3cd');
  R(ctx, 18, 118, 100, 2, '#7cc6c0'); R(ctx, 18, 132, 100, 2, '#7cc6c0'); R(ctx, 64, 70, 2, 46, '#8fd3cd');
  // Jars y material
  for (let i = 0; i < 4; i++) { const x = 24 + i * 23; R(ctx, x, 88, 14, 20, '#ffffff'); R(ctx, x, 84, 14, 5, '#8fd3cd'); R(ctx, x + 2, 94, 10, 10, ['#ff9e9e', '#ffd166', '#7fd8ee', '#9fe0a8'][i]); R(ctx, x + 4, 97, 4, 3, 'rgba(255,255,255,.6)'); }
  R(ctx, 24, 122, 26, 8, '#ffffff'); R(ctx, 28, 124, 18, 3, '#ff9e9e'); R(ctx, 56, 122, 24, 8, '#ffffff'); R(ctx, 60, 124, 16, 3, '#7fd8ee'); R(ctx, 86, 132, 28, 16, '#ffffff');
  R(ctx, 94, 136, 12, 2, '#ff9e9e'); R(ctx, 98, 132, 4, 10, '#ff9e9e');
  // Suero
  R(ctx, 132, 108, 3, 44, '#8fa4b8'); R(ctx, 126, 150, 15, 4, '#6f8498'); R(ctx, 126, 106, 16, 2, '#8fa4b8'); R(ctx, 130, 108, 10, 16, '#e8f8ff'); R(ctx, 132, 118, 6, 6, '#bfe8ff'); R(ctx, 135, 124, 1, 16, '#7fd8ee');
  // Suelo de vinilo
  R(ctx, 0, 150, 480, 120, '#d6eae7'); R(ctx, 0, 150, 480, 4, '#b2d8d4');
  for (let y = 152, row = 0; y < 270; y += 22, row++) { R(ctx, 0, y, 480, 1, '#bcdcd8'); for (let x = (row % 2) * 40; x < 480; x += 80) R(ctx, x, y, 1, 22, '#bcdcd8'); }
  R(ctx, 176, 174, 128, 96, '#bfe8e1'); R(ctx, 180, 174, 120, 96, '#d4f3ee'); R(ctx, 176, 174, 5, 96, '#7fd0c4'); R(ctx, 299, 174, 5, 96, '#7fd0c4');
  R(ctx, 198, 198, 84, 1, '#a8ddd5'); // brillo
  E(ctx, 230, 252, 44, 8, '#c7ece6'); E(ctx, 230, 252, 36, 5, '#dcf7f2');
  for (let i = 0; i < 18; i++) { const x = Math.floor(rng() * 480), y = 160 + Math.floor(rng() * 100); R(ctx, x, y, 2, 2, 'rgba(255,255,255,.4)'); }
}

const PAINTERS = { casa: paintCasa, callejon: paintCallejon, cementerio: paintCementerio, 'polo-norte': paintPoloNorte, parque: paintParque, castillo: paintCastillo, cielo: paintCielo, infierno: paintInfierno, hospital: paintHospital };

// Dibuja el fondo estático de un escenario en coordenadas lógicas 480x270.
export function paintBackground(ctx, scenarioId) {
  (PAINTERS[scenarioId] || paintCasa)(ctx);
}

// Miniatura para el selector de escenarios (lienzo 480x270, el CSS lo reduce).
export function drawScenarioThumb(canvas, scenarioId) {
  canvas.width = 480; canvas.height = 270;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  paintBackground(ctx, scenarioId);
}
