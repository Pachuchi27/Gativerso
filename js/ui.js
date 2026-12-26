// Interfaz, render del mundo, controles y ciclo principal de Gativerso.
import {
  SAVE_SLOTS, MIN_PER_DAY, SPEED_MIN_PER_SEC, clamp, readSlot, writeSlot, removeSlot, listSlots, latestSlot,
  loadSettings, saveSettings, fmtTime, fmtDuration, fmtMoney, fmtDayTime, dayOf, timeOfDay, phaseOf, ageDays, fmtAge
} from './core.js';
import { SCENARIOS, SCENARIO_MAP, WEATHERS, EVENTS } from './content.js';
import {
  BREEDS, MESTIZO, BREED_LIST, FACILITIES, FACILITY_LIST, SHOP_ITEMS, CONDITIONS, INTAKE_KINDS, TRAITS, STAGES, getBreed, PREF_LABELS
} from './data.js';
import {
  createNewGame, serializeState, prepareLoadedState, tick, capacityOf, avgHappiness, avgHealth,
  fillAllBowls, cleanAllLitters, startCampaign, fillFacility, cleanLitter, upgradeFacility, upgradeCost,
  sellValue, removeFacility, moveFacility, placeFacility, canPlaceAt, petCat, brushCat, feedCat, giveSnack,
  playWithCat, diagnoseCat, treatCat, claimMission, approveAdoption, rejectVisitor, acceptIntake, rejectIntake,
  buyItem, resolveEvent, visitorCandidates, visitorMatch, eligibleForAdoption
} from './engine.js';
import { getStage, ageText, weightKg, relationList, hasStation, playFacilities, scratchFacilities, restFacilities } from './cats.js';
import { phenotypeTags, genotypeSummary, randomGenotypeForBreed, getPhenotype } from './genetics.js';
import { drawWorld, drawCat, drawFacility, drawCatPortrait, hitTestCat, hitTestFacility, FACILITY_BOUNDS } from './art.js';
import { paintBackground, drawScenarioThumb } from './backgrounds.js';

// ==========================================================================
// Constantes y utilidades
// ==========================================================================
const $ = (sel, root = document) => root.querySelector(sel);
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ESC_MAP[c]);
const pct = (n) => `${clamp(Math.round(n), 0, 100)}%`;
const capFirst = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;

const VIEW_W = 480, VIEW_H = 270;
const VIEW = { minX: 28, maxX: 452, minY: 164, maxY: 240 };

const TABS = [
  { id: 'resumen', icon: '🏠', label: 'Refugio' },
  { id: 'gatos', icon: '🐾', label: 'Gatos' },
  { id: 'misiones', icon: '🎯', label: 'Misiones', badge: 'misiones' },
  { id: 'visitantes', icon: '🚪', label: 'Visitas', badge: 'visitas' },
  { id: 'tienda', icon: '🛒', label: 'Tienda' },
  { id: 'construir', icon: '🔨', label: 'Construir' },
  { id: 'salud', icon: '🩺', label: 'Salud', badge: 'salud' },
  { id: 'diario', icon: '📖', label: 'Diario' },
];
const TAB_MAP = Object.fromEntries(TABS.map(t => [t.id, t]));

const SCENARIO_SHELTER = {
  casa: 'Hogar Bigotes', callejon: 'Callejón Gatuno', cementerio: 'Refugio Luna', 'polo-norte': 'Refugio Aurora',
  parque: 'Pradera Feliz', castillo: 'Torre Bigotes', cielo: 'Islas Bigotes', infierno: 'Refugio Brasa', hospital: 'Clínica Maullido',
};

const NEED_DEFS = [
  { key: 'hunger', icon: '🍖', label: 'Hambre', color: '#ffb347', bad: 'low' },
  { key: 'thirst', icon: '💧', label: 'Sed', color: '#61b8e8', bad: 'low' },
  { key: 'energy', icon: '⚡', label: 'Energía', color: '#ffe066', bad: 'low' },
  { key: 'hygiene', icon: '🧼', label: 'Higiene', color: '#7fe0c3', bad: 'low' },
  { key: 'happiness', icon: '😊', label: 'Felicidad', color: '#ff9ec4', bad: 'low' },
  { key: 'health', icon: '❤️', label: 'Salud', color: '#ff6b7a', bad: 'low' },
  { key: 'stress', icon: '😰', label: 'Estrés', color: '#b58bff', bad: 'high' },
  { key: 'affection', icon: '💗', label: 'Afecto', color: '#ff8fb8', bad: 'low' },
  { key: 'bladder', icon: '🚽', label: 'Vejiga', color: '#c8b28c', bad: 'high' },
];
const TRAIT_MAP = Object.fromEntries(TRAITS.map(t => [t.id, t]));

const ORIGIN_LABEL = { inicio: 'Fundador', rescate: 'Rescatado', nacido: 'Nacido en el refugio' };
const PHASE_INFO = {
  noche: { icon: '🌙', label: 'noche' }, amanecer: { icon: '🌅', label: 'amanecer' },
  dia: { icon: '☀️', label: 'día' }, atardecer: { icon: '🌇', label: 'atardecer' },
};
const INV_META = {
  food: { icon: '🍖', name: 'Comida' }, water: { icon: '💧', name: 'Agua' }, medicine: { icon: '💊', name: 'Medicina' },
  snack: { icon: '🍪', name: 'Snacks' }, litter: { icon: '🪣', name: 'Arena' }, materials: { icon: '🔧', name: 'Materiales' },
};
const EVENT_FX_LABELS = {
  happiness: ['Felicidad', '😊'], stress: ['Estrés', '😰'], hygiene: ['Higiene', '🧼'], energyMul: ['Energía', '⚡'],
  thirstMul: ['Sed', '💧'], hungerMul: ['Hambre', '🍖'], health: ['Salud', '❤️'],
};
const STAT_DEFS = [
  ['adoptions', '🏡', 'Adopciones'], ['rescues', '🤲', 'Rescates'], ['births', '🐣', 'Gatitos nacidos'], ['litters', '💞', 'Camadas'],
  ['feeds', '🍖', 'Raciones servidas'], ['waters', '💧', 'Bebederos llenos'], ['cleanings', '🧹', 'Areneros limpios'], ['pets', '🐾', 'Mimos'],
  ['brushes', '🪮', 'Cepillados'], ['plays', '🧶', 'Juegos'], ['builds', '🔨', 'Instalaciones'], ['upgrades', '🔧', 'Mejoras'],
  ['diagnoses', '🩺', 'Diagnósticos'], ['treatments', '💊', 'Tratamientos'], ['missions', '🎯', 'Misiones'], ['events', '🎪', 'Eventos'],
  ['daysPlayed', '🌅', 'Días vividos'], ['conflicts', '😾', 'Conflictos'], ['totalEarned', '📈', 'Monedas ganadas'], ['totalSpent', '📉', 'Monedas gastadas'],
];

const MENU_BREEDS_DEMO = [
  { breedId: 'persa', sex: 'f', age: 60, x: 146, y: 236, activity: 'idle' },
  { breedId: 'siames', sex: 'm', age: 48, x: 206, y: 222, activity: 'idle' },
  { breedId: 'maine-coon', sex: 'm', age: 70, x: 262, y: 246, activity: 'idle' },
  { breedId: 'bengali', sex: 'f', age: 36, x: 318, y: 230, activity: 'idle' },
];

// ==========================================================================
// Ajustes y audio sintetizado (WebAudio, sin archivos externos)
// ==========================================================================
let settings = loadSettings();
let audioUnlocked = false;

const AudioSys = {
  ctx: null, master: null, musicTimer: null, step: 0,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = 0.85; this.master.connect(this.ctx.destination);
      } catch { this.ctx = null; return null; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  unlock() {
    audioUnlocked = true; this.ensure();
    if (settings.music) this.startMusic(); else this.stopMusic();
  },
  tone(freq, dur = 0.08, type = 'triangle', vol = 0.05, delay = 0, slideTo = null, attack = 0.008) {
    const ctx = this.ensure(); if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(this.master); osc.start(t0); osc.stop(t0 + dur + 0.03);
    } catch { /* audio no crítico */ }
  },
  sfx(name) {
    if (!settings.sfx || !audioUnlocked) return;
    switch (name) {
      case 'click': this.tone(520, 0.045, 'square', 0.022); break;
      case 'pop': this.tone(620, 0.06, 'triangle', 0.05, 0, 880); break;
      case 'good': this.tone(523.25, 0.09, 'triangle', 0.055); this.tone(659.25, 0.09, 'triangle', 0.055, 0.08); this.tone(783.99, 0.14, 'triangle', 0.06, 0.16); break;
      case 'love': this.tone(659.25, 0.08, 'sine', 0.06, 0, 880); this.tone(987.77, 0.12, 'sine', 0.05, 0.1); break;
      case 'coin': this.tone(987.77, 0.065, 'square', 0.032); this.tone(1318.5, 0.15, 'square', 0.032, 0.07); break;
      case 'error': this.tone(233, 0.12, 'sawtooth', 0.035, 0, 180); break;
      case 'warn': this.tone(392, 0.09, 'triangle', 0.045); this.tone(311, 0.14, 'triangle', 0.045, 0.1); break;
      case 'build': this.tone(196, 0.07, 'triangle', 0.07); this.tone(261.6, 0.1, 'triangle', 0.06, 0.08); this.tone(392, 0.14, 'triangle', 0.05, 0.16); break;
      case 'meow': this.tone(620, 0.13, 'triangle', 0.04, 0, 940); this.tone(880, 0.16, 'triangle', 0.032, 0.11, 560); break;
      case 'heal': this.tone(440, 0.1, 'sine', 0.05); this.tone(554.37, 0.1, 'sine', 0.05, 0.09); this.tone(659.25, 0.18, 'sine', 0.055, 0.18); break;
      default: this.tone(440, 0.05, 'triangle', 0.035);
    }
  },
  startMusic() {
    if (!settings.music || !audioUnlocked || this.musicTimer) return;
    const melody = [261.63, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0, 329.63, 293.66, 261.63, 329.63];
    this.step = 0;
    const beat = () => {
      if (!settings.music) { this.stopMusic(); return; }
      const ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
      const i = this.step++;
      const n = melody[i % melody.length];
      this.tone(n, 0.46, 'sine', 0.032);
      if (i % 4 === 0) this.tone(n / 2, 0.85, 'triangle', 0.024, 0.02);
      if (i % 8 === 3) this.tone(n * 1.5, 0.3, 'sine', 0.016, 0.2);
      if (i % 8 === 6) this.tone(n * 1.25, 0.24, 'sine', 0.014, 0.26);
    };
    beat();
    this.musicTimer = setInterval(beat, 520);
  },
  stopMusic() { if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; } },
  syncMusic() { if (settings.music && audioUnlocked) this.startMusic(); else this.stopMusic(); },
};
function unlockAudio() { if (!audioUnlocked) AudioSys.unlock(); }

// ==========================================================================
// Estado de la interfaz
// ==========================================================================
const ui = {
  screen: 'menu', modal: null, confirm: null, result: null,
  tab: 'resumen', detail: null, diaryTab: 'registro',
  buildType: null, moveFacId: null, ghostPos: null, ghostValid: false,
  hover: null, t: 0, lastFrame: 0, uiAcc: 0, panelAcc: 0, autoSaveAcc: 0,
  newGame: { slot: 0, scenarioId: 'casa', name: SCENARIO_SHELTER.casa, nameTouched: false },
  lastSavedAt: 0, menuT: 0, eventLockKey: null,
};
let G = null;
let els = null;
let worldCtx = null, menuCtx = null, menuBg = null;
let demoCats = [];
let menuShown = false;

function cacheEls() {
  els = {
    app: $('#app'), menuScreen: $('#menu-screen'), gameScreen: $('#game-screen'),
    menuCanvas: $('#menu-canvas'), menuActions: $('#menu-actions'), menuFeatures: $('#menu-features'),
    hud: $('#hud'), hudShelter: $('#hud-shelter'), hudScenario: $('#hud-scenario'), hudDaytime: $('#hud-daytime'),
    hudWeather: $('#hud-weather'), hudMoney: $('#hud-money'), hudRep: $('#hud-rep'), hudCap: $('#hud-cap'),
    hudSave: $('#hud-save'), btnPause: $('#btn-pause'), speedBtns: Array.from(document.querySelectorAll('[data-action="set-speed"]')),
    worldFrame: $('#world-frame'), worldCanvas: $('#world-canvas'), hoverChip: $('#hover-chip'), placementBar: $('#placement-bar'),
    placementIcon: $('#placement-icon'), placementTitle: $('#placement-title'), placementSub: $('#placement-sub'), placementConfirm: $('#placement-confirm'),
    quickBar: $('#quick-bar'), panelTabs: $('#panel-tabs'), panelBody: $('#panel-body'),
    toastRoot: $('#toast-root'), modalRoot: $('#modal-root'),
  };
  worldCtx = els.worldCanvas ? els.worldCanvas.getContext('2d') : null;
  menuCtx = els.menuCanvas ? els.menuCanvas.getContext('2d') : null;
}

// ==========================================================================
// Avisos flotantes
// ==========================================================================
const TOAST_ICONS = { good: '✅', bad: '⚠️', event: '🎪', warn: '⚠️', love: '💗', money: '🪙', info: '✨', cuidado: '🐾' };
function playToastSfx(type) {
  if (type === 'money') AudioSys.sfx('coin');
  else if (type === 'good') AudioSys.sfx('good');
  else if (type === 'love') AudioSys.sfx('love');
  else if (type === 'bad') AudioSys.sfx('error');
  else if (type === 'warn') AudioSys.sfx('warn');
}
function showToast(text, type = 'info', icon = null, duration = 3600) {
  if (!els?.toastRoot || !text) return;
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  node.innerHTML = `<span class="toast-icon" aria-hidden="true">${icon ?? TOAST_ICONS[type] ?? '✨'}</span><span class="toast-text">${esc(text)}</span>`;
  els.toastRoot.appendChild(node);
  while (els.toastRoot.children.length > 4) els.toastRoot.firstElementChild.remove();
  const ttl = duration + Math.min(2000, String(text).length * 22);
  setTimeout(() => { node.classList.add('out'); setTimeout(() => node.remove(), 260); }, ttl);
}
function drainToasts(quiet = false) {
  if (!G?._toasts?.length) return;
  const list = G._toasts.splice(0);
  for (const t of list) {
    showToast(t.text, t.type || 'info', t.icon);
    if (!quiet) playToastSfx(t.type || 'info');
  }
}
function applyResult(res, opts = {}) {
  if (!res) return res;
  const hasLogToast = !!(G?._toasts?.length);
  if (res.ok) {
    if (res.toast && res.message && !hasLogToast) { showToast(res.message, res.type || 'good', res.icon || null); playToastSfx(res.type || 'good'); }
    else if (!hasLogToast && typeof opts.sfx === 'string') AudioSys.sfx(opts.sfx);
    else if (!hasLogToast && opts.sfx !== false && res.toast !== false) AudioSys.sfx('pop');
  } else {
    if (res.message && !hasLogToast) showToast(res.message, res.type || 'info', res.type === 'info' ? 'ℹ️' : (res.type === 'warn' ? '⚠️' : null));
    if (!hasLogToast) AudioSys.sfx('error');
  }
  drainToasts();
  return res;
}

// ==========================================================================
// Guardado y carga
// ==========================================================================
function slotSummary(raw) {
  if (!raw) return null;
  const sc = SCENARIO_MAP[raw.scenarioId] || SCENARIOS[0];
  return {
    name: raw.shelterName || 'Refugio sin nombre', scenario: sc,
    day: Math.floor((Number(raw.totalMinutes) || 0) / MIN_PER_DAY) + 1,
    cats: Array.isArray(raw.cats) ? raw.cats.length : 0, money: Math.round(Number(raw.money) || 0),
    savedAt: raw.savedAt || raw.updatedAt || 0,
    dateText: raw.savedAt ? new Date(raw.savedAt).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'sin fecha',
  };
}
function saveGame(manual = false) {
  if (!G) return false;
  const slot = G.slotIndex ?? 0;
  const data = serializeState(G);
  data.slotIndex = slot;
  const ok = writeSlot(slot, data);
  if (ok) {
    G.savedAt = data.savedAt; G.updatedAt = data.updatedAt;
    ui.lastSavedAt = Date.now();
    if (manual) { showToast(`Partida guardada en la ranura ${slot + 1}.`, 'good', '💾'); AudioSys.sfx('good'); }
    updateSavedIndicator(true);
  } else if (manual || !ui._saveWarned) {
    ui._saveWarned = true;
    showToast('No se pudo guardar: el almacenamiento del navegador no está disponible.', 'bad', '💾');
  }
  return ok;
}
function updateSavedIndicator(flash = false) {
  if (!els?.hudSave) return;
  if (!G) { els.hudSave.textContent = ''; els.hudSave.removeAttribute('title'); return; }
  const saved = G.savedAt || ui.lastSavedAt;
  els.hudSave.textContent = saved ? '💾' : '…';
  els.hudSave.title = saved ? `Guardado: ${new Date(saved).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}` : 'Autoguardado activado';
  if (flash) {
    els.hudSave.classList.remove('flash');
    void els.hudSave.offsetWidth;
    els.hudSave.classList.add('flash');
  }
}
function loadGame(slot) {
  const raw = readSlot(slot);
  if (!raw) { showToast('Esa ranura está vacía.', 'warn', '💾'); return false; }
  try {
    const state = prepareLoadedState(raw);
    state.slotIndex = slot;
    enterGame(state);
    showToast(`Partida cargada: ${state.shelterName}.`, 'good', '📂');
    AudioSys.sfx('good');
    return true;
  } catch (err) {
    console.error('Error al cargar la partida', err);
    showToast('No se pudo cargar la partida: los datos están dañados.', 'bad', '💾');
    return false;
  }
}

// ==========================================================================
// Modales: apertura, cierre y foco
// ==========================================================================
function renderModal() {
  if (!els) return;
  els.modalRoot.innerHTML = ui.modal ? buildModalHtml() : '';
  if (ui.modal) hydrateMedia(els.modalRoot);
  const m = els.modalRoot.querySelector('.modal');
  if (m) { m.setAttribute('tabindex', '-1'); try { m.focus({ preventScroll: true }); } catch { /* noop */ } }
}
function openModal(name, extra = null) {
  ui.modal = name;
  if (extra && typeof extra === 'object') Object.assign(ui, extra);
  renderModal();
}
function closeModal() {
  if (ui.modal === 'event') return; // los eventos exigen una decisión
  ui.modal = null; ui.confirm = null; ui.modalCtx = null;
  if (els) els.modalRoot.innerHTML = '';
}
function rerenderModal() { if (ui.modal) renderModal(); }
function openConfirm(opts) {
  ui.confirm = {
    title: opts.title || '¿Seguro?', text: opts.text || '', confirmLabel: opts.confirmLabel || 'Confirmar',
    cancelLabel: opts.cancelLabel || 'Cancelar', icon: opts.icon || '❓', danger: !!opts.danger,
    onConfirm: opts.onConfirm || null, onCancel: opts.onCancel || null, returnTo: opts.returnTo || null,
  };
  ui.modal = 'confirm';
  renderModal();
  AudioSys.sfx('click');
}
function resolveConfirm(yes) {
  const c = ui.confirm; if (!c) return;
  ui.confirm = null;
  if (yes) {
    ui.modal = null; els.modalRoot.innerHTML = '';
    try { c.onConfirm?.(); } catch (err) { console.error(err); showToast('Algo salió mal al completar la acción.', 'bad'); }
  } else {
    try { c.onCancel?.(); } catch (err) { console.error(err); }
    if (c.returnTo) { ui.modal = c.returnTo; renderModal(); }
    else closeModal();
    AudioSys.sfx('click');
  }
}

// ==========================================================================
// Pantalla de menú
// ==========================================================================
function buildMenuDemo() {
  const demoState = { totalMinutes: 10000, weather: 'sol' };
  demoCats = MENU_BREEDS_DEMO.map((d, i) => {
    const genotype = randomGenotypeForBreed(d.breedId, d.sex);
    // Un par de toques manuales para que la escena del menú sea más variada.
    if (i === 2) genotype.orange = ['O', 'o'];
    const phenotype = getPhenotype(genotype, d.sex);
    return {
      id: `menu-${i}`, name: '', sex: d.sex, breedId: d.breedId, genotype, phenotype, weightFactor: 1,
      birthMinute: demoState.totalMinutes - d.age * MIN_PER_DAY, phase: 'perform', activity: d.activity,
      facing: i % 2 ? -1 : 1, x: d.x, y: d.y, baseX: d.x, needs: { happiness: 80 }, react: null, conditions: [],
    };
  });
  menuBg = document.createElement('canvas'); menuBg.width = VIEW_W * 2; menuBg.height = VIEW_H * 2;
  const c = menuBg.getContext('2d'); c.scale(2, 2); c.imageSmoothingEnabled = false;
  paintBackground(c, 'casa');
}
function renderMenu() {
  if (!menuShown) { buildMenuDemo(); menuShown = true; }
  const latest = latestSlot();
  const raw = latest !== null ? readSlot(latest) : null;
  const sum = raw ? slotSummary(raw) : null;
  els.menuActions.innerHTML = `
    ${sum ? `<button class="btn primary big menu-btn" data-action="continue-game"><span>▶ Continuar</span><small>${esc(sum.name)} · ${sum.scenario.icon} ${esc(sum.scenario.name)} · Día ${sum.day} · Ranura ${latest + 1}</small></button>` : ''}
    <button class="btn ${sum ? '' : 'primary'} big menu-btn" data-action="open-newgame"><span>🌱 Nueva partida</span><small>Elige entre 9 escenarios y empieza tu refugio</small></button>
    <button class="btn big menu-btn" data-action="open-saves"><span>💾 Cargar partida</span><small>${listSlots().length ? `${listSlots().length} de 3 ranuras ocupadas` : 'Tres ranuras disponibles en este navegador'}</small></button>
    <div class="menu-btn-row menu-btn-row-3">
      <button class="btn menu-btn" data-action="open-help">❓ Cómo jugar</button>
      <button class="btn menu-btn" data-action="open-credits">👥 Créditos</button>
      <button class="btn menu-btn" data-action="open-settings">⚙️ Ajustes</button>
    </div>`;
  els.menuFeatures.innerHTML = [
    '🗺️ 9 escenarios', '🐱 17 razas + mestizos', '🧬 Genética y camadas', '🏡 Adopciones', '🌦️ Clima y eventos', '💾 3 ranuras', '📱 PC y Android',
  ].map(f => `<span class="feature-chip">${f}</span>`).join('');
  document.title = 'Gativerso · Refugio para gatos';
}
function showMenu() {
  if (G) { saveGame(false); G = null; }
  ui.screen = 'menu'; ui.modal = null; ui.confirm = null; ui.result = null; ui.eventLockKey = null;
  ui.detail = null; ui.buildType = null; ui.moveFacId = null; ui.ghostPos = null; ui.hover = null;
  els.gameScreen.classList.add('hidden'); els.menuScreen.classList.remove('hidden'); els.modalRoot.innerHTML = '';
  if (els.hoverChip) els.hoverChip.classList.add('hidden');
  renderMenu();
}
function continueLatest() {
  const slot = latestSlot();
  if (slot === null) { showToast('Todavía no hay partidas guardadas.', 'info', '💾'); return; }
  loadGame(slot);
}

// ==========================================================================
// Ciclo de vida de la partida y bucle principal
// ==========================================================================
let loopToken = 0;
const MENU_STATE = { totalMinutes: 10000, weather: 'sol' };
const ACTIVITY_ICONS = { idle: '👀', explore: '🧭', eat: '🍖', drink: '💧', litter: '🚽', groom: '🪮', scratch: '🪵', play: '🧶', sleep: '😴', social: '💬', conflict: '💢', mate: '💞' };
const KIN_ICONS = { madre: '🤱', padre: '🐈', hijo: '🐱', hija: '🐱', hermano: '🐾', hermana: '🐾' };
const LOG_TYPE_CLASS = { buena: 'type-buena', amor: 'type-amor', mala: 'type-mala', dinero: 'type-dinero', evento: 'type-evento', cuidado: 'type-cuidado' };
const TIPS = [
  '💡 Rellena comederos y bebederos desde la barra rápida: los gatos comen y beben solos cuando lo necesitan.',
  '💡 Los areneros se ensucian con cada uso. Si se llenan, los gatos no podrán hacer sus necesidades a gusto.',
  '💡 Acaricia y cepilla a tus gatos para subir su afecto, felicidad e higiene, y bajar su estrés.',
  '💡 Los gatos con buena salud y felicidad encajan mejor con los visitantes que quieren adoptar.',
  '💡 Cada adopción trae un donativo y reputación. ¡Cuida también la compatibilidad de la pareja!',
  '💡 Las gatas en celo buscarán pareja compatible. Las camadas crecen y pueden heredar rasgos sorprendentes.',
  '💡 Construye una estación veterinaria: diagnóstico gratis y tratamientos más baratos.',
  '💡 Los eventos del escenario te dan recompensas si eliges bien. La simulación se detiene mientras decides.',
  '💡 Puedes ampliar la capacidad del refugio con casitas de madera y refugios amplios.',
  '💡 Usa la campaña de donativos una vez al día para conseguir monedas extra.',
  '💡 Los gatos tímidos o estresados agradecen escondites como transportadoras, túneles o casitas.',
  '💡 Las necesidades urgentes aparecen en el Resumen del refugio. ¡Echa un vistazo de vez en cuando!',
];

function markPanelDirty() { ui.panelDirty = true; }

function enterGame(state) {
  G = state;
  ui.screen = 'game'; ui.modal = null; ui.confirm = null; ui.result = null; ui.eventResult = null;
  ui.tab = 'resumen'; ui.detail = null; ui.facDetail = null; ui.diaryTab = 'registro';
  ui.buildType = null; ui.moveFacId = null; ui.ghostPos = null; ui.hover = null;
  ui.t = 0; ui.panelDirty = true; ui.panelAcc = 0; ui.hudAcc = 0; ui.autoSaveAcc = 0;
  ui.pointerDown = false; ui._panelFp = null; ui._tabsHtml = ''; ui._quickHtml = ''; ui._hudCache = {};
  els.menuScreen.classList.add('hidden'); els.gameScreen.classList.remove('hidden');
  els.modalRoot.innerHTML = '';
  if (els.hoverChip) els.hoverChip.classList.add('hidden');
  updatePlacementUi();
  updateHud(); refreshTabs(); renderQuickBar(); renderPanel(false); updateSavedIndicator();
  document.title = `${G.shelterName} · Gativerso`;
  startGameLoop();
  if (G.event) maybeOpenEvent();
}

function startGameLoop() {
  const token = ++loopToken;
  ui.lastFrame = performance.now();
  const loop = (ts) => {
    if (token !== loopToken || !G || ui.screen !== 'game') return;
    frame(ts);
    if (token !== loopToken || !G || ui.screen !== 'game') return;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function frame(ts) {
  const dt = Math.min(0.12, Math.max(0, (ts - ui.lastFrame) / 1000));
  ui.lastFrame = ts; ui.t += dt;
  if (!G.paused && !ui.modal) advanceSim(dt);
  drawGameWorld();
  ui.hudAcc += dt;
  if (ui.hudAcc >= 0.2) { ui.hudAcc = 0; updateHud(); refreshTabs(); renderQuickBar(); }
  ui.panelAcc += dt;
  if (ui.panelAcc >= 0.28) {
    ui.panelAcc = 0;
    if (!ui.pointerDown && panelFingerprint() !== ui._panelFp) ui.panelDirty = true;
    refreshPanelMaybe();
  }
  if (G.event && ui.modal !== 'event') maybeOpenEvent();
  if (settings.autosave) {
    ui.autoSaveAcc += dt;
    if (ui.autoSaveAcc >= 25) { ui.autoSaveAcc = 0; saveGame(false); }
  }
}

function advanceSim(dtReal) {
  let mins = dtReal * SPEED_MIN_PER_SEC * (G.speed || 1);
  let guard = 0;
  while (mins > 0 && G && !G.event && guard++ < 16) {
    const step = Math.min(mins, 2.6);
    tick(G, step);
    mins -= step;
  }
  drainToasts();
  if (G?.event) maybeOpenEvent();
  markPanelDirty();
}

function refreshNow() {
  if (!G) return;
  updateHud(); refreshTabs(); renderQuickBar(); renderPanel(true); updateSavedIndicator();
}

function setSpeed(speed) {
  if (!G) return;
  G.speed = [1, 2, 4].includes(speed) ? speed : 1;
  AudioSys.sfx('click');
  updateHud();
}
function togglePause() {
  if (!G) return;
  G.paused = !G.paused;
  AudioSys.sfx('click');
  updateHud();
}

// ==========================================================================
// HUD, barra rápida y pestañas
// ==========================================================================
function setHtml(el, html, cacheKey = null) {
  if (!el) return;
  if (cacheKey) {
    if (!ui._hudCache) ui._hudCache = {};
    if (ui._hudCache[cacheKey] === html) return;
    ui._hudCache[cacheKey] = html;
  }
  el.innerHTML = html;
}

function updateHud() {
  if (!G || !els) return;
  const sc = SCENARIO_MAP[G.scenarioId] || SCENARIOS[0];
  const w = WEATHERS[G.weather] || WEATHERS.sol;
  const phase = PHASE_INFO[phaseOf(G)] || PHASE_INFO.dia;
  if (els.hudShelter) els.hudShelter.textContent = G.shelterName;
  setHtml(els.hudScenario, `${sc.icon} ${esc(sc.name)}`, 'scenario');
  setHtml(els.hudDaytime, `${phase.icon} Día ${dayOf(G)} <small>${fmtTime(timeOfDay(G))}</small>`, 'daytime');
  setHtml(els.hudWeather, `${w.icon} ${esc(w.name)}`, 'weather');
  setHtml(els.hudMoney, `🪙 <strong>${fmtMoney(G.money)}</strong>`, 'money');
  setHtml(els.hudRep, `💖 <strong>${Math.round(G.reputation)}</strong>`, 'rep');
  setHtml(els.hudCap, `🐱 <strong>${G.cats.length}/${capacityOf(G)}</strong>`, 'cap');
  if (els.btnPause) {
    els.btnPause.textContent = G.paused ? '▶' : '⏸';
    els.btnPause.classList.toggle('active', G.paused);
    els.btnPause.title = G.paused ? 'Reanudar (Espacio)' : 'Pausa (Espacio)';
  }
  if (els.speedBtns) for (const b of els.speedBtns) b.classList.toggle('active', Number(b.dataset.speed) === (G.speed || 1));
}

function tabBadges() {
  if (!G) return { misiones: 0, visitas: 0, salud: 0 };
  return {
    misiones: G.missions.filter(m => !m.claimed && m.progress >= m.target).length,
    visitas: G.visitors.length + G.intakes.length,
    salud: G.cats.filter(c => c.conditions.some(k => !k.treated)).length,
  };
}

function refreshTabs() {
  if (!G || !els?.panelTabs) return;
  const b = tabBadges();
  const html = TABS.map(t => {
    const n = t.badge ? (b[t.badge] || 0) : 0;
    const active = ui.tab === t.id;
    return `<button class="tab-btn ${active ? 'active' : ''}" data-action="set-tab" data-tab="${t.id}" aria-pressed="${active}"><span class="tab-icon" aria-hidden="true">${t.icon}</span><span class="tab-label">${t.label}</span>${n > 0 ? `<span class="tab-badge">${n}</span>` : ''}</button>`;
  }).join('');
  if (ui._tabsHtml !== html) { ui._tabsHtml = html; els.panelTabs.innerHTML = html; }
}

function renderQuickBar() {
  if (!G || !els?.quickBar) return;
  const missingFood = G.facilities.filter(f => f.type === 'comedero').reduce((n, f) => n + Math.max(0, f.capacity - f.fill), 0);
  const missingWater = G.facilities.filter(f => f.type === 'bebedero').reduce((n, f) => n + Math.max(0, f.capacity - f.fill), 0);
  const dirty = G.facilities.filter(f => f.type === 'arenero' && (f.dirt > 0 || (f.arenaBonus || 0) > 0)).length;
  const campaignUsed = G.campaignDay === dayOf(G);
  markPanelDirty();
  const html = [
    `<button class="quick-btn ${missingFood > 0 ? 'attention' : ''}" data-action="quick-fill-food" ${missingFood <= 0 ? 'disabled' : ''} title="Rellenar todos los comederos">🍖 Comida <em>${missingFood > 0 ? `faltan ${missingFood}` : 'llenos'}</em></button>`,
    `<button class="quick-btn ${missingWater > 0 ? 'attention' : ''}" data-action="quick-fill-water" ${missingWater <= 0 ? 'disabled' : ''} title="Llenar todos los bebederos">💧 Agua <em>${missingWater > 0 ? `faltan ${missingWater}` : 'llenos'}</em></button>`,
    `<button class="quick-btn ${dirty > 0 ? 'attention' : ''}" data-action="quick-clean" ${dirty <= 0 ? 'disabled' : ''} title="Limpiar todos los areneros">🧹 Areneros <em>${dirty > 0 ? `${dirty} por limpiar` : 'limpios'}</em></button>`,
    `<button class="quick-btn ${campaignUsed ? '' : 'attention'}" data-action="quick-campaign" ${campaignUsed ? 'disabled' : ''} title="Lanzar una campaña de donativos (una vez al día)">📣 Campaña <em>${campaignUsed ? 'mañana' : 'hoy disponible'}</em></button>`,
    `<button class="quick-btn" data-action="set-tab" data-tab="construir" title="Construir y gestionar instalaciones">🔨 Construir</button>`,
  ].join('');
  if (ui._quickHtml !== html) { ui._quickHtml = html; els.quickBar.innerHTML = html; }
}

// ==========================================================================
// Panel lateral: huella para refrescos y render
// ==========================================================================
function panelFingerprint() {
  if (!G) return '';
  return JSON.stringify([
    ui.tab, ui.detail, ui.facDetail, ui.diaryTab, ui.buildType, ui.moveFacId,
    Math.floor(G.totalMinutes / 3), Math.round(G.money), G.reputation, G.inventory, G.weather, G.paused, G.speed,
    G.missions.map(m => [m.id, m.progress, m.claimed]),
    G.cats.map(c => [c.id, c.name, c.activity, c.phase, c.label, c.needs.hunger | 0, c.needs.energy | 0, c.needs.happiness | 0, c.needs.health | 0, c.conditions.map(k => [k.id, k.diagnosed, k.treated]), c.heat?.active ? 1 : 0, c.pregnancy ? 1 : 0, c.nursingUntil > G.totalMinutes ? 1 : 0, c.cooldowns?.pet, c.cooldowns?.brush, c.cooldowns?.snack, c.cooldowns?.feed]),
    G.visitors.map(v => [v.id, v.expiresAt | 0]),
    G.intakes.map(i => [i.id, i.expiresAt | 0]),
    G.facilities.map(f => [f.id, f.level, f.fill, f.dirt, f.capacity, f.x, f.y]),
    G.adoptions.length, G.births.length, G.log.length, G.ledger.length, G.discoveredBreeds.length, G.stats, G.cats.length, G.visitors.length, G.intakes.length,
  ]);
}

function refreshPanelMaybe() {
  if (!G || !ui.panelDirty || ui.pointerDown) return;
  renderPanel(true);
}

function renderPanel(preserveScroll = true) {
  if (!els?.panelBody || !G) return;
  const body = els.panelBody;
  const top = preserveScroll ? body.scrollTop : 0;
  let html = '';
  try {
    switch (ui.tab) {
      case 'gatos': html = renderGatosTab(); break;
      case 'misiones': html = renderMisionesTab(); break;
      case 'visitantes': html = renderVisitantesTab(); break;
      case 'tienda': html = renderTiendaTab(); break;
      case 'construir': html = renderConstruirTab(); break;
      case 'salud': html = renderSaludTab(); break;
      case 'diario': html = renderDiarioTab(); break;
      default: html = renderResumenTab();
    }
  } catch (err) {
    console.error('Error al renderizar el panel', err);
    html = `<div class="empty-state"><span class="big-emoji">😿</span><strong>Algo ha fallado al mostrar esta sección.</strong>Prueba con otra pestaña o vuelve a cargar la partida.</div>`;
  }
  body.innerHTML = html;
  hydrateMedia(body);
  const fp = panelFingerprint();
  ui._panelFp = fp;
  ui.panelDirty = false;
  body.scrollTop = preserveScroll ? Math.min(top, Math.max(0, body.scrollHeight - body.clientHeight)) : 0;
  if (ui._tabScrollKey !== `${ui.tab}|${ui.detail || ''}|${ui.facDetail || ''}|${ui.diaryTab}`) {
    ui._tabScrollKey = `${ui.tab}|${ui.detail || ''}|${ui.facDetail || ''}|${ui.diaryTab}`;
    if (!preserveScroll) body.scrollTop = 0;
  }
}

function hydrateMedia(root) {
  if (!root) return;
  for (const cv of root.querySelectorAll('canvas[data-thumb]')) drawScenarioThumb(cv, cv.dataset.thumb);
  if (!G) return;
  for (const cv of root.querySelectorAll('canvas[data-portrait]')) {
    const cat = G.cats.find(c => c.id === cv.dataset.portrait);
    if (cat) drawCatPortrait(cv, cat, G, ui.t, { size: Number(cv.dataset.size) || 60, pose: cv.dataset.pose || 'sit' });
  }
  for (const cv of root.querySelectorAll('canvas[data-intake-portrait]')) {
    const it = G.intakes.find(x => x.id === cv.dataset.intakePortrait);
    if (it) drawCatPortrait(cv, it.cat, G, ui.t, { size: Number(cv.dataset.size) || 46, pose: 'sit' });
  }
}

// ==========================================================================
// Panel: Resumen
// ==========================================================================
function needDefsFor(key) { return NEED_DEFS.find(n => n.key === key); }
function needIsBad(def, v) { return def.bad === 'high' ? v > 72 : v < 35; }
function meterHtml(value, color = null, bad = false) {
  const w = clamp(Math.round(value), 0, 100);
  return `<div class="meter ${bad ? 'is-bad' : ''}"><span style="width:${w}%${color ? `;background:${color}` : ''}"></span></div>`;
}
function cooldownLeft(cat, key, cooldownMin) {
  if (!G) return 0;
  const last = cat.cooldowns?.[key] ?? -9999;
  const rem = cooldownMin - (G.totalMinutes - last);
  return rem > 0 ? Math.ceil(rem / SPEED_MIN_PER_SEC) : 0;
}
function catActivity(cat) {
  const icon = ACTIVITY_ICONS[cat.activity] || (cat.phase === 'travel' ? '🚶' : '👀');
  if (cat.phase === 'travel') {
    return { icon: '🚶', label: cat.label || 'Caminando…', thought: cat.dest ? 'Yendo a algún sitio del refugio.' : 'Dando un paseo.' };
  }
  if (cat.phase === 'perform') {
    return { icon, label: cat.label || (cat.activity === 'sleep' ? 'Durmiendo' : 'Descansando'), thought: cat.thought || '' };
  }
  return { icon, label: cat.label || 'Explorando', thought: cat.thought || 'Observando el refugio con curiosidad.' };
}
function catConditionSummary(cat) {
  if (!cat.conditions.length) return 'Sin síntomas';
  const parts = cat.conditions.slice(0, 2).map(k => {
    const def = CONDITIONS[k.id];
    const state = k.treated ? 'en tratamiento' : k.diagnosed ? 'diagnosticado' : 'sin diagnosticar';
    return `${def?.icon || '🩹'} ${def?.name || k.id} (${state})`;
  });
  if (cat.conditions.length > 2) parts.push(`+${cat.conditions.length - 2} más`);
  return parts.join(' · ');
}

function buildCareAlerts() {
  const alerts = [];
  const now = G.totalMinutes;
  const cap = capacityOf(G);
  const foodBows = G.facilities.filter(f => f.type === 'comedero');
  const waterBows = G.facilities.filter(f => f.type === 'bebedero');
  const litters = G.facilities.filter(f => f.type === 'arenero');
  const missingFood = foodBows.reduce((n, f) => n + Math.max(0, f.capacity - f.fill), 0);
  const missingWater = waterBows.reduce((n, f) => n + Math.max(0, f.capacity - f.fill), 0);
  const emptyFood = foodBows.filter(f => f.fill <= 0).length;
  const emptyWater = waterBows.filter(f => f.fill <= 0).length;
  const fullLitter = litters.filter(f => f.dirt >= f.capacity).length;
  const dirtyLitter = litters.filter(f => f.dirt > 0).length;

  if (!foodBows.length) alerts.push({ icon: '🍽️', tone: 'bad', text: 'No hay ningún comedero. Construye uno para que los gatos coman.', action: 'set-tab', tab: 'construir' });
  else if (missingFood > 0) alerts.push({ icon: '🍖', tone: emptyFood ? 'bad' : 'warn', text: emptyFood ? `${emptyFood} comedero${emptyFood === 1 ? '' : 's'} vacío${emptyFood === 1 ? '' : 's'}. ${missingFood === 1 ? 'Falta' : 'Faltan'} ${missingFood} ración${missingFood === 1 ? '' : 'es'} de comida.` : `${missingFood === 1 ? 'Falta' : 'Faltan'} ${missingFood} ración${missingFood === 1 ? '' : 'es'} para llenar los comederos.`, action: 'quick-fill-food' });
  if (missingFood > 0 && (G.inventory.food || 0) <= 0) alerts.push({ icon: '🛒', tone: 'bad', text: 'No queda comida en la despensa. Compra más en la Tienda.', action: 'set-tab', tab: 'tienda' });

  if (!waterBows.length) alerts.push({ icon: '🚰', tone: 'bad', text: 'No hay ningún bebedero. Construye uno para que los gatos beban.', action: 'set-tab', tab: 'construir' });
  else if (missingWater > 0) alerts.push({ icon: '💧', tone: emptyWater ? 'bad' : 'warn', text: emptyWater ? `${emptyWater} bebedero${emptyWater === 1 ? '' : 's'} vacío${emptyWater === 1 ? '' : 's'}. ${missingWater === 1 ? 'Falta' : 'Faltan'} ${missingWater} ración${missingWater === 1 ? '' : 'es'} de agua.` : `${missingWater === 1 ? 'Falta' : 'Faltan'} ${missingWater} ración${missingWater === 1 ? '' : 'es'} para llenar los bebederos.`, action: 'quick-fill-water' });
  if (missingWater > 0 && (G.inventory.water || 0) <= 0) alerts.push({ icon: '🛒', tone: 'bad', text: 'No queda agua en la despensa. Compra más en la Tienda.', action: 'set-tab', tab: 'tienda' });

  if (!litters.length) alerts.push({ icon: '🚽', tone: 'bad', text: 'No hay ningún arenero. Los gatos lo necesitan para estar cómodos.', action: 'set-tab', tab: 'construir' });
  else if (fullLitter > 0) alerts.push({ icon: '🧹', tone: 'bad', text: `${fullLitter} arenero${fullLitter === 1 ? '' : 's'} lleno${fullLitter === 1 ? '' : 's'}. ¡Límpialo antes de que se quejen!`, action: 'quick-clean' });
  else if (dirtyLitter > 0) alerts.push({ icon: '🧹', tone: 'warn', text: `${dirtyLitter} arenero${dirtyLitter === 1 ? '' : 's'} sucio${dirtyLitter === 1 ? '' : 's'}. Limpiar también da arena extra.`, action: 'quick-clean' });

  const undiagnosed = G.cats.filter(c => c.conditions.some(k => !k.diagnosed)).length;
  const untreated = G.cats.filter(c => c.conditions.some(k => k.diagnosed && !k.treated)).length;
  if (undiagnosed > 0) alerts.push({ icon: '🩺', tone: 'bad', text: `${undiagnosed} gato${undiagnosed === 1 ? '' : 's'} muestra${undiagnosed === 1 ? '' : 'n'} síntomas sin diagnosticar.`, action: 'set-tab', tab: 'salud' });
  if (untreated > 0) alerts.push({ icon: '💊', tone: 'warn', text: `${untreated} gato${untreated === 1 ? '' : 's'} necesita${untreated === 1 ? '' : 'n'} tratamiento veterinario.`, action: 'set-tab', tab: 'salud' });

  const hungry = G.cats.filter(c => c.needs.hunger < 28).length;
  const thirsty = G.cats.filter(c => c.needs.thirst < 28).length;
  const lowEnergy = G.cats.filter(c => c.needs.energy < 22).length;
  const dirty = G.cats.filter(c => c.needs.hygiene < 28).length;
  const sad = G.cats.filter(c => c.needs.happiness < 38).length;
  const stressed = G.cats.filter(c => c.needs.stress > 72).length;
  const lowHealth = G.cats.filter(c => c.needs.health < 48).length;
  if (hungry > 0) alerts.push({ icon: '🍖', tone: 'bad', text: `${hungry} gato${hungry === 1 ? '' : 's'} tiene${hungry === 1 ? '' : 'n'} mucha hambre.`, action: 'set-tab', tab: 'gatos' });
  if (thirsty > 0) alerts.push({ icon: '💧', tone: 'bad', text: `${thirsty} gato${thirsty === 1 ? '' : 's'} tiene${thirsty === 1 ? '' : 'n'} mucha sed.`, action: 'set-tab', tab: 'gatos' });
  if (lowEnergy > 0) alerts.push({ icon: '😴', tone: 'warn', text: `${lowEnergy} gato${lowEnergy === 1 ? '' : 's'} está${lowEnergy === 1 ? '' : 'n'} agotado${lowEnergy === 1 ? '' : 's'}. Asegúrate de tener camas o mantas.`, action: 'set-tab', tab: 'construir' });
  if (dirty > 0) alerts.push({ icon: '🧼', tone: 'warn', text: `${dirty} gato${dirty === 1 ? '' : 's'} necesita${dirty === 1 ? '' : 'n'} un buen cepillado o baño.`, action: 'set-tab', tab: 'gatos' });
  if (sad > 0) alerts.push({ icon: '😿', tone: 'warn', text: `${sad} gato${sad === 1 ? '' : 's'} está${sad === 1 ? '' : 'n'} bajito${sad === 1 ? '' : 's'} de ánimo. Prueba mimos, juegos o snacks.`, action: 'set-tab', tab: 'gatos' });
  if (stressed > 0) alerts.push({ icon: '😰', tone: 'warn', text: `${stressed} gato${stressed === 1 ? '' : 's'} está${stressed === 1 ? '' : 'n'} muy estresado${stressed === 1 ? '' : 's'}. Necesita calma y escondites.`, action: 'set-tab', tab: 'gatos' });
  if (lowHealth > 0) alerts.push({ icon: '❤️', tone: 'bad', text: `${lowHealth} gato${lowHealth === 1 ? '' : 's'} tiene${lowHealth === 1 ? '' : 'n'} la salud delicada. Revisa la pestaña Salud.`, action: 'set-tab', tab: 'salud' });

  if (G.cats.length >= cap) alerts.push({ icon: '🏠', tone: 'warn', text: `El refugio está lleno (${G.cats.length}/${cap}). Construye casitas o refugios, o encuentra adoptantes.`, action: 'set-tab', tab: 'construir' });
  if (G.visitors.length > 0) alerts.push({ icon: '🚪', tone: 'good', text: `${G.visitors.length} visitante${G.visitors.length === 1 ? '' : 's'} quiere${G.visitors.length === 1 ? '' : 'n'} conocer a un gato.`, action: 'set-tab', tab: 'visitantes' });
  if (G.intakes.length > 0) alerts.push({ icon: '📦', tone: 'warn', text: `${G.intakes.length} solicitud${G.intakes.length === 1 ? '' : 'es'} de acogida espera${G.intakes.length === 1 ? '' : 'n'} respuesta.`, action: 'set-tab', tab: 'visitantes' });
  const claimable = G.missions.filter(m => !m.claimed && m.progress >= m.target).length;
  if (claimable > 0) alerts.push({ icon: '🎯', tone: 'good', text: `${claimable} misi${claimable === 1 ? 'ón completada' : 'ones completadas'}: reclama tu recompensa.`, action: 'set-tab', tab: 'misiones' });

  if (!alerts.length) alerts.push({ icon: '🌟', tone: 'good', text: 'Todo marcha sobre ruedas: los gatos están cuidados y el refugio respira calma.', action: null });
  const order = { bad: 0, warn: 1, good: 2 };
  return alerts.sort((a, b) => (order[a.tone] ?? 3) - (order[b.tone] ?? 3)).slice(0, Math.max(3, 8));
}

function renderResumenTab() {
  const sc = SCENARIO_MAP[G.scenarioId] || SCENARIOS[0];
  const w = WEATHERS[G.weather] || WEATHERS.sol;
  const cap = capacityOf(G);
  const hap = avgHappiness(G), hp = avgHealth(G);
  const alerts = buildCareAlerts();
  const day = dayOf(G);
  const tip = TIPS[(day + G.cats.length) % TIPS.length];
  const nextIn = Math.max(0, G.nextWeatherAt - G.totalMinutes);
  const fxChips = Object.entries(w.fx || {}).map(([k, v]) => {
    const meta = EVENT_FX_LABELS[k] || [k, '✨'];
    return `<span class="tag tiny">${meta[1]} ${meta[0]} ${v > 0 ? '+' : ''}${v}</span>`;
  }).join('');
  const alertsHtml = alerts.map(a => {
    const inner = `<span class="alert-ico" aria-hidden="true">${a.icon}</span><span>${esc(a.text)}</span>${a.action ? '<span class="chev">›</span>' : ''}`;
    return a.action
      ? `<button class="alert-row ${a.tone || ''}" data-action="${a.action}"${a.tab ? ` data-tab="${a.tab}"` : ''}>${inner}</button>`
      : `<div class="alert-row ${a.tone || ''}">${inner}</div>`;
  }).join('');
  const stats = [
    ['🏡', 'Adopciones', G.stats.adoptions || 0], ['🤲', 'Rescates', G.stats.rescues || 0],
    ['🐣', 'Nacidos', G.stats.births || 0], ['🐾', 'Mimos', G.stats.pets || 0],
    ['😊', 'Felicidad', `${Math.round(hap)}%`], ['❤️', 'Salud', `${Math.round(hp)}%`],
    ['🐱', 'Gatos', `${G.cats.length}/${cap}`], ['🌅', 'Día', day],
  ].map(([icon, label, value]) => `<div class="stat-card"><span class="stat-icon">${icon}</span><span class="stat-value">${value}</span><span class="stat-label">${label}</span></div>`).join('');
  const preview = [...G.missions].filter(m => !m.claimed).sort((a, b) => (b.progress >= b.target ? 1 : 0) - (a.progress >= a.target ? 1 : 0)).slice(0, 2).map(m => {
    const p = clamp(Math.round(m.progress / m.target * 100), 0, 100);
    const done = m.progress >= m.target;
    return `<div class="mini-mission"><span class="mm-icon">${m.icon}</span><div class="mm-main"><strong>${esc(m.title)}</strong><small>${m.progress}/${m.target} · ${done ? '¡Lista para reclamar!' : `Recompensa ${m.reward} 🪙`}</small><div class="meter" style="margin-top:3px"><span style="width:${p}%${done ? ';background:var(--mint)' : ''}"></span></div></div>${done ? `<button class="btn small primary" data-action="claim-mission" data-id="${m.id}">Reclamar</button>` : ''}</div>`;
  }).join('');

  return `
    <div class="panel-hero" style="--hero:${sc.color}">
      <div class="hero-emoji">${sc.icon}</div>
      <div><h2>${esc(G.shelterName)}</h2><p>${esc(sc.name)} · ${esc(sc.subtitle)}</p></div>
    </div>
    <div class="weather-card">
      <div class="weather-head"><span class="weather-icon">${w.icon}</span><div><strong>${esc(w.name)}</strong><small>Cambio previsto en ~${fmtDuration(nextIn)}</small></div></div>
      <p>${esc(w.desc)}</p>
      <div class="weather-fx">${fxChips}<span class="tag tiny">🏡 ${sc.indoor ? 'Interior' : 'Exterior'}</span></div>
    </div>
    <div class="section-title">🔔 Necesidades y avisos</div>
    <div class="alert-list">${alertsHtml}</div>
    <div class="section-title">📊 El refugio en cifras</div>
    <div class="stat-grid">${stats}</div>
    <div class="section-title">🎯 Misiones en curso</div>
    ${preview ? `<div class="alert-list">${preview}</div>` : `<div class="empty-state">No hay misiones activas ahora mismo.</div>`}
    <div class="btn-row"><button class="btn small wide" data-action="set-tab" data-tab="misiones">Ver todas las misiones ›</button></div>
    <div class="section-title">💡 Consejo gatuno</div>
    <div class="card"><div class="tip-list"><div class="tip-row"><span>${tip[0]}</span><span>${esc(tip.slice(2).trim())}</span></div></div></div>`;
}

// ==========================================================================
// Panel: Gatos (lista y ficha)
// ==========================================================================
function catUrgency(cat) {
  let u = 0;
  for (const k of cat.conditions) u += k.treated ? 4 : k.diagnosed ? 14 : 22;
  if (cat.needs.hunger < 25) u += 8; if (cat.needs.thirst < 25) u += 8;
  if (cat.needs.health < 50) u += 6; if (cat.needs.stress > 75) u += 4;
  return u;
}

function renderGatosTab() {
  if (ui.detail) {
    const cat = G.cats.find(c => c.id === ui.detail);
    if (cat) return renderCatDetail(cat);
    ui.detail = null;
  }
  const cap = capacityOf(G);
  const cats = [...G.cats].sort((a, b) => catUrgency(b) - catUrgency(a) || a.name.localeCompare(b.name));
  const cards = cats.map(c => {
    const stage = getStage(c, G);
    const breed = getBreed(c.breedId);
    const tags = phenotypeTags(c.phenotype);
    const mins = [['hunger', '🍖'], ['happiness', '😊'], ['health', '❤️']].map(([k, ic]) => {
      const def = needDefsFor(k); const v = Math.round(c.needs[k] || 0);
      return `<span class="mini-meter">${ic}${meterHtml(v, def?.color, needIsBad(def, v))}</span>`;
    }).join('');
    const flags = [];
    if (c.conditions.some(k => !k.treated)) flags.push(`<span class="tag tiny danger">🩺 ${c.conditions.filter(k => !k.treated).length}</span>`);
    if (c.pregnancy) flags.push('<span class="tag tiny pink">🤰</span>');
    if (c.heat?.active) flags.push('<span class="tag tiny pink">🌸</span>');
    if (c.nursingUntil > G.totalMinutes) flags.push('<span class="tag tiny amber">🍼</span>');
    if (eligibleForAdoption(G, c)) flags.push('<span class="tag tiny good">🏡</span>');
    return `<button class="cat-card" data-action="open-cat" data-id="${c.id}">
      <canvas class="portrait" data-portrait="${c.id}" data-size="60" aria-hidden="true"></canvas>
      <span class="cat-card-main">
        <span class="cat-card-top"><strong>${esc(c.name)}</strong><span class="sex ${c.sex}" title="${c.sex === 'f' ? 'Hembra' : 'Macho'}">${c.sex === 'f' ? '♀' : '♂'}</span><span class="stage-chip">${stage.icon} ${esc(stage.name)}</span>${flags.join('')}</span>
        <span class="cat-card-sub">${breed.icon} ${esc(breed.name)} · ${ageText(G, c)} · ${weightKg(c, G)} kg · ${esc(catActivity(c).label)}</span>
        <span class="tag-row small">${tags.slice(0, 4).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</span>
        <span class="mini-meters">${mins}</span>
      </span>
      <span class="chev">›</span>
    </button>`;
  }).join('');
  return `
    <div class="panel-heading"><h2>🐾 Gatos del refugio</h2><p>${G.cats.length} gato${G.cats.length === 1 ? '' : 's'} · capacidad ${G.cats.length}/${cap}. Toca una ficha para cuidarlo y conocer su genética.</p></div>
    ${G.cats.length >= cap ? `<div class="callout warn">🏠 El refugio está lleno. Construye una casita o un refugio amplio para ampliar la capacidad.</div>` : ''}
    ${cats.length ? `<div class="cat-list">${cards}</div>` : `<div class="empty-state"><span class="big-emoji">🐈</span><strong>No hay gatos en el refugio</strong>Acepta una solicitud de acogida o espera a que llegue un rescatado.</div>`}`;
}

function renderCatDetail(cat) {
  const stage = getStage(cat, G);
  const breed = getBreed(cat.breedId);
  const tags = phenotypeTags(cat.phenotype);
  const act = catActivity(cat);
  const now = G.totalMinutes;
  const station = hasStation(G);
  const diagCost = station ? 0 : 12;
  const treatCost = station ? 5 : 12;
  const cdPet = cooldownLeft(cat, 'pet', 22), cdBrush = cooldownLeft(cat, 'brush', 70), cdFeed = cooldownLeft(cat, 'feed', 55), cdSnack = cooldownLeft(cat, 'snack', 110), cdPlay = cooldownLeft(cat, 'snack', 38);
  const canPlay = playFacilities(G).length > 0;
  const actionBtns = [
    { action: 'pet-cat', icon: '💕', label: 'Mimar', small: cdPet > 0 ? `⏳ ${cdPet}s` : '+Afecto' },
    { action: 'brush-cat', icon: '🪮', label: 'Cepillar', small: cdBrush > 0 ? `⏳ ${cdBrush}s` : '+Higiene' },
    { action: 'feed-cat', icon: '🍖', label: 'Dar comida', small: (G.inventory.food || 0) <= 0 ? 'sin comida' : cdFeed > 0 ? `⏳ ${cdFeed}s` : `−1 🍖 (${G.inventory.food})` },
    { action: 'snack-cat', icon: '🍪', label: 'Snack', small: (G.inventory.snack || 0) <= 0 ? 'sin snacks' : cdSnack > 0 ? `⏳ ${cdSnack}s` : `−1 🍪 (${G.inventory.snack})` },
    { action: 'play-cat', icon: '🧶', label: 'Jugar', small: !canPlay ? 'sin juguetes' : cat.needs.energy < 18 ? 'cansado' : cdPlay > 0 ? `⏳ ${cdPlay}s` : '+Felicidad' },
  ].map(a => `<button class="action-btn ${(a.small === 'sin juguetes' || a.small === 'cansado') ? 'disabled' : ''}" data-action="${a.action}" data-id="${cat.id}" title="${a.label}: ${a.small}"><span class="act-emoji">${a.icon}</span>${a.label}<small>${a.small}</small></button>`).join('');

  const needsHtml = NEED_DEFS.map(n => {
    const v = Math.round(cat.needs[n.key] ?? 0);
    const bad = needIsBad(n, v);
    return `<div class="need-row ${bad ? 'is-bad' : ''}"><div class="need-head"><span>${n.icon} ${n.label}</span><b>${v}%</b></div>${meterHtml(v, n.color, bad)}</div>`;
  }).join('');

  const statusCallouts = [];
  if (cat.pregnancy) statusCallouts.push(`<div class="callout pink">🤰 <b>Embarazada</b> · parto en ~${fmtDuration(Math.max(0, cat.pregnancy.dueAt - now))}. Camada esperada: ${cat.pregnancy.litterSize} gatito${cat.pregnancy.litterSize === 1 ? '' : 's'}.</div>`);
  if (cat.nursingUntil > now) statusCallouts.push(`<div class="callout pink">🍼 <b>Amamantando</b> · sus gatitos la necesitan. Le quedan ~${fmtDuration(cat.nursingUntil - now)}.</div>`);
  if (cat.sex === 'f' && cat.heat?.active && !cat.pregnancy) statusCallouts.push(`<div class="callout pink">🌸 <b>En celo</b> · buscará pareja compatible. Termina en ~${fmtDuration(Math.max(0, cat.heat.endsAt - now))}.</div>`);
  if (cat.sex === 'f' && !cat.heat?.active && !cat.pregnancy && cat.heat?.nextAt && cat.heat.nextAt > now) statusCallouts.push(`<div class="callout">🌙 Próximo celo en ~${fmtDuration(cat.heat.nextAt - now)}. Las gatas crían a partir de los 16 días de edad.</div>`);

  const und = cat.conditions.filter(k => !k.diagnosed);
  const diagUntreated = cat.conditions.filter(k => k.diagnosed && !k.treated);
  let condHtml = '';
  if (cat.conditions.length) {
    const rows = cat.conditions.map(k => {
      const def = CONDITIONS[k.id] || { name: k.id, icon: '🩹', desc: '', severity: 1 };
      const tag = k.treated ? '<span class="tag tiny good">En tratamiento</span>' : k.diagnosed ? '<span class="tag tiny amber">Diagnosticado</span>' : '<span class="tag tiny danger">Sin diagnosticar</span>';
      return `<div class="cond-row ${k.treated ? 'treated' : 'sick'}"><div class="cond-main"><span class="cond-ico">${def.icon}</span><div class="cond-text"><strong>${esc(def.name)}</strong><small>${esc(def.desc)}</small></div><div class="cond-status">${tag}</div></div></div>`;
    }).join('');
    const btns = [];
    if (und.length) btns.push(`<button class="btn small ${station ? '' : 'primary'}" data-action="diagnose-cat" data-id="${cat.id}">🩺 Diagnosticar${diagCost ? ` · ${diagCost} 🪙` : ' · gratis'}</button>`);
    if (diagUntreated.length) btns.push(`<button class="btn small primary" data-action="treat-cat" data-id="${cat.id}">💊 Tratar${treatCost ? ` · ${treatCost} 🪙` : ''} + 1 medicina</button>`);
    condHtml = `<div class="section-title">🩺 Salud y condiciones</div>${rows}${btns.length ? `<div class="btn-row" style="margin-top:6px">${btns.join('')}</div>` : (und.length || diagUntreated.length ? '' : `<div class="warn-text">En tratamiento: con reposo y buenos cuidados se recuperará poco a poco.</div>`)}${!station ? `<div class="warn-text">💡 Con una estación veterinaria el diagnóstico es gratis y el tratamiento cuesta 5 🪙.</div>` : ''}`;
  }

  const rels = relationList(G, cat);
  const relHtml = rels.length ? rels.slice(0, 8).map(r => {
    const rel = r.rel;
    const icon = rel.bond === 'pareja' ? '💞' : rel.kin ? (KIN_ICONS[rel.kin] || '👪') : rel.score >= 45 ? '💖' : rel.score >= 20 ? '🤝' : rel.score <= -20 ? '💢' : '👋';
    const sc = Math.round(rel.score);
    return `<button class="relation-row" data-action="open-cat" data-id="${r.other.id}"><span class="rel-emoji">${icon}</span><span class="rel-main"><strong>${esc(r.other.name)}</strong><small>${esc(r.label)} · ${esc(getBreed(r.other.breedId).name)}</small></span><span class="rel-score">${sc > 0 ? '+' : ''}${sc}</span></button>`;
  }).join('') : `<div class="empty-state" style="padding:10px">Todavía no tiene lazos con otros gatos. Los juegos y las siestas compartidas crean amistad.</div>`;

  const traitHtml = TRAITS.map(t => {
    const v = Math.round(cat.personality?.[t.id] ?? (cat.temperament?.[t.id] ?? 0.5) * 100);
    return `<div class="trait-row"><span class="trait-name">${t.icon} ${esc(t.name)}</span>${meterHtml(v, v >= 65 ? '#ffcf6b' : v <= 30 ? '#b58bff' : '#b9a5e8')}<b>${v}</b></div>`;
  }).join('');
  const geneHtml = genotypeSummary(cat.genotype).map(g => `<span><b>${esc(g.label)}</b>${esc(g.value)}</span>`).join('');
  const parents = [cat.parents?.[0] && G.cats.find(c => c.id === cat.parents[0]), cat.parents?.[1] && G.cats.find(c => c.id === cat.parents[1])].filter(Boolean).map(c => c.name);
  const stats = cat.stats || {};
  const statChips = [['🍖', 'Comidas', stats.meals], ['💧', 'Bebidas', stats.drinks], ['😴', 'Siestas', stats.naps], ['🧶', 'Juegos', stats.plays], ['💕', 'Mimos', stats.pets], ['🪮', 'Cepillados', stats.brushes], ['🚽', 'Arenero', stats.litterUses], ['💢', 'Conflictos', stats.conflicts], ['💬', 'Social', stats.social]].filter(s => s[2] > 0).map(s => `<span class="chip">${s[0]} ${s[1]}: ${s[2]}</span>`).join('');
  const originText = ORIGIN_LABEL[cat.origin] || 'Residente';
  const pheno = cat.phenotype || getPhenotype(cat.genotype, cat.sex);
  const birthText = cat.birthMinute >= 0 ? fmtDayTime(G, cat.birthMinute) : 'Antes de abrir el refugio';
  const furText = pheno.fur === 'sin pelo' ? 'Sin pelo' : pheno.fur === 'largo' ? 'Largo' : 'Corto';
  const earsText = pheno.ears === 'plegadas' ? 'Plegadas' : pheno.ears === 'con penacho' ? 'Con penacho' : 'Erectas';
  const tailText = `${pheno.tailType === 'mocha' ? 'Mocha' : 'Normal'} · ${capFirst(pheno.tailLength)}`;
  const physRows = [
    ['🎂 Nacimiento', birthText], ['⏳ Edad', ageText(G, cat)], ['⚧ Sexo', cat.sex === 'f' ? 'Hembra' : 'Macho'], ['🧬 Raza', breed.name],
    ['🎨 Color', pheno.colorName], ['🐆 Patrón', pheno.patternName], ['🧶 Pelaje', furText], ['👁️ Ojos', pheno.eyeColor],
    ['👂 Orejas', earsText], ['🐈 Cola', tailText], ['📏 Talla corporal', capFirst(pheno.size)], ['⚖️ Peso', `${weightKg(cat, G)} kg`],
  ].map(([label, value]) => `<span><b>${label}</b>${esc(value)}</span>`).join('');

  return `
    <div class="detail-head">
      <button class="btn small ghost" data-action="back-cats">‹ Volver</button>
      <div class="detail-title"><h3>${esc(cat.name)} <span class="sex ${cat.sex}">${cat.sex === 'f' ? '♀' : '♂'}</span></h3><p>${breed.icon} ${esc(breed.name)} · ${stage.icon} ${esc(stage.name)}</p></div>
    </div>
    <div class="cat-hero">
      <canvas class="portrait big" data-portrait="${cat.id}" data-size="96" aria-hidden="true"></canvas>
      <div class="cat-hero-info">
        <div class="mini-facts"><span>🎂 ${ageText(G, cat)}</span><span>⚖️ ${weightKg(cat, G)} kg</span><span>🏷️ ${esc(breed.rarity)}</span><span>🌱 ${esc(originText)}</span></div>
        <div class="tag-row">${tags.slice(0, 6).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        <div class="tag-row"><span class="tag ${eligibleForAdoption(G, cat) ? 'good' : ''}">${eligibleForAdoption(G, cat) ? '🏡 Listo para adoptar' : '⏳ Aún no adoptable'}</span></div>
      </div>
    </div>
    <div class="section-title">📋 Ficha física</div>
    <div class="phys-grid">${physRows}</div>
    <div class="activity-line"><span class="act-big">${act.icon}</span><div><strong>${esc(act.label)}</strong><small>${esc(act.thought || 'Disfrutando del refugio.')}</small></div></div>
    <div class="action-grid">${actionBtns}</div>
    ${statusCallouts.length ? `<div class="alert-list">${statusCallouts.join('')}</div>` : ''}
    <div class="section-title">💗 Necesidades</div>
    <div class="needs-grid">${needsHtml}</div>
    ${condHtml}
    <div class="section-title">👪 Relaciones</div>
    <div>${relHtml}</div>
    <div class="section-title">🎭 Personalidad</div>
    <div class="card"><div class="trait-list">${traitHtml}</div></div>
    <div class="section-title">🧬 Genética</div>
    <details class="fold"><summary>Ver genotipo y rasgos heredados</summary>
      <div class="gene-grid">${geneHtml}</div>
      ${parents.length ? `<div class="warn-text">👪 Padres: ${esc(parents.join(' y '))}</div>` : ''}
      <div class="tag-row" style="margin-top:6px">${tags.map(t => `<span class="tag tiny">${esc(t)}</span>`).join('')}</div>
    </details>
    ${statChips ? `<div class="section-title">📈 Historial del gato</div><div class="fact-chips">${statChips}</div>` : ''}`;
}

// ==========================================================================
// Panel: Misiones
// ==========================================================================
function renderMisionesTab() {
  const list = [...G.missions].sort((a, b) => (b.progress >= b.target ? 1 : 0) - (a.progress >= a.target ? 1 : 0) || b.tier - a.tier);
  const cards = list.map(m => {
    const done = m.progress >= m.target;
    const p = clamp(Math.round(m.progress / m.target * 100), 0, 100);
    return `<div class="card mission-card ${done ? 'done' : ''}">
      <div class="mission-icon">${m.icon}</div>
      <div class="mission-main">
        <div class="mission-top"><strong>${esc(m.title)}</strong>${m.tier > 1 ? `<span class="tag tiny amber">Nivel ${m.tier}</span>` : ''}</div>
        <p class="muted">${esc(m.desc)}</p>
        <div class="mission-progress">${meterHtml(p, done ? 'var(--mint)' : null)}<span>${m.progress}/${m.target}</span></div>
      </div>
      <div class="mission-side">
        <span class="reward">🪙 ${m.reward}</span>
        ${done ? `<button class="btn small primary" data-action="claim-mission" data-id="${m.id}">Reclamar</button>` : `<span class="tag tiny">En curso</span>`}
      </div>
    </div>`;
  }).join('');
  const claimable = list.filter(m => m.progress >= m.target && !m.claimed).length;
  return `
    <div class="panel-heading"><h2>🎯 Misiones del refugio</h2><p>Completa retos para ganar monedas. Al reclamar una misión llega una nueva, cada vez con mejores recompensas.</p></div>
    ${claimable > 0 ? `<div class="callout ok">✨ Tienes ${claimable} misi${claimable === 1 ? 'ón lista' : 'ones listas'}. ¡Reclama tus monedas!</div>` : ''}
    ${cards ? `<div class="alert-list">${cards}</div>` : `<div class="empty-state"><span class="big-emoji">🎯</span><strong>No hay misiones activas</strong>Vuelve a cargar la partida o reclama las completadas.</div>`}`;
}

// ==========================================================================
// Panel: Visitantes y acogidas
// ==========================================================================
function renderVisitantesTab() {
  const now = G.totalMinutes;
  const cap = capacityOf(G);
  const vo = G.visitors;
  const visHtml = vo.length ? vo.map(v => {
    const cands = visitorCandidates(G, v);
    const left = Math.max(0, v.expiresAt - now);
    const candHtml = cands.length ? cands.map(({ cat, match }) => {
      const cls = match >= 70 ? 'good' : match >= 55 ? 'mid' : 'low';
      const stage = getStage(cat, G);
      return `<div class="candidate-row">
        <button class="candidate-main" data-action="open-cat" data-id="${cat.id}" title="Ver ficha de ${esc(cat.name)}">
          <canvas class="portrait" data-portrait="${cat.id}" data-size="36" aria-hidden="true"></canvas>
          <span class="candidate-text"><strong>${esc(cat.name)}</strong><small>${esc(getBreed(cat.breedId).name)} · ${esc(stage.name)} · ${ageText(G, cat)}</small></span>
        </button>
        <span class="match ${cls}" title="Compatibilidad">${match}%</span>
        <button class="btn small ${match >= 55 ? 'primary' : ''}" data-action="approve-adoption" data-vid="${v.id}" data-cid="${cat.id}" ${match < 55 ? 'disabled title="La compatibilidad debe ser de al menos 55%"' : ''}>${match >= 55 ? 'Adoptar' : 'Bajo'}</button>
      </div>`;
    }).join('') : `<div class="warn-callout">Ningún gato cumple sus preferencias ahora mismo. Los gatitos menores de 12 días, las embarazadas o los gatos con salud baja no pueden ser adoptados.</div>`;
    return `<div class="card visitor-card">
      <div class="visitor-head"><div class="visitor-emoji">${v.emoji}</div><div class="visitor-info"><strong>${esc(v.name)}</strong><p>${esc(v.desc)}.</p></div><span class="time-chip">⏳ ${fmtDuration(left)}</span></div>
      <div class="visitor-pref">💬 ${esc(v.label)}</div>
      <div class="candidate-list">${candHtml}</div>
      <div class="btn-row"><button class="btn small ghost" data-action="reject-visitor" data-vid="${v.id}">👋 Despedir por ahora</button></div>
    </div>`;
  }).join('') : `<div class="empty-state"><span class="big-emoji">🚪</span><strong>No hay visitantes ahora mismo</strong>Cuando tus gatos estén listos, llegarán personas interesadas en adoptar.</div>`;

  const inHtml = G.intakes.length ? G.intakes.map(it => {
    const c = it.cat; const stage = getStage(c, G); const breed = getBreed(c.breedId);
    const left = Math.max(0, it.expiresAt - now);
    const full = G.cats.length >= cap;
    return `<div class="intake-cat">
      <canvas class="portrait" data-intake-portrait="${it.id}" data-size="46" aria-hidden="true"></canvas>
      <div class="intake-info">
        <strong>${it.icon} ${esc(c.name)} <span class="sex ${c.sex}">${c.sex === 'f' ? '♀' : '♂'}</span></strong>
        <small>${esc(it.label)} · ${esc(breed.name)} · ${esc(stage.name)} · ${ageText(G, c)}</small>
        <div class="tag-row small">${phenotypeTags(c.phenotype).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        <small>${esc(it.text)}</small>
        <small>⏳ Esperando desde hace poco · caduca en ${fmtDuration(left)}</small>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;flex:0 0 auto">
        <button class="btn small primary" data-action="accept-intake" data-id="${it.id}" ${full ? `disabled title="Refugio lleno (${G.cats.length}/${cap})"` : ''}>${full ? 'Lleno' : 'Acoger'}</button>
        <button class="btn small ghost" data-action="reject-intake" data-id="${it.id}">Rechazar</button>
      </div>
    </div>`;
  }).join('') : `<div class="empty-state"><span class="big-emoji">📦</span><strong>No hay solicitudes de acogida</strong>De vez en cuando alguien dejará un gato perdido o necesitado en la puerta.</div>`;

  return `
    <div class="panel-heading"><h2>🚪 Visitantes y acogidas</h2><p>Presenta a tus gatos y encuentra el mejor hogar para cada uno.</p></div>
    ${G.cats.length >= cap ? `<div class="callout warn">🏠 Refugio lleno (${G.cats.length}/${cap}). Para acoger nuevos gatos, amplía la capacidad o consigue adopciones.</div>` : ''}
    <div class="section-title">👋 Visitas para adoptar</div>
    ${visHtml}
    <div class="section-title">📦 Solicitudes de acogida</div>
    <div class="alert-list">${inHtml}</div>`;
}

// ==========================================================================
// Panel: Tienda
// ==========================================================================
function renderTiendaTab() {
  const inv = G.inventory;
  const invHtml = Object.entries(INV_META).map(([k, m]) => `<div class="inv-pill ${(inv[k] || 0) <= 2 ? 'low' : ''}"><span class="inv-ico">${m.icon}</span><span class="inv-name">${m.name}</span><b>${inv[k] || 0}</b></div>`).join('');
  const cards = SHOP_ITEMS.map(item => {
    const can1 = G.money >= item.price, can5 = G.money >= item.price * 5;
    return `<div class="card shop-card">
      <div class="shop-icon" style="border-color:${item.color}">${item.icon}</div>
      <div class="shop-main"><strong>${esc(item.name)}</strong><p class="muted">${esc(item.desc)}</p></div>
      <div class="shop-buy"><span class="price">🪙 ${item.price}</span><div class="btn-row"><button class="btn small primary" data-action="buy-item" data-id="${item.id}" data-qty="1" ${can1 ? '' : 'disabled'}>Comprar</button><button class="btn small" data-action="buy-item" data-id="${item.id}" data-qty="5" ${can5 ? '' : 'disabled'} title="Comprar 5 unidades por ${item.price * 5} 🪙">×5</button></div></div>
    </div>`;
  }).join('');
  return `
    <div class="panel-heading"><h2>🛒 Tienda del refugio</h2><p>Suministros para el día a día. Tienes ${fmtMoney(G.money)} monedas.</p></div>
    <div class="inventory-strip">${invHtml}</div>
    <div class="callout">💡 La comida y el agua se usan al llenar comederos y bebederos. La medicina se gasta al tratar enfermedades y las cargas de arena dan +1 uso al limpiar un arenero.</div>
    ${cards}`;
}

// ==========================================================================
// Panel: Construir y gestionar instalaciones
// ==========================================================================
function facilityStatus(f) {
  const def = FACILITIES[f.type] || {};
  if (f.type === 'comedero' || f.type === 'bebedero') {
    const ratio = f.capacity ? f.fill / f.capacity : 0;
    const empty = f.fill <= 0;
    return { cls: empty ? 'bad' : ratio <= 0.34 ? 'warn' : 'ok', text: `${f.fill}/${f.capacity}`, small: empty ? 'Vacío · los gatos no pueden usarlo' : ratio <= 0.34 ? 'Queda poco · conviene rellenarlo' : 'Listo para usar' };
  }
  if (f.type === 'arenero') {
    const left = Math.max(0, f.capacity - f.dirt);
    const ratio = f.capacity ? f.dirt / f.capacity : 0;
    return { cls: left <= 0 ? 'bad' : ratio >= 0.5 ? 'warn' : 'ok', text: left <= 0 ? 'Lleno' : `${left} uso${left === 1 ? '' : 's'}`, small: left <= 0 ? 'Lleno · ¡límpialo cuanto antes!' : ratio >= 0.5 ? 'Bastante sucio' : 'Limpio y listo' };
  }
  if (f.type === 'estacion-veterinaria') return { cls: 'ok', text: 'Activa', small: 'Diagnóstico gratis · tratamiento 5 🪙' };
  const tags = (def.tags || []).map(t => ({ descanso: '🛏️ Descanso', jugar: '🧶 Juego', rascar: '🪵 Rascar', trepar: '🧗 Trepar', escondite: '🫥 Escondite', social: '🤝 Social', comida: '🍖 Comida', agua: '💧 Agua', baño: '🚽 Baño', veterinaria: '🩺 Veterinaria' }[t] || t));
  return { cls: 'ok', text: `Nivel ${f.level}`, small: tags.join(' · ') || 'Instalación del refugio' };
}
function facilityEffects(f) {
  const def = FACILITIES[f.type] || {};
  const parts = [];
  if (def.rest) parts.push(`😴 Descanso ×${Math.round(def.rest * (1 + (f.level - 1) * 0.12) * 100) / 100}`);
  if (def.play) parts.push(`🧶 Juego ×${def.play}`);
  if (def.hide) parts.push(`🫥 Escondite ×${def.hide}`);
  if (def.scratch) parts.push('🪵 Rascar');
  if (def.social) parts.push('🤝 Social');
  if (def.capacity) parts.push(`📦 Capacidad ${f.capacity}${f.arenaBonus ? ' (+1 arena extra)' : ''}`);
  if (def.capacityPlus) parts.push(`🏠 +${def.capacityPlus} gato${def.capacityPlus === 1 ? '' : 's'} de capacidad`);
  return parts;
}

function renderConstruirTab() {
  const cap = capacityOf(G);
  const buildCards = FACILITY_LIST.map(def => {
    const afford = G.money >= def.cost;
    const active = ui.buildType === def.id;
    return `<div class="card build-card"${active ? ' style="border-color:var(--gold);box-shadow:0 0 0 2px rgba(255,207,107,.22),0 3px 0 rgba(15,10,30,.55)"' : ''}>
      <div class="build-top"><span class="build-icon">${def.icon}</span><div><strong>${esc(def.name)}</strong><small>${esc(def.cat)}${def.capacityPlus ? ` · +${def.capacityPlus} plaza${def.capacityPlus === 1 ? '' : 's'}` : ''}</small></div></div>
      <p class="muted">${esc(def.desc)}</p>
      <div class="build-foot"><span class="price">🪙 ${def.cost}</span><button class="btn small ${afford ? 'primary' : ''}" data-action="start-build" data-type="${def.id}" ${afford ? '' : 'disabled'}>${active ? '📍 Colocando…' : afford ? 'Colocar' : 'Sin monedas'}</button></div>
    </div>`;
  }).join('');
  const facRows = G.facilities.map(f => {
    const def = FACILITIES[f.type] || { name: f.type, icon: '❔' };
    const st = facilityStatus(f);
    const sel = ui.facDetail === f.id;
    return `<button class="facility-row" data-action="select-facility" data-id="${f.id}"${sel ? ' style="border-color:var(--gold);background:rgba(255,207,107,.09)"' : ''}>
      <span class="facility-icon">${def.icon}</span>
      <span class="facility-main"><strong>${esc(def.name)} ${f.level > 1 ? `<span class="levels">${'★'.repeat(f.level)}</span>` : ''}</strong><small>${esc(st.small)}</small></span>
      <span class="facility-status ${st.cls}">${esc(st.text)}</span>
    </button>`;
  }).join('');

  let detailHtml = `<div class="callout">👆 Toca una instalación de la lista o del propio refugio para ver su estado, mejorarla, moverla o retirarla.</div>`;
  const sel = ui.facDetail ? G.facilities.find(f => f.id === ui.facDetail) : null;
  if (sel) {
    const def = FACILITIES[sel.type];
    const st = facilityStatus(sel);
    const cost = upgradeCost(G, sel);
    const max = sel.level >= 5;
    const afford = G.money >= cost.money;
    const effects = facilityEffects(sel).map(x => `<span class="tag tiny">${esc(x)}</span>`).join('');
    const rowBtns = [];
    if (sel.type === 'comedero' && sel.fill < sel.capacity) rowBtns.push(`<button class="btn small primary" data-action="fill-facility" data-id="${sel.id}">🍖 Rellenar 1 ración</button>`);
    if (sel.type === 'bebedero' && sel.fill < sel.capacity) rowBtns.push(`<button class="btn small primary" data-action="fill-facility" data-id="${sel.id}">💧 Añadir 1 agua</button>`);
    if (sel.type === 'arenero' && (sel.dirt > 0 || (sel.arenaBonus || 0) > 0)) rowBtns.push(`<button class="btn small primary" data-action="clean-litter" data-id="${sel.id}">🧹 Limpiar arenero</button>`);
    rowBtns.push(`<button class="btn small ${afford && !max ? 'primary' : ''}" data-action="upgrade-facility" data-id="${sel.id}" ${max || !afford ? 'disabled' : ''}>${max ? '✨ Nivel máximo' : `🔧 Mejorar · ${cost.money} 🪙${cost.materials ? ' + 1 🔧' : ''}`}</button>`);
    rowBtns.push(`<button class="btn small" data-action="start-move" data-id="${sel.id}" ${ui.buildType ? 'disabled' : ''}>↔️ Mover</button>`);
    rowBtns.push(`<button class="btn small danger ghost" data-action="remove-facility" data-id="${sel.id}">💸 Retirar (+${sellValue(sel)} 🪙)</button>`);
    const consum = (sel.type === 'comedero' || sel.type === 'bebedero') ? `<div class="facility-stat"><span>${sel.type === 'comedero' ? '🍖 Raciones' : '💧 Agua'} ${sel.fill}/${sel.capacity}</span>${meterHtml(sel.fill / Math.max(1, sel.capacity) * 100, sel.type === 'comedero' ? '#ffb347' : '#61b8e8', sel.fill <= 0)}</div>` : sel.type === 'arenero' ? `<div class="facility-stat"><span>🧹 Usos disponibles ${Math.max(0, sel.capacity - sel.dirt)}/${sel.capacity}</span>${meterHtml((sel.capacity - sel.dirt) / Math.max(1, sel.capacity) * 100, '#7fe0c3', sel.dirt >= sel.capacity)}</div>` : '';
    detailHtml = `<div class="card facility-preview">
      <div class="fp-emoji">${def.icon}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-bottom:3px"><strong style="font-size:15px;color:var(--cream)">${esc(def.name)}</strong><span class="levels">${'★'.repeat(sel.level)}${'☆'.repeat(Math.max(0, 5 - sel.level))}</span><span class="facility-status ${st.cls}">${esc(st.text)}</span></div>
        <p class="muted">${esc(def.desc)}</p>
        <div class="facility-stat" style="margin-bottom:5px">${consum || `<span>Nivel ${sel.level} de 5</span>`}</div>
        <div class="tag-row">${effects}</div>
      </div>
    </div>
    <div class="btn-row" style="margin-top:7px">${rowBtns.join('')}</div>
    <div class="warn-text">${max ? 'Esta instalación está al máximo nivel.' : `Mejorar cuesta ${cost.money} 🪙${cost.materials ? ' y gasta 1 material de bricolaje (un 25% de descuento)' : ' (compra materiales en la Tienda para un 25% de descuento)'}.`}</div>`;
  }

  return `
    <div class="panel-heading"><h2>🔨 Construir y mejorar</h2><p>Amplía y cuida el refugio. Gatos ${G.cats.length}/${cap} · Instalaciones ${G.facilities.length} · Monedas ${fmtMoney(G.money)}.</p></div>
    <div class="callout">🧱 Elige una instalación y toca el suelo para colocar la vista previa. Las casitas (+1) y los refugios amplios (+2) amplían la capacidad de gatos.</div>
    <div class="section-title">🏗️ Nuevas instalaciones</div>
    <div class="build-grid">${buildCards}</div>
    <div class="section-title">🔍 Instalaciones del refugio</div>
    <div class="facility-list">${facRows || `<div class="empty-state"><span class="big-emoji">📦</span><strong>Sin instalaciones</strong>El refugio está vacío. ¡Empieza construyendo!</div>`}</div>
    <div class="section-title">🛠️ Gestión</div>
    ${detailHtml}`;
}

// ==========================================================================
// Panel: Salud
// ==========================================================================
function renderSaludTab() {
  const station = hasStation(G);
  const cats = [...G.cats].sort((a, b) => {
    const score = (c) => c.conditions.reduce((n, k) => n + (k.treated ? 1 : k.diagnosed ? 5 : 10), 0) + Math.max(0, 60 - c.needs.health) / 10;
    return score(b) - score(a);
  });
  const withConditions = G.cats.filter(c => c.conditions.length).length;
  const undiagnosed = G.cats.filter(c => c.conditions.some(k => !k.diagnosed)).length;
  const inTreatment = G.cats.filter(c => c.conditions.some(k => k.diagnosed && !k.treated)).length;
  const rows = cats.map(c => {
    const hp = Math.round(c.needs.health);
    const bad = hp < 50;
    const conds = c.conditions;
    let info;
    if (!conds.length) info = '😺 Sano y sin síntomas';
    else info = catConditionSummary(c);
    return `<button class="health-row" data-action="open-cat" data-id="${c.id}">
      <canvas class="portrait" data-portrait="${c.id}" data-size="36" aria-hidden="true"></canvas>
      <span class="health-main"><strong>${esc(c.name)} ${c.conditions.some(k => !k.treated) ? '🩺' : ''}</strong><small>${esc(info)}</small></span>
      ${meterHtml(hp, hp >= 70 ? '#7fe0c3' : hp >= 45 ? '#ffb347' : '#ff6e7a', bad)}
      <span class="health-num">${hp}</span>
      <span class="chev">›</span>
    </button>`;
  }).join('');
  return `
    <div class="panel-heading"><h2>🩺 Salud del refugio</h2><p>Vigila los síntomas, diagnostica y trata a tiempo. Toca un gato para abrir su ficha.</p></div>
    <div class="card">
      <div class="health-summary">
        <span class="chip">🐾 ${G.cats.length} ${G.cats.length === 1 ? 'gato' : 'gatos'}</span>
        <span class="chip">🩹 ${withConditions} con condiciones</span>
        <span class="chip">🩺 ${undiagnosed} sin diagnosticar</span>
        <span class="chip">💊 ${inTreatment} por tratar</span>
      </div>
      <div class="callout ${station ? 'ok' : 'warn'}" style="margin-top:7px">${station ? '🏥 Estación veterinaria activa: diagnóstico gratuito y tratamiento por 5 🪙.' : '💡 Sin estación veterinaria: diagnosticar cuesta 12 🪙 y tratar 12 🪙. Construye una estación para ahorrar.'}</div>
    </div>
    ${rows ? `<div>${rows}</div>` : `<div class="empty-state"><span class="big-emoji">🩺</span><strong>No hay gatos que revisar</strong>Cuando lleguen gatos al refugio aparecerán aquí.</div>`}
    <div class="section-title">💊 Enfermedades frecuentes</div>
    <div class="card"><div class="tip-list">${['resfriado', 'parasitos', 'ansiedad', 'desnutricion', 'panleucopenia', 'rasguno', 'fractura'].map(id => { const d = CONDITIONS[id]; return `<div class="tip-row"><span>${d.icon}</span><span><b>${esc(d.name)}</b> — ${esc(d.desc)}</span></div>`; }).join('')}</div></div>`;
}

// ==========================================================================
// Panel: Diario (registro, adopciones, camadas, economía, genética)
// ==========================================================================
const DIARY_TABS = [
  { id: 'registro', icon: '📜', label: 'Registro' }, { id: 'adopciones', icon: '🏡', label: 'Adopciones' },
  { id: 'nacimientos', icon: '🐣', label: 'Camadas' }, { id: 'economia', icon: '🪙', label: 'Economía' },
  { id: 'genetica', icon: '🧬', label: 'Genética' },
];
function renderDiarioTab() {
  const sub = DIARY_TABS.map(t => `<button class="subnav-btn ${ui.diaryTab === t.id ? 'active' : ''}" data-action="diary-tab" data-tab="${t.id}">${t.icon} ${t.label}</button>`).join('');
  let content = '';
  if (ui.diaryTab === 'adopciones') {
    content = G.adoptions.length ? G.adoptions.slice(0, 40).map(a => `<div class="adopt-card">
      <div class="adopt-head"><span class="a-emoji">${a.icon || '🐱'}</span><div class="a-main"><strong>${esc(a.catName)} <span class="sex ${a.sex}">${a.sex === 'f' ? '♀' : '♂'}</span></strong><small>${esc(a.breedName)} · Adoptado por ${a.visitorEmoji || '🧑'} ${esc(a.visitorName)}</small></div><span class="match ${a.match >= 70 ? 'good' : 'mid'}">${a.match}%</span></div>
      <div class="adopt-meta"><span>📅 Día ${a.day} · ${a.time}</span><span>🎂 ${a.ageDays} días</span><span>🪙 Donativo ${a.donation}</span></div>
      ${(a.tags || []).length ? `<div class="tag-row small">${a.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
    </div>`).join('') : `<div class="empty-state"><span class="big-emoji">🏡</span><strong>Aún no hay adopciones</strong>Cuando un visitante adopte a uno de tus gatos, su historia quedará aquí para siempre.</div>`;
  } else if (ui.diaryTab === 'nacimientos') {
    content = G.births.length ? G.births.slice(0, 30).map(b => `<div class="birth-card">
      <div class="birth-head"><span class="a-emoji">🐣</span><div class="b-main"><strong>Camada de ${b.count} gatito${b.count === 1 ? '' : 's'}</strong><small>Día ${b.day} · ${fmtTime(b.minute % MIN_PER_DAY)}</small></div></div>
      <div class="birth-flow"><span>🤱 ${esc(b.motherName)}</span><span class="arrow">→</span>${(b.kittenNames || []).map(n => `<span class="tag pink">${esc(n)}</span>`).join('')}<span class="arrow">←</span><span>🐈 ${esc(b.fatherName)}</span></div>
      <div class="birth-meta"><span>Razas: ${(b.breeds || []).map(esc).join(', ')}</span></div>
    </div>`).join('') : `<div class="empty-state"><span class="big-emoji">🐣</span><strong>Todavía no han nacido gatitos</strong>Las gatas entran en celo a partir de los 16 días y crían unos 2 días después de aparearse.</div>`;
  } else if (ui.diaryTab === 'economia') {
    const earned = G.stats.totalEarned || 0, spent = G.stats.totalSpent || 0;
    const cards = [['📈', 'Ingresos totales', `+${Math.round(earned)}`, 'var(--mint)'], ['📉', 'Gastos totales', `−${Math.round(spent)}`, '#ff9ba4'], ['⚖️', 'Balance', `${earned - spent >= 0 ? '+' : '−'}${Math.abs(Math.round(earned - spent))}`, 'var(--gold-2)'], ['🪙', 'Monedas actuales', fmtMoney(G.money), 'var(--gold-2)']].map(([ic, label, val, col]) => `<div class="stat-big"><span style="font-size:17px">${ic}</span><span class="sb-value" style="color:${col}">${val}</span><span class="sb-label">${label}</span></div>`).join('');
    const rows = G.ledger.length ? G.ledger.slice(0, 80).map(l => `<div class="ledger-row"><span class="l-ico">${l.icon || '🪙'}</span><div class="l-main"><strong>${esc(l.desc)}</strong><small>Día ${l.day} · ${l.time} · ${esc(l.category)}</small></div><span class="l-amt ${l.amount >= 0 ? 'pos' : 'neg'}">${l.amount >= 0 ? '+' : '−'}${Math.abs(Math.round(l.amount * 100) / 100)} 🪙</span></div>`).join('') : `<div class="empty-state"><span class="big-emoji">🪙</span><strong>Sin movimientos todavía</strong>Las donaciones, compras y adopciones aparecerán aquí.</div>`;
    content = `<div class="stat-big-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">${cards}</div><div class="ledger-summary" style="grid-template-columns:1fr">${rows}</div>`;
  } else if (ui.diaryTab === 'genetica') {
    const total = BREED_LIST.length;
    const found = BREED_LIST.filter(b => G.discoveredBreeds.includes(b.id)).length;
    const all = [...BREED_LIST, MESTIZO];
    const cards = all.map(def => {
      const unlocked = def.isMix ? true : G.discoveredBreeds.includes(def.id);
      const traits = Object.entries(def.traits || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => TRAIT_MAP[k]?.name).filter(Boolean);
      return `<div class="breed-card ${unlocked ? '' : 'locked'}">
        <div class="b-top"><span class="b-emoji">${def.icon}</span><span class="b-name">${esc(def.name)}</span><span class="rarity ${def.rarity}">${esc(def.rarity)}</span></div>
        <p>${unlocked ? esc(def.desc) : '🔒 Aún no has conocido un gato de esta raza en este refugio.'}</p>
        ${unlocked && traits.length ? `<div class="tag-row small">${traits.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
      </div>`;
    }).join('');
    content = `<div class="callout">🧬 Razas descubiertas: <b>${found}/${total}</b>. Los mestizos combinan genes de dos razas y pueden revelar rasgos recesivos sorprendentes (orejas plegadas, pelo largo, colorpoint…).</div><div class="breed-grid">${cards}</div>`;
  } else {
    const entries = G.log.slice(0, 90);
    content = entries.length ? `<div class="log-list">${entries.map(e => `<div class="log-row ${LOG_TYPE_CLASS[e.type] || 'type-info'}"><span class="log-ico">${e.icon || '•'}</span><div><p>${esc(e.text)}</p><small>Día ${e.day} · ${e.time}</small></div></div>`).join('')}</div>` : `<div class="empty-state"><span class="big-emoji">📜</span><strong>El diario está en blanco</strong>Todo lo que ocurra en el refugio se anotará aquí.</div>`;
  }
  return `<div class="panel-heading"><h2>📖 Cuaderno del refugio</h2><p>Crónicas, adopciones, camadas, cuentas y genética felina.</p></div><div class="subnav">${sub}</div>${content}`;
}

// ==========================================================================
// Modales: constructores de HTML
// ==========================================================================
const SETTING_DEFS = [
  { key: 'music', icon: '🎵', label: 'Música', desc: 'Melodía suave sintetizada mientras juegas.' },
  { key: 'sfx', icon: '🔊', label: 'Efectos de sonido', desc: 'Maullidos, monedas y avisos al interactuar.' },
  { key: 'autosave', icon: '💾', label: 'Autoguardado', desc: 'Guarda la partida cada 25 segundos en su ranura.' },
  { key: 'particles', icon: '✨', label: 'Clima y partículas', desc: 'Lluvia, nieve, pétalos y destellos en el refugio.' },
];

function buildModalHtml() {
  let inner = '';
  switch (ui.modal) {
    case 'confirm': inner = buildConfirmHtml(); break;
    case 'event': inner = buildEventModalHtml(); break;
    case 'newgame': inner = buildNewGameHtml(); break;
    case 'saves': inner = buildSavesHtml(); break;
    case 'settings': inner = buildSettingsHtml(); break;
    case 'help': inner = buildHelpHtml(); break;
    case 'credits': inner = buildCreditsHtml(); break;
    case 'pause': inner = buildPauseHtml(); break;
    default: inner = '';
  }
  return inner ? `<div class="modal-backdrop" data-action="backdrop">${inner}</div>` : '';
}

function buildConfirmHtml() {
  const c = ui.confirm; if (!c) return '';
  return `<div class="modal confirm-modal ${c.danger ? 'danger' : ''}" role="dialog" aria-modal="true" aria-label="${esc(c.title)}">
    <div class="confirm-body">
      <div class="confirm-icon" aria-hidden="true">${c.icon}</div>
      <h2>${esc(c.title)}</h2>
      <p>${esc(c.text)}</p>
    </div>
    <div class="confirm-actions">
      <button class="btn ghost" data-action="confirm-no">${esc(c.cancelLabel)}</button>
      <button class="btn ${c.danger ? 'danger' : 'primary'}" data-action="confirm-yes">${esc(c.confirmLabel)}</button>
    </div>
  </div>`;
}

function buildEventModalHtml() {
  if (ui.eventResult) {
    const r = ui.eventResult;
    return `<div class="modal event-modal event-result" role="dialog" aria-modal="true" aria-label="${esc(r.title)}" style="--ev:${r.tone || '#ffcf6b'}">
      <div class="event-banner"><div class="event-icon" aria-hidden="true">${r.icon || '🎪'}</div><div><p class="eyebrow">Resultado del evento</p><h2>${esc(r.title)}</h2></div></div>
      <div class="modal-body"><p class="result-text">${esc(r.text)}</p></div>
      <div class="modal-foot"><button class="btn primary" data-action="close-event-result">Continuar ▶</button></div>
    </div>`;
  }
  if (!G?.event) return '';
  const def = EVENTS[G.event.id];
  if (!def) return '';
  return `<div class="modal event-modal" role="dialog" aria-modal="true" aria-label="${esc(def.title)}" style="--ev:${def.tone || '#ffcf6b'}">
    <div class="event-banner"><div class="event-icon" aria-hidden="true">${def.icon}</div><div><p class="eyebrow">Evento del refugio · el tiempo se detiene</p><h2>${esc(def.title)}</h2></div></div>
    <div class="modal-body">
      <p class="event-text">${esc(def.text)}</p>
      <div class="event-choices">
        ${def.choices.map((ch, i) => `<button class="event-choice" data-action="resolve-event" data-index="${i}"><span class="choice-num">${i + 1}</span><span class="choice-text"><strong>${esc(ch.label)}</strong><small>${esc(ch.hint || '')}</small></span><span class="chev">›</span></button>`).join('')}
      </div>
    </div>
  </div>`;
}

function buildNewGameHtml() {
  const ng = ui.newGame || { slot: 0, scenarioId: 'casa', name: SCENARIO_SHELTER.casa, nameTouched: false };
  const sc = SCENARIO_MAP[ng.scenarioId] || SCENARIOS[0];
  const startW = WEATHERS[sc.startWeather] || WEATHERS.sol;
  const currentRaw = readSlot(ng.slot);
  const slotsHtml = Array.from({ length: SAVE_SLOTS }, (_, i) => {
    const raw = readSlot(i); const sum = raw ? slotSummary(raw) : null;
    const oc = raw && Array.isArray(raw.cats) ? raw.cats.length : 0;
    return `<button class="slot-chip ${ng.slot === i ? 'active' : ''}" data-action="ng-slot" data-slot="${i}" aria-pressed="${ng.slot === i}"><b>Ranura ${i + 1}</b><small>${sum ? `${esc(sum.name)} · D${sum.day}${oc ? ` · ${oc} 🐱` : ''}` : 'Vacía'}</small></button>`;
  }).join('');
  const cardsHtml = SCENARIOS.map(s => `<button class="scenario-card ${s.id === ng.scenarioId ? 'active' : ''}" data-action="ng-scenario" data-scenario="${s.id}" aria-pressed="${s.id === ng.scenarioId}">
      <canvas class="scenario-thumb" data-thumb="${s.id}" width="480" height="270" aria-hidden="true"></canvas>
      <div class="scenario-info"><strong>${s.icon} ${esc(s.name)}</strong><small>${esc(s.subtitle)} · ${esc(s.tags.join(' · '))}</small></div>
    </button>`).join('');
  return `<div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="Nueva partida">
    <div class="modal-head">
      <div><p class="eyebrow">Nueva partida</p><h2>Elige escenario, ranura y nombre</h2><p>Nueve mundos distintos, cada uno con sus gatos, clima, eventos y retos.</p></div>
      <button class="btn icon-btn ghost" data-action="close-modal" aria-label="Cerrar">✕</button>
    </div>
    <div class="modal-body">
      <div class="newgame-top">
        <div style="display:flex;flex-direction:column;gap:9px;min-width:0">
          <label class="field"><span>Nombre del refugio</span><input type="text" maxlength="28" data-ng="name" value="${esc(ng.name)}" placeholder="Refugio Gativerso" autocomplete="off" spellcheck="false"></label>
          <div class="field"><span>Ranura de guardado</span><div class="slot-picker">${slotsHtml}</div></div>
          <div class="card scenario-detail" style="--sc:${sc.color}">
            <div class="scenario-detail-head"><div class="scenario-big-icon" aria-hidden="true">${sc.icon}</div><div><h3>${esc(sc.name)} <span class="muted" style="font-size:12px;font-weight:600">· ${esc(sc.subtitle)}</span></h3><p>${esc(sc.desc)}</p></div></div>
            <div class="scenario-special">✨ ${esc(sc.special)}</div>
            <div class="scenario-facts"><span>🪙 ${sc.money} monedas</span><span>${startW.icon} ${esc(startW.name)}</span><span>🐱 3 gatos iniciales</span><span>🏗️ ${sc.facilities.length} instalaciones</span><span>${sc.indoor ? '🏠 Interior' : '🌤️ Exterior'}</span></div>
          </div>
        </div>
        <div class="scenario-grid">${cardsHtml}</div>
      </div>
      ${currentRaw ? `<div class="warn-callout">⚠️ La ranura ${ng.slot + 1} ya tiene una partida (${esc(slotSummary(currentRaw)?.name || '')}). Si empiezas aquí, se sobrescribirá.</div>` : ''}
    </div>
    <div class="modal-foot">
      <span class="foot-info">La partida se guardará automáticamente en la ranura elegida.</span>
      <button class="btn ghost" data-action="close-modal">Cancelar</button>
      <button class="btn primary big" data-action="ng-create">🐾 Empezar aventura</button>
    </div>
  </div>`;
}

function buildSavesHtml() {
  const cards = Array.from({ length: SAVE_SLOTS }, (_, i) => {
    const raw = readSlot(i);
    if (!raw) {
      return `<div class="save-card empty">
        <div class="save-empty-icon" aria-hidden="true">💾</div>
        <div class="save-info"><h3>Ranura ${i + 1} · Vacía</h3><p>Sin partida guardada. Empieza una nueva aventura aquí.</p></div>
        <div class="save-actions">${!G ? `<button class="btn small primary" data-action="newgame-slot" data-slot="${i}">🌱 Nueva partida</button>` : `<button class="btn small" data-action="save-slot" data-slot="${i}">💾 Guardar aquí</button>`}</div>
      </div>`;
    }
    const sum = slotSummary(raw);
    const sc = sum.scenario;
    const btns = [];
    if (G) {
      if (G.slotIndex === i) btns.push(`<button class="btn small primary" data-action="save-slot" data-slot="${i}">💾 Guardar</button>`);
      else {
        btns.push(`<button class="btn small" data-action="save-slot" data-slot="${i}">💾 Guardar aquí</button>`);
        btns.push(`<button class="btn small primary" data-action="load-slot" data-slot="${i}">📂 Cargar</button>`);
      }
    } else {
      btns.push(`<button class="btn small primary" data-action="load-slot" data-slot="${i}">📂 Cargar</button>`);
      btns.push(`<button class="btn small" data-action="newgame-slot" data-slot="${i}">🌱 Nueva aquí</button>`);
    }
    btns.push(`<button class="btn small danger ghost" data-action="delete-slot" data-slot="${i}">🗑️ Borrar</button>`);
    return `<div class="save-card">
      <canvas class="save-thumb" data-thumb="${raw.scenarioId}" width="480" height="270" aria-hidden="true"></canvas>
      <div class="save-info">
        <h3>${esc(sum.name)} ${G && G.slotIndex === i ? '<span class="tag tiny good">En curso</span>' : ''}</h3>
        <p>${sc.icon} ${esc(sc.name)} · ${esc(sc.subtitle)}</p>
        <div class="save-meta"><span>🌅 Día ${sum.day}</span><span>🐱 ${sum.cats} gato${sum.cats === 1 ? '' : 's'}</span><span>🪙 ${sum.money}</span><span>💾 Ranura ${i + 1}</span></div>
        <div class="save-meta"><span>🕒 ${esc(sum.dateText)}</span></div>
      </div>
      <div class="save-actions">${btns.join('')}</div>
    </div>`;
  }).join('');
  return `<div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="Ranuras de guardado">
    <div class="modal-head">
      <div><p class="eyebrow">Guardado local</p><h2>🗂️ Ranuras de guardado</h2><p>Tres espacios guardados en este navegador.${G ? ' Puedes guardar la partida actual en cualquier ranura.' : ''}</p></div>
      <button class="btn icon-btn ghost" data-action="close-modal" aria-label="Cerrar">✕</button>
    </div>
    <div class="modal-body"><div class="slot-list">${cards}</div></div>
    <div class="modal-foot"><span class="foot-info">El guardado es local a este navegador y dispositivo.</span><button class="btn primary" data-action="close-modal">Cerrar</button></div>
  </div>`;
}

function buildSettingsHtml() {
  const rows = SETTING_DEFS.map(s => `<button class="setting-row" data-action="toggle-setting" data-key="${s.key}" role="switch" aria-checked="${settings[s.key] ? 'true' : 'false'}">
      <span class="s-ico" aria-hidden="true">${s.icon}</span>
      <span class="s-main"><strong>${esc(s.label)}</strong><small>${esc(s.desc)}</small></span>
      <span class="toggle" aria-hidden="true"></span>
    </button>`).join('');
  return `<div class="modal" role="dialog" aria-modal="true" aria-label="Ajustes">
    <div class="modal-head">
      <div><p class="eyebrow">Ajustes</p><h2>⚙️ Ajustes del juego</h2><p>Se recuerdan en este navegador para la próxima vez.</p></div>
      <button class="btn icon-btn ghost" data-action="close-modal" aria-label="Cerrar">✕</button>
    </div>
    <div class="modal-body">
      <div class="setting-list">${rows}</div>
      <p class="settings-note">🔊 El audio necesita una primera interacción con la página para activarse. La música y los efectos se sintetizan en directo, sin archivos externos. Los datos de las partidas se guardan solo en este navegador.</p>
    </div>
    <div class="modal-foot"><button class="btn primary" data-action="close-modal">Listo</button></div>
  </div>`;
}

function buildPauseHtml() {
  if (!G) return '';
  const sc = SCENARIO_MAP[G.scenarioId] || SCENARIOS[0];
  const w = WEATHERS[G.weather] || WEATHERS.sol;
  return `<div class="modal" role="dialog" aria-modal="true" aria-label="Menú de pausa">
    <div class="modal-head">
      <div><p class="eyebrow">Partida pausada</p><h2>☰ Menú del refugio</h2></div>
      <button class="btn icon-btn ghost" data-action="close-modal" aria-label="Cerrar">✕</button>
    </div>
    <div class="modal-body">
      <div class="pause-summary">
        <div class="p-emoji" aria-hidden="true">${sc.icon}</div>
        <div><h3>${esc(G.shelterName)}</h3><p>${esc(sc.name)} · Día ${dayOf(G)} · ${fmtTime(timeOfDay(G))} ${w.icon}<br>🐱 ${G.cats.length}/${capacityOf(G)} gatos · 🪙 ${fmtMoney(G.money)} · 💖 ${Math.round(G.reputation)} · 💾 Ranura ${(G.slotIndex ?? 0) + 1}</p></div>
      </div>
      <div class="menu-list">
        <button class="btn primary big" data-action="close-modal">▶ Seguir jugando</button>
        <button class="btn big" data-action="save-game">💾 Guardar partida</button>
        <button class="btn big" data-action="open-saves">🗂️ Ranuras de guardado</button>
        <button class="btn big" data-action="open-settings">⚙️ Ajustes</button>
        <button class="btn big" data-action="open-help">❓ Cómo jugar</button>
        <button class="btn big" data-action="open-credits">👥 Créditos</button>
        <button class="btn big danger ghost" data-action="quit-to-menu">🚪 Salir al menú principal</button>
      </div>
    </div>
  </div>`;
}

function buildHelpHtml() {
  return `<div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="Cómo jugar">
    <div class="modal-head">
      <div><p class="eyebrow">Guía rápida</p><h2>❓ Cómo jugar a Gativerso</h2><p>Todo lo esencial para cuidar de tus gatos y hacer crecer el refugio.</p></div>
      <button class="btn icon-btn close-x" data-action="close-modal" aria-label="Cerrar">✕</button>
    </div>
    <div class="modal-body">
      <div class="help-grid">
        <section class="help-section"><h3>🎯 Tu misión</h3><p>Cuida de los gatos del refugio, mantén sus necesidades cubiertas, cría camadas, supera misiones y encuentra hogar para ellos. Cada adopción trae donativos y reputación; los vecinos también dejan monedas cada día.</p></section>
        <section class="help-section"><h3>🖱️ Controles</h3><ul>
          <li><b>Clic o toque</b> en un gato o instalación del refugio para abrir su ficha.</li>
          <li><span class="key">Espacio</span> pausa o reanuda; <span class="key">1</span> <span class="key">2</span> <span class="key">4</span> cambian la velocidad.</li>
          <li><span class="key">Esc</span> abre el menú de pausa o cierra la ventana actual.</li>
          <li>En <b>Construir</b>: elige una instalación, toca el suelo para ajustar la vista previa y pulsa <b>Colocar aquí</b>.</li>
        </ul></section>
        <section class="help-section"><h3>🍖 Cuidados básicos</h3><p>Los gatos comen, beben y usan el arenero solos si están surtidos. Usa la <b>barra rápida</b> para rellenar comederos y bebederos, limpiar areneros y lanzar la campaña de donativos diaria. Acaricia, cepilla, da snacks y juega desde la ficha de cada gato.</p></section>
        <section class="help-section"><h3>🧬 Genética y camadas</h3><p>Las gatas crían a partir de los 16 días y entran en celo cada pocos días. Buscarán un macho compatible; tras unos 2 días nacerá la camada. Los gatitos heredan genes de ambos padres con mutaciones sorprendentes: colores, dibujos, ojos, pelo largo, orejas plegadas, talla y más. El <b>Cuaderno</b> guarda las camadas y el catálogo de razas descubiertas.</p></section>
        <section class="help-section"><h3>🚪 Visitantes y acogidas</h3><p>Cuando hay gatos adoptables, llegarán visitantes con preferencias de carácter y edad. La compatibilidad debe ser de <b>55% o más</b> para aprobar la adopción. Los gatitos menores de 12 días, las embarazadas, las que amamantan y los gatos con salud baja no son adoptables. Si el refugio tiene hueco, acepta solicitudes de acogida para rescatar nuevos gatos.</p></section>
        <section class="help-section"><h3>🩺 Salud</h3><p>Los síntomas aparecen sin diagnosticar. Diagnostica y luego trata con medicina; el gato se recuperará con el tiempo. Los gatos sucios, hambrientos o estresados enferman más. La <b>estación veterinaria</b> hace el diagnóstico gratis y abarata los tratamientos.</p></section>
        <section class="help-section"><h3>🌦️ Clima y eventos</h3><p>Cada escenario tiene su propio clima, que afecta al ánimo, el estrés, la higiene o el consumo. Los eventos del refugio detienen el tiempo y te ofrecen dos decisiones con consecuencias: dinero, objetos, salud, nuevos gatos o cambios en el ánimo.</p></section>
        <section class="help-section"><h3>💾 Guardado y escenarios</h3><p>Tres ranuras locales y autoguardado cada 25 segundos. Si cierras el navegador, tu partida seguirá ahí. Los nueve escenarios (Casa, Callejón, Cementerio, Polo Norte, Parque, Castillo, Cielo, Infierno y Hospital) tienen gatos, climas y eventos propios.</p></section>
      </div>
    </div>
    <div class="modal-foot"><button class="btn primary" data-action="close-modal">Entendido 🐾</button></div>
  </div>`;
}

function buildCreditsHtml() {
  return `<div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="Créditos">
    <div class="modal-head">
      <div><p class="eyebrow">Créditos</p><h2>👥 Gativerso: Refugio para gatos</h2><p>Un pequeño ecosistema felino hecho con HTML, CSS y JavaScript puro, sin dependencias externas.</p></div>
      <button class="btn icon-btn close-x" data-action="close-modal" aria-label="Cerrar">✕</button>
    </div>
    <div class="modal-body">
      <div class="credits-hero">
        <div class="credits-paw" aria-hidden="true">🐾</div>
        <p><b>Gativerso</b> es un simulador de vida felina, genética y gestión de refugios. Cada gato tiene su propio genoma, carácter, necesidades, relaciones e historia; tú cuidas del refugio y le buscas un hogar.</p>
        <span class="credits-version">Versión 1.0 · PC y Android</span>
      </div>
      <div class="help-grid">
        <section class="help-section"><h3>💻 Diseño y programación</h3><p>Simulación modular: motor de juego, IA autónoma de gatos, genética mendeliana con mutaciones, economía, misiones, eventos y guardado local. Proyecto abierto de la comunidad OMGithub.</p></section>
        <section class="help-section"><h3>🎨 Arte y escenarios</h3><p>Pixel art procedural dibujado en tiempo real sobre Canvas 2D: gatos, retratos, camadas, instalaciones, climas y los nueve escenarios (Casa, Callejón, Cementerio, Polo Norte, Parque, Castillo, Cielo, Infierno y Hospital).</p></section>
        <section class="help-section"><h3>🎵 Sonido</h3><p>Música ambiente y efectos (maullidos, monedas, construcción, curación) sintetizados con Web Audio API; no se carga ningún archivo externo. Se pueden desactivar en Ajustes.</p></section>
        <section class="help-section"><h3>🧬 Genética felina</h3><p>17 razas y mestizos con herencia de color, patrón, ojos, pelaje, orejas, cola y talla, además de mutaciones espontáneas. El Cuaderno del refugio conserva camadas, adopciones y descubrimientos.</p></section>
        <section class="help-section"><h3>🛠️ Tecnología</h3><p>HTML5, CSS responsive con estética pixel art, JavaScript ES Modules, Canvas 2D, Web Audio API y <code>localStorage</code> para las tres ranuras de guardado y los ajustes. Funciona sin conexión.</p></section>
        <section class="help-section"><h3>💛 Agradecimientos</h3><p>A todos los gatos que ronronean, a quienes adoptan y a quienes cuidan de los animales abandonados. Este juego está dedicado a ellos. 🐈</p></section>
      </div>
    </div>
    <div class="modal-foot"><button class="btn primary" data-action="close-modal">Cerrar</button></div>
  </div>`;
}

// ==========================================================================
// Modales: apertura y flujos
// ==========================================================================
function maybeOpenEvent() {
  if (!G?.event || ui.modal === 'event') return;
  ui.eventResult = null; ui.confirm = null; ui.modal = 'event';
  renderModal();
  AudioSys.sfx('warn');
  showToast('🎪 Un evento requiere tu decisión.', 'event', '🎪');
}

function openNewGameModal(slot = null) {
  let target = slot;
  if (target === null || target === undefined) {
    target = 0;
    for (let i = 0; i < SAVE_SLOTS; i++) { if (!readSlot(i)) { target = i; break; } }
  }
  ui.newGame = { slot: target, scenarioId: 'casa', name: SCENARIO_SHELTER.casa, nameTouched: false };
  ui.modal = 'newgame';
  renderModal();
  AudioSys.sfx('click');
}

function openSavesModal() {
  ui.modal = 'saves'; ui.confirm = null;
  renderModal();
  AudioSys.sfx('click');
}

function selectNewGameScenario(id) {
  if (!SCENARIO_MAP[id]) return;
  ui.newGame.scenarioId = id;
  if (!ui.newGame.nameTouched) ui.newGame.name = SCENARIO_SHELTER[id] || 'Refugio Gativerso';
  renderModal();
  AudioSys.sfx('click');
}

function toggleSetting(key) {
  if (!SETTING_DEFS.some(s => s.key === key)) return;
  settings[key] = !settings[key];
  saveSettings(settings);
  AudioSys.syncMusic();
  if (key === 'sfx' && settings.sfx) AudioSys.sfx('click');
  if (key === 'particles' && G) refreshPanelMaybe();
  rerenderModal();
}

function handleBackdropClick() {
  if (ui.modal === 'confirm') { resolveConfirm(false); return; }
  if (ui.modal === 'event') { if (ui.eventResult) closeEventResult(); return; }
  closeAnyModal();
}

function closeAnyModal() {
  if (ui.modal === 'event') { if (ui.eventResult) closeEventResult(); return; }
  if (ui.modal === 'confirm') { resolveConfirm(false); return; }
  closeModal();
  if (G && ui.screen === 'game') refreshNow();
}

function closeEventResult() {
  ui.eventResult = null; ui.modal = null; ui.confirm = null;
  if (els?.modalRoot) els.modalRoot.innerHTML = '';
  AudioSys.sfx('click');
  if (G) { markPanelDirty(); refreshNow(); }
}

function resolveEventChoice(index) {
  if (!G?.event) return;
  const def = EVENTS[G.event.id];
  if (!def) { G.event = null; ui.modal = null; if (els?.modalRoot) els.modalRoot.innerHTML = ''; return; }
  const res = resolveEvent(G, index);
  if (res.ok) {
    if (G._toasts) G._toasts.length = 0;
    ui.eventResult = { title: def.title, icon: def.icon, tone: def.tone, text: res.message };
    AudioSys.sfx('pop');
    markPanelDirty(); updateHud(); refreshTabs(); renderQuickBar();
    if (!ui.pointerDown) renderPanel(true);
    renderModal();
  } else {
    showToast(res.message || 'No se pudo resolver el evento.', 'warn', '⚠️');
    AudioSys.sfx('error');
  }
}

function requestNewGame() {
  const ng = ui.newGame;
  const name = (ng.name || '').trim() || SCENARIO_SHELTER[ng.scenarioId] || 'Refugio Gativerso';
  ng.name = name;
  const start = () => {
    let state;
    try {
      state = createNewGame({ slotIndex: ng.slot, scenarioId: ng.scenarioId, shelterName: name });
      state.slotIndex = ng.slot;
    } catch (err) {
      console.error('No se pudo crear la partida', err);
      showToast('No se pudo crear la partida. Inténtalo de nuevo.', 'bad', '⚠️');
      return;
    }
    enterGame(state);
    saveGame(false);
    AudioSys.sfx('good');
    showToast(`🐾 ¡${state.shelterName} abre sus puertas! Cuida de tus primeros gatos.`, 'good', '🏡');
  };
  const existing = readSlot(ng.slot);
  if (existing) {
    const sum = slotSummary(existing);
    openConfirm({
      title: '¿Sobrescribir esta ranura?', icon: '⚠️', danger: true, confirmLabel: 'Sobrescribir y empezar',
      text: `La ranura ${ng.slot + 1} ya contiene «${sum.name}» (${sum.scenario.name}, día ${sum.day}). Empezar una partida nueva la borrará para siempre.`,
      onConfirm: start, returnTo: 'newgame',
    });
  } else start();
}

function requestLoadSlot(slot) {
  const raw = readSlot(slot);
  if (!raw) { showToast('Esa ranura está vacía.', 'warn', '💾'); return; }
  if (G) {
    const sum = slotSummary(raw);
    openConfirm({
      title: '¿Cargar esta partida?', icon: '📂', confirmLabel: 'Cargar partida',
      text: `Se cargará «${sum.name}» (${sum.scenario.name}, día ${sum.day}) desde la ranura ${slot + 1}. Tu partida actual se descartará si tenía cambios sin guardar.`,
      onConfirm: () => { loadGame(slot); },
    });
  } else loadGame(slot);
}

function requestSaveSlot(slot) {
  if (!G) return;
  const raw = readSlot(slot);
  const direct = () => {
    G.slotIndex = slot;
    const ok = saveGame(true);
    if (ok) {
      ui.modal = 'saves'; renderModal();
      if (ui.screen === 'menu') renderMenu();
    }
  };
  if (raw && G.slotIndex !== slot) {
    const sum = slotSummary(raw);
    openConfirm({
      title: '¿Sobrescribir la ranura?', icon: '💾', danger: true, confirmLabel: 'Sobrescribir',
      text: `La ranura ${slot + 1} contiene «${sum.name}» (${sum.scenario.name}, día ${sum.day}). Se sustituirá por tu partida actual, que pasará a guardarse ahí.`,
      onConfirm: direct, returnTo: 'saves',
    });
  } else direct();
}

function requestDeleteSlot(slot) {
  const raw = readSlot(slot);
  if (!raw) return;
  const sum = slotSummary(raw);
  openConfirm({
    title: '¿Borrar esta partida?', icon: '🗑️', danger: true, confirmLabel: 'Borrar partida',
    text: `Se borrará para siempre «${sum.name}» (${sum.scenario.name}, día ${sum.day}) de la ranura ${slot + 1}. Esta acción no se puede deshacer.`,
    onConfirm: () => {
      removeSlot(slot);
      showToast(`Ranura ${slot + 1} borrada.`, 'info', '🗑️');
      ui.modal = 'saves'; renderModal();
      if (ui.screen === 'menu') renderMenu();
    },
  });
}

function requestQuitToMenu() {
  openConfirm({
    title: '¿Salir al menú principal?', icon: '🚪', confirmLabel: 'Salir al menú',
    text: 'Tu partida se guardará en la ranura actual antes de volver al menú. Podrás continuarla cuando quieras.',
    onConfirm: () => { showMenu(); AudioSys.sfx('click'); },
  });
}

function confirmAdoption(vid, cid) {
  const v = G.visitors.find(x => x.id === vid), cat = G.cats.find(c => c.id === cid);
  if (!v || !cat) { showToast('La adopción ya no está disponible.', 'warn', 'ℹ️'); refreshNow(); return; }
  const match = visitorMatch(G, v, cat);
  openConfirm({
    title: '¿Aprobar esta adopción?', icon: '🏡', confirmLabel: 'Aprobar adopción',
    text: `${cat.name} (${getBreed(cat.breedId).name}) se irá a un nuevo hogar con ${v.emoji} ${v.name}. Compatibilidad ${match}%. Recibirás un donativo y +2 de reputación.`,
    onConfirm: () => {
      const res = applyResult(approveAdoption(G, vid, cid));
      if (res?.ok) AudioSys.sfx('love');
      refreshNow();
    },
  });
}

function confirmRemoveFacility(id) {
  const f = G.facilities.find(x => x.id === id); if (!f) return;
  const def = FACILITIES[f.type];
  const refund = sellValue(f);
  openConfirm({
    title: `¿Retirar ${def.name}?`, icon: '💸', danger: true, confirmLabel: 'Retirar instalación',
    text: `Se venderá ${def.name} (nivel ${f.level}) y recuperarás ${refund} monedas. Los gatos dejarán de usarla y las plazas de capacidad que aporte se perderán.`,
    onConfirm: () => {
      const res = applyResult(removeFacility(G, id));
      if (ui.facDetail === id) ui.facDetail = null;
      if (res?.ok) AudioSys.sfx('coin');
      refreshNow();
    },
  });
}

// ==========================================================================
// Navegación del panel y acciones sobre gatos
// ==========================================================================
const CAT_ACTIONS = { 'pet-cat': petCat, 'brush-cat': brushCat, 'feed-cat': feedCat, 'snack-cat': giveSnack, 'play-cat': playWithCat, 'diagnose-cat': diagnoseCat, 'treat-cat': treatCat };

function switchTab(id) {
  if (!TAB_MAP[id] || !G) return;
  if (placing()) cancelPlacement(false);
  ui.tab = id; ui.pointerDown = false;
  refreshTabs(); renderPanel(false);
  AudioSys.sfx('click');
}

function openCatDetail(id) {
  if (!G || !G.cats.some(c => c.id === id)) return;
  if (placing()) cancelPlacement(false);
  ui.tab = 'gatos'; ui.detail = id; ui.pointerDown = false;
  refreshTabs(); renderPanel(false);
  AudioSys.sfx('click');
}

// ==========================================================================
// Colocación y movimiento de instalaciones
// ==========================================================================
function placing() { return !!(ui.buildType || ui.moveFacId); }

function ghostFacility() {
  if (!G || !placing()) return null;
  const pos = ui.ghostPos || { x: 240, y: 204 };
  if (ui.moveFacId) {
    const f = G.facilities.find(x => x.id === ui.moveFacId);
    return f ? { ...f, x: pos.x, y: pos.y } : null;
  }
  const def = FACILITIES[ui.buildType];
  if (!def) return null;
  return { id: 'ghost', type: ui.buildType, x: pos.x, y: pos.y, level: 1, capacity: def.capacity || 0, fill: def.capacity || 0, dirt: 0, arenaBonus: 0 };
}

function placementCheck() {
  const g = ghostFacility();
  if (!g) return { ok: false, message: 'No hay nada que colocar.' };
  const pos = canPlaceAt(G, g.x, g.y, ui.moveFacId || null);
  if (!pos.ok) return pos;
  if (ui.buildType) {
    const def = FACILITIES[ui.buildType];
    if (G.money < def.cost) return { ok: false, message: `Te faltan monedas: ${def.name} cuesta ${def.cost} 🪙.` };
  }
  return { ok: true, message: ui.moveFacId ? 'Nueva ubicación válida.' : 'Lugar válido para colocar.' };
}

function updatePlacementUi() {
  if (!els) return;
  const on = placing();
  if (els.placementBar) els.placementBar.classList.toggle('hidden', !on);
  if (els.worldCanvas) els.worldCanvas.classList.toggle('placing', on);
  if (!on) return;
  const g = ghostFacility(); if (!g) return;
  const def = FACILITIES[g.type] || { name: g.type, icon: '🔨' };
  const chk = placementCheck();
  if (els.placementIcon) els.placementIcon.textContent = def.icon;
  if (els.placementTitle) els.placementTitle.textContent = ui.moveFacId ? `Mover ${def.name}` : `Colocar ${def.name}`;
  if (els.placementSub) els.placementSub.textContent = chk.ok ? `✅ ${chk.message} Toca el suelo para ajustar la vista previa.` : `⛔ ${chk.message}`;
  if (els.placementBar) els.placementBar.classList.toggle('invalid', !chk.ok);
  if (els.placementConfirm) { els.placementConfirm.disabled = !chk.ok; els.placementConfirm.textContent = ui.moveFacId ? 'Mover aquí' : 'Colocar aquí'; }
}

function hideHoverChip() {
  ui.hover = null;
  if (els?.hoverChip) { els.hoverChip.classList.add('hidden'); els.hoverChip.textContent = ''; }
  if (els?.worldCanvas) els.worldCanvas.classList.remove('can-pick');
}
function showHoverChip(text) {
  if (!els?.hoverChip) return;
  els.hoverChip.textContent = text;
  els.hoverChip.classList.remove('hidden');
}

function beginPlacement({ type = null, moveId = null } = {}) {
  if (!G) return;
  if (type) {
    const def = FACILITIES[type];
    if (!def) return;
    if (G.money < def.cost) { showToast(`Te faltan monedas: ${def.name} cuesta ${def.cost} 🪙.`, 'warn', '🪙'); playToastSfx('warn'); return; }
  }
  if (moveId) {
    const f = G.facilities.find(x => x.id === moveId);
    if (!f) return;
    ui.ghostPos = { x: f.x, y: f.y };
    ui.moveFacId = moveId; ui.buildType = null; ui.facDetail = moveId;
  } else {
    ui.buildType = type; ui.moveFacId = null; ui.ghostPos = { x: 240, y: 204 };
  }
  ui.tab = 'construir'; ui.detail = null; ui.pointerDown = false;
  hideHoverChip();
  updatePlacementUi(); refreshNow();
  AudioSys.sfx('click');
}

function cancelPlacement(refresh = true) {
  const was = placing();
  ui.buildType = null; ui.moveFacId = null; ui.ghostPos = null;
  updatePlacementUi();
  if (els?.worldCanvas) els.worldCanvas.classList.remove('placing');
  if (was) {
    hideHoverChip();
    markPanelDirty();
    if (refresh) refreshNow();
  }
}

function setGhost(p) {
  if (!placing()) return;
  const x = Math.round(clamp(p.x, VIEW.minX, VIEW.maxX));
  const y = Math.round(clamp(p.y, VIEW.minY, VIEW.maxY));
  if (!ui.ghostPos || ui.ghostPos.x !== x || ui.ghostPos.y !== y) {
    ui.ghostPos = { x, y };
    updatePlacementUi();
  }
}

function confirmPlacement() {
  if (!G || !placing()) return;
  const g = ghostFacility(); if (!g) { cancelPlacement(true); return; }
  const chk = placementCheck();
  if (!chk.ok) { showToast(chk.message || 'No se puede colocar aquí.', 'warn', '⛔'); playToastSfx('warn'); return; }
  const def = FACILITIES[g.type];
  if (ui.moveFacId) {
    const id = ui.moveFacId;
    const res = moveFacility(G, id, g.x, g.y);
    if (res.ok) {
      if (G._toasts) G._toasts.length = 0;
      showToast(`↔️ ${def.name} movida a la nueva ubicación.`, 'good', '↔️');
      AudioSys.sfx('pop');
      ui.facDetail = id;
    } else applyResult(res);
    cancelPlacement(true);
  } else {
    const res = placeFacility(G, ui.buildType, g.x, g.y);
    if (res.ok) {
      ui.facDetail = res.facility.id;
      AudioSys.sfx('build');
      drainToasts();
    } else applyResult(res);
    cancelPlacement(true);
  }
}

// ==========================================================================
// Mundo: dibujo, puntero y selección
// ==========================================================================
function drawPauseBadge(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,10,32,.8)'; ctx.fillRect(198, 8, 84, 20);
  ctx.strokeStyle = '#ffcf6b'; ctx.lineWidth = 1.5; ctx.strokeRect(198.5, 8.5, 83, 19);
  ctx.fillStyle = '#ffe4a8'; ctx.font = 'bold 11px "Pixelify Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('⏸ PAUSA', 240, 18.5);
  ctx.restore();
}

function drawGhost(ctx) {
  const g = ghostFacility(); if (!g) return;
  const chk = placementCheck();
  const b = FACILITY_BOUNDS[g.type] || { w: 44, h: 36 };
  ctx.save();
  ctx.fillStyle = chk.ok ? 'rgba(127,224,195,.26)' : 'rgba(255,110,122,.26)';
  ctx.beginPath(); ctx.ellipse(g.x, g.y - 2, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = chk.ok ? '#7fe0c3' : '#ff6e7a'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.lineDashOffset = -ui.t * 10;
  ctx.strokeRect(g.x - b.w / 2 - 4, g.y - b.h - 8, b.w + 8, b.h + 13);
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.82;
  drawFacility(ctx, g, G, ui.t, { ghost: true });
  ctx.restore();
}

function drawGameWorld() {
  const ctx = worldCtx; if (!ctx || !G) return;
  drawWorld(ctx, G, ui.t, {
    selectedCatId: ui.tab === 'gatos' && ui.detail ? ui.detail : null,
    selectedFacilityId: ui.tab === 'construir' && ui.facDetail ? ui.facDetail : null,
    dimFacilityId: ui.moveFacId || null,
    particles: !!settings.particles,
  });
  if (placing()) drawGhost(ctx);
  if (G.paused) drawPauseBadge(ctx);
}

function worldPoint(e) {
  const rect = els.worldCanvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) / Math.max(1, rect.width) * VIEW_W,
    y: (e.clientY - rect.top) / Math.max(1, rect.height) * VIEW_H,
  };
}

function onWorldPointerMove(e) {
  if (!G || ui.screen !== 'game') return;
  const p = worldPoint(e);
  if (placing()) { setGhost(p); return; }
  if (e.pointerType === 'touch') return;
  const cat = hitTestCat(G, p.x, p.y);
  if (cat) {
    ui.hover = { kind: 'cat', id: cat.id };
    showHoverChip(`🐾 ${cat.name} · ${cat.label || 'Explorando'}`);
    els.worldCanvas.classList.add('can-pick');
    return;
  }
  const fac = hitTestFacility(G, p.x, p.y);
  if (fac) {
    const def = FACILITIES[fac.type] || { name: fac.type, icon: '🔨' };
    const st = facilityStatus(fac);
    ui.hover = { kind: 'fac', id: fac.id };
    showHoverChip(`${def.icon} ${def.name} · ${st.small}`);
    els.worldCanvas.classList.add('can-pick');
    return;
  }
  hideHoverChip();
}

function onWorldPointerDown(e) {
  if (!G || ui.screen !== 'game') return;
  if (placing()) setGhost(worldPoint(e));
}

function onWorldClick(e) {
  if (!G || ui.screen !== 'game') return;
  const p = worldPoint(e);
  if (placing()) { setGhost(p); return; }
  const cat = hitTestCat(G, p.x, p.y);
  if (cat) { openCatDetail(cat.id); return; }
  const fac = hitTestFacility(G, p.x, p.y);
  if (fac) {
    ui.facDetail = fac.id; ui.tab = 'construir'; ui.detail = null; ui.pointerDown = false;
    refreshTabs(); renderPanel(false);
    AudioSys.sfx('click');
  }
}

// ==========================================================================
// Despacho de acciones
// ==========================================================================
function onDocumentClick(e) {
  const el = e.target?.closest?.('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (!action) return;
  try { dispatchAction(action, el, e); }
  catch (err) {
    console.error(`Error en la acción ${action}:`, err);
    showToast('Algo salió mal al realizar la acción.', 'bad', '⚠️');
  }
}

function dispatchAction(action, el, e) {
  const ds = el.dataset || {};
  switch (action) {
    case 'continue-game': unlockAudio(); continueLatest(); return;
    case 'open-newgame': if (G) return; unlockAudio(); openNewGameModal(); return;
    case 'open-saves': openSavesModal(); return;
    case 'open-help': ui.modal = 'help'; renderModal(); AudioSys.sfx('click'); return;
    case 'open-credits': ui.modal = 'credits'; renderModal(); AudioSys.sfx('click'); return;
    case 'open-settings': ui.modal = 'settings'; renderModal(); AudioSys.sfx('click'); return;
    case 'open-menu': if (G) { openModal('pause'); AudioSys.sfx('click'); } return;
    case 'close-modal': closeAnyModal(); return;
    case 'backdrop': if (e.target === el) handleBackdropClick(); return;
    case 'confirm-yes': resolveConfirm(true); return;
    case 'confirm-no': resolveConfirm(false); return;
    case 'toggle-setting': toggleSetting(ds.key); return;
    case 'ng-slot': ui.newGame.slot = clamp(Number(ds.slot) || 0, 0, SAVE_SLOTS - 1); renderModal(); AudioSys.sfx('click'); return;
    case 'ng-scenario': selectNewGameScenario(ds.scenario); return;
    case 'ng-create': requestNewGame(); return;
    case 'newgame-slot': openNewGameModal(clamp(Number(ds.slot) || 0, 0, SAVE_SLOTS - 1)); return;
    case 'load-slot': requestLoadSlot(Number(ds.slot) || 0); return;
    case 'save-slot': requestSaveSlot(Number(ds.slot) || 0); return;
    case 'delete-slot': requestDeleteSlot(Number(ds.slot) || 0); return;
    case 'save-game': saveGame(true); return;
    case 'quit-to-menu': requestQuitToMenu(); return;
    case 'resolve-event': resolveEventChoice(Number(ds.index) || 0); return;
    case 'close-event-result': closeEventResult(); return;
  }
  if (!G || ui.screen !== 'game') return;
  switch (action) {
    case 'toggle-pause': togglePause(); return;
    case 'set-speed': setSpeed(Number(ds.speed)); return;
    case 'set-tab': switchTab(ds.tab); return;
    case 'diary-tab': ui.diaryTab = ds.tab || 'registro'; ui.pointerDown = false; renderPanel(false); AudioSys.sfx('click'); return;
    case 'open-cat': openCatDetail(ds.id); return;
    case 'back-cats': ui.detail = null; ui.pointerDown = false; renderPanel(false); AudioSys.sfx('click'); return;
    case 'select-facility': ui.facDetail = ds.id || null; ui.pointerDown = false; renderPanel(true); AudioSys.sfx('click'); return;
    case 'pet-cat': case 'brush-cat': case 'feed-cat': case 'snack-cat': case 'play-cat': case 'diagnose-cat': case 'treat-cat': {
      const fn = CAT_ACTIONS[action];
      const res = fn ? fn(G, ds.id) : { ok: false, message: 'Acción no disponible.' };
      applyResult(res);
      refreshNow();
      return;
    }
    case 'claim-mission': applyResult(claimMission(G, ds.id)); refreshNow(); return;
    case 'approve-adoption': confirmAdoption(ds.vid, ds.cid); return;
    case 'reject-visitor': applyResult(rejectVisitor(G, ds.vid)); refreshNow(); return;
    case 'accept-intake': { const res = applyResult(acceptIntake(G, ds.id)); if (res?.ok) AudioSys.sfx('love'); refreshNow(); return; }
    case 'reject-intake': applyResult(rejectIntake(G, ds.id)); refreshNow(); return;
    case 'buy-item': applyResult(buyItem(G, ds.id, Number(ds.qty) || 1)); refreshNow(); return;
    case 'start-build': beginPlacement({ type: ds.type }); return;
    case 'start-move': beginPlacement({ moveId: ds.id }); return;
    case 'placement-confirm': confirmPlacement(); return;
    case 'placement-cancel': cancelPlacement(true); AudioSys.sfx('click'); return;
    case 'upgrade-facility': applyResult(upgradeFacility(G, ds.id)); refreshNow(); return;
    case 'remove-facility': confirmRemoveFacility(ds.id); return;
    case 'fill-facility': applyResult(fillFacility(G, ds.id)); refreshNow(); return;
    case 'clean-litter': {
      const res = cleanLitter(G, ds.id);
      if (res?.ok) { drainToasts(); applyResult({ ...res, toast: true, type: 'good', icon: '🧹' }); }
      else applyResult(res);
      refreshNow();
      return;
    }
    case 'quick-fill-food': applyResult(fillAllBowls(G, 'food')); refreshNow(); return;
    case 'quick-fill-water': applyResult(fillAllBowls(G, 'water')); refreshNow(); return;
    case 'quick-clean': applyResult(cleanAllLitters(G)); refreshNow(); return;
    case 'quick-campaign': applyResult(startCampaign(G)); refreshNow(); return;
  }
}

// ==========================================================================
// Teclado, entrada y arranque
// ==========================================================================
function onKeyDown(e) {
  unlockAudio();
  const target = e.target;
  const typing = target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || '');
  if (typing) {
    if (e.key === 'Enter' && ui.modal === 'newgame') { e.preventDefault(); requestNewGame(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeAnyModal(); }
    return;
  }
  if (ui.modal) {
    if (ui.modal === 'confirm') {
      if (e.key === 'Escape') { e.preventDefault(); resolveConfirm(false); }
      else if (e.key === 'Enter') { e.preventDefault(); resolveConfirm(true); }
      return;
    }
    if (ui.modal === 'event') {
      if (ui.eventResult && (e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); closeEventResult(); }
      else if (!ui.eventResult && (e.key === '1' || e.key === '2')) {
        const idx = Number(e.key) - 1;
        if (EVENTS[G?.event?.id]?.choices?.[idx]) { e.preventDefault(); resolveEventChoice(idx); }
      }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); closeAnyModal(); }
    return;
  }
  if (ui.screen !== 'game' || !G) return;
  if (e.code === 'Space') { if (!e.repeat) { e.preventDefault(); togglePause(); } }
  else if (e.key === '1' || e.key === '2' || e.key === '4') { setSpeed(Number(e.key)); }
  else if (e.key === 'Escape') {
    if (placing()) cancelPlacement(true);
    else { openModal('pause'); AudioSys.sfx('click'); }
  }
}

function drawMenu() {
  if (!menuCtx || !els?.menuCanvas) return;
  if (!menuShown) { buildMenuDemo(); menuShown = true; }
  const cv = els.menuCanvas;
  const pw = VIEW_W * 2, ph = VIEW_H * 2;
  if (cv.width !== pw) cv.width = pw;
  if (cv.height !== ph) cv.height = ph;
  const ctx = menuCtx;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (menuBg) ctx.drawImage(menuBg, 0, 0, VIEW_W, VIEW_H);
  for (const c of demoCats) drawCat(ctx, c, MENU_STATE, ui.menuT);
}

let menuLoopStarted = false;
function startMenuLoop() {
  if (menuLoopStarted) return;
  menuLoopStarted = true;
  let last = performance.now();
  const loop = (ts) => {
    const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000)); last = ts;
    if (ui.screen === 'menu') { ui.menuT += dt; drawMenu(); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function bindEvents() {
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (e.target?.closest?.('#panel-body')) { clearTimeout(ui._ptrT); ui.pointerDown = true; }
  }, true);
  const release = () => {
    clearTimeout(ui._ptrT);
    ui._ptrT = setTimeout(() => { ui.pointerDown = false; }, 140);
  };
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('click', onDocumentClick);

  if (els.worldCanvas) {
    els.worldCanvas.addEventListener('pointermove', onWorldPointerMove);
    els.worldCanvas.addEventListener('pointerdown', onWorldPointerDown);
    els.worldCanvas.addEventListener('pointerleave', () => { if (!placing()) hideHoverChip(); });
    els.worldCanvas.addEventListener('click', onWorldClick);
  }
  if (els.modalRoot) {
    els.modalRoot.addEventListener('input', (e) => {
      const t = e.target;
      if (t && t.matches?.('[data-ng="name"]')) {
        ui.newGame.name = t.value;
        ui.newGame.nameTouched = t.value.trim().length > 0;
      }
    });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && ui.screen === 'game') saveGame(false); });
  window.addEventListener('pagehide', () => { if (G && ui.screen === 'game') saveGame(false); });
  window.addEventListener('resize', () => { /* el CSS y el canvas lógico se adaptan solos */ });
}

function boot() {
  cacheEls();
  if (!els.app) return;
  bindEvents();
  renderMenu();
  startMenuLoop();
}

boot();
