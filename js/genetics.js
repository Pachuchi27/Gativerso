// Genética felina: expresión del genotipo, herencia mendeliana con mutaciones y clasificación de razas.
import { BREEDS, G, getBreed } from './data.js';
import { pick } from './core.js';

export const COLOR_NAMES = { negro: 'Negro', azul: 'Azul', chocolate: 'Chocolate', lila: 'Lila', canela: 'Canela', crema: 'Crema', naranja: 'Naranja', blanco: 'Blanco', carey: 'Carey', calicó: 'Calicó' };
export const PATTERN_NAMES = { 'sólido': 'Sólido', atigrado: 'Atigrado', moteado: 'Moteado', bicolor: 'Bicolor', colorpoint: 'Colorpoint', carey: 'Carey', calicó: 'Calicó' };
export const EYE_NAMES = { amb: 'Ámbar', cop: 'Cobre', ver: 'Verde', azu: 'Azul', tur: 'Turquesa', vio: 'Violeta' };
const EYE_RANK = { cop: 6, amb: 5, ver: 4, tur: 3, azu: 2, vio: 1 };

export const ALLELES = {
  color: ['B', 'b', 'c'], orange: ['O', 'o'], dilute: ['D', 'd'], white: ['W', 'w'], agouti: ['A', 'a'],
  mark: ['M', 'm'], point: ['C', 'cs'], spotting: ['S', 's'], longhair: ['L', 'l'], hairless: ['H', 'h'],
  flat: ['F', 'f'], fold: ['F', 'n'], tuft: ['T', 't'], bobtail: ['N', 'b'], fluffytail: ['F', 'f'],
  eye: ['amb', 'cop', 'ver', 'azu', 'tur', 'vio'],
};

export function ensureGenotype(geno) {
  return { ...G(), ...(geno || {}) };
}

function dominantEye(a, b) {
  if (a === b) return a;
  return (EYE_RANK[a] || 0) >= (EYE_RANK[b] || 0) ? a : b;
}

// Expresión del genotipo → fenotipo (rasgos observables).
export function getPhenotype(genoIn, sex) {
  const g = ensureGenotype(genoIn);
  const inc = (loc, a) => (g[loc] || []).includes(a);
  const hairless = inc('hairless', 'H');
  const folded = inc('fold', 'F');
  const tufted = inc('tuft', 'T');
  const flatFace = inc('flat', 'F');
  const longhair = inc('longhair', 'l') && g.longhair[0] === 'l' && g.longhair[1] === 'l';
  const bob = inc('bobtail', 'b');
  const fluff = inc('fluffytail', 'F');
  const dilute = g.dilute[0] === 'd' && g.dilute[1] === 'd';
  const whiteDom = inc('white', 'W');
  const point = g.point[0] === 'cs' && g.point[1] === 'cs';
  const agouti = inc('agouti', 'A');
  const marked = inc('mark', 'M');
  const spots = g.spotting.filter(a => a === 'S').length;

  let base = g.color.includes('B') ? 'negro' : g.color.includes('b') ? 'chocolate' : 'canela';
  if (dilute) base = { negro: 'azul', chocolate: 'lila', canela: 'crema' }[base];

  const isMale = sex === 'm';
  const oCount = g.orange.filter(a => a === 'O').length;
  const orange = isMale ? oCount > 0 : oCount === 2;
  const tortie = !isMale && oCount === 1;
  const orangeColor = dilute ? 'crema' : 'naranja';

  // Ojos
  const e1 = g.eye?.[0] || 'amb', e2 = g.eye?.[1] || 'ver';
  let eyeKey;
  if (point) eyeKey = 'azu';
  else if (whiteDom) {
    if (e1 === 'azu' && e2 !== 'azu' || e2 === 'azu' && e1 !== 'azu') eyeKey = 'hetero';
    else eyeKey = dominantEye(e1, e2);
  } else eyeKey = dominantEye(e1, e2);

  let colorKey, baseKey = base, pattern, tabby = false, whiteAmount = 0;
  if (hairless) {
    colorKey = base; pattern = 'sólido';
  } else if (whiteDom) {
    colorKey = 'blanco'; baseKey = 'blanco'; pattern = 'sólido'; whiteAmount = 1;
  } else if (point) {
    colorKey = orange ? orangeColor : base;
    pattern = 'colorpoint';
    whiteAmount = spots === 2 ? 0.5 : spots === 1 ? 0.28 : 0;
  } else if (tortie) {
    pattern = spots > 0 ? 'calicó' : 'carey';
    colorKey = pattern;
    tabby = marked || agouti;
    whiteAmount = spots === 2 ? 0.55 : spots === 1 ? 0.32 : 0;
  } else if (orange) {
    colorKey = orangeColor; pattern = marked ? 'moteado' : 'atigrado'; tabby = true;
    if (spots > 0) { pattern = 'bicolor'; whiteAmount = spots === 2 ? 0.55 : 0.3; }
  } else {
    colorKey = base;
    pattern = !agouti ? 'sólido' : marked ? 'moteado' : 'atigrado';
    tabby = pattern !== 'sólido';
    if (spots > 0) { pattern = 'bicolor'; whiteAmount = spots === 2 ? 0.55 : 0.3; }
  }

  let eyeColor, eyeCodes;
  if (eyeKey === 'hetero') { eyeColor = 'Heterocromía'; eyeCodes = ['azu', 'amb']; }
  else { eyeColor = EYE_NAMES[eyeKey] || 'Ámbar'; eyeCodes = [eyeKey, eyeKey]; }

  const sizeSum = (g.size || [0, 0, 0]).reduce((a, b) => a + b, 0);
  const size = sizeSum <= -2 ? 'pequeño' : sizeSum <= 0 ? 'mediano' : sizeSum <= 2 ? 'grande' : 'gigante';
  const sizeMult = { pequeño: 0.88, mediano: 1.0, grande: 1.14, gigante: 1.24 }[size];

  const fur = hairless ? 'sin pelo' : longhair ? 'largo' : 'corto';
  const ears = folded ? 'plegadas' : tufted ? 'con penacho' : 'normales';
  const tailType = bob ? 'mocha' : 'normal';
  const tailLength = bob ? 'corta' : (fluff || (longhair && !bob)) ? 'muy larga y frondosa' : 'media';
  const tailFluffy = fluff || (longhair && !bob);

  return {
    colorKey, baseKey, colorName: COLOR_NAMES[colorKey] || colorKey, pattern, patternName: PATTERN_NAMES[pattern] || pattern,
    tabby, whiteAmount, fur, longhair, hairless, ears, folded, tufted, flatFace, tailType, tailLength, tailFluffy, bob,
    eyeColor, eyeKey, eyeCodes, size, sizeMult, sizeSum, orange, tortie, point, spots,
  };
}

export function phenotypeTags(p) {
  const tags = [p.colorName, p.patternName === p.colorName ? null : p.patternName, p.fur === 'sin pelo' ? 'Sin pelo' : p.fur === 'largo' ? 'Pelo largo' : null,
    p.ears === 'plegadas' ? 'Orejas plegadas' : p.ears === 'con penacho' ? 'Orejas con penacho' : null,
    p.flatFace ? 'Cara chata' : null, `Ojos ${p.eyeColor.toLowerCase()}`, `Talla ${p.size}`,
    p.tailType === 'mocha' ? 'Cola mocha' : p.tailFluffy ? 'Cola frondosa' : null].filter(Boolean);
  return [...new Set(tags)];
}

export function randomGenotypeForBreed(breedId, sex) {
  const base = (BREEDS[breedId] || BREEDS['domestico-corto']).geno;
  const g = JSON.parse(JSON.stringify(base));
  adjustSexLinked(g, sex);
  return g;
}

function adjustSexLinked(g, sex) {
  if (sex === 'm') {
    const hasO = (g.orange || []).includes('O');
    g.orange = hasO ? ['O', 'o'] : ['o', 'o'];
  } else {
    // Las hembras fundadoras de razas naranjas son OO; el resto oo.
    if ((g.orange || []).includes('O')) g.orange = ['O', 'O'];
  }
  return g;
}

function inheritLocus(mom, dad, locus, rng, mutationRate) {
  const pool = ALLELES[locus];
  const a = pick(mom[locus]); const b = pick(dad[locus]);
  const pair = [a, b];
  if (rng() < mutationRate) {
    const idx = Math.floor(rng() * 2);
    let alt = pool[Math.floor(rng() * pool.length)];
    if (alt === pair[idx]) alt = pool[(pool.indexOf(alt) + 1) % pool.length];
    pair[idx] = alt;
  }
  return pair;
}

// Crea el genotipo de una cría a partir del genotipo de madre y padre.
export function inheritGenotype(momG, dadG, sex, rng = Math.random) {
  const mom = ensureGenotype(momG), dad = ensureGenotype(dadG);
  const out = G();
  for (const locus of ['color', 'dilute', 'white', 'agouti', 'mark', 'point', 'spotting', 'longhair', 'hairless', 'flat', 'fold', 'tuft', 'bobtail', 'fluffytail', 'eye']) {
    out[locus] = inheritLocus(mom, dad, locus, rng, 0.035);
  }
  // Cromosoma X ligado al naranja
  const momO = pick(mom.orange);
  if (sex === 'm') out.orange = [momO, 'o'];
  else {
    let dadO = pick(dad.orange);
    if (rng() < 0.012) dadO = dadO === 'O' ? 'o' : 'O';
    out.orange = [momO, dadO];
  }
  // Tamaño poligénico (3 loci aditivos)
  out.size = [0, 0, 0].map((_, i) => {
    let v = pick([mom.size[i], dad.size[i]]);
    if (rng() < 0.08) v = Math.max(-1, Math.min(1, v + (rng() < 0.5 ? -1 : 1)));
    return v;
  });
  return fixImpossible(out, sex);
}

// Evita combinaciones imposibles (p. ej. hembra con un solo O en el par).
function fixImpossible(g, sex) {
  if (sex === 'm') { if (!g.orange.includes('O')) g.orange = ['o', 'o']; else g.orange = ['O', 'o']; }
  return g;
}

// Clasifica un gato según sus rasgos observables. `mixed` indica si sus padres eran de razas distintas.
export function classifyBreed(geno, pheno, mixed = false) {
  const fur = pheno.fur;
  if (pheno.hairless) return 'sphynx';
  if (pheno.folded) return 'scottish-fold';
  if (pheno.pattern === 'colorpoint') {
    if (fur === 'largo') return (pheno.size === 'grande' || pheno.size === 'gigante') ? 'ragdoll' : 'birmano';
    return 'siames';
  }
  if (pheno.flatFace && fur === 'largo') return 'persa';
  if (pheno.pattern === 'sólido') {
    if (pheno.colorKey === 'azul') {
      if (pheno.eyeColor === 'Verde' || pheno.eyeColor === 'Turquesa') return 'azul-ruso';
      if (pheno.eyeColor === 'Cobre' || pheno.eyeColor === 'Ámbar') return 'british-shorthair';
    }
    if (pheno.colorKey === 'blanco' && fur === 'largo' && !pheno.tufted) return 'angora-turco';
    return null;
  }
  if (pheno.pattern === 'moteado' && fur !== 'largo') {
    return ['canela', 'chocolate', 'lila'].includes(pheno.colorKey) ? 'abisinio' : 'bengali';
  }
  if (pheno.tufted && fur === 'largo' && (pheno.size === 'grande' || pheno.size === 'gigante') && pheno.colorKey !== 'blanco' && (pheno.pattern === 'atigrado' || (pheno.pattern === 'bicolor' && pheno.tabby))) {
    if (['naranja', 'crema'].includes(pheno.colorKey)) return 'maine-coon';
    if (['chocolate', 'lila', 'canela'].includes(pheno.colorKey)) return 'bosque-noruego';
    return 'siberiano';
  }
  if (pheno.colorKey === 'blanco' && fur === 'largo' && !pheno.tufted) return 'angora-turco';
  if (fur === 'corto' && pheno.tabby && pheno.colorKey === 'azul' && (pheno.pattern === 'atigrado' || pheno.pattern === 'bicolor')) return 'american-shorthair';
  return null;
}

export function resolveBreed(geno, pheno, mixed = false) {
  const sig = classifyBreed(geno, pheno, mixed);
  if (sig) return sig;
  if (mixed) return 'mestizo';
  return pheno.fur === 'largo' ? 'domestico-largo' : 'domestico-corto';
}

export function breedName(id) { return getBreed(id).name; }

export function genotypeSummary(genoIn) {
  const g = ensureGenotype(genoIn);
  const pairs = [
    ['Color base', g.color.join('/')], ['Naranja', g.orange.join('/')], ['Dilución', g.dilute.join('/')], ['Blanco dominante', g.white.join('/')],
    ['Atigrado', g.agouti.join('/')], ['Moteado', g.mark.join('/')], ['Puntos', g.point.join('/')], ['Manchas', g.spotting.join('/')],
    ['Pelo largo', g.longhair.join('/')], ['Sin pelo', g.hairless.join('/')], ['Cara chata', g.flat.join('/')], ['Orejas plegadas', g.fold.join('/')],
    ['Penacho', g.tuft.join('/')], ['Cola mocha', g.bobtail.join('/')], ['Cola frondosa', g.fluffytail.join('/')],
    ['Tamaño', g.size.map(v => (v > 0 ? `+${v}` : `${v}`)).join(' ')], ['Ojos', g.eye.join('/')],
  ];
  return pairs.map(([label, value]) => ({ label, value }));
}

// Convierte un genotipo en códigos legibles de "cromosomas" para la ficha.
export function genotypeCompact(genoIn) {
  const g = ensureGenotype(genoIn);
  return [g.color.join(''), g.orange.join(''), g.dilute.join(''), g.white.join(''), g.agouti.join(''), g.mark.join(''), g.point.join(''), g.spotting.join(''), g.longhair.join(''), g.hairless.join(''), g.fold.join(''), g.tuft.join(''), g.eye.join('·')].join('  ');
}
