// Modelo felino: creación, crecimiento, necesidades, relaciones e inteligencia autónoma.
import { clamp, rand, randInt, pick, genId, ageDays, dayOf, addLog, pushToast, MIN_PER_DAY, hashString } from './core.js';
import { BREEDS, STAGES, CONDITIONS, TRAITS, NAMES_M, NAMES_F, getBreed, FACILITIES } from './data.js';
import { SCENARIO_MAP, WEATHERS } from './content.js';
import { randomGenotypeForBreed, getPhenotype, resolveBreed, inheritGenotype } from './genetics.js';

export const WORLD = { w: 480, h: 270, xMin: 22, xMax: 458, yMin: 152, yMax: 242 };
export const BASE_SPEED = 14.5; // píxeles por minuto de juego
export const PET_ACTION_VERBS = {};

export function getStage(cat, state) {
  const d = ageDays(state, cat);
  return STAGES.find(s => d >= s.min && d < s.max) || STAGES[STAGES.length - 1];
}
export function stageIndex(cat, state) { return STAGES.indexOf(getStage(cat, state)); }

export function ensureDerived(state, cat) {
  cat.phenotype = getPhenotype(cat.genotype, cat.sex);
  cat.stageId = getStage(cat, state).id;
  return cat.phenotype;
}

export function existingNames(state) {
  const names = new Set();
  for (const c of state.cats || []) names.add(c.name.toLowerCase());
  for (const i of state.intakes || []) if (i.cat) names.add(i.cat.name.toLowerCase());
  return names;
}
export function uniqueName(state, sex) {
  const used = existingNames(state);
  const pool = sex === 'm' ? NAMES_M : NAMES_F;
  const free = pool.filter(n => !used.has(n.toLowerCase()));
  if (free.length) return pick(free);
  const base = pick(pool); let n = 2;
  while (used.has(`${base} ${n}`.toLowerCase())) n++;
  return `${base} ${n}`;
}

function defaultNeeds(stageId, opts = {}) {
  const base = {
    hunger: rand(54, 66), thirst: rand(58, 68), energy: rand(60, 72), hygiene: rand(70, 82),
    happiness: rand(64, 76), health: 96, stress: rand(8, 16), affection: rand(48, 62), bladder: rand(12, 26),
  };
  if (stageId === 'recien' || stageId === 'bebe') Object.assign(base, { hunger: 78, energy: 84, affection: 72, bladder: 8, stress: 5 });
  return { ...base, ...(opts.needs || {}) };
}

// Crea un gato completo y serializable.
export function createCat(state, opts = {}) {
  const now = state.totalMinutes;
  const sex = opts.sex || (Math.random() < 0.5 ? 'm' : 'f');
  const breedId = opts.breedId || 'domestico-corto';
  const genotype = opts.genotype ? JSON.parse(JSON.stringify(opts.genotype)) : randomGenotypeForBreed(breedId, sex);
  const phenotype = getPhenotype(genotype, sex);
  const resolvedBreed = opts.resolvedBreed || (opts.mixed ? resolveBreed(genotype, phenotype, true) : (opts.breedId && opts.breedId !== 'mestizo' ? opts.breedId : resolveBreed(genotype, phenotype, false)));
  const breed = getBreed(resolvedBreed);

  // Temperamento heredable + pequeña variación individual.
  const temperament = {};
  for (const t of TRAITS) {
    let base = 0.5;
    if (opts.temperament && opts.temperament[t.id] !== undefined) base = opts.temperament[t.id];
    else if (breed.traits && breed.traits[t.id] !== undefined) base = breed.traits[t.id];
    temperament[t.id] = clamp(base, 0.02, 0.98);
  }
  const personality = opts.personality || {};
  for (const t of TRAITS) {
    if (personality[t.id] === undefined) personality[t.id] = clamp(Math.round(temperament[t.id] * 100 + rand(-11, 11)), 2, 98);
  }

  const birthMinute = opts.birthMinute !== undefined ? opts.birthMinute : now - (opts.ageDays !== undefined ? opts.ageDays * MIN_PER_DAY : 45 * MIN_PER_DAY);
  const id = opts.id || genId('cat', state);
  const cat = {
    id, name: opts.name || uniqueName(state, sex), sex, breedId: resolvedBreed, breedIsMix: resolvedBreed === 'mestizo',
    genotype, temperament, personality, birthMinute, parents: opts.parents || [], origin: opts.origin || 'inicio',
    weightFactor: opts.weightFactor ?? rand(0.9, 1.1),
    needs: defaultNeeds(getStage({ birthMinute }, state).id, opts),
    x: opts.x ?? rand(60, 420), y: opts.y ?? rand(170, 238), facing: opts.facing || 1,
    activity: 'idle', label: 'Explorando', thought: null, phase: null, target: null, dest: null, timer: now + rand(2, 25),
    duration: 0, activityStart: 0, restFactor: 1, sickRest: false, begKind: null, lastBegLog: -9999, _performLabel: 'Explorando', _performThought: null,
    relations: opts.relations || {}, heat: { active: false, startedAt: 0, endsAt: 0, nextAt: null },
    pregnancy: opts.pregnancy || null, nursingUntil: 0,
    conditions: opts.conditions || [],
    cooldowns: { pet: -9999, brush: -9999, snack: -9999, feed: -9999 },
    stats: { meals: 0, drinks: 0, naps: 0, plays: 0, pets: 0, brushes: 0, litterUses: 0, conflicts: 0, social: 0, matings: 0 },
    motherId: opts.parents?.[0] || null, fatherId: opts.parents?.[1] || null,
    _lastNeedAlert: { hunger: -9999, thirst: -9999, litter: -9999 },
  };
  // Celo inicial para gatas maduras.
  if (sex === 'f' && !cat.pregnancy) {
    const matureAt = birthMinute + 16 * MIN_PER_DAY;
    const first = Math.max(matureAt + rand(40, 200), now + (opts.heatDelay !== undefined ? opts.heatDelay : rand(100, 320)));
    cat.heat.nextAt = first;
  }
  cat.stageId = getStage(cat, state).id;
  cat.phenotype = phenotype;
  state.cats.push(cat);
  return cat;
}

// Crea un gatito heredado de dos progenitores.
export function createKitten(state, mother, father, now, opts = {}) {
  const sex = Math.random() < 0.5 ? 'm' : 'f';
  const mixed = mother.breedId !== father.breedId || mother.breedId === 'mestizo' || father.breedId === 'mestizo';
  const genotype = inheritGenotype(mother.genotype, father.genotype, sex);
  const phenotype = getPhenotype(genotype, sex);
  const resolvedBreed = resolveBreed(genotype, phenotype, mixed);
  const temperament = {};
  for (const t of TRAITS) {
    const base = (mother.temperament[t.id] + father.temperament[t.id]) / 2;
    temperament[t.id] = clamp(base + rand(-0.11, 0.11), 0.02, 0.98);
  }
  const sexAdj = Math.random() < 0.5 ? 1 : -1; // pequeño sesgo de temperamento por sexo, no determinista
  const personality = {};
  for (const t of TRAITS) personality[t.id] = clamp(Math.round(temperament[t.id] * 100 + rand(-10, 10) + (['agresivo', 'territorial'].includes(t) ? sexAdj * 2 : 0)), 2, 98);
  const px = clamp(mother.x + rand(-18, 18), WORLD.xMin, WORLD.xMax);
  const py = clamp(mother.y + rand(6, 18), WORLD.yMin, WORLD.yMax);
  const cat = createCat(state, {
    name: opts.name, sex, genotype, breedId: resolvedBreed, resolvedBreed, mixed, temperament, personality,
    birthMinute: now, parents: [mother.id, father.id], origin: 'nacido', x: px, y: py,
    needs: { hunger: 82, thirst: 78, energy: 88, hygiene: 88, happiness: 70, health: 96, stress: 6, affection: 72, bladder: 6 },
  });
  linkFamily(state, cat, mother, father);
  return cat;
}

// Registra lazos familiares (madre, padre, hermanos) en las relaciones de ambos lados.
export function linkFamily(state, kitten, mother, father) {
  const kin = (cat, otherId, score, label) => {
    if (!otherId) return;
    const r = ensureRelation(cat, otherId); r.kin = label; r.score = Math.max(r.score, score); r.interactions++;
  };
  if (mother) {
    kin(kitten, mother.id, 58, 'madre');
    kin(mother, kitten.id, 66, kitten.sex === 'm' ? 'hijo' : 'hija');
    for (const sib of state.cats) {
      if (sib.id !== kitten.id && sib.motherId === mother.id && sib.fatherId === kitten.fatherId && sib.id !== mother.id) {
        kin(kitten, sib.id, 22, sib.sex === 'm' ? 'hermano' : 'hermana');
        kin(sib, kitten.id, 22, kitten.sex === 'm' ? 'hermano' : 'hermana');
      }
    }
  }
  if (father) { kin(kitten, father.id, 42, 'padre'); kin(father, kitten.id, 50, kitten.sex === 'm' ? 'hijo' : 'hija'); }
}

export function ensureRelation(cat, otherId) {
  if (!cat.relations[otherId]) cat.relations[otherId] = { score: 0, interactions: 0, kin: null, bond: null };
  return cat.relations[otherId];
}
export function adjustRelation(state, a, b, delta) {
  if (!a || !b || a.id === b.id) return;
  const ra = ensureRelation(a, b.id); const rb = ensureRelation(b, a.id);
  ra.score = clamp(ra.score + delta, -100, 100); rb.score = clamp(rb.score + delta, -100, 100);
  ra.interactions++; rb.interactions++;
}
export function relationLabel(cat, other, rel) {
  if (rel.bond === 'pareja') return 'Pareja';
  if (rel.kin) {
    const map = { madre: 'Madre', padre: 'Padre', hijo: 'Hijo', hija: 'Hija', hermano: 'Hermano', hermana: 'Hermana' };
    return map[rel.kin] || rel.kin;
  }
  if (rel.score >= 70) return 'Alma gemela';
  if (rel.score >= 45) return 'Mejor amigo';
  if (rel.score >= 20) return 'Amigo';
  if (rel.score <= -50) return 'Enemigo';
  if (rel.score <= -20) return 'Rival';
  return 'Conocido';
}

export function relationList(state, cat) {
  const list = [];
  for (const [otherId, rel] of Object.entries(cat.relations || {})) {
    const other = state.cats.find(c => c.id === otherId);
    if (!other) continue;
    list.push({ other, rel, label: relationLabel(cat, other, rel) });
  }
  return list.sort((a, b) => (Math.abs(b.rel.score) + (b.rel.kin ? 30 : 0)) - (Math.abs(a.rel.score) + (a.rel.kin ? 30 : 0)));
}

export function weightKg(cat, state) {
  const stage = getStage(cat, state); const p = cat.phenotype || getPhenotype(cat.genotype, cat.sex);
  const base = { pequeño: 2.9, mediano: 4.2, grande: 5.6, gigante: 6.8 }[p?.size || 'mediano'] || 4.2;
  return Math.round(base * stage.scale * (cat.weightFactor || 1) * 10) / 10;
}
export function ageText(state, cat) {
  const d = ageDays(state, cat);
  if (d < 1) return `${Math.max(1, Math.round(d * 24))} h`;
  if (d < 30) return `${Math.floor(d)} d`;
  return `${Math.floor(d / 30)} m ${Math.floor(d % 30)} d`;
}

const CONDITION_BY_ID = Object.fromEntries(Object.values(CONDITIONS).map(c => [c.id, c]));

export function addCondition(state, cat, conditionId, opts = {}) {
  const def = CONDITIONS[conditionId]; if (!def) return null;
  if (cat.conditions.some(c => c.id === conditionId)) return null;
  const cond = { id: conditionId, diagnosed: !!opts.diagnosed, treated: false, treatedAt: 0, since: state.totalMinutes };
  cat.conditions.push(cond);
  if (opts.silent) return cond;
  if (opts.diagnosed) addLog(state, { type: 'mala', icon: def.icon, text: `${cat.name} presenta ${def.name.toLowerCase()}. ${def.desc}` });
  return cond;
}
export function hasCondition(cat, id) { return cat.conditions.find(c => c.id === id); }

// Escala de velocidad y tamaño para dibujar/animar.
export function catSpeed(cat, state) {
  const stage = getStage(cat, state);
  let s = stage.speed;
  if (cat.conditions.some(c => !c.treated && c.id === 'fractura')) s *= 0.65;
  if (cat.needs.health < 45) s *= 0.8;
  if (cat.sex === 'f' && cat.pregnancy) s *= 0.86;
  return s;
}

export function restFacilities(state) {
  return state.facilities.filter(f => ['cama', 'sofa', 'arbol-gatos', 'estanteria', 'transportadora', 'casita', 'plataforma', 'manta', 'refugio'].includes(f.type));
}
export function hideFacilities(state) {
  return state.facilities.filter(f => ['casita', 'refugio', 'transportadora', 'tunel', 'estanteria', 'arbol-gatos'].includes(f.type));
}
export function playFacilities(state) {
  return state.facilities.filter(f => ['juguete', 'arbol-gatos', 'tunel', 'plataforma'].includes(f.type));
}
export function scratchFacilities(state) {
  return state.facilities.filter(f => ['rascador', 'arbol-gatos'].includes(f.type) || (f.type === 'sofa' && f.level >= 1));
}
export function facilityApproach(f, cat, state) {
  const isRest = ['cama', 'sofa', 'arbol-gatos', 'estanteria', 'transportadora', 'casita', 'plataforma', 'manta', 'refugio'].includes(f.type);
  const isElevated = ['arbol-gatos', 'estanteria', 'plataforma'].includes(f.type);
  let x = f.x, y = f.y;
  if (f.type === 'comedero' || f.type === 'bebedero' || f.type === 'arenero') { x = f.x + (f.x < 240 ? 18 : -18); y = f.y + 5; }
  else if (isElevated) { x = f.x; y = f.y - 10; }
  else if (isRest) { x = f.x; y = f.y - 2; }
  x = clamp(x, WORLD.xMin + 6, WORLD.xMax - 6); y = clamp(y, WORLD.yMin + 2, WORLD.yMax);
  return { x, y };
}
export function facilityName(type) { return stateFacilityName(type); }
function stateFacilityName(type) { return FACILITIES[type]?.name || type; }

function nearestFacility(state, cat, list) {
  let best = null, bestScore = Infinity;
  for (const f of list) {
    const app = facilityApproach(f, cat, state);
    const d = Math.hypot(f.x - cat.x, (f.y - cat.y) * 1.25) + rand(0, 14);
    const bonus = f.type === 'arbol-gatos' || f.type === 'cama' || f.type === 'sofa' ? -8 : 0;
    if (d + bonus < bestScore) { bestScore = d + bonus; best = { f, app }; }
  }
  return best;
}

// Actualiza necesidades, salud y condiciones. dtMin = minutos de juego transcurridos.
export function updateNeeds(state, cat, dtMin, now) {
  const hrs = dtMin / 60; if (hrs <= 0) return;
  const P = cat.personality, N = cat.needs, stage = getStage(cat, state);
  const sleeping = cat.activity === 'sleep' && cat.phase === 'perform';
  const fx = (WEATHERS[state.weather] || WEATHERS.sol).fx || {};
  const wf = SCENARIO_MAP[state.scenarioId]?.weatherAffect ?? 1;
  const preg = cat.sex === 'f' && cat.pregnancy ? 1.12 : 1;

  // Hambre, sed, higiene, vejiga, afecto
  N.hunger -= 6.2 * stage.needFactor * preg * (fx.hungerMul || 1) * (sleeping ? 0.55 : 1) * hrs;
  N.thirst -= 7.0 * stage.needFactor * (fx.thirstMul || 1) * (sleeping ? 0.55 : 1) * hrs;
  N.bladder += 8.0 * (0.78 + stage.scale * 0.25) * hrs;
  N.hygiene -= 1.65 * (cat.phenotype.hairless ? 0.7 : 1) * hrs;
  if (fx.hygiene) N.hygiene += fx.hygiene * wf * hrs;
  N.affection -= 3.9 * (0.82 + P.cariñoso / 230 + P.sociable / 320) * (sleeping ? 0.35 : 1) * hrs;

  // Energía y estrés
  if (sleeping) {
    const rest = cat.restFactor || 1;
    N.energy += 19 * rest * (cat.conditions.length ? 0.85 : 1) * hrs;
    N.stress -= 6.5 * rest * hrs;
    N.health += (hasStation(state) ? 1.9 : 1.2) * (cat.sickRest ? 1.5 : 1) * hrs;
  } else {
    N.energy -= 4.5 * stage.needFactor * (fx.energyMul || 1) * hrs;
    N.stress += (0.55 + (P.miedoso - 40) / 240 + (P.agresivo - 35) / 420) * hrs;
    if (fx.stress) N.stress += fx.stress * wf * hrs;
    if (N.hygiene < 22) N.stress += 1.6 * hrs;
    if (N.hunger < 18) N.stress += 2.0 * hrs;
    if (N.bladder > 86) N.stress += 2.2 * hrs;
    if (N.stress > 20) N.stress -= 0.35 * hrs;
  }
  // Clima: felicidad
  if (fx.happiness) N.happiness += fx.happiness * wf * hrs;
  // Ánimo según necesidades
  if (!sleeping) {
    if (N.hunger < 24 || N.thirst < 22) N.happiness -= 2.4 * hrs;
    else if (N.hunger > 45 && N.thirst > 45 && N.stress < 62 && N.hygiene > 30) N.happiness += 0.55 * hrs;
    if (N.stress > 72) N.happiness -= 2.0 * hrs;
    if (N.bladder > 88) N.happiness -= 1.2 * hrs;
  } else N.happiness += 0.4 * hrs;

  // Salud
  let dh = 0;
  if (N.hunger < 14) dh -= 2.2; if (N.hunger < 5) dh -= 1.6;
  if (N.thirst < 12) dh -= 2.8; if (N.thirst < 4) dh -= 1.6;
  if (N.hygiene < 12) dh -= 1.0;
  if (N.stress > 86) dh -= 0.8;
  if (N.energy < 6) dh -= 0.5;
  let severe = false, treatedAny = false;
  for (const cond of cat.conditions) {
    const def = CONDITION_BY_ID[cond.id]; if (!def) continue;
    if (!cond.treated) { dh -= def.severity * 0.85; if (def.severity >= 2) severe = true; }
    else { treatedAny = true; dh += (hasStation(state) ? 2.5 : 1.7) * (cond.id === 'fractura' ? 0.75 : 1); }
  }
  if (!severe && N.hunger > 38 && N.thirst > 38 && N.stress < 76) dh += 0.7;
  if (sleeping) dh += 0.25;
  // Los gatitos son más frágiles
  if ((stage.id === 'recien' || stage.id === 'bebe') && N.hunger < 20) dh -= 1.8;
  N.health += dh * hrs;

  // Límites
  for (const k of ['hunger', 'thirst', 'energy', 'hygiene', 'happiness', 'health', 'stress', 'affection', 'bladder']) N[k] = clamp(N[k], k === 'health' ? 1 : 0, 100);

  // Recuperación de condiciones tratadas
  if (treatedAny) {
    for (let i = cat.conditions.length - 1; i >= 0; i--) {
      const cond = cat.conditions[i]; const def = CONDITION_BY_ID[cond.id]; if (!def || !cond.treated) continue;
      const needed = (def.treatDays || 1.3) * MIN_PER_DAY;
      if (now - cond.treatedAt >= needed || (N.health > 88 && now - cond.treatedAt > needed * 0.55)) {
        cat.conditions.splice(i, 1);
        addLog(state, { type: 'buena', icon: '💚', text: `${cat.name} se ha recuperado de ${def.name.toLowerCase()}.` });
      }
    }
  }
}

export function hasStation(state) { return state.facilities.some(f => f.type === 'estacion-veterinaria'); }

// ---------- Movimiento ----------
export function moveCatToward(state, cat, dest, dtMin) {
  const dx = dest.x - cat.x, dy = dest.y - cat.y; const dist = Math.hypot(dx, dy);
  if (dist < 1.2) { cat.x = dest.x; cat.y = dest.y; return true; }
  const stage = getStage(cat, state);
  let speed = BASE_SPEED * catSpeed(cat, state) * (0.88 + (cat.personality.jugueton || 40) / 500);
  if (cat.activity === 'mate' || cat.activity === 'play' || cat.activity === 'conflict') speed *= 1.15;
  const step = speed * dtMin;
  if (dx < -0.4) cat.facing = -1; else if (dx > 0.4) cat.facing = 1;
  if (step >= dist) { cat.x = dest.x; cat.y = dest.y; return true; }
  cat.x = clamp(cat.x + (dx / dist) * step, WORLD.xMin, WORLD.xMax);
  cat.y = clamp(cat.y + (dy / dist) * step, WORLD.yMin, WORLD.yMax);
  return false;
}

// ---------- Utilidades de objetivos ----------
function targetFacility(state, cat) {
  if (cat.target?.kind !== 'facility') return null;
  return state.facilities.find(f => f.id === cat.target.id) || null;
}
function targetCat(state, cat) {
  if (cat.target?.kind !== 'cat') return null;
  return state.cats.find(c => c.id === cat.target.id) || null;
}
function trackAction(state, action, n = 1) { if (!state._tracks) state._tracks = []; state._tracks.push([action, n]); }

export function canBreed(cat, state) {
  const now = state.totalMinutes;
  if (!cat || cat.pregnancy) return false;
  const stage = getStage(cat, state);
  if (!stage.canBreed) return false;
  const d = ageDays(state, cat);
  if (d > 128) return false;
  if (cat.needs.health < 45) return false;
  if (cat.sex === 'f' && cat.nursingUntil > now) return false;
  return true;
}
function kinType(a, b) {
  if (!a || !b || a.id === b.id) return 'self';
  if ((a.parents || []).includes(b.id) || (b.parents || []).includes(a.id)) return 'direct';
  const pa = a.parents || [], pb = b.parents || [];
  if (pa.some(p => pb.includes(p))) return 'siblings';
  if ((a.motherId && a.motherId === b.motherId) || (a.fatherId && a.fatherId === b.fatherId)) return 'siblings';
  return null;
}
export function compatibilityScore(mom, dad, state) {
  if (!mom || !dad || mom.sex === dad.sex) return 0;
  const kin = kinType(mom, dad);
  if (kin === 'self' || kin === 'direct' || kin === 'siblings') return 8;
  const female = mom.sex === 'f' ? mom : dad, male = mom.sex === 'm' ? mom : dad;
  const a = female.personality, b = male.personality;
  let score = 54;
  score += ((a.sociable + b.sociable) - 100) / 12;
  score += ((a.cariñoso + b.cariñoso) - 100) / 14;
  score += ((a.jugueton + b.jugueton) - 100) / 18;
  score -= ((a.agresivo + b.agresivo) - 70) / 9;
  score -= ((a.territorial + b.territorial) - 70) / 12;
  score -= Math.max(0, female.needs.stress - 40) / 7 + Math.max(0, male.needs.stress - 40) / 7;
  score += ((female.needs.health + male.needs.health) - 150) / 18;
  const rel = female.relations?.[male.id]?.score || 0;
  score += rel / 12;
  // La diferencia de edad excesiva resta un poco
  const ageDiff = Math.abs(ageDays(state, female) - ageDays(state, male));
  if (ageDiff > 55) score -= 8;
  return Math.round(clamp(score, 5, 99));
}

function validCourtship(state, cat, now) {
  const pid = state.courtship?.[cat.id];
  if (!pid) return null;
  const partner = state.cats.find(c => c.id === pid);
  if (!partner || partner.sex === cat.sex) return null;
  const female = cat.sex === 'f' ? cat : partner, male = cat.sex === 'm' ? cat : partner;
  if (!female.heat?.active || now >= female.heat.endsAt || female.pregnancy) return null;
  if (!canBreed(female, state) || !canBreed(male, state)) return null;
  return partner;
}

// Inicia el cortejo entre una gata en celo y el mejor candidato compatible.
function maybeStartCourtship(state, cat, now) {
  if (cat.sex !== 'f' || !cat.heat?.active || cat.pregnancy || now >= cat.heat.endsAt) return null;
  if (state.courtship?.[cat.id]) return null;
  if (!canBreed(cat, state)) return null;
  const candidates = state.cats.filter(m => m.sex === 'm' && canBreed(m, state) && !state.courtship?.[m.id]);
  let best = null, bestScore = -1;
  for (const m of candidates) {
    const c = compatibilityScore(cat, m, state);
    if (c >= 48 && c > bestScore) { best = m; bestScore = c; }
  }
  if (!best) return null;
  if (bestScore < 58 && Math.random() > 0.35) return null;
  state.courtship = state.courtship || {};
  state.courtship[cat.id] = best.id; state.courtship[best.id] = cat.id;
  if (cat.heat.courtedWith !== best.id) {
    cat.heat.courtedWith = best.id;
    addLog(state, { type: 'amor', icon: '💗', text: `${cat.name} está en celo y ha puesto los ojos en ${best.name}. Compatibilidad: ${bestScore}%.` });
  }
  return best;
}

function conceive(state, female, male, now) {
  if (!female || !male || female.pregnancy) return false;
  if (!female.heat?.active || now >= female.heat.endsAt) return false;
  if (!canBreed(female, state) || !canBreed(male, state)) return false;
  const compat = compatibilityScore(female, male, state);
  if (compat < 30) return false;
  // Control de aforo: no se conciben camadas que no quepan en el refugio.
  const shelterCap = 8 + state.facilities.reduce((n, f) => n + (FACILITIES[f.type]?.capacityPlus || 0), 0);
  const unborn = state.cats.reduce((n, c) => n + (c.pregnancy ? Math.max(1, c.pregnancy.litterSize || 1) : 0), 0);
  const room = shelterCap - state.cats.length - unborn;
  if (room <= 0) return false;
  let litterSize = 2 + (compat >= 58 ? 1 : 0) + (compat >= 78 ? 1 : 0) + (Math.random() < 0.35 ? 1 : 0);
  if (ageDays(state, female) > 85) litterSize -= 1;
  litterSize = Math.max(1, Math.min(6, room, litterSize));
  const dueAt = now + 2.3 * MIN_PER_DAY + rand(-180, 180);
  female.pregnancy = { fatherId: male.id, conceivedAt: now, dueAt, litterSize };
  female.heat.active = false; female.heat.endsAt = now; female.heat.nextAt = null;
  if (state.courtship) { delete state.courtship[female.id]; delete state.courtship[male.id]; }
  const rf = ensureRelation(female, male.id), rm = ensureRelation(male, female.id);
  rf.bond = 'pareja'; rm.bond = 'pareja'; rf.score = clamp(rf.score + 14, -100, 100); rm.score = clamp(rm.score + 14, -100, 100);
  female.stats.matings++; male.stats.matings++;
  addLog(state, { type: 'amor', icon: '💞', text: `${female.name} y ${male.name} se han apareado. Se esperan ${litterSize} gatito${litterSize === 1 ? '' : 's'} dentro de unos 2 días.` });
  return true;
}

// ---------- Ejecución de actividades ----------
function startOption(state, cat, opt, now) {
  cat.activity = opt.activity; cat.begKind = opt.begKind || null;
  cat.target = opt.target || null; cat.dest = opt.dest || null;
  cat.duration = opt.duration || 20; cat.restFactor = opt.restFactor || 1; cat.sickRest = !!opt.sickRest;
  cat._performMode = opt.mode || null; cat._performLabel = opt.label; cat._performThought = opt.thought || null;
  cat.thought = opt.thought || null; cat.activityStart = now; cat.phase = opt.dest ? 'travel' : 'perform';
  cat.label = opt.dest ? (opt.travel || 'Caminando…') : opt.label;
  cat._approachSide = opt.side || null;
  if (!opt.dest) beginPerform(state, cat, now); else cat.timer = now + 9999;
}

function beginPerform(state, cat, now) {
  if (cat.phase !== 'travel' && cat.phase !== 'perform') return;
  cat.phase = 'perform'; cat.label = cat._performLabel || 'Descansando'; cat.thought = cat._performThought;
  cat.activityStart = now;
  const N = cat.needs, nowM = now;
  const fac = targetFacility(state, cat), other = targetCat(state, cat);
  switch (cat.activity) {
    case 'eat': {
      if (!fac || fac.fill <= 0) { finishActivity(state, cat, now, 1); return; }
      fac.fill = Math.max(0, fac.fill - 1); fac.uses = (fac.uses || 0) + 1;
      N.hunger = clamp(N.hunger + 52, 0, 100); N.thirst = clamp(N.thirst + 4, 0, 100); N.happiness = clamp(N.happiness + 3, 0, 100);
      cat.stats.meals++;
      break;
    }
    case 'drink': {
      if (!fac || fac.fill <= 0) { finishActivity(state, cat, now, 1); return; }
      fac.fill = Math.max(0, fac.fill - 1); fac.uses = (fac.uses || 0) + 1;
      N.thirst = clamp(N.thirst + 58, 0, 100); cat.stats.drinks++;
      break;
    }
    case 'litter': {
      if (!fac || fac.dirt >= fac.capacity) { finishActivity(state, cat, now, 1); return; }
      fac.dirt++; fac.uses = (fac.uses || 0) + 1; N.bladder = 0; cat.stats.litterUses++;
      trackAction(state, 'litter-use');
      if (fac.dirt >= fac.capacity) {
        addLog(state, { type: 'cuidado', icon: '🚽', text: `El arenero ha quedado lleno. ¡Toca limpiarlo para que los gatos sigan cómodos!` });
      }
      break;
    }
    case 'groom': {
      N.hygiene = clamp(N.hygiene + 26, 0, 100); N.stress = clamp(N.stress - 5, 0, 100); N.happiness = clamp(N.happiness + 2, 0, 100);
      break;
    }
    case 'scratch': {
      N.stress = clamp(N.stress - 15, 0, 100); N.happiness = clamp(N.happiness + 4, 0, 100);
      if (fac) fac.uses = (fac.uses || 0) + 1;
      trackAction(state, 'scratch');
      break;
    }
    case 'play': {
      const boost = fac && ['juguete', 'arbol-gatos'].includes(fac.type) ? 1.15 : 1;
      N.happiness = clamp(N.happiness + 15 * boost, 0, 100); N.stress = clamp(N.stress - 9, 0, 100);
      N.energy = clamp(N.energy - 9, 0, 100); N.affection = clamp(N.affection + 3, 0, 100);
      if (fac) fac.uses = (fac.uses || 0) + 1;
      cat.stats.plays++;
      break;
    }
    case 'explore': {
      N.stress = clamp(N.stress - 4, 0, 100); N.happiness = clamp(N.happiness + 2, 0, 100);
      break;
    }
    case 'hide': {
      N.stress = clamp(N.stress - 11, 0, 100);
      break;
    }
    case 'beg': {
      if (cat._performThought === '🤲') N.affection = clamp(N.affection + 2, 0, 100);
      if (now - (cat.lastBegLog || -9999) > 260) {
        cat.lastBegLog = now;
        const msgs = {
          food: [`${cat.name} tiene hambre y pide comida con ojitos.`, '🍖'], water: [`${cat.name} busca agua fresca en los bebederos.`, '💧'],
          litter: [`${cat.name} necesita un arenero limpio y no encuentra ninguno.`, '🚽'], affection: [`${cat.name} se restriega contra tus piernas: quiere mimos.`, '🤲'],
        };
        const [text, icon] = msgs[cat.begKind || 'food'] || msgs.food;
        addLog(state, { type: 'cuidado', icon, text });
      }
      break;
    }
    case 'sleep': {
      cat.restFactor = fac ? (FACILITIES[fac.type]?.rest || 1) : 0.82;
      if (fac) fac.uses = (fac.uses || 0) + 1;
      break;
    }
    case 'nurse': {
      if (!other) { finishActivity(state, cat, now, 1); return; }
      const isMother = cat.sex === 'f' && other.parents?.[0] === cat.id;
      if (isMother) {
        N.happiness = clamp(N.happiness + 6, 0, 100); N.stress = clamp(N.stress - 6, 0, 100); N.affection = clamp(N.affection + 4, 0, 100);
        if (other.needs.hunger < 88 && now < cat.nursingUntil) {
          other.needs.hunger = clamp(other.needs.hunger + 34, 0, 100); other.needs.affection = clamp(other.needs.affection + 14, 0, 100);
          other.needs.stress = clamp(other.needs.stress - 8, 0, 100); N.hunger = clamp(N.hunger - 3, 0, 100);
          adjustRelation(state, cat, other, 3); other.stats.meals++;
        } else { adjustRelation(state, cat, other, 2); }
      } else {
        // La cría se acerca a su madre
        const mother = other;
        N.affection = clamp(N.affection + 14, 0, 100); N.stress = clamp(N.stress - 8, 0, 100);
        if (mother.nursingUntil > now && now < mother.nursingUntil && N.hunger < 88) {
          N.hunger = clamp(N.hunger + 36, 0, 100); N.thirst = clamp(N.thirst + 8, 0, 100);
          mother.needs.hunger = clamp(mother.needs.hunger - 3.5, 0, 100); mother.needs.affection = clamp(mother.needs.affection + 5, 0, 100);
          mother.needs.stress = clamp(mother.needs.stress - 3, 0, 100); cat.stats.meals++;
        }
        adjustRelation(state, cat, mother, 3);
      }
      break;
    }
    case 'social': {
      if (!other) { finishActivity(state, cat, now, 1); return; }
      const mode = cat._performMode || 'cuddle';
      if (mode === 'play') {
        N.happiness = clamp(N.happiness + 12, 0, 100); N.stress = clamp(N.stress - 6, 0, 100); N.energy = clamp(N.energy - 7, 0, 100); N.affection = clamp(N.affection + 10, 0, 100);
        other.needs.happiness = clamp(other.needs.happiness + 7, 0, 100); other.needs.affection = clamp(other.needs.affection + 5, 0, 100); other.needs.energy = clamp(other.needs.energy - 4, 0, 100); other.needs.stress = clamp(other.needs.stress - 4, 0, 100);
        adjustRelation(state, cat, other, 6);
      } else if (mode === 'groom') {
        N.happiness = clamp(N.happiness + 5, 0, 100); N.hygiene = clamp(N.hygiene + 8, 0, 100); N.affection = clamp(N.affection + 11, 0, 100);
        other.needs.hygiene = clamp(other.needs.hygiene + 12, 0, 100); other.needs.happiness = clamp(other.needs.happiness + 6, 0, 100); other.needs.affection = clamp(other.needs.affection + 6, 0, 100); other.needs.stress = clamp(other.needs.stress - 4, 0, 100);
        adjustRelation(state, cat, other, 6);
      } else {
        N.happiness = clamp(N.happiness + 8, 0, 100); N.stress = clamp(N.stress - 8, 0, 100); N.affection = clamp(N.affection + 18, 0, 100); N.energy = clamp(N.energy + 2, 0, 100);
        other.needs.happiness = clamp(other.needs.happiness + 6, 0, 100); other.needs.stress = clamp(other.needs.stress - 6, 0, 100); other.needs.affection = clamp(other.needs.affection + 10, 0, 100);
        adjustRelation(state, cat, other, 7);
      }
      cat.stats.social++;
      break;
    }
    case 'conflict': {
      if (!other) { finishActivity(state, cat, now, 1); return; }
      N.stress = clamp(N.stress - 4, 0, 100); N.happiness = clamp(N.happiness - 2, 0, 100);
      other.needs.stress = clamp(other.needs.stress + 9, 0, 100); other.needs.happiness = clamp(other.needs.happiness - 6, 0, 100); other.needs.health = clamp(other.needs.health - 1.5, 1, 100);
      adjustRelation(state, cat, other, -9);
      cat.stats.conflicts++;
      if (Math.random() < 0.08) addCondition(state, other, 'rasguno', { diagnosed: false });
      if (now - (state._lastConflictLog || -9999) > 100) {
        state._lastConflictLog = now;
        addLog(state, { type: 'mala', icon: '😾', text: `${cat.name} y ${other.name} han tenido un encontronazo por el territorio.` });
      }
      break;
    }
    case 'mate': {
      if (!other) { finishActivity(state, cat, now, 1); return; }
      const female = cat.sex === 'f' ? cat : other, male = cat.sex === 'm' ? cat : other;
      const ok = conceive(state, female, male, now);
      if (!ok) finishActivity(state, cat, now, 1);
      break;
    }
    default: break;
  }
}

function finishActivity(state, cat, now, pause = 8) {
  if (cat.activity === 'sleep' && !cat.sickRest) { cat.stats.naps++; }
  cat.activity = 'idle'; cat.label = 'Observando'; cat.thought = null; cat.phase = null; cat.target = null; cat.dest = null;
  cat.timer = now + rand(pause * 0.6, pause * 1.5); cat.sickRest = false; cat.begKind = null; cat.restFactor = 1; cat._performMode = null; cat._performLabel = 'Observando'; cat._performThought = null;
}

function validateTravel(state, cat) {
  if (cat.target?.kind === 'facility') {
    const f = targetFacility(state, cat); if (!f) return false;
    if (cat.activity === 'eat' || cat.activity === 'drink') return f.fill > 0;
    if (cat.activity === 'litter') return f.dirt < f.capacity;
    return true;
  }
  if (cat.target?.kind === 'cat') {
    const o = targetCat(state, cat); if (!o) return false;
    if (cat.activity === 'mate') {
      const female = cat.sex === 'f' ? cat : o, male = cat.sex === 'm' ? cat : o;
      return female.sex === 'f' && male.sex === 'm' && canBreed(female, state) && canBreed(male, state) && female.heat?.active && state.totalMinutes < female.heat.endsAt;
    }
    if (cat.activity === 'nurse') return o.id !== cat.id;
    return true;
  }
  return true;
}

function performTick(state, cat, dtMin, now) {
  const N = cat.needs;
  switch (cat.activity) {
    case 'sleep':
      if (N.energy >= 93) { finishActivity(state, cat, now, 3); return; }
      if (cat.sickRest && N.health >= 82 && N.energy >= 70) { finishActivity(state, cat, now, 4); return; }
      if (now - cat.activityStart > 75 && N.hunger < 26 && N.energy > 38) { finishActivity(state, cat, now, 2); return; }
      if (now - cat.activityStart >= cat.duration) { finishActivity(state, cat, now, 3); return; }
      break;
    case 'hide':
      if ((N.stress < 30 && now - cat.activityStart > 35) || now - cat.activityStart >= cat.duration) { N.stress = clamp(N.stress - 4, 0, 100); finishActivity(state, cat, now, 6); }
      break;
    default:
      if (now - cat.activityStart >= cat.duration) finishActivity(state, cat, now, 7);
  }
}

export function stepCat(state, cat, dtMin, now) {
  if (!cat) return;
  updateNeeds(state, cat, dtMin, now);
  const N = cat.needs, P = cat.personality, dAge = ageDays(state, cat), stage = getStage(cat, state);
  if (N.health < 20 && cat.phase === 'travel' && cat.activity !== 'sleep') { finishActivity(state, cat, now, 1); }

  if (!cat.phase || (cat.activity === 'idle' && now >= cat.timer)) {
    chooseActivity(state, cat, now);
    if (!cat.phase) return;
  }

  if (cat.phase === 'travel') {
    if (!validateTravel(state, cat)) { finishActivity(state, cat, now, 0); return; }
    if (cat.target?.kind === 'cat') {
      const o = targetCat(state, cat);
      const side = cat._approachSide || (cat.x <= o.x ? -1 : 1);
      cat.dest = { x: clamp(o.x + side * 9, WORLD.xMin, WORLD.xMax), y: clamp(o.y, WORLD.yMin, WORLD.yMax) };
      if (Math.hypot(cat.x - o.x, cat.y - o.y) < 12 || moveCatToward(state, cat, cat.dest, dtMin)) {
        cat.dest = null; beginPerform(state, cat, now);
      }
    } else if (cat.dest) {
      if (moveCatToward(state, cat, cat.dest, dtMin)) { cat.dest = null; beginPerform(state, cat, now); }
    } else beginPerform(state, cat, now);
  }
  if (cat.phase === 'perform') performTick(state, cat, dtMin, now);
}

// ---------- Toma de decisiones autónoma ----------
function pickSocialCandidate(state, cat) {
  let best = null, bestScore = -1e9;
  const now = state.totalMinutes;
  for (const o of state.cats) {
    if (o.id === cat.id) continue;
    const oAge = ageDays(state, o);
    if (oAge < 0.15) { if (ageDays(state, cat) > 25 && Math.random() < 0.7) continue; }
    const rel = cat.relations?.[o.id]?.score || 0;
    const dist = Math.hypot(o.x - cat.x, o.y - cat.y);
    let s = rel * 0.6 - dist * 0.045 + ((o.personality.cariñoso + o.personality.sociable) / 2) * 0.22 + rand(0, 9);
    if (o.motherId === cat.id || cat.motherId === o.id) s += 24;
    if (rel < -25) s -= 28;
    if (o.phase === 'perform' && o.activity === 'sleep') s -= 24;
    if (o.activity === 'mate' || o.phase === 'travel' && o.activity === 'mate') s -= 70;
    if (o.activity === 'conflict') s -= 90;
    if (o.conditions.some(c => !c.treated && CONDITIONS[c.id]?.contagious)) s -= 35;
    if (o.needs.health < 25) s -= 12;
    if (s > bestScore) { bestScore = s; best = o; }
  }
  return best;
}

function pickActivity(state, cat, now, hours) {
  const N = cat.needs, P = cat.personality, ageD = ageDays(state, cat), stage = getStage(cat, state);
  const facs = state.facilities;
  const opts = [];
  const add = (activity, score, cfg = {}) => opts.push({ activity, score, ...cfg });
  const F = (at) => facs.filter(f => at.includes(f.type));
  const addFac = (activity, score, fac, cfg) => {
    const app = facilityApproach(fac, cat, state);
    add(activity, score, { target: { kind: 'facility', id: fac.id }, dest: app, restFactor: FACILITIES[fac.type]?.rest || 1, ...cfg });
  };
  const addCat = (activity, score, other, cfg) => add(activity, score, { target: { kind: 'cat', id: other.id }, dest: { x: other.x, y: other.y }, side: Math.random() < 0.5 ? -1 : 1, ...cfg });

  // 1) Celo y cortejo
  if (!cat.pregnancy && ageD >= 16) {
    let partner = validCourtship(state, cat, now);
    if (!partner && cat.sex === 'f' && cat.heat?.active && !state.courtship?.[cat.id]) partner = maybeStartCourtship(state, cat, now);
    if (partner) addCat('mate', 122, partner, { travel: 'Busca a su pareja…', label: 'Apareándose', thought: '💞', duration: 26 });
  }

  // 2) Crías muy pequeñas: prioridad máxima a su madre
  const mother = state.cats.find(c => c.id === cat.motherId);
  if (ageD < 8 && mother) {
    const hungry = N.hunger < 72;
    addCat('nurse', (ageD < 3 ? 108 : 42) + (hungry ? 16 : 0) + (N.affection < 65 ? 8 : 0), mother, {
      travel: 'Gatea hacia mamá', label: (now < mother.nursingUntil && hungry) ? 'Lactando' : 'Acurrucado con mamá', thought: ageD < 3 ? '🍼' : '💗', duration: 28,
    });
  }

  // 3) Hambre
  if (N.hunger < 58) {
    const bowls = F(['comedero']).filter(f => f.fill > 0);
    const score = 26 + (58 - N.hunger) * 2.25 + (N.hunger < 26 ? 16 : 0);
    if (bowls.length) {
      const near = nearestFacility(state, cat, bowls);
      addFac('eat', score, near.f, { travel: 'Se acerca al comedero', label: 'Comiendo', thought: '🍖', duration: 15 });
    } else add('beg', score - 3, { travel: 'Busca comida', label: 'Pidiendo comida', thought: N.hunger < 22 ? '😿' : '🍖', begKind: 'food', duration: 30 });
  }
  // 4) Sed
  if (N.thirst < 56) {
    const bowls = F(['bebedero']).filter(f => f.fill > 0);
    const score = 24 + (56 - N.thirst) * 2.2 + (N.thirst < 24 ? 16 : 0);
    if (bowls.length) {
      const near = nearestFacility(state, cat, bowls);
      addFac('drink', score, near.f, { travel: 'Va a beber', label: 'Bebiendo', thought: '💧', duration: 12 });
    } else add('beg', score - 3, { travel: 'Busca agua', label: 'Pidiendo agua', thought: '💧', begKind: 'water', duration: 30 });
  }
  // 5) Arenero
  if (N.bladder > 64) {
    const boxes = F(['arenero']).filter(f => f.dirt < f.capacity);
    const score = 22 + (N.bladder - 64) * 1.5 + (N.bladder > 90 ? 18 : 0);
    if (boxes.length) {
      const near = nearestFacility(state, cat, boxes);
      addFac('litter', score, near.f, { travel: 'Busca el arenero', label: 'Usando el arenero', thought: '🚽', duration: 12 });
    } else if (ageD > 0.7) {
      // Sin arenero limpio: accidente
      if (Math.random() < 0.5) {
        const near = nearestFacility(state, cat, F(['arenero']));
        add('beg', score - 4, { travel: 'Busca un arenero limpio', label: 'No encuentra arenero', thought: '🚽', begKind: 'litter', duration: 22 });
      } else {
        N.bladder = 0; N.hygiene = clamp(N.hygiene - 16, 0, 100); N.happiness = clamp(N.happiness - 9, 0, 100); N.stress = clamp(N.stress + 10, 0, 100);
        addLog(state, { type: 'mala', icon: '💦', text: `${cat.name} no encontró un arenero limpio y tuvo un accidente. ¡Limpia los areneros!` });
        add('groom', 40, { travel: 'Se lame avergonzado', label: 'Acicalándose', thought: '😿', duration: 24 });
      }
    }
  }
  // 6) Sueño / descanso / recuperación
  const sick = N.health < 52 || cat.conditions.some(c => !c.treated && c.severity >= 2);
  const night = hours >= 20.5 || hours < 6;
  if (N.energy < 52 || (night && N.energy < 78) || sick || ((stage.id === 'recien' || stage.id === 'bebe') && N.energy < 74)) {
    const rests = restFacilities(state);
    let score = 21 + (58 - N.energy) * 1.9 + (night ? 11 : 0) + (sick ? 20 + (60 - N.health) * 0.8 : 0) + P.perezoso * 0.16;
    const label = sick ? 'Recuperándose' : 'Durmiendo', thought = sick ? '🤒' : '💤';
    const cfg = { travel: 'Busca un lugar cómodo', label, thought, duration: 430, sickRest: sick, restFactor: 0.82 };
    if (rests.length) {
      const near = nearestFacility(state, cat, rests);
      addFac('sleep', score, near.f, cfg);
    } else add('sleep', score - 3, cfg);
  }
  // 7) Estrés: rascar o esconderse
  if (N.stress > 34) {
    const scratches = scratchFacilities(state);
    if (scratches.length) {
      const near = nearestFacility(state, cat, scratches);
      addFac('scratch', 15 + (N.stress - 34) * 1.3 + P.jugueton * 0.05 + (night ? -6 : 0), near.f, {
        travel: 'Va a su rascador', label: 'Rascando', thought: '🐾', duration: 24,
      });
    }
  }
  if (N.stress > 50 && (P.timid > 42 || P.miedoso > 42 || P.independiente > 62)) {
    const hides = hideFacilities(state);
    if (hides.length) {
      const near = nearestFacility(state, cat, hides);
      addFac('hide', 12 + (N.stress - 50) * 1.25 + Math.max(P.timid, P.miedoso) * 0.14, near.f, {
        travel: 'Busca un escondite', label: 'Escondido', thought: '🙈', duration: 160,
      });
    }
  }
  // 8) Higiene
  if (N.hygiene < 56 && ageD > 0.8) {
    add('groom', 11 + (56 - N.hygiene) * 1.25 + (N.hygiene < 24 ? 14 : 0), { travel: 'Se prepara para acicalarse', label: 'Acicalándose', thought: '🧼', duration: 22 });
  }
  // 9) Afecto y vida social
  const socialNeed = N.affection < 56 || N.happiness < 58;
  if (socialNeed && state.cats.length > 1) {
    const cand = pickSocialCandidate(state, cat);
    if (cand) {
      const canPlay = N.energy > 52 && cand.needs.energy > 42 && N.stress < 65 && (P.jugueton + cand.personality.jugueton) >= 78;
      const canGroom = N.hygiene < 75 || cand.needs.hygiene < 70;
      let mode = 'cuddle';
      if (canPlay && Math.random() < 0.62) mode = 'play';
      else if (canGroom && (night || Math.random() < 0.55)) mode = 'groom';
      const label = mode === 'play' ? `Jugando con ${cand.name}` : mode === 'groom' ? `Acicalando a ${cand.name}` : `Acurrucándose con ${cand.name}`;
      const thought = mode === 'play' ? '🧶' : mode === 'groom' ? '🪮' : '❤️';
      const kin = cat.relations?.[cand.id]?.kin || cand.relations?.[cat.id]?.kin;
      const sc = 13 + (56 - N.affection) * 1.1 + (58 - N.happiness) * 0.35 + P.sociable * 0.24 + P.cariñoso * 0.17 + (kin ? 5 : 0) + (mode === 'play' ? P.jugueton * 0.1 : 0);
      const dur = mode === 'cuddle' ? 42 : 31;
      addCat('social', sc, cand, { travel: `Busca a ${cand.name}`, label, thought, mode, duration: dur });
    }
  }
  if (N.affection < 48) {
    add('beg', 14 + (48 - N.affection) * 1.05 + P.cariñoso * 0.12, { travel: 'Busca compañía', label: 'Buscando mimos', thought: '🤲', begKind: 'affection', duration: 30 });
  }
  // 10) Conflictos territoriales
  const aggressive = P.agresivo > 55 || P.territorial > 62;
  if (aggressive && N.stress > 40 && state.cats.length > 1) {
    let target = null, best = -1e9;
    for (const o of state.cats) {
      if (o.id === cat.id) continue;
      const rel = cat.relations?.[o.id]?.score || 0;
      const kin = cat.relations?.[o.id]?.kin;
      if (kin && (kin === 'madre' || kin === 'hijo' || kin === 'hija') && rel > 0) continue;
      const s = -rel * 0.5 - Math.hypot(o.x - cat.x, o.y - cat.y) * 0.03 + (kin ? -35 : 0) + (o.needs.health < 30 ? -25 : 0) + rand(0, 15);
      if (s > best) { best = s; target = o; }
    }
    if (target) {
      const sc = 9 + (N.stress - 40) * 1.15 + (P.agresivo - 55) * 0.3 + (P.territorial - 62) * 0.2;
      addCat('conflict', sc, target, { travel: 'Camina con el lomo erizado', label: 'Discutiendo', thought: '😾', duration: 15 });
    }
  }
  // 11) Juego
  if (N.energy > 55 && N.stress < 60) {
    const plays = playFacilities(state);
    if (plays.length) {
      const sc = 10 + P.jugueton * 0.3 + P.curioso * 0.1 + (N.energy - 55) * 0.22 - P.perezoso * 0.13 - (night ? 8 : 0) + (N.happiness < 68 ? 8 : 0);
      const near = nearestFacility(state, cat, plays);
      const labels = { juguete: 'Jugando con el juguete', 'arbol-gatos': 'Trepa por el árbol', tunel: 'Corre por el túnel', plataforma: 'Saltando en la plataforma' };
      addFac('play', sc, near.f, { travel: 'Va a jugar', label: labels[near.f.type] || 'Jugando', thought: '🧶', duration: 34 });
    }
  }
  // 12) Explorar (siempre disponible)
  {
    const sc = 8 + P.curioso * 0.21 + (N.energy > 55 ? 5 : 0) - (N.stress > 58 ? 7 : 0) + P.travieso * 0.05;
    let tx = rand(36, 444), ty = rand(160, 238), tries = 0;
    while (Math.hypot(tx - cat.x, ty - cat.y) < 65 && tries++ < 4) { tx = rand(36, 444); ty = rand(160, 238); }
    add('explore', sc, { dest: { x: tx, y: ty }, travel: 'Paseando', label: 'Explorando el refugio', thought: '🧭', duration: 18 });
  }

  // Pequeña variación para que dos gatos iguales no actúen siempre igual
  for (const o of opts) o.score += rand(0, 2.4);
  opts.sort((a, b) => b.score - a.score);
  return opts[0];
}

function chooseActivity(state, cat, now) {
  const opt = pickActivity(state, cat, now, (state.totalMinutes % MIN_PER_DAY) / 60);
  if (!opt) { cat.timer = now + 10; return; }
  startOption(state, cat, opt, now);
}
