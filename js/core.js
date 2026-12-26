// Núcleo: utilidades, constantes y registro de eventos.
export const SAVE_VERSION = 1;
export const MIN_PER_DAY = 1440;
export const SPEED_MIN_PER_SEC = 2.6; // a velocidad 1x

export const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const deepClone = (o) => JSON.parse(JSON.stringify(o));
export const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
export const round2 = (n) => Math.round(n * 100) / 100;

export function hashString(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function mulberry32(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let _uidCounter = 1;
export function genId(prefix, state) {
  let n = state?.nextIds ? (state.nextIds[prefix] || 1) : _uidCounter++;
  if (state?.nextIds) state.nextIds[prefix] = n + 1;
  return `${prefix}_${n}_${Math.floor(Math.random() * 46656).toString(36)}`;
}

export const dayOf = (state) => Math.floor(state.totalMinutes / MIN_PER_DAY) + 1;
export const timeOfDay = (state) => ((state.totalMinutes % MIN_PER_DAY) + MIN_PER_DAY) % MIN_PER_DAY;
export const ageDays = (state, cat) => Math.max(0, (state.totalMinutes - cat.birthMinute) / MIN_PER_DAY);

export function fmtTime(mins) {
  const m = ((Math.floor(mins) % MIN_PER_DAY) + MIN_PER_DAY) % MIN_PER_DAY;
  const h = Math.floor(m / 60), mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
export function fmtDayTime(state, mins = state.totalMinutes) {
  const d = Math.floor(mins / MIN_PER_DAY) + 1;
  return `Día ${d} · ${fmtTime(mins)}`;
}
export function fmtMoney(n) { return `${Math.round(n)}`; }
export function fmtAge(days) {
  const d = Math.floor(days);
  if (d < 1) return 'Recién nacido';
  if (d < 30) return `${d} día${d === 1 ? '' : 's'}`;
  const m = Math.floor(d / 30);
  return `${m} mes${m === 1 ? '' : 'es'}`;
}
export function fmtDuration(mins) {
  if (mins < 60) return `${Math.max(1, Math.round(mins))} min`;
  const h = Math.floor(mins / 60), m = Math.round(mins % 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}
export function phaseOf(state) {
  const t = timeOfDay(state) / 60;
  if (t < 5.5) return 'noche';
  if (t < 7.5) return 'amanecer';
  if (t < 18.5) return 'dia';
  if (t < 20.5) return 'atardecer';
  return 'noche';
}

export function addLog(state, { type = 'info', icon = '•', text, silent = false, toastType = null }) {
  if (!state.log) state.log = [];
  const entry = { id: state.nextIds?.log || Date.now(), day: dayOf(state), time: fmtTime(timeOfDay(state)), minute: state.totalMinutes, type, icon, text };
  state.log.unshift(entry);
  if (state.nextIds) state.nextIds.log = (state.nextIds.log || 1) + 1;
  if (state.log.length > 220) state.log.length = 220;
  if (!silent) pushToast(state, text, toastType || toastTypeFor(type), icon);
  return entry;
}
function toastTypeFor(type) {
  return ({ buena: 'good', mala: 'bad', evento: 'event', cuidado: 'warn', amor: 'love', dinero: 'money' })[type] || 'info';
}
export function pushToast(state, text, type = 'info', icon = '✨') {
  if (!state._toasts) state._toasts = [];
  state._toasts.push({ id: Math.random().toString(36).slice(2), text, type, icon, at: Date.now() });
  if (state._toasts.length > 8) state._toasts.splice(0, state._toasts.length - 8);
}

export const SAVE_SLOTS = 3;
const slotKey = (i) => `gativerso_save_${i}`;
export function readSlot(i) {
  if (i < 0 || i >= SAVE_SLOTS) return null;
  try {
    const raw = localStorage.getItem(slotKey(i));
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !Array.isArray(data.cats) || !data.scenarioId) return null;
    return data;
  } catch { return null; }
}
export function writeSlot(i, data) {
  if (i < 0 || i >= SAVE_SLOTS) return false;
  try { localStorage.setItem(slotKey(i), JSON.stringify(data)); return true; } catch { return false; }
}
export function removeSlot(i) {
  if (i < 0 || i >= SAVE_SLOTS) return false;
  try { localStorage.removeItem(slotKey(i)); return true; } catch { return false; }
}
export function listSlots() {
  const out = [];
  for (let i = 0; i < SAVE_SLOTS; i++) { const data = readSlot(i); if (data) out.push({ slot: i, data }); }
  return out;
}
export function latestSlot() {
  const all = listSlots();
  if (!all.length) return null;
  all.sort((a, b) => (b.data.savedAt || b.data.updatedAt || 0) - (a.data.savedAt || a.data.updatedAt || 0));
  return all[0].slot;
}

export function loadSettings() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem('gativerso_settings') || '{}'); } catch { /* noop */ }
  return { music: true, sfx: true, autosave: true, particles: true, ...s };
}
export function saveSettings(s) { try { localStorage.setItem('gativerso_settings', JSON.stringify(s)); } catch { /* noop */ } }

export function relLabel(score) {
  if (score >= 70) return 'Alma gemela';
  if (score >= 45) return 'Mejor amigo';
  if (score >= 20) return 'Amigo';
  if (score <= -50) return 'Enemigo';
  if (score <= -20) return 'Rival';
  return 'Conocido';
}
