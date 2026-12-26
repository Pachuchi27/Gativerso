// Motor de simulación: economía, instalaciones, misiones, visitantes, eventos y ciclo de vida.
import {
  SAVE_VERSION, clamp, rand, randInt, pick, shuffle, deepClone, genId, dayOf, timeOfDay, fmtTime, fmtDayTime, addLog, pushToast,
  MIN_PER_DAY, phaseOf, cap, ageDays
} from './core.js';
import {
  FACILITIES, SHOP_ITEMS, CONDITIONS, INTAKE_KINDS, VISITOR_NAMES, VISITOR_EMOJI,
  PREF_LABELS, TRAITS, MISSION_TEMPLATES, INITIAL_MISSIONS, BREEDS, MESTIZO, getBreed, STAGES
} from './data.js';
import { SCENARIOS, SCENARIO_MAP, WEATHERS, EVENTS } from './content.js';
import {
  createCat, createKitten, ensureDerived, getStage, updateNeeds, addCondition, relationLabel, relationList, stepCat,
  compatibilityScore, restFacilities, playFacilities, hasStation, ensureRelation, adjustRelation, WORLD
} from './cats.js';
import { randomGenotypeForBreed, inheritGenotype, getPhenotype, resolveBreed, phenotypeTags, breedName, genotypeSummary } from './genetics.js';

export const BASE_CAPACITY = 8;
const GENERIC_EVENTS = ['donacion-anonima', 'visita-veterinaria'];
const SCENARIO_BREEDS = {
  casa: ['persa', 'british-shorthair', 'domestico-largo', 'ragdoll', 'domestico-corto', 'scottish-fold'],
  callejon: ['domestico-corto', 'bengali', 'american-shorthair', 'mestizo', 'domestico-largo'],
  cementerio: ['azul-ruso', 'sphynx', 'british-shorthair', 'mestizo', 'domestico-largo', 'siames'],
  'polo-norte': ['siberiano', 'bosque-noruego', 'maine-coon', 'domestico-largo', 'american-shorthair'],
  parque: ['maine-coon', 'bengali', 'abisinio', 'domestico-corto', 'american-shorthair', 'domestico-largo'],
  castillo: ['persa', 'ragdoll', 'angora-turco', 'british-shorthair', 'scottish-fold'],
  cielo: ['angora-turco', 'ragdoll', 'birmano', 'domestico-largo', 'mestizo', 'azul-ruso'],
  infierno: ['bengali', 'sphynx', 'abisinio', 'domestico-corto', 'mestizo'],
  hospital: ['siames', 'british-shorthair', 'ragdoll', 'domestico-corto', 'scottish-fold', 'sphynx', 'birmano'],
};

// ---------- Creación de partida ----------
function makeFacilityObject(state, type, x, y, level = 1) {
  const def = FACILITIES[type]; if (!def) return null;
  const baseCap = (def.capacity || 0) + (def.capacity ? level - 1 : 0);
  return {
    id: genId('fac', state), type, x, y, level, capacity: baseCap, fill: baseCap, dirt: 0, uses: 0, arenaBonus: 0,
  };
}

function randomGenetics(pool, sex, forceMixed = false) {
  const mixed = forceMixed || pool.includes('mestizo') && Math.random() < 0.22;
  if (mixed) {
    const pure = pool.filter(b => b !== 'mestizo');
    let b1 = pick(pure), b2 = pick(pure.filter(b => b !== b1));
    if (!b2) b2 = b1;
    const genotype = inheritGenotype(randomGenotypeForBreed(b1, 'f'), randomGenotypeForBreed(b2, 'm'), sex);
    return { breedId: 'mestizo', mixed: true, genotype };
  }
  const pure = pool.filter(b => b !== 'mestizo');
  const breedId = pick(pure.length ? pure : Object.keys(BREEDS));
  return { breedId, mixed: false, genotype: randomGenotypeForBreed(breedId, sex) };
}

function spawnStarter(state, { sex, ageDays: age, pool, x, y, heatDelay }) {
  const { breedId, mixed, genotype } = randomGenetics(pool, sex, false);
  const cat = createCat(state, {
    sex, genotype, breedId, mixed, ageDays: age, origin: 'inicio', x, y, heatDelay,
    needs: { hunger: rand(56, 64), thirst: rand(58, 66), energy: rand(62, 72), hygiene: rand(72, 82), happiness: rand(66, 76), stress: rand(7, 14), affection: rand(50, 60), bladder: rand(15, 28), health: 96 },
  });
  ensureDerived(state, cat);
  return cat;
}

export function createNewGame({ slotIndex = 0, scenarioId = 'casa', shelterName = 'Refugio Gativerso' } = {}) {
  const sc = SCENARIO_MAP[scenarioId] || SCENARIOS[0];
  const now = 8 * 60; // Día 1, 08:00
  const state = {
    version: SAVE_VERSION, slotIndex, shelterName: (shelterName || 'Refugio Gativerso').slice(0, 28), scenarioId: sc.id,
    createdAt: Date.now(), updatedAt: Date.now(), savedAt: null,
    totalMinutes: now, speed: 1, paused: false, weather: sc.startWeather, nextWeatherAt: now + rand(160, 280),
    money: sc.money, reputation: 8, cats: [], facilities: [], inventory: { ...sc.inventory }, visitors: [], intakes: [],
    ledger: [], log: [], adoptions: [], births: [], missions: [], courtship: {},
    discoveredBreeds: [], eventState: { nextAt: now + rand(100, 165), lastIds: [] }, event: null,
    nextVisitorAt: now + rand(35, 75), nextIntakeAt: now + rand(100, 185), campaignDay: 0, lastHealthHour: Math.floor(now / 60),
    stats: { adoptions: 0, rescues: 0, births: 0, litters: 0, meals: 0, feeds: 0, waters: 0, cleanings: 0, pets: 0, brushes: 0, plays: 0, builds: 0, upgrades: 0, diagnoses: 0, treatments: 0, missions: 0, totalEarned: 0, totalSpent: 0, daysPlayed: 0, conflicts: 0, events: 0 },
    nextIds: { cat: 1, fac: 1, visitor: 1, intake: 1, mis: 1, log: 1, ledger: 1, adoption: 1 },
  };
  // Instalaciones iniciales del escenario
  for (const [type, x, y, level] of sc.facilities) {
    const f = makeFacilityObject(state, type, x, y, level || 1); if (f) state.facilities.push(f);
  }
  // Gatos iniciales: una gata joven, un gato adulto y un gatito
  const pool = SCENARIO_BREEDS[sc.id] || SCENARIO_BREEDS.casa;
  const female = spawnStarter(state, { sex: 'f', ageDays: 24, pool, x: 168, y: 200, heatDelay: rand(70, 120) });
  const male = spawnStarter(state, { sex: 'm', ageDays: 46, pool, x: 296, y: 208, heatDelay: undefined });
  const kitten = spawnStarter(state, { sex: Math.random() < 0.5 ? 'm' : 'f', ageDays: 5.2, pool, x: 222, y: 226 });
  // Misiones iniciales
  for (const tpl of INITIAL_MISSIONS) {
    state.missions.push({ id: genId('mis', state), key: tpl.key, title: tpl.title, desc: tpl.desc, action: tpl.action, target: tpl.target, progress: 0, reward: tpl.reward, icon: tpl.icon, claimed: false, notified: false, tier: 1 });
  }
  for (const c of state.cats) ensureDerived(state, c);
  state.discoveredBreeds = [...new Set(state.cats.map(c => c.breedId).filter(id => BREEDS[id]))];
  addLog(state, { type: 'info', icon: sc.icon, text: `¡Bienvenido a ${state.shelterName}! ${female.name}, ${male.name} y ${kitten.name} ya están en casa. Cuida de ellos y haz crecer el refugio.`, silent: true });
  addLog(state, { type: 'info', icon: '🎯', text: 'Tienes misiones en el Cuaderno del refugio. Complétalas para ganar monedas y desbloquear nuevas.', silent: true });
  return state;
}

// ---------- Economía ----------
export function earn(state, amount, desc, category = 'donativos', icon = '🪙') {
  amount = Math.round(amount * 100) / 100; if (amount <= 0) return 0;
  state.money = Math.round((state.money + amount) * 100) / 100;
  state.stats.totalEarned = Math.round((state.stats.totalEarned + amount) * 100) / 100;
  addLedger(state, { desc, amount, category, icon });
  return amount;
}
export function spend(state, amount, desc, category = 'cuidados', icon = '🪙') {
  amount = Math.round(amount * 100) / 100; if (amount <= 0) return true;
  if (state.money < amount) return false;
  state.money = Math.round((state.money - amount) * 100) / 100;
  state.stats.totalSpent = Math.round((state.stats.totalSpent + amount) * 100) / 100;
  addLedger(state, { desc, amount: -amount, category, icon });
  return true;
}
function addLedger(state, { desc, amount, category, icon }) {
  state.ledger.unshift({ id: genId('led', state), day: dayOf(state), time: fmtTime(timeOfDay(state)), minute: state.totalMinutes, desc, amount, category, icon, balance: state.money });
  if (state.ledger.length > 160) state.ledger.length = 160;
}
export function capacityOf(state) {
  return BASE_CAPACITY + state.facilities.reduce((n, f) => n + (FACILITIES[f.type]?.capacityPlus || 0), 0);
}
export function avgHappiness(state) {
  if (!state.cats.length) return 0;
  return state.cats.reduce((s, c) => s + c.needs.happiness, 0) / state.cats.length;
}
export function avgHealth(state) {
  if (!state.cats.length) return 0;
  return state.cats.reduce((s, c) => s + c.needs.health, 0) / state.cats.length;
}

// ---------- Clima ----------
export function setWeather(state, weatherId, opts = {}) {
  if (!WEATHERS[weatherId]) return;
  state.weather = weatherId;
  state.nextWeatherAt = state.totalMinutes + rand(240, 480);
  if (!opts.silent) {
    const w = WEATHERS[weatherId];
    addLog(state, { type: 'evento', icon: w.icon, text: `El clima cambia: ${w.name}. ${w.desc}`, silent: !!opts.noToast });
  }
}
function pickWeather(state) {
  const sc = SCENARIO_MAP[state.scenarioId] || SCENARIOS[0];
  const pool = sc.weather.filter(([id]) => id !== state.weather);
  const list = pool.length ? pool : sc.weather;
  const total = list.reduce((s, [, w]) => s + w, 0); let r = Math.random() * total;
  for (const [id, w] of list) { r -= w; if (r <= 0) { setWeather(state, id); return; } }
  setWeather(state, list[0][0]);
}

// ---------- Misiones ----------
export function track(state, action, amount = 1) {
  let changed = false;
  for (const m of state.missions) {
    if (m.claimed || m.action !== action) continue;
    if (m.progress >= m.target) continue;
    m.progress = Math.min(m.target, m.progress + amount);
    changed = true;
    if (m.progress >= m.target && !m.notified) {
      m.notified = true;
      pushToast(state, `🎯 Misión completada: ${m.title}. ¡Reclama tu recompensa!`, 'good', '🎯');
      addLog(state, { type: 'info', icon: '🎯', text: `Misión completada: ${m.title}. Reclama ${m.reward} monedas en el Cuaderno del refugio.`, silent: true });
    }
  }
  state._missionsDirty = true;
  return changed;
}

function makeNewMission(state) {
  const activeActions = new Set(state.missions.filter(m => !m.claimed).map(m => m.action));
  const keys = Object.keys(MISSION_TEMPLATES).filter(k => !activeActions.has(MISSION_TEMPLATES[k].action));
  const from = keys.length ? keys : Object.keys(MISSION_TEMPLATES);
  const key = pick(from); const tpl = MISSION_TEMPLATES[key];
  const tier = 1 + Math.floor((state.stats.missions || 0) / 3);
  const base = INITIAL_MISSIONS.find(m => m.action === tpl.action);
  const target = (base ? base.target : tpl.target) + (tier > 1 ? (tier - 1) : 0);
  const reward = Math.round((base ? base.reward : tpl.reward) * (1 + 0.12 * (tier - 1))) + (tier > 1 ? 2 : 0);
  return { id: genId('mis', state), key, title: tier > 1 ? `${tpl.title} ${'★'.repeat(Math.min(3, tier - 1))}` : tpl.title, desc: tpl.desc, action: tpl.action, target, progress: 0, reward, icon: tpl.icon, claimed: false, notified: false, tier };
}

export function claimMission(state, missionId) {
  const i = state.missions.findIndex(m => m.id === missionId); if (i < 0) return { ok: false, message: 'Misión no encontrada.' };
  const m = state.missions[i]; if (m.progress < m.target) return { ok: false, message: 'Todavía no has completado esta misión.' };
  state.missions.splice(i, 1);
  earn(state, m.reward, `Recompensa: ${m.title}`, 'misiones', '🎯');
  state.stats.missions = (state.stats.missions || 0) + 1;
  addLog(state, { type: 'dinero', icon: '🎯', text: `Misión completada: ${m.title}. Ganas ${m.reward} monedas.` });
  state.missions.push(makeNewMission(state));
  return { ok: true, message: `+${m.reward} monedas por «${m.title}».`, reward: m.reward };
}

// ---------- Instalaciones ----------
export function canPlaceAt(state, x, y, ignoreId = null) {
  if (x < 28 || x > 452 || y < 164 || y > 240) return { ok: false, message: 'Coloca la instalación dentro del suelo del refugio.' };
  for (const f of state.facilities) {
    if (f.id === ignoreId) continue;
    if (Math.hypot(f.x - x, (f.y - y) * 1.15) < 22) return { ok: false, message: 'Demasiado cerca de otra instalación. Busca un hueco libre.' };
  }
  return { ok: true };
}
export function placeFacility(state, type, x, y) {
  const def = FACILITIES[type]; if (!def) return { ok: false, message: 'Instalación desconocida.' };
  const pos = canPlaceAt(state, x, y); if (!pos.ok) return pos;
  if (state.money < def.cost) return { ok: false, message: `Te faltan monedas. ${def.name} cuesta ${def.cost} 🪙.` };
  spend(state, def.cost, `Comprar ${def.name}`, 'construccion', def.icon);
  const f = makeFacilityObject(state, type, Math.round(x), Math.round(y), 1);
  state.facilities.push(f);
  state.stats.builds = (state.stats.builds || 0) + 1;
  track(state, 'build', 1);
  addLog(state, { type: 'buena', icon: def.icon, text: `Has colocado ${def.name} en el refugio.` });
  return { ok: true, facility: f, message: `${def.name} colocada.`, toast: false };
}
export function upgradeCost(state, fac) {
  const def = FACILITIES[fac.type]; const base = Math.ceil(def.cost * 0.55 * fac.level);
  const useMat = (state.inventory.materials || 0) > 0;
  return { money: useMat ? Math.ceil(base * 0.75) : base, materials: useMat ? 1 : 0, base };
}
export function upgradeFacility(state, facId) {
  const fac = state.facilities.find(f => f.id === facId); if (!fac) return { ok: false, message: 'Instalación no encontrada.' };
  if (fac.level >= 5) return { ok: false, message: 'Esta instalación ya está al máximo nivel (5).' };
  const cost = upgradeCost(state, fac);
  if (state.money < cost.money) return { ok: false, message: `Te faltan monedas para mejorar (${cost.money} 🪙).` };
  spend(state, cost.money, `Mejorar ${FACILITIES[fac.type].name} (nivel ${fac.level + 1})`, 'mejoras', '🔧');
  if (cost.materials) state.inventory.materials = Math.max(0, state.inventory.materials - 1);
  const oldLevel = fac.level; fac.level++;
  const def = FACILITIES[fac.type];
  if (def.capacity) { fac.capacity = (def.capacity + (fac.level - 1)) + (fac.arenaBonus || 0); if (fac.type !== 'arenero') fac.fill = fac.capacity; }
  state.stats.upgrades = (state.stats.upgrades || 0) + 1;
  addLog(state, { type: 'buena', icon: '🔧', text: `${def.name} mejorada al nivel ${fac.level}.`, silent: false });
  return { ok: true, message: `${def.name} ahora es nivel ${fac.level}.`, toast: false, oldLevel };
}
export function moveFacility(state, facId, x, y) {
  const fac = state.facilities.find(f => f.id === facId); if (!fac) return { ok: false, message: 'Instalación no encontrada.' };
  const pos = canPlaceAt(state, x, y, facId); if (!pos.ok) return pos;
  fac.x = Math.round(x); fac.y = Math.round(y);
  return { ok: true, message: `${FACILITIES[fac.type].name} movida.` };
}
export function sellValue(fac) {
  const def = FACILITIES[fac.type]; let paid = def.cost; for (let l = 1; l < fac.level; l++) paid += Math.ceil(def.cost * 0.55 * l);
  return Math.round(paid * 0.5);
}
export function removeFacility(state, facId) {
  const i = state.facilities.findIndex(f => f.id === facId); if (i < 0) return { ok: false, message: 'Instalación no encontrada.' };
  const fac = state.facilities[i]; const def = FACILITIES[fac.type]; const refund = sellValue(fac);
  state.facilities.splice(i, 1);
  earn(state, refund, `Vender ${def.name}`, 'ventas', '🪙');
  addLog(state, { type: 'dinero', icon: '🪙', text: `Has retirado ${def.name} y recuperado ${refund} monedas.` });
  return { ok: true, message: `${def.name} retirada. +${refund} 🪙` };
}

// ---------- Cuidados básicos ----------
export function fillFacility(state, facId) {
  const fac = state.facilities.find(f => f.id === facId); if (!fac) return { ok: false, message: 'Instalación no encontrada.' };
  const isFood = fac.type === 'comedero', isWater = fac.type === 'bebedero';
  if (!isFood && !isWater) return { ok: false, message: 'Solo comederos y bebederos se pueden rellenar.' };
  if (fac.fill >= fac.capacity) return { ok: false, message: `${isFood ? 'El comedero' : 'El bebedero'} ya está lleno.` };
  const key = isFood ? 'food' : 'water';
  if ((state.inventory[key] || 0) <= 0) return { ok: false, message: isFood ? 'No queda comida en la despensa. Compra más en la Tienda.' : 'No queda agua en la despensa. Compra más en la Tienda.' };
  state.inventory[key]--; fac.fill++;
  if (isFood) { state.stats.feeds = (state.stats.feeds || 0) + 1; track(state, 'feed', 1); } else { state.stats.waters = (state.stats.waters || 0) + 1; track(state, 'water', 1); }
  return { ok: true, message: `${isFood ? '🍖 Ración servida' : '💧 Agua fresca añadida'} (${fac.fill}/${fac.capacity}). Quedan ${state.inventory[key]}.`, toast: true, type: 'cuidado' };
}
export function fillAllBowls(state, kind) {
  const isFood = kind === 'food'; const type = isFood ? 'comedero' : 'bebedero'; const invKey = isFood ? 'food' : 'water';
  const targets = state.facilities.filter(f => f.type === type && f.fill < f.capacity);
  if (!targets.length) return { ok: false, message: `Todos los ${isFood ? 'comederos' : 'bebederos'} están llenos.`, toast: true, type: 'info' };
  if ((state.inventory[invKey] || 0) <= 0) return { ok: false, message: `No queda ${isFood ? 'comida' : 'agua'}. Compra más en la Tienda.`, toast: true, type: 'warn' };
  let filled = 0;
  for (const f of targets) {
    if (state.inventory[invKey] <= 0) break;
    state.inventory[invKey]--; f.fill++; filled++;
    if (isFood) state.stats.feeds = (state.stats.feeds || 0) + 1; else state.stats.waters = (state.stats.waters || 0) + 1;
  }
  if (filled) track(state, isFood ? 'feed' : 'water', filled);
  const msg = isFood ? `🍖 Repartes ${filled} ración${filled === 1 ? '' : 'es'} de comida. Quedan ${state.inventory.food} en la despensa.` : `💧 Llenas ${filled} bebedero${filled === 1 ? '' : 's'} con agua fresca. Quedan ${state.inventory.water}.`;
  addLog(state, { type: 'cuidado', icon: isFood ? '🍖' : '💧', text: msg, silent: true });
  return { ok: true, message: msg, toast: true, type: 'cuidado' };
}
export function cleanLitter(state, facId, bulk = false) {
  const fac = state.facilities.find(f => f.id === facId); if (!fac || fac.type !== 'arenero') return { ok: false, message: 'Arenero no encontrado.' };
  const base = (FACILITIES.arenero.capacity || 4) + (fac.level - 1);
  const useArena = (state.inventory.litter || 0) > 0;
  if (useArena) state.inventory.litter--;
  fac.capacity = base + (useArena ? 1 : 0); fac.arenaBonus = useArena ? 1 : 0; fac.dirt = 0;
  if (!bulk) {
    state.stats.cleanings = (state.stats.cleanings || 0) + 1; track(state, 'clean', 1);
    addLog(state, { type: 'cuidado', icon: '🧹', text: `Arenero limpio${useArena ? ' con arena fresca (+1 uso)' : ''}.`, silent: true });
  }
  return { ok: true, message: useArena ? 'Arenero limpio con arena fresca (+1 uso).' : 'Arenero limpio.', usedArena: useArena };
}
export function cleanAllLitters(state) {
  const dirty = state.facilities.filter(f => f.type === 'arenero' && (f.dirt > 0 || (f.arenaBonus || 0) > 0));
  if (!dirty.length) return { ok: false, message: 'Todos los areneros ya están relucientes.', toast: true, type: 'info' };
  let n = 0;
  for (const f of dirty) { cleanLitter(state, f.id, true); n++; }
  state.stats.cleanings = (state.stats.cleanings || 0) + n; track(state, 'clean', n);
  const msg = `🧹 Limpias ${n} arenero${n === 1 ? '' : 's'}. Quedan ${state.inventory.litter} cargas de arena.`;
  addLog(state, { type: 'cuidado', icon: '🧹', text: msg, silent: true });
  return { ok: true, message: msg, toast: true, type: 'cuidado' };
}
export function buyItem(state, itemId, qty = 1) {
  const item = SHOP_ITEMS.find(i => i.id === itemId); if (!item) return { ok: false, message: 'Artículo no encontrado.' };
  const total = item.price * qty;
  if (state.money < total) return { ok: false, message: `Te faltan monedas. ${item.name} cuesta ${item.price} 🪙.` };
  spend(state, total, `Compra: ${item.name}${qty > 1 ? ` x${qty}` : ''}`, 'tienda', item.icon);
  state.inventory[item.key] = (state.inventory[item.key] || 0) + item.qty * qty;
  for (let i = 0; i < qty; i++) track(state, 'shop', 1);
  addLog(state, { type: 'info', icon: item.icon, text: `Compras ${item.name}${qty > 1 ? ` x${qty}` : ''} por ${total} monedas.`, silent: true });
  return { ok: true, message: `${item.icon} ${item.name} añadido a la despensa. −${total} 🪙`, toast: true, type: 'money' };
}
export function startCampaign(state) {
  const d = dayOf(state);
  if (state.campaignDay === d) return { ok: false, message: 'Ya lanzaste la campaña de donativos hoy. Podrás repetirla mañana.', toast: true, type: 'info' };
  const amount = 14 + Math.floor(state.reputation * 0.9) + Math.floor(avgHappiness(state) * 0.08) + randInt(0, 5);
  state.campaignDay = d;
  earn(state, amount, 'Campaña de donativos', 'donativos', '📣');
  addLog(state, { type: 'dinero', icon: '📣', text: `Lanzas una campaña de donativos entre los vecinos y recaudas ${amount} monedas.`, silent: true });
  return { ok: true, message: `📣 Campaña de donativos: +${amount} 🪙 (una vez al día).`, toast: true, type: 'money' };
}

// ---------- Acciones sobre gatos ----------
function findCat(state, id) { return state.cats.find(c => c.id === id); }
function petReaction(state, cat, icon, cooldownKey, cooldownMin) {
  const now = state.totalMinutes;
  if (now - (cat.cooldowns?.[cooldownKey] ?? -9999) < cooldownMin) {
    const left = Math.ceil((cooldownMin - (now - cat.cooldowns[cooldownKey])) * (1 / 2.6));
    return { ok: false, message: `${cat.name} necesita un respiro (${Math.max(1, left)} s).`, toast: true, type: 'info' };
  }
  cat.cooldowns[cooldownKey] = now;
  return null;
}
export function petCat(state, catId) {
  const cat = findCat(state, catId); if (!cat) return { ok: false, message: 'Gato no encontrado.' };
  const block = petReaction(state, cat, '💕', 'pet', 22); if (block) return block;
  const sleeping = cat.activity === 'sleep' && cat.phase === 'perform';
  cat.needs.affection = clamp(cat.needs.affection + (sleeping ? 12 : 22), 0, 100);
  cat.needs.happiness = clamp(cat.needs.happiness + (sleeping ? 5 : 10), 0, 100);
  cat.needs.stress = clamp(cat.needs.stress - (sleeping ? 5 : 9), 0, 100);
  cat.stats.pets++; state.stats.pets = (state.stats.pets || 0) + 1;
  cat.react = { icon: sleeping ? '💤' : '💕', until: state.totalMinutes + 35 };
  track(state, 'pet', 1);
  addLog(state, { type: 'amor', icon: '💕', text: `${sleeping ? 'Acaricias con suavidad a' : 'Acaricias a'} ${cat.name}${sleeping ? ', que sigue dormido' : ' y ronronea'}.`, silent: true });
  return { ok: true, message: sleeping ? `💤 ${cat.name} duerme plácidamente.` : `💕 ${cat.name} ronronea y te restriega la cabeza.`, toast: true, type: 'love' };
}
export function brushCat(state, catId) {
  const cat = findCat(state, catId); if (!cat) return { ok: false, message: 'Gato no encontrado.' };
  const block = petReaction(state, cat, '🪮', 'brush', 70); if (block) return block;
  cat.needs.hygiene = clamp(cat.needs.hygiene + 25, 0, 100);
  cat.needs.happiness = clamp(cat.needs.happiness + 6, 0, 100);
  cat.needs.affection = clamp(cat.needs.affection + 6, 0, 100);
  cat.needs.stress = clamp(cat.needs.stress - 4, 0, 100);
  if (cat.phenotype?.hairless) cat.needs.happiness = clamp(cat.needs.happiness + 3, 0, 100);
  cat.stats.brushes++; state.stats.brushes = (state.stats.brushes || 0) + 1;
  cat.react = { icon: '✨', until: state.totalMinutes + 35 };
  track(state, 'brush', 1);
  addLog(state, { type: 'cuidado', icon: '🪮', text: `Cepillas el pelaje de ${cat.name}.`, silent: true });
  return { ok: true, message: `✨ ${cat.phenotype?.hairless ? 'Masajeas la piel de' : 'Cepillas a'} ${cat.name}. ¡Brilla!`, toast: true, type: 'good' };
}
export function feedCat(state, catId) {
  const cat = findCat(state, catId); if (!cat) return { ok: false, message: 'Gato no encontrado.' };
  const block = petReaction(state, cat, '🍖', 'feed', 55); if (block) return block;
  if ((state.inventory.food || 0) <= 0) { cat.cooldowns.feed = -9999; return { ok: false, message: 'No queda comida en la despensa.', toast: true, type: 'warn' }; }
  state.inventory.food--;
  cat.needs.hunger = clamp(cat.needs.hunger + 40, 0, 100);
  cat.needs.affection = clamp(cat.needs.affection + 5, 0, 100);
  cat.needs.happiness = clamp(cat.needs.happiness + 4, 0, 100);
  cat.react = { icon: '😋', until: state.totalMinutes + 35 };
  addLog(state, { type: 'cuidado', icon: '🍖', text: `Das de comer a ${cat.name} directamente de la mano.`, silent: true });
  return { ok: true, message: `🍖 ${cat.name} devora su ración. Quedan ${state.inventory.food} raciones.`, toast: true, type: 'cuidado' };
}
export function giveSnack(state, catId) {
  const cat = findCat(state, catId); if (!cat) return { ok: false, message: 'Gato no encontrado.' };
  const block = petReaction(state, cat, '🍪', 'snack', 110); if (block) return block;
  if ((state.inventory.snack || 0) <= 0) { cat.cooldowns.snack = -9999; return { ok: false, message: 'No quedan snacks. Cómpralos en la Tienda.', toast: true, type: 'warn' }; }
  state.inventory.snack--;
  cat.needs.happiness = clamp(cat.needs.happiness + 13, 0, 100);
  cat.needs.affection = clamp(cat.needs.affection + 15, 0, 100);
  cat.needs.stress = clamp(cat.needs.stress - 5, 0, 100);
  cat.react = { icon: '🍪', until: state.totalMinutes + 35 };
  addLog(state, { type: 'amor', icon: '🍪', text: `${cat.name} disfruta de un snack gatuno.`, silent: true });
  return { ok: true, message: `🍪 ${cat.name} está encantado con su snack.`, toast: true, type: 'love' };
}
export function playWithCat(state, catId) {
  const cat = findCat(state, catId); if (!cat) return { ok: false, message: 'Gato no encontrado.' };
  if (!playFacilities(state).length) return { ok: false, message: 'Necesitas un juguete, árbol, túnel o plataforma para jugar. Construye uno.', toast: true, type: 'warn' };
  if (cat.needs.energy < 18) return { ok: false, message: `${cat.name} está demasiado cansado para jugar ahora.`, toast: true, type: 'info' };
  const block = petReaction(state, cat, '🧶', 'snack', 38); if (block) return block;
  cat.cooldowns.snack = state.totalMinutes; // comparte un pequeño descanso lúdico
  cat.needs.happiness = clamp(cat.needs.happiness + 17, 0, 100);
  cat.needs.energy = clamp(cat.needs.energy - 9, 0, 100);
  cat.needs.stress = clamp(cat.needs.stress - 9, 0, 100);
  cat.needs.affection = clamp(cat.needs.affection + 9, 0, 100);
  cat.react = { icon: '🧶', until: state.totalMinutes + 35 };
  state.stats.plays = (state.stats.plays || 0) + 1;
  track(state, 'play', 1);
  addLog(state, { type: 'buena', icon: '🧶', text: `Juegas con ${cat.name} y su juguete favorito.`, silent: true });
  return { ok: true, message: `🧶 ${cat.name} salta y corre tras el juguete. ¡Se lo pasa en grande!`, toast: true, type: 'good' };
}
export function diagnoseCat(state, catId) {
  const cat = findCat(state, catId); if (!cat) return { ok: false, message: 'Gato no encontrado.' };
  const und = cat.conditions.filter(c => !c.diagnosed);
  if (!und.length) {
    if (cat.conditions.length) return { ok: false, message: `${cat.name} ya tiene un diagnóstico. Puedes tratarlo en la pestaña Salud.`, toast: true, type: 'info' };
    return { ok: false, message: `${cat.name} no muestra síntomas. ¡Está sano!`, toast: true, type: 'good' };
  }
  const cost = hasStation(state) ? 0 : 12;
  if (cost > 0 && !spend(state, cost, `Diagnóstico de ${cat.name}`, 'veterinaria', '🩺')) return { ok: false, message: `Necesitas ${cost} 🪙 para el diagnóstico.`, toast: true, type: 'warn' };
  for (const c of und) c.diagnosed = true;
  state.stats.diagnoses = (state.stats.diagnoses || 0) + 1;
  const names = und.map(c => CONDITIONS[c.id]?.name || c.id).join(', ');
  addLog(state, { type: 'mala', icon: '🩺', text: `Diagnóstico de ${cat.name}: ${names}.`, silent: true });
  return { ok: true, message: `🩺 Diagnóstico: ${cat.name} tiene ${names}. ${cost ? `−${cost} 🪙.` : 'Sin coste gracias a la estación veterinaria.'}`, toast: true, type: 'warn' };
}
export function treatCat(state, catId) {
  const cat = findCat(state, catId); if (!cat) return { ok: false, message: 'Gato no encontrado.' };
  const undiagnosed = cat.conditions.filter(c => !c.diagnosed);
  if (!cat.conditions.length) return { ok: false, message: `${cat.name} no necesita tratamiento.`, toast: true, type: 'info' };
  if (undiagnosed.length && !cat.conditions.some(c => c.diagnosed && !c.treated)) return { ok: false, message: `Primero hay que diagnosticar a ${cat.name}.`, toast: true, type: 'info' };
  const treatable = cat.conditions.find(c => c.diagnosed && !c.treated);
  if (!treatable) return { ok: false, message: `${cat.name} ya está en tratamiento. Dale tiempo para recuperarse.`, toast: true, type: 'info' };
  if ((state.inventory.medicine || 0) <= 0) return { ok: false, message: 'No queda medicina. Cómprala en la Tienda.', toast: true, type: 'warn' };
  const cost = hasStation(state) ? 5 : 12;
  if (!spend(state, cost, `Tratamiento de ${cat.name}`, 'veterinaria', '💊')) return { ok: false, message: `Necesitas ${cost} 🪙 para el tratamiento.`, toast: true, type: 'warn' };
  state.inventory.medicine--;
  treatable.treated = true; treatable.treatedAt = state.totalMinutes;
  cat.needs.health = clamp(cat.needs.health + 9, 1, 100);
  cat.needs.stress = clamp(cat.needs.stress + 4, 0, 100);
  cat.needs.energy = clamp(cat.needs.energy - 4, 0, 100);
  cat.react = { icon: '🩹', until: state.totalMinutes + 60 };
  state.stats.treatments = (state.stats.treatments || 0) + 1;
  track(state, 'treat', 1);
  const name = CONDITIONS[treatable.id]?.name || treatable.id;
  addLog(state, { type: 'buena', icon: '💊', text: `Tratas a ${cat.name} (${name}). Poco a poco irá recuperándose.`, silent: true });
  return { ok: true, message: `💊 Tratamiento aplicado a ${cat.name} (${name}). Necesita reposo para recuperarse. −${cost} 🪙 y 1 medicina.`, toast: true, type: 'good' };
}

// ---------- Visitantes y adopciones ----------
export function eligibleForAdoption(state, cat) {
  if (!cat) return false;
  if (ageDays(state, cat) < 12) return false; // los gatitos pequeños necesitan crecer junto a su madre
  if (cat.pregnancy) return false;
  if (cat.nursingUntil > state.totalMinutes) return false;
  if (cat.needs.health < 42) return false;
  const stage = getStage(cat, state).id;
  if (stage === 'recien' || stage === 'bebe' || stage === 'pequeno') return false;
  return true;
}
export function visitorMatch(state, visitor, cat) {
  if (!eligibleForAdoption(state, cat)) return 0;
  const stage = getStage(cat, state).id;
  let score = 42;
  score += ((cat.personality[visitor.trait] ?? 50) - 50) * 0.55;
  if (visitor.agePref === 'cualquiera') score += 8;
  else if (visitor.agePref === 'joven') score += stage === 'joven' ? 20 : -6;
  else if (visitor.agePref === 'adulto') score += (stage === 'adulto' || stage === 'anciano') ? 20 : -6;
  else if (visitor.agePref === 'adolescente') score += stage === 'adolescente' ? 20 : -6;
  score += cat.needs.health >= 80 ? 8 : cat.needs.health >= 60 ? 2 : -8;
  score += cat.needs.happiness >= 65 ? 7 : cat.needs.happiness < 40 ? -6 : 0;
  score += cat.needs.stress < 45 ? 4 : cat.needs.stress > 68 ? -7 : 0;
  if (cat.personality.agresivo > 64 && !['agresivo', 'territorial'].includes(visitor.trait)) score -= 14;
  if (cat.conditions.some(c => !c.treated)) score -= 16;
  if (cat.breedId !== 'mestizo' && ['Raro'].includes(BREEDS[cat.breedId]?.rarity)) score += 4;
  return Math.round(clamp(score, 5, 98));
}
export function visitorCandidates(state, visitor) {
  return state.cats.filter(c => eligibleForAdoption(state, c)).map(c => ({ cat: c, match: visitorMatch(state, visitor, c) })).sort((a, b) => b.match - a.match).slice(0, 4);
}
const AGE_LABEL = { joven: 'joven (a partir de 5 meses gatunos)', adulto: 'adulto o mayor', adolescente: 'adolescente', cualquiera: 'de cualquier edad' };
export function makeVisitor(state, opts = {}) {
  if (state.visitors.length >= 3) return null;
  const eligible = state.cats.filter(c => eligibleForAdoption(state, c));
  if (!eligible.length) return null;
  // Elegimos una preferencia que encaje con algún gato para que la visita sea interesante.
  let chosen = null;
  for (let attempt = 0; attempt < 8 && !chosen; attempt++) {
    const source = pick(eligible);
    const topTraits = [...TRAITS].sort((a, b) => (source.personality[b.id] || 0) - (source.personality[a.id] || 0)).slice(0, 4);
    const trait = pick(topTraits).id;
    const st = getStage(source, state).id;
    const agePref = st === 'joven' ? 'joven' : (st === 'adulto' || st === 'anciano') ? 'adulto' : 'adolescente';
    const v = { trait, agePref, label: `${PREF_LABELS[trait] || 'Busca un compañero'} · ${AGE_LABEL[agePref]}` };
    if (visitorMatch(state, { ...v, id: 'x' }, source) >= 58) chosen = { ...v, source };
  }
  if (!chosen) return null;
  const name = pick(VISITOR_NAMES);
  const now = state.totalMinutes;
  const visitor = {
    id: genId('visitor', state), name, emoji: pick(VISITOR_EMOJI), trait: chosen.trait, agePref: chosen.agePref, label: chosen.label,
    desc: PREF_LABELS[chosen.trait] || 'Busca un buen compañero', arrivedAt: now, expiresAt: now + rand(2.2, 3.6) * MIN_PER_DAY,
  };
  state.visitors.push(visitor);
  addLog(state, { type: 'info', icon: '🚪', text: `Nuevo visitante: ${visitor.emoji} ${visitor.name} quiere adoptar. ${visitor.desc}. ${visitor.agePref !== 'cualquiera' ? `Prefiere un gato ${AGE_LABEL[visitor.agePref]}.` : ''}` });
  return visitor;
}
export function approveAdoption(state, visitorId, catId) {
  const vi = state.visitors.findIndex(v => v.id === visitorId); if (vi < 0) return { ok: false, message: 'El visitante ya no está en el refugio.', toast: true, type: 'info' };
  const visitor = state.visitors[vi]; const ci = state.cats.findIndex(c => c.id === catId); if (ci < 0) return { ok: false, message: 'Ese gato ya no está en el refugio.' };
  const cat = state.cats[ci];
  if (!eligibleForAdoption(state, cat)) return { ok: false, message: `${cat.name} aún no puede ser adoptado (es demasiado pequeño, está embarazada o amamantando).`, toast: true, type: 'warn' };
  const match = visitorMatch(state, visitor, cat);
  if (match < 55) return { ok: false, message: `La compatibilidad con ${visitor.name} es demasiado baja (${match}%). Busca otra pareja.`, toast: true, type: 'warn' };
  // Donativo de adopción
  const rare = cat.breedId !== 'mestizo' && BREEDS[cat.breedId]?.rarity === 'Raro';
  const donation = Math.round(40 + match * 0.5 + (rare ? 10 : 0));
  const record = {
    id: genId('adoption', state), catName: cat.name, catId: cat.id, breedId: cat.breedId, breedName: getBreed(cat.breedId).name,
    icon: getBreed(cat.breedId).icon, sex: cat.sex, ageDays: Math.floor(ageDays(state, cat)), tags: phenotypeTags(cat.phenotype).slice(0, 4),
    match, visitorName: visitor.name, visitorEmoji: visitor.emoji, day: dayOf(state), minute: state.totalMinutes, time: fmtTime(timeOfDay(state)), donation,
  };
  state.cats.splice(ci, 1);
  for (const c of state.cats) { delete c.relations[cat.id]; if (c.relations) for (const r of Object.values(c.relations)) { /* sin cambios */ } }
  if (state.courtship) { delete state.courtship[cat.id]; for (const k of Object.keys(state.courtship)) if (state.courtship[k] === cat.id) delete state.courtship[k]; }
  state.visitors.splice(vi, 1);
  state.adoptions.unshift(record);
  state.stats.adoptions = (state.stats.adoptions || 0) + 1;
  state.reputation = Math.min(100, state.reputation + 2);
  earn(state, donation, `Donativo de adopción: ${cat.name}`, 'adopciones', '🏡');
  track(state, 'adopt', 1);
  addLog(state, { type: 'amor', icon: '🏡', text: `${visitor.emoji} ${visitor.name} adopta a ${cat.name} (${record.breedName}). Compatibilidad ${match}%. Donativo: ${donation} monedas. ¡Un final feliz!` });
  return { ok: true, message: `🏡 ${cat.name} se va a un nuevo hogar con ${visitor.name}. +${donation} 🪙.`, donation, match, toast: true, type: 'love' };
}
export function rejectVisitor(state, visitorId) {
  const i = state.visitors.findIndex(v => v.id === visitorId); if (i < 0) return { ok: false, message: 'Visitante no encontrado.' };
  const v = state.visitors.splice(i, 1)[0];
  addLog(state, { type: 'info', icon: '👋', text: `${v.emoji} ${v.name} se marcha por ahora. Quizá vuelva en otra ocasión.`, silent: true });
  return { ok: true, message: `${v.name} se ha marchado.`, toast: true, type: 'info' };
}

// ---------- Rescates y solicitudes de acogida ----------
const RARE_BREEDS = ['persa', 'siames', 'maine-coon', 'ragdoll', 'bengali', 'sphynx', 'angora-turco', 'scottish-fold', 'abisinio', 'birmano'];
const COMMON_BREEDS = ['domestico-corto', 'domestico-largo', 'british-shorthair', 'azul-ruso', 'bosque-noruego', 'siberiano', 'american-shorthair', 'mestizo'];
export function randomIntakeKind(state, scenarioId = state.scenarioId) {
  const table = { abandonado: 3, rescatado: 2, callejero: 2.5, huerfano: 1.8, enfermo: 1.8, elegante: 0.8, celestial: 0.3, igneo: 0.3 };
  if (scenarioId === 'hospital') { table.enfermo = 6; table.rescatado = 3; }
  if (scenarioId === 'callejon') { table.callejero = 4; table.abandonado = 4; }
  if (scenarioId === 'cementerio') { table.elegante = 2.5; table.huerfano = 2; }
  if (scenarioId === 'polo-norte') { table.huerfano = 2.6; table.callejero = 1.2; }
  if (scenarioId === 'cielo') { table.celestial = 3; table.rescatado = 3; }
  if (scenarioId === 'infierno') { table.igneo = 3; table.enfermo = 2.2; }
  if (scenarioId === 'castillo') { table.elegante = 2.8; table.abandonado = 2; }
  if (scenarioId === 'parque') { table.abandonado = 3.5; table.huerfano = 2.6; }
  const entries = Object.entries(table); const total = entries.reduce((s, [, w]) => s + w, 0); let r = Math.random() * total;
  for (const [k, w] of entries) { r -= w; if (r <= 0) return k; }
  return 'abandonado';
}
function makeIntakeCat(state, kind) {
  const now = state.totalMinutes;
  let sex = Math.random() < 0.5 ? 'm' : 'f';
  let pool, age, mixedChance = 0.45, g;
  switch (kind) {
    case 'huerfano': pool = ['domestico-corto', 'domestico-largo', 'mestizo']; age = rand(0.3, 1.2); mixedChance = 0.45; break;
    case 'enfermo': pool = [...COMMON_BREEDS, pick(RARE_BREEDS)]; age = rand(10, 65); break;
    case 'callejero': pool = ['domestico-corto', 'domestico-largo', 'mestizo', 'mestizo', 'american-shorthair']; age = rand(14, 70); break;
    case 'abandonado': pool = ['domestico-corto', 'domestico-largo', 'mestizo', 'british-shorthair', 'american-shorthair']; age = rand(6, 50); break;
    case 'rescatado': pool = [...COMMON_BREEDS, pick(RARE_BREEDS)]; age = rand(14, 60); break;
    case 'elegante': pool = [pick(RARE_BREEDS), pick(['british-shorthair', 'azul-ruso', 'american-shorthair'])]; age = rand(22, 72); mixedChance = 0.1; break;
    case 'celestial': pool = ['angora-turco', 'ragdoll', 'birmano', 'azul-ruso']; age = rand(18, 55); mixedChance = 0.05; break;
    case 'igneo': pool = ['bengali', 'sphynx', 'abisinio', 'maine-coon']; age = rand(12, 48); mixedChance = 0.05; break;
    default: pool = COMMON_BREEDS; age = rand(10, 50);
  }
  const forceMixed = kind !== 'huerfano' && Math.random() < mixedChance && pool.includes('mestizo') || (kind === 'huerfano' && Math.random() < 0.4);
  // Para mestizos: mezcla de dos razas compatibles
  let breedId, mixed, genotype;
  if (forceMixed) {
    const purePool = pool.filter(b => b !== 'mestizo'); const b1 = pick(purePool.length ? purePool : COMMON_BREEDS.filter(b => b !== 'mestizo')); const b2 = pick(Object.keys(BREEDS).filter(b => b !== b1));
    genotype = inheritGenotype(randomGenotypeForBreed(b1, 'f'), randomGenotypeForBreed(b2, 'm'), sex); breedId = 'mestizo'; mixed = true;
  } else {
    const purePool = pool.filter(b => b !== 'mestizo'); breedId = pick(purePool.length ? purePool : COMMON_BREEDS.filter(b => b !== 'mestizo')); mixed = false; genotype = randomGenotypeForBreed(breedId, sex);
  }
  // Ajustar edad para que un adoptante pueda adoptarlo si no es huérfano
  const needs = { hunger: rand(38, 62), thirst: rand(46, 66), energy: rand(45, 70), hygiene: rand(38, 68), happiness: rand(38, 62), stress: rand(24, 46), affection: rand(30, 52), health: rand(76, 92), bladder: rand(10, 30) };
  const cat = createCat(state, { sex, genotype, breedId, mixed, ageDays: age, origin: 'rescate', x: 46, y: 208, needs, heatDelay: rand(240, 700) });
  state.cats.pop();
  ensureDerived(state, cat);
  if (kind === 'enfermo') {
    const cond = pick(['resfriado', 'conjuntivitis', 'parasitos', 'otitis', 'rasguno', 'fractura']);
    addCondition(state, cat, cond, { diagnosed: false, silent: true });
    cat.needs.health = rand(52, 72);
  } else if (kind === 'callejero' && Math.random() < 0.4) {
    addCondition(state, cat, pick(['parasitos', 'resfriado']), { diagnosed: false, silent: true });
  } else if (kind === 'rescatado' && Math.random() < 0.25) {
    addCondition(state, cat, 'rasguno', { diagnosed: false, silent: true });
  } else if (kind === 'huerfano') {
    cat.needs.hunger = 80; cat.needs.energy = 84; cat.needs.affection = 70; cat.needs.stress = 10;
  } else if (kind === 'celestial' || kind === 'igneo' || kind === 'elegante') {
    cat.needs.health = 96; cat.needs.hygiene = 86; cat.needs.happiness = 72; cat.needs.stress = 14;
  }
  return cat;
}
export function queueIntake(state, kind = null, opts = {}) {
  if (!kind) kind = randomIntakeKind(state);
  if (!INTAKE_KINDS[kind]) kind = 'abandonado';
  if (!opts.fromEvent && state.intakes.length >= 3) return null;
  if (state.intakes.length >= 5) return null;
  const now = state.totalMinutes;
  const cat = makeIntakeCat(state, kind);
  const intake = { id: genId('intake', state), cat, kind, icon: INTAKE_KINDS[kind].icon, label: INTAKE_KINDS[kind].label, text: INTAKE_KINDS[kind].text, arrivedAt: now, expiresAt: now + rand(2.4, 3.8) * MIN_PER_DAY, needsSpace: true };
  state.intakes.push(intake);
  addLog(state, { type: 'evento', icon: intake.icon, text: `Solicitud de acogida: ${INTAKE_KINDS[kind].label.toLowerCase()} — ${cat.name}, ${getBreed(cat.breedId).name}. ${intake.text} Revisa su ficha en Visitantes.` });
  return intake;
}
export function acceptIntake(state, intakeId) {
  const i = state.intakes.findIndex(x => x.id === intakeId); if (i < 0) return { ok: false, message: 'Solicitud no encontrada.' };
  const intake = state.intakes[i]; const cat = intake.cat;
  if (state.cats.length >= capacityOf(state)) return { ok: false, message: `El refugio está lleno (${state.cats.length}/${capacityOf(state)}). Amplía con casitas o refugios, o encuentra adoptantes.`, toast: true, type: 'warn' };
  state.intakes.splice(i, 1);
  cat.origin = 'rescate'; cat.arrivedAt = state.totalMinutes; if (!cat.heat) cat.heat = { active: false, startedAt: 0, endsAt: 0, nextAt: null };
  if (cat.sex === 'f' && !cat.heat.nextAt) cat.heat.nextAt = state.totalMinutes + 16 * MIN_PER_DAY + rand(60, 300);
  cat.x = rand(38, 64); cat.y = rand(192, 232); cat.phase = null; cat.activity = 'idle'; cat.timer = state.totalMinutes + rand(4, 14);
  ensureDerived(state, cat);
  state.cats.push(cat);
  state.stats.rescues = (state.stats.rescues || 0) + 1; state.reputation = Math.min(100, state.reputation + 2);
  if (BREEDS[cat.breedId] && !state.discoveredBreeds.includes(cat.breedId)) state.discoveredBreeds.push(cat.breedId);
  track(state, 'rescue', 1);
  addLog(state, { type: 'buena', icon: '🏠', text: `Aceptas a ${cat.name} (${getBreed(cat.breedId).name}) en el refugio. ¡Bienvenido a casa!` });
  return { ok: true, message: `${cat.name} ya vive en el refugio.`, cat, toast: true, type: 'good' };
}
export function rejectIntake(state, intakeId) {
  const i = state.intakes.findIndex(x => x.id === intakeId); if (i < 0) return { ok: false, message: 'Solicitud no encontrada.' };
  const intake = state.intakes.splice(i, 1)[0];
  addLog(state, { type: 'info', icon: '📭', text: `Rechazas la acogida de ${intake.cat.name}. Esperemos que encuentre otro hogar.`, silent: true });
  return { ok: true, message: `Has rechazado la acogida de ${intake.cat.name}.`, toast: true, type: 'info' };
}

// ---------- Eventos ----------
export function chooseEvent(state) {
  const sc = SCENARIO_MAP[state.scenarioId] || SCENARIOS[0];
  const last = state.eventState.lastIds || [];
  let pool = [...sc.events, ...GENERIC_EVENTS].filter(id => EVENTS[id] && !last.includes(id));
  if (!pool.length) pool = [...sc.events, ...GENERIC_EVENTS].filter(id => EVENTS[id]);
  const id = pick(pool);
  state.event = { id, at: state.totalMinutes };
  return state.event;
}
function applyNeeds(state, deltas) {
  for (const cat of state.cats) {
    for (const [k, v] of Object.entries(deltas)) {
      const key = k === 'joy' ? 'happiness' : k;
      if (cat.needs[key] !== undefined) cat.needs[key] = clamp(cat.needs[key] + v, 0, 100);
    }
  }
}
export function applyEventEffect(state, effect = {}) {
  const eventDesc = effect._desc || 'Evento';
  if (effect.money) {
    if (effect.money > 0) earn(state, effect.money, `Evento: ingresos`, 'eventos', '🎪');
    else { const amt = Math.min(state.money, -effect.money); if (amt > 0) spend(state, amt, `Evento: gasto`, 'eventos', '🎪'); }
  }
  if (effect.rep) state.reputation = Math.max(0, Math.min(100, state.reputation + effect.rep));
  if (effect.items) for (const [k, v] of Object.entries(effect.items)) state.inventory[k] = (state.inventory[k] || 0) + v;
  if (effect.needsAll) applyNeeds(state, effect.needsAll);
  if (effect.healthAll) for (const cat of state.cats) cat.needs.health = clamp(cat.needs.health + effect.healthAll, 1, 100);
  if (effect.spawnIntake) queueIntake(state, effect.spawnIntake, { fromEvent: true });
  if (effect.weather) setWeather(state, effect.weather, { silent: true });
  if (effect.condition && state.cats.length) { const cat = pick(state.cats); addCondition(state, cat, effect.condition.id, { diagnosed: !!effect.condition.diagnosed }); }
  if (effect.bonusMoney) earn(state, effect.bonusMoney, 'Evento: donativo extra', 'eventos', '🎁');
}
export function resolveEvent(state, choiceIndex) {
  if (!state.event) return { ok: false, message: 'No hay ningún evento activo.' };
  const def = EVENTS[state.event.id]; if (!def) { state.event = null; return { ok: false, message: 'Evento desconocido.' }; }
  const choice = def.choices[choiceIndex]; if (!choice) return { ok: false, message: 'Opción inválida.' };
  const eff = choice.effect || {};
  applyEventEffect(state, { ...eff, _desc: def.title });
  state.eventState.lastIds = [def.id, ...(state.eventState.lastIds || [])].slice(0, 3);
  state.eventState.nextAt = state.totalMinutes + rand(420, 780);
  state.stats.events = (state.stats.events || 0) + 1;
  state.event = null;
  addLog(state, { type: 'evento', icon: def.icon, text: `${def.title}: ${eff.result || choice.label}` });
  return { ok: true, message: eff.result || choice.label, title: def.title, icon: def.icon };
}

// ---------- Reproducción y nacimientos ----------
export function updateReproduction(state) {
  const now = state.totalMinutes;
  if (!state.courtship) state.courtship = {};
  // Limpiar cortejos inválidos
  for (const key of Object.keys(state.courtship)) {
    const a = state.cats.find(c => c.id === key), b = state.cats.find(c => c.id === state.courtship[key]);
    let valid = !!a && !!b && a.sex !== b.sex;
    if (valid) {
      const f = a.sex === 'f' ? a : b, m = a.sex === 'm' ? a : b;
      valid = f.heat?.active && now < f.heat.endsAt && !f.pregnancy && f.nursingUntil <= now;
    }
    if (!valid) { const other = state.courtship[key]; delete state.courtship[key]; if (other && state.courtship[other] === key) delete state.courtship[other]; }
  }
  for (const cat of state.cats) {
    if (cat.sex === 'f') {
      if (!cat.heat) cat.heat = { active: false, startedAt: 0, endsAt: 0, nextAt: null };
      if (cat.pregnancy) cat.heat.active = false;
      else if (cat.heat.active) {
        if (now >= cat.heat.endsAt) {
          cat.heat.active = false;
          cat.heat.nextAt = now + rand(3, 5) * MIN_PER_DAY;
          if (state.courtship && state.courtship[cat.id]) { const p = state.courtship[cat.id]; delete state.courtship[cat.id]; if (state.courtship[p] === cat.id) delete state.courtship[p]; }
          addLog(state, { type: 'info', icon: '🌙', text: `${cat.name} ya no está en celo. Su próxima oportunidad llegará en unos días.`, silent: true });
        }
      } else if (cat.heat.nextAt && now >= cat.heat.nextAt) {
        const canNow = getStage(cat, state).canBreed && ageDays(state, cat) >= 16 && ageDays(state, cat) <= 128 && cat.needs.health >= 45 && cat.nursingUntil <= now;
        if (canNow) {
          cat.heat.active = true; cat.heat.startedAt = now; cat.heat.endsAt = now + 8 * 60; cat.heat.courtedWith = null;
          addLog(state, { type: 'amor', icon: '🌸', text: `${cat.name} ha entrado en celo. Buscará pareja compatible entre los gatos del refugio.` });
        } else {
          const after = cat.nursingUntil > now ? cat.nursingUntil + rand(1, 2) * MIN_PER_DAY : now + rand(0.5, 1.5) * MIN_PER_DAY;
          cat.heat.nextAt = after;
        }
      }
    }
    if (cat.pregnancy && now >= cat.pregnancy.dueAt) birthLitter(state, cat);
  }
}
export function birthLitter(state, mother) {
  const now = state.totalMinutes; const preg = mother.pregnancy; if (!preg) return [];
  // Si el refugio está lleno, el parto espera unos días de juego a que se libere una plaza.
  const otherUnborn = state.cats.reduce((n, c) => n + (c !== mother && c.pregnancy ? Math.max(1, c.pregnancy.litterSize || 1) : 0), 0);
  const room = capacityOf(state) - state.cats.length - otherUnborn;
  if (room <= 0) {
    preg.dueAt = now + 4 * 60;
    if (!preg.waitLoggedAt || now - preg.waitLoggedAt > 480) {
      preg.waitLoggedAt = now;
      addLog(state, { type: 'cuidado', icon: '🏠', text: `${mother.name} está a punto de dar a luz, pero el refugio está lleno. Amplía la capacidad o encuentra adoptantes para sus gatitos.` });
    }
    return [];
  }
  let father = state.cats.find(c => c.id === preg.fatherId);
  if (!father) {
    const sex = 'm'; const genotype = randomGenotypeForBreed('domestico-corto', sex);
    father = { id: preg.fatherId || 'desconocido', name: 'un gato desconocido', breedId: 'domestico-corto', genotype, temperament: Object.fromEntries(TRAITS.map(t => [t.id, 0.4])), personality: Object.fromEntries(TRAITS.map(t => [t.id, 45])), needs: { health: 80 }, relations: {}, sex: 'm', x: mother.x, y: mother.y };
  }
  const count = clamp(Math.min(preg.litterSize || 3, room), 1, 6);
  mother.pregnancy = null;
  mother.nursingUntil = now + 12 * MIN_PER_DAY;
  mother.heat.active = false; mother.heat.endsAt = now; mother.heat.nextAt = now + rand(14, 16) * MIN_PER_DAY;
  mother.needs.energy = clamp(mother.needs.energy - 12, 0, 100);
  mother.needs.affection = clamp(mother.needs.affection + 20, 0, 100);
  mother.needs.happiness = clamp(mother.needs.happiness + 16, 0, 100);
  if (state.courtship) { delete state.courtship[mother.id]; for (const k of Object.keys(state.courtship)) if (state.courtship[k] === mother.id) delete state.courtship[k]; }
  const kittens = [];
  for (let i = 0; i < count; i++) {
    try { const kitten = createKitten(state, mother, father, now); ensureDerived(state, kitten); kittens.push(kitten); }
    catch (err) { console.error('Error creando gatito', err); }
  }
  const record = { id: 'birth_' + now + '_' + Math.random().toString(36).slice(2, 6), motherId: mother.id, motherName: mother.name, fatherId: father.id, fatherName: father.name, day: dayOf(state), minute: now, kittenIds: kittens.map(k => k.id), kittenNames: kittens.map(k => k.name), count: kittens.length, breeds: [...new Set(kittens.map(k => getBreed(k.breedId).name))] };
  state.births.unshift(record); if (state.births.length > 60) state.births.length = 60;
  state.stats.births = (state.stats.births || 0) + kittens.length; state.stats.litters = (state.stats.litters || 0) + 1;
  for (const k of kittens) if (BREEDS[k.breedId] && !state.discoveredBreeds.includes(k.breedId)) state.discoveredBreeds.push(k.breedId);
  if (kittens.length) track(state, 'litter', 1);
  const names = kittens.map(k => k.name).join(', ');
  addLog(state, { type: 'amor', icon: '🐣', text: `¡${mother.name} ha dado a luz! ${count} gatito${count === 1 ? '' : 's'}: ${names || '—'}. Padre: ${father.name}.` });
  return kittens;
}

// ---------- Salud horaria ----------
function hourlyHealthCheck(state) {
  const now = state.totalMinutes, w = state.weather;
  const fresh = ['resfriado', 'conjuntivitis', 'parasitos', 'otitis'];
  for (const cat of [...state.cats]) {
    let added = null;
    const N = cat.needs;
    if (N.hygiene < 24 && Math.random() < 0.24) added = pick(fresh);
    else if ((N.hunger < 10 || N.health < 32) && Math.random() < 0.14) added = 'desnutricion';
    else if (N.stress > 82 && Math.random() < 0.08) added = 'ansiedad';
    else if (['tormenta', 'ventisca', 'ceniza', 'calor'].includes(w) && (N.hygiene < 42 || N.health < 62) && Math.random() < 0.035) added = pick(['resfriado', 'otitis']);
    else if (ageDays(state, cat) > 90 && Math.random() < 0.015) added = pick(['otitis', 'conjuntivitis']);
    if (added && !cat.conditions.some(c => c.id === added)) {
      addCondition(state, cat, added, { diagnosed: false });
      addLog(state, { type: 'mala', icon: '🩺', text: `${cat.name} no se encuentra bien: muestra síntomas de malestar. Diagnostícalo en la pestaña Salud.` });
    }
  }
  // Contagio de enfermedades contagiosas no tratadas
  for (const sick of [...state.cats]) {
    for (const cond of sick.conditions) {
      const def = CONDITIONS[cond.id]; if (!def?.contagious || cond.treated) continue;
      if (Math.random() < 0.22) {
        const others = state.cats.filter(c => c.id !== sick.id && !c.conditions.some(x => x.id === cond.id) && c.needs.health > 35);
        if (others.length) {
          const target = pick(others); addCondition(state, target, cond.id, { diagnosed: false });
          addLog(state, { type: 'mala', icon: '☣️', text: `${def.name} se ha transmitido a ${target.name}. ¡Trata pronto a los enfermos!` });
        }
      }
    }
  }
}

function onNewDay(state) {
  state.stats.daysPlayed = (state.stats.daysPlayed || 0) + 1;
  const donation = Math.round(6 + state.reputation * 0.45 + avgHappiness(state) * 0.07);
  earn(state, donation, `Donativos del día ${dayOf(state)}`, 'donativos', '📬');
  const hap = avgHappiness(state);
  if (hap > 72) state.reputation = Math.min(100, state.reputation + 1);
  if (avgHealth(state) < 45) state.reputation = Math.max(0, state.reputation - 1);
  state.campaignDay = state.campaignDay === dayOf(state) ? state.campaignDay : state.campaignDay; // la campaña se renueva con el día
  addLog(state, { type: 'dinero', icon: '🌅', text: `Amanece el día ${dayOf(state)}. Los vecinos dejan ${donation} monedas de donativo.` });
}

// ---------- Bucle de simulación ----------
export function tick(state, dtMin) {
  if (state.event) return; // pausa natural mientras hay un evento esperando decisión
  const prevDay = dayOf(state);
  const nowBefore = state.totalMinutes;
  state.totalMinutes += dtMin;
  const now = state.totalMinutes;

  // Clima
  if (now >= state.nextWeatherAt) pickWeather(state);
  // Cambio de día
  if (dayOf(state) > prevDay) onNewDay(state);
  // Reproducción / celo / partos
  updateReproduction(state);
  // Salud una vez por hora de juego
  const hour = Math.floor(now / 60);
  if (hour !== state.lastHealthHour) { state.lastHealthHour = hour; if (state.cats.length) hourlyHealthCheck(state); }

  // Gatos
  for (const cat of [...state.cats]) {
    if (!cat.phenotype) ensureDerived(state, cat);
    if (cat.phase === 'travel' && !cat.dest && cat.target?.kind !== 'cat') { cat.phase = null; cat.activity = 'idle'; cat.timer = now; }
    if (cat.phase && cat.activityStart === undefined) cat.activityStart = now;
    stepCat(state, cat, dtMin, now);
  }
  if (state._tracks?.length) { for (const [action, n] of state._tracks) track(state, action, n); state._tracks = []; }

  // Limpieza de visitantes y solicitudes caducadas
  if (state.visitors.length) {
    for (let i = state.visitors.length - 1; i >= 0; i--) {
      if (now >= state.visitors[i].expiresAt) {
        const v = state.visitors.splice(i, 1)[0];
        addLog(state, { type: 'info', icon: '👋', text: `${v.emoji} ${v.name} se ha marchado sin decidirse. ¡Quizá vuelva otro día!`, silent: true });
      }
    }
  }
  if (state.intakes.length) {
    for (let i = state.intakes.length - 1; i >= 0; i--) {
      if (now >= state.intakes[i].expiresAt) {
        const it = state.intakes.splice(i, 1)[0];
        addLog(state, { type: 'info', icon: '📭', text: `La solicitud de acogida de ${it.cat.name} ha caducado.`, silent: true });
      }
    }
  }

  // Próximas llegadas
  if (now >= state.nextVisitorAt) {
    if (state.visitors.length < 3) {
      const v = makeVisitor(state);
      state.nextVisitorAt = now + (v ? rand(150, 300) : rand(70, 120));
    } else state.nextVisitorAt = now + rand(60, 120);
  }
  if (now >= state.nextIntakeAt) {
    if (state.intakes.length < 3) queueIntake(state);
    state.nextIntakeAt = now + rand(130, 260);
  }

  // Eventos del escenario
  if (!state.event && now >= state.eventState.nextAt) {
    chooseEvent(state);
  }
  state.updatedAt = Date.now();
}

// ---------- Carga, compatibilidad y serialización ----------
export function prepareLoadedState(raw) {
  const state = raw;
  // Compatibilidad con versiones anteriores: rellenar campos que falten.
  state.version = SAVE_VERSION;
  state.speed = state.speed || 1; state.paused = !!state.paused;
  state.weather = WEATHERS[state.weather] ? state.weather : 'sol';
  state.visitors ||= []; state.intakes ||= []; state.adoptions ||= []; state.births ||= []; state.ledger ||= []; state.log ||= [];
  state.missions ||= []; state.courtship ||= {}; state.discoveredBreeds ||= []; state.inventory ||= {};
  for (const k of ['food', 'water', 'medicine', 'snack', 'litter', 'materials']) state.inventory[k] = state.inventory[k] || 0;
  state.eventState ||= { nextAt: state.totalMinutes + 120, lastIds: [] }; state.eventState.lastIds ||= [];
  state.event ||= null;
  state.stats ||= {}; for (const k of ['adoptions', 'rescues', 'births', 'litters', 'meals', 'feeds', 'waters', 'cleanings', 'pets', 'brushes', 'plays', 'builds', 'upgrades', 'diagnoses', 'treatments', 'missions', 'totalEarned', 'totalSpent', 'daysPlayed', 'conflicts', 'events']) state.stats[k] = state.stats[k] || 0;
  state.nextIds ||= {}; let n = 1; while (state.nextIds[n]) n++;
  for (const k of ['cat', 'fac', 'visitor', 'intake', 'mis', 'log', 'ledger', 'adoption']) if (!state.nextIds[k]) state.nextIds[k] = 1;
  state.nextWeatherAt ||= state.totalMinutes + 200; state.nextVisitorAt ||= state.totalMinutes + 50; state.nextIntakeAt ||= state.totalMinutes + 120;
  state.lastHealthHour ??= Math.floor(state.totalMinutes / 60); state.campaignDay ??= 0;
  state.totalMinutes = Number(state.totalMinutes) || 480;
  state.reputation = state.reputation || 0;
  // Gatos
  for (const cat of state.cats || []) {
    cat.genotype = { ...(randomGenotypeForBreed('domestico-corto', cat.sex)), ...(cat.genotype || {}) };
    cat.relations ||= {}; cat.conditions ||= []; cat.stats ||= {}; cat.heat ||= { active: false, startedAt: 0, endsAt: 0, nextAt: null };
    cat.cooldowns ||= { pet: -9999, brush: -9999, snack: -9999, feed: -9999 };
    cat.personality ||= {}; cat.temperament ||= {};
    for (const t of TRAITS) {
      if (cat.temperament[t.id] === undefined) cat.temperament[t.id] = (cat.personality[t.id] ?? 50) / 100;
      if (cat.personality[t.id] === undefined) cat.personality[t.id] = Math.round(cat.temperament[t.id] * 100);
      if (cat.needs?.[t.id] !== undefined) { /* noop */ }
    }
    cat.needs = { hunger: 60, thirst: 60, energy: 65, hygiene: 70, happiness: 65, health: 90, stress: 15, affection: 50, bladder: 20, ...(cat.needs || {}) };
    cat.phase = cat.phase || null; cat.dest ||= null; cat.target ||= null; cat.timer ??= state.totalMinutes + 5;
    cat.activity ||= 'idle'; cat.label ||= 'Observando'; cat.pregnancy ||= null; cat.nursingUntil ||= 0;
    cat._performLabel ||= cat.label; cat._performThought ||= null; cat._performMode ||= null;
    cat.stageId = getStage(cat, state).id;
    ensureDerived(state, cat);
  }
  // Instalaciones
  for (const f of state.facilities || []) {
    const def = FACILITIES[f.type]; if (!def) continue;
    f.level ||= 1; f.uses ||= 0; f.dirt ||= 0; f.arenaBonus ||= 0;
    if (def.capacity && f.capacity === undefined) { f.capacity = def.capacity + (f.level - 1) + (f.arenaBonus || 0); f.fill = f.capacity; }
    if (def.capacity && f.fill === undefined) f.fill = 0;
    if (f.type === 'arenero' && f.dirt === undefined) f.dirt = 0;
  }
  // Solicitudes: asegurar gatos derivados
  for (const it of state.intakes) if (it.cat) { it.cat.genotype = it.cat.genotype || randomGenotypeForBreed('domestico-corto', it.cat.sex); ensureDerived(state, it.cat); }
  state._toasts = []; state._tracks = []; state._missionsDirty = false; state._lastConflictLog = -9999;
  return state;
}

export function serializeState(state) {
  const copy = JSON.parse(JSON.stringify(state));
  delete copy._toasts; delete copy._tracks; delete copy._missionsDirty; delete copy._lastConflictLog; delete copy._lastToastAt; delete copy._lastSavedAt;
  copy.savedAt = Date.now(); copy.updatedAt = Date.now();
  return copy;
}
