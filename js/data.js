// Datos del juego: razas, instalaciones, objetos, enfermedades y nombres.
export const TRAITS = [
  { id: 'cariñoso', name: 'Cariñoso', icon: '💗' },
  { id: 'independiente', name: 'Independiente', icon: '🌙' },
  { id: 'timido', name: 'Tímido', icon: '🙈' },
  { id: 'sociable', name: 'Sociable', icon: '🤝' },
  { id: 'territorial', name: 'Territorial', icon: '🏰' },
  { id: 'jugueton', name: 'Juguetón', icon: '🧶' },
  { id: 'perezoso', name: 'Perezoso', icon: '🛋️' },
  { id: 'curioso', name: 'Curioso', icon: '🔍' },
  { id: 'agresivo', name: 'Agresivo', icon: '😾' },
  { id: 'miedoso', name: 'Miedoso', icon: '🫣' },
  { id: 'travieso', name: 'Travieso', icon: '😼' },
];

// Etapas de crecimiento (días de juego). La edad adulta reproductiva empieza a los 16 días.
export const STAGES = [
  { id: 'recien', name: 'Recién nacido', min: 0, max: 1, icon: '🌱', scale: 0.46, speed: 0.35, needFactor: 1.45, canBreed: false },
  { id: 'bebe', name: 'Bebé', min: 1, max: 3, icon: '🍼', scale: 0.58, speed: 0.55, needFactor: 1.35, canBreed: false },
  { id: 'pequeno', name: 'Gatito pequeño', min: 3, max: 8, icon: '🐾', scale: 0.72, speed: 0.8, needFactor: 1.25, canBreed: false },
  { id: 'adolescente', name: 'Gatito adolescente', min: 8, max: 16, icon: '✨', scale: 0.88, speed: 0.95, needFactor: 1.12, canBreed: false },
  { id: 'joven', name: 'Adulto joven', min: 16, max: 35, icon: '🌿', scale: 1.0, speed: 1.0, needFactor: 1.0, canBreed: true },
  { id: 'adulto', name: 'Adulto', min: 35, max: 85, icon: '🌳', scale: 1.04, speed: 1.0, needFactor: 1.0, canBreed: true },
  { id: 'anciano', name: 'Anciano', min: 85, max: 99999, icon: '🌙', scale: 1.0, speed: 0.72, needFactor: 0.9, canBreed: true },
];

// Genotipo base. Cada letra es un alelo; los alelos dominantes se indican en mayúscula.
export function G(o = {}) {
  return {
    color: ['B', 'b'], orange: ['o', 'o'], dilute: ['D', 'd'], white: ['w', 'w'], agouti: ['A', 'a'],
    mark: ['m', 'm'], point: ['C', 'C'], spotting: ['s', 's'], longhair: ['L', 'l'], hairless: ['h', 'h'],
    flat: ['f', 'f'], fold: ['n', 'n'], tuft: ['t', 't'], bobtail: ['N', 'N'], fluffytail: ['f', 'f'],
    size: [0, 0, 0], eye: ['amb', 'ver'], ...o,
  };
}

// 17 razas. "temperamento" son predisposiciones heredables (0..1) que la IA usa para el carácter.
export const BREEDS = {
  persa: {
    id: 'persa', name: 'Persa', rarity: 'Raro', icon: '🌸', color: '#f0a8bf',
    desc: 'Pelaje largo y sedoso, cara chata y carácter tranquilo. Disfruta de las siestas largas y los mimos.',
    traits: { independiente: 0.55, perezoso: 0.78, timido: 0.5, cariñoso: 0.6, sociable: 0.3, jugueton: 0.25, curioso: 0.25 },
    geno: G({ color: ['B', 'B'], white: ['W', 'W'], agouti: ['A', 'a'], longhair: ['l', 'l'], fluffytail: ['F', 'f'], flat: ['F', 'f'], size: [-1, -1, 0], eye: ['cop', 'cop'] }),
  },
  siames: {
    id: 'siames', name: 'Siamés', rarity: 'Poco común', icon: '💎', color: '#9ad7e8',
    desc: 'Elegante, parlachín y muy apegado a su familia. Sus ojos azules y su máscara oscura son inconfundibles.',
    traits: { sociable: 0.9, cariñoso: 0.8, curioso: 0.75, jugueton: 0.7, independiente: 0.25, timido: 0.15, agresivo: 0.25 },
    geno: G({ color: ['B', 'B'], agouti: ['a', 'a'], point: ['cs', 'cs'], size: [-1, 0, 0], eye: ['azu', 'azu'], tuft: ['t', 't'] }),
  },
  'maine-coon': {
    id: 'maine-coon', name: 'Maine Coon', rarity: 'Raro', icon: '🦁', color: '#e8a35c',
    desc: 'El gigante gentil del refugio. Pelaje abundante, orejas con penacho y una cola espectacular.',
    traits: { sociable: 0.65, cariñoso: 0.6, jugueton: 0.55, curioso: 0.6, independiente: 0.45, perezoso: 0.4, timido: 0.25, agresivo: 0.2 },
    geno: G({ color: ['B', 'B'], orange: ['O', 'O'], agouti: ['A', 'A'], longhair: ['l', 'l'], tuft: ['T', 't'], fluffytail: ['F', 'f'], size: [1, 1, 0], eye: ['ver', 'ver'] }),
  },
  ragdoll: {
    id: 'ragdoll', name: 'Ragdoll', rarity: 'Raro', icon: '🎀', color: '#c8b6f0',
    desc: 'Se relaja como un muñeco de trapo. Grande, de ojos azules y con guantes blancos. Muy familiar.',
    traits: { cariñoso: 0.9, sociable: 0.7, timido: 0.25, perezoso: 0.6, jugueton: 0.35, curioso: 0.3, agresivo: 0.08 },
    geno: G({ color: ['B', 'B'], dilute: ['D', 'd'], agouti: ['A', 'a'], point: ['cs', 'cs'], spotting: ['S', 's'], longhair: ['l', 'l'], size: [1, 1, 0], eye: ['azu', 'azu'] }),
  },
  bengali: {
    id: 'bengali', name: 'Bengalí', rarity: 'Raro', icon: '🐆', color: '#f2b04a',
    desc: 'Un pequeño tigre doméstico. Manchas moteadas, mucha energía y una curiosidad infinita.',
    traits: { jugueton: 0.95, curioso: 0.9, sociable: 0.6, independiente: 0.55, agresivo: 0.35, timido: 0.15, perezoso: 0.15, travieso: 0.8 },
    geno: G({ color: ['B', 'B'], orange: ['O', 'O'], agouti: ['A', 'A'], mark: ['M', 'M'], size: [0, 0, 0], eye: ['ver', 'ver'] }),
  },
  'british-shorthair': {
    id: 'british-shorthair', name: 'British Shorthair', rarity: 'Poco común', icon: '🫧', color: '#8fa7c4',
    desc: 'Regordete, de pelaje denso azul grisáceo y ojos color cobre. Calmado y algo reservado.',
    traits: { independiente: 0.65, perezoso: 0.55, cariñoso: 0.45, sociable: 0.35, timido: 0.35, agresivo: 0.15, curioso: 0.35 },
    geno: G({ color: ['B', 'B'], dilute: ['d', 'd'], agouti: ['a', 'a'], size: [0, 0, 0], eye: ['cop', 'cop'] }),
  },
  sphynx: {
    id: 'sphynx', name: 'Sphynx', rarity: 'Raro', icon: '🧘', color: '#f3b6a8',
    desc: 'Sin pelo, con piel cálida y arrugas suaves. Extravertido, muy apegado y amante del calorcito.',
    traits: { cariñoso: 0.9, sociable: 0.85, curioso: 0.75, jugueton: 0.6, independiente: 0.2, timido: 0.1, miedoso: 0.15 },
    geno: G({ color: ['B', 'B'], dilute: ['d', 'd'], agouti: ['a', 'a'], hairless: ['H', 'h'], size: [-1, 0, 0], eye: ['ver', 'ver'] }),
  },
  'angora-turco': {
    id: 'angora-turco', name: 'Angora turco', rarity: 'Raro', icon: '🕊️', color: '#f4f0e4',
    desc: 'Nube de pelo blanco, cola plumosa y ojos de distinto color. Ágil, elegante e independiente.',
    traits: { independiente: 0.65, curioso: 0.65, jugueton: 0.6, cariñoso: 0.55, sociable: 0.45, timido: 0.3, perezoso: 0.2 },
    geno: G({ color: ['B', 'B'], white: ['W', 'W'], agouti: ['A', 'A'], longhair: ['l', 'l'], fluffytail: ['F', 'f'], size: [0, 0, 0], eye: ['azu', 'amb'] }),
  },
  'azul-ruso': {
    id: 'azul-ruso', name: 'Azul ruso', rarity: 'Poco común', icon: '🌌', color: '#7f93b3',
    desc: 'Pelaje plateado corto y ojos esmeralda. Reservado con extraños, leal con su gente.',
    traits: { timido: 0.65, independiente: 0.55, cariñoso: 0.55, sociable: 0.3, curioso: 0.4, jugueton: 0.4, miedoso: 0.4 },
    geno: G({ color: ['B', 'B'], dilute: ['d', 'd'], agouti: ['a', 'a'], size: [0, 0, 0], eye: ['ver', 'ver'] }),
  },
  'scottish-fold': {
    id: 'scottish-fold', name: 'Scottish Fold', rarity: 'Raro', icon: '🎧', color: '#d9c2a3',
    desc: 'Sus orejas dobladas le dan una expresión dulce e inconfundible. Tranquilo y muy hogareño.',
    traits: { cariñoso: 0.75, perezoso: 0.65, timido: 0.35, sociable: 0.5, curioso: 0.3, jugueton: 0.35, agresivo: 0.08 },
    geno: G({ color: ['B', 'B'], dilute: ['d', 'd'], agouti: ['a', 'a'], fold: ['F', 'n'], size: [-1, 0, 0], eye: ['amb', 'amb'] }),
  },
  abisinio: {
    id: 'abisinio', name: 'Abisinio', rarity: 'Raro', icon: '☀️', color: '#d99a5b',
    desc: 'Pelaje moteado color canela y cuerpo atlético. Incansable explorador y compañero de aventuras.',
    traits: { curioso: 0.95, jugueton: 0.85, sociable: 0.7, independiente: 0.5, travieso: 0.65, timido: 0.15, perezoso: 0.15 },
    geno: G({ color: ['c', 'c'], dilute: ['D', 'D'], agouti: ['A', 'A'], mark: ['M', 'M'], size: [0, 0, 0], eye: ['amb', 'amb'] }),
  },
  'bosque-noruego': {
    id: 'bosque-noruego', name: 'Bosque de Noruega', rarity: 'Poco común', icon: '🌲', color: '#b58a68',
    desc: 'Robusto, de pelaje largo chocolate atigrado y orejas con penacho. Le encanta trepar y observar.',
    traits: { independiente: 0.6, curioso: 0.65, jugueton: 0.5, cariñoso: 0.45, timido: 0.35, sociable: 0.4, agresivo: 0.15 },
    geno: G({ color: ['b', 'b'], dilute: ['D', 'D'], agouti: ['A', 'A'], longhair: ['l', 'l'], tuft: ['T', 't'], fluffytail: ['F', 'f'], size: [1, 1, 0], eye: ['amb', 'amb'] }),
  },
  siberiano: {
    id: 'siberiano', name: 'Siberiano', rarity: 'Poco común', icon: '❄️', color: '#a7b9d4',
    desc: 'Gato de bosque ruso, pelaje azul plateado y salud robusta. Cariñoso con su familia y valiente.',
    traits: { cariñoso: 0.6, independiente: 0.5, jugueton: 0.6, curioso: 0.55, sociable: 0.5, timido: 0.3, agresivo: 0.2, miedoso: 0.15 },
    geno: G({ color: ['B', 'B'], dilute: ['d', 'd'], agouti: ['A', 'A'], longhair: ['l', 'l'], tuft: ['T', 't'], fluffytail: ['F', 'f'], size: [1, 1, 0], eye: ['ver', 'ver'] }),
  },
  birmano: {
    id: 'birmano', name: 'Birmano', rarity: 'Raro', icon: '🧤', color: '#e8d7c2',
    desc: 'Colorpoint de pelo sedoso y guantes blancos en las patas. Sereno, dulce y muy sociable.',
    traits: { cariñoso: 0.8, sociable: 0.65, perezoso: 0.4, timido: 0.25, jugueton: 0.45, curioso: 0.4, agresivo: 0.08 },
    geno: G({ color: ['B', 'B'], agouti: ['A', 'a'], point: ['cs', 'cs'], spotting: ['S', 's'], longhair: ['l', 'l'], size: [0, 0, 0], eye: ['azu', 'azu'] }),
  },
  'american-shorthair': {
    id: 'american-shorthair', name: 'American Shorthair', rarity: 'Poco común', icon: '⭐', color: '#9db3c7',
    desc: 'Atigrado azul plateado de pelo corto y constitución fuerte. Equilibrado, sano y buen compañero.',
    traits: { sociable: 0.55, cariñoso: 0.55, jugueton: 0.6, curioso: 0.55, independiente: 0.4, perezoso: 0.35, agresivo: 0.15 },
    geno: G({ color: ['B', 'B'], dilute: ['d', 'd'], agouti: ['A', 'A'], size: [0, 0, 0], eye: ['ver', 'ver'] }),
  },
  'domestico-corto': {
    id: 'domestico-corto', name: 'Doméstico de pelo corto', rarity: 'Común', icon: '🏠', color: '#d7a66f',
    desc: 'El gato de siempre: sano, versátil y lleno de matices. Su genética es una caja de sorpresas.',
    traits: { cariñoso: 0.55, independiente: 0.5, sociable: 0.5, jugueton: 0.55, curioso: 0.6, timido: 0.3, perezoso: 0.35, travieso: 0.45 },
    geno: G({ color: ['B', 'b'], dilute: ['D', 'd'], agouti: ['A', 'a'], longhair: ['L', 'l'], eye: ['amb', 'ver'] }),
  },
  'domestico-largo': {
    id: 'domestico-largo', name: 'Doméstico de pelo largo', rarity: 'Común', icon: '☁️', color: '#c9b28f',
    desc: 'Melena esponjosa y corazón enorme. Un compañero cálido con genes sorprendentes.',
    traits: { cariñoso: 0.65, independiente: 0.4, sociable: 0.5, perezoso: 0.45, jugueton: 0.45, curioso: 0.5, timido: 0.3 },
    geno: G({ color: ['B', 'b'], dilute: ['D', 'd'], agouti: ['A', 'a'], longhair: ['l', 'l'], eye: ['amb', 'ver'] }),
  },
};

export const BREED_LIST = Object.values(BREEDS);
export const MESTIZO = {
  id: 'mestizo', name: 'Mestizo', rarity: 'Único', icon: '🌈', color: '#b9a5e8',
  desc: 'Mezcla única de razas. Cada mestizo combina rasgos de sus padres y puede sorprender con rasgos recesivos.',
  traits: {}, isMix: true,
};
export function getBreed(id) { return id === 'mestizo' ? MESTIZO : (BREEDS[id] || MESTIZO); }

// Facilidades que el jugador puede comprar, colocar, mover, mejorar y retirar.
export const FACILITIES = {
  cama: { id: 'cama', name: 'Cama acolchada', icon: '🛏️', cost: 42, cat: 'Descanso', desc: 'Los gatos duermen aquí y recuperan energía más rápido.', rest: 1.3, tags: ['descanso'], place: 'suelo', color: '#e88aa0' },
  sofa: { id: 'sofa', name: 'Sofá mullido', icon: '🛋️', cost: 88, cat: 'Descanso', desc: 'Muy cómodo para siestas largas y acurrucarse en compañía.', rest: 1.25, social: 0.2, tags: ['descanso', 'social'], color: '#d9855c' },
  rascador: { id: 'rascador', name: 'Rascador', icon: '🪵', cost: 52, cat: 'Bienestar', desc: 'Alivia el estrés y afila las uñas. Los gatos lo usan solos.', scratch: 1, tags: ['rascar'], color: '#d8b079' },
  'arbol-gatos': { id: 'arbol-gatos', name: 'Árbol para gatos', icon: '🌳', cost: 128, cat: 'Bienestar', desc: 'Torre de varios niveles: sirve para trepar, jugar, rascar y dormir.', rest: 1.2, play: 1.15, scratch: 1, tags: ['descanso', 'jugar', 'rascar', 'trepar'], color: '#b8553f' },
  estanteria: { id: 'estanteria', name: 'Estantería trepadora', icon: '🪜', cost: 76, cat: 'Bienestar', desc: 'Un escondite elevado para observar y descansar a gustito.', rest: 1.05, hide: 1.1, tags: ['descanso', 'escondite', 'trepar'], color: '#9a7a5c' },
  juguete: { id: 'juguete', name: 'Caja de juguetes', icon: '🧶', cost: 26, cat: 'Diversión', desc: 'Ratones, plumas y pelotas para desatar el instinto cazador.', play: 1.2, tags: ['jugar'], color: '#62b6cb' },
  comedero: { id: 'comedero', name: 'Comedero', icon: '🍽️', cost: 30, cat: 'Alimentación', desc: 'Los gatos acuden cuando tienen hambre. Rellénalo con raciones.', capacity: 4, tags: ['comida'], color: '#e2a84b' },
  bebedero: { id: 'bebedero', name: 'Bebedero', icon: '💧', cost: 24, cat: 'Alimentación', desc: 'Fuente de agua fresca. Los gatos beben cuando tienen sed.', capacity: 4, tags: ['agua'], color: '#61b8e8' },
  arenero: { id: 'arenero', name: 'Arenero', icon: '🚽', cost: 34, cat: 'Higiene', desc: 'Cada uso lo ensucia. Límpialo para que siga siendo agradable.', capacity: 4, tags: ['baño'], color: '#c8b28c' },
  transportadora: { id: 'transportadora', name: 'Transportadora', icon: '🧺', cost: 56, cat: 'Refugio', desc: 'Un rincón seguro donde los gatos tímidos se esconden del estrés.', rest: 1.0, hide: 1.25, tags: ['descanso', 'escondite'], color: '#8d7eb5' },
  casita: { id: 'casita', name: 'Casita de madera', icon: '🏠', cost: 72, cat: 'Refugio', desc: 'Aumenta la capacidad del refugio en 1 y sirve para esconderse y dormir.', rest: 1.15, hide: 1.15, capacityPlus: 1, tags: ['descanso', 'escondite'], color: '#c98d58' },
  plataforma: { id: 'plataforma', name: 'Plataforma elevada', icon: '🪑', cost: 62, cat: 'Bienestar', desc: 'Perfecta para saltar, trepar y echarse a mirar el mundo.', rest: 1.0, play: 1.0, tags: ['descanso', 'jugar', 'trepar'], color: '#7cb58f' },
  tunel: { id: 'tunel', name: 'Túnel plegable', icon: '🕳️', cost: 48, cat: 'Diversión', desc: 'Para correr, esconderse y emboscar a sus compañeros.', play: 1.1, hide: 1.0, tags: ['jugar', 'escondite'], color: '#e6846e' },
  manta: { id: 'manta', name: 'Manta suave', icon: '🧣', cost: 18, cat: 'Descanso', desc: 'Un sitio calentito para echarse una siesta.', rest: 1.1, tags: ['descanso'], color: '#d9a5c7' },
  refugio: { id: 'refugio', name: 'Refugio amplio', icon: '⛺', cost: 108, cat: 'Refugio', desc: 'Zona de descanso y escondite. Aumenta la capacidad del refugio en 2.', rest: 1.15, hide: 1.2, capacityPlus: 2, tags: ['descanso', 'escondite'], color: '#7d9b76' },
  'estacion-veterinaria': { id: 'estacion-veterinaria', name: 'Estación veterinaria', icon: '🩺', cost: 175, cat: 'Salud', desc: 'Diagnóstico gratuito y recuperación un 50% más rápida para los gatos en tratamiento.', tags: ['veterinaria'], color: '#6fc4bb' },
};
export const FACILITY_LIST = Object.values(FACILITIES);

export const SHOP_ITEMS = [
  { id: 'food', name: 'Comida (5 raciones)', icon: '🍖', price: 10, desc: 'Raciones para rellenar comederos. Cada ración alimenta a un gato.', color: '#e2a84b', key: 'food', qty: 5 },
  { id: 'water', name: 'Agua fresca (5 raciones)', icon: '💧', price: 5, desc: 'Para llenar bebederos. El agua no puede faltar.', color: '#61b8e8', key: 'water', qty: 5 },
  { id: 'medicine', name: 'Medicina (1 dosis)', icon: '💊', price: 18, desc: 'Necesaria para tratar enfermedades y lesiones.', color: '#e87474', key: 'medicine', qty: 1 },
  { id: 'snack', name: 'Snacks gatunos (3)', icon: '🍪', price: 12, desc: 'Caprichos para ganarte el cariño de un gato.', color: '#d9a56b', key: 'snack', qty: 3 },
  { id: 'litter', name: 'Arena absorbente (3 cargas)', icon: '🪣', price: 9, desc: 'Al limpiar un arenero, una carga extra le da +1 uso antes de llenarse.', color: '#c8b28c', key: 'litter', qty: 3 },
  { id: 'materials', name: 'Materiales de bricolaje (1)', icon: '🔧', price: 14, desc: 'Mejora una instalación con un 25% de descuento.', color: '#9aa7ba', key: 'materials', qty: 1 },
];

// Enfermedades y lesiones. severity: 1 leve, 2 moderada, 3 grave.
export const CONDITIONS = {
  resfriado: { id: 'resfriado', name: 'Resfriado gatuno', icon: '🤧', severity: 1, desc: 'Estornudos y algo de decaimiento. Se agrava si no se trata.', treatDays: 1.2 },
  conjuntivitis: { id: 'conjuntivitis', name: 'Conjuntivitis', icon: '👁️', severity: 1, desc: 'Ojos llorosos e irritados. Molesta bastante al gato.', treatDays: 1.2 },
  parasitos: { id: 'parasitos', name: 'Parásitos', icon: '🪱', severity: 2, desc: 'Pulgas o lombrices. Baja su energía y su higiene.', treatDays: 1.6 },
  otitis: { id: 'otitis', name: 'Otitis', icon: '👂', severity: 2, desc: 'Infección de oído. El gato se rasca y pierde equilibrio.', treatDays: 1.6 },
  ansiedad: { id: 'ansiedad', name: 'Ansiedad', icon: '😰', severity: 1, desc: 'Estrés acumulado. Necesita calma, juego y mimos.', treatDays: 1.2 },
  desnutricion: { id: 'desnutricion', name: 'Desnutrición', icon: '🥣', severity: 2, desc: 'Debilidad por falta de alimento. Requiere tratamiento y buena comida.', treatDays: 2 },
  panleucopenia: { id: 'panleucopenia', name: 'Panleucopenia', icon: '🚨', severity: 3, desc: 'Enfermedad viral grave y contagiosa. Tratamiento urgente.', treatDays: 2.4, contagious: true },
  rasguno: { id: 'rasguno', name: 'Herida por rasguño', icon: '🩹', severity: 1, desc: 'Una pelea o un accidente le ha dejado una herida. Cura con tratamiento.', treatDays: 1.1 },
  fractura: { id: 'fractura', name: 'Esguince', icon: '🦴', severity: 2, desc: 'Se ha hecho daño en una patita. Necesita reposo y tratamiento.', treatDays: 2 },
  intoxicacion: { id: 'intoxicacion', name: 'Intoxicación', icon: '🤢', severity: 3, desc: 'Algo le ha sentado muy mal. Necesita atención veterinaria urgente.', treatDays: 2.2 },
};

export const NAMES_M = ['Mochi', 'Tofu', 'Simba', 'Milo', 'Chispa', 'Ramón', 'Dante', 'Galán', 'Bigotes', 'Pancho', 'Félix', 'Coco', 'Trufa', 'Nube', 'Ozzy', 'Pipo', 'Rocco', 'Tigre', 'Yuki', 'Bento', 'Gus', 'Lolo', 'Mimo', 'Rayo', 'Trueno', 'Odin', 'Apolo', 'Bruno', 'Jaco', 'Kiko'];
export const NAMES_F = ['Luna', 'Nala', 'Canela', 'Miel', 'Perla', 'Cleo', 'Misha', 'Dalia', 'Hera', 'Sombra', 'Chía', 'Pimienta', 'Azafrán', 'Margarita', 'Olivia', 'Kira', 'Nina', 'Frida', 'Maya', 'Zoe', 'Suki', 'Yoko', 'Aurora', 'Estrella', 'Vega', 'Alba', 'Iris', 'Nube', 'Coral', 'Jazmín'];
export const VISITOR_NAMES = ['Marta', 'Diego', 'Lucía', 'Javier', 'Carmen', 'Leo', 'Sofía', 'Andrés', 'Paula', 'Hugo', 'Elena', 'Mateo', 'Rocío', 'Iván', 'Clara', 'Nacho', 'Vera', 'Tomás', 'Inés', 'Gael'];
export const VISITOR_EMOJI = ['🧑‍🎨', '👩‍🏫', '👨‍🍳', '👩‍⚕️', '🧑‍🌾', '👩‍💻', '🧑‍🚀', '👨‍🎤', '👵', '🧓', '👧', '👦'];

export const PREF_LABELS = {
  jugueton: 'Busca un compañero juguetón', cariñoso: 'Busca un gato muy cariñoso', sociable: 'Quiere un gato sociable',
  curioso: 'Le encantan los gatos curiosos', timido: 'Quiere un gato tranquilo y tímido', perezoso: 'Busca un compañero tranquilo y dormilón',
  independiente: 'Prefiere un gato independiente', agresivo: 'Se lleva bien con gatos de carácter fuerte', miedoso: 'Quiere un gato dulce y miedoso',
  travieso: 'Disfruta con los gatos traviesos', territorial: 'No le importan los gatos territoriales',
};

export const INTAKE_KINDS = {
  abandonado: { label: 'Abandonado', icon: '📦', text: 'Alguien lo dejó en una caja junto a la puerta.' },
  rescatado: { label: 'Rescatado', icon: '🚑', text: 'Un vecino lo encontró perdido y lo ha traído al refugio.' },
  huerfano: { label: 'Huérfano', icon: '🍼', text: 'Una camada huérfana necesita un lugar calentito y muchos cuidados.' },
  callejero: { label: 'Callejero', icon: '🌃', text: 'Un gato de la calle se ha acercado, curioso y hambriento.' },
  enfermo: { label: 'Enfermo', icon: '🩹', text: 'Llega con mal aspecto y necesita revisión veterinaria cuanto antes.' },
  elegante: { label: 'Perdido', icon: '🎩', text: 'Un gato de aspecto distinguido lleva un collar sin dueño conocido.' },
  celestial: { label: 'Celestial', icon: '🌟', text: 'Cayó del cielo envuelto en una luz suave y estrellas.' },
  igneo: { label: 'Ígneo', icon: '🔥', text: 'Emergió de las brasas sin un solo rasguño. Un gatito muy especial.' },
};

export const MISSION_TEMPLATES = {
  feed: { title: 'Barrigas llenas', desc: 'Reparte comida en los comederos', action: 'feed', target: 3, reward: 18, icon: '🍖' },
  water: { title: 'Agua fresca', desc: 'Llena los bebederos', action: 'water', target: 3, reward: 14, icon: '💧' },
  clean: { title: 'Arenero reluciente', desc: 'Limpia areneros', action: 'clean', target: 3, reward: 18, icon: '🧹' },
  pet: { title: 'Mimos y ronroneos', desc: 'Acaricia a tus gatos', action: 'pet', target: 4, reward: 14, icon: '💗' },
  brush: { title: 'Pelo brillante', desc: 'Cepilla a tus gatos', action: 'brush', target: 2, reward: 14, icon: '🪮' },
  build: { title: 'Un hogar mejor', desc: 'Coloca una instalación nueva', action: 'build', target: 1, reward: 28, icon: '🔨' },
  shop: { title: 'Despensa surtida', desc: 'Compra suministros en la tienda', action: 'shop', target: 2, reward: 14, icon: '🛒' },
  play: { title: 'Hora de jugar', desc: 'Juega con tus gatos', action: 'play', target: 3, reward: 16, icon: '🧶' },
  adopt: { title: 'Un nuevo hogar', desc: 'Consigue una adopción', action: 'adopt', target: 1, reward: 45, icon: '🏡' },
  rescue: { title: 'Segunda oportunidad', desc: 'Acepta a un gato rescatado', action: 'rescue', target: 1, reward: 22, icon: '🤲' },
  'litter-use': { title: 'Buenos hábitos', desc: 'Los gatos usan el arenero solos. ¡Déjalos vivir!', action: 'litter-use', target: 4, reward: 14, icon: '🚽' },
  mate: { title: 'Flechazos', desc: 'Consigue una camada', action: 'litter', target: 1, reward: 70, icon: '💞' },
  scratch: { title: 'Uñas a punto', desc: 'Deja que se rasquen (necesitas un rascador o árbol)', action: 'scratch', target: 3, reward: 16, icon: '🪵' },
  treat: { title: 'Cuidados veterinarios', desc: 'Trata a un gato enfermo', action: 'treat', target: 1, reward: 24, icon: '🩺' },
};

export const INITIAL_MISSIONS = [
  { key: 'feed', title: 'Primer festín', desc: 'Reparte comida en los comederos', action: 'feed', target: 2, reward: 22, icon: '🍖' },
  { key: 'pet', title: 'Mimos y ronroneos', desc: 'Acaricia a tus gatos', action: 'pet', target: 3, reward: 16, icon: '💗' },
  { key: 'clean', title: 'Arenero reluciente', desc: 'Limpia un arenero', action: 'clean', target: 2, reward: 20, icon: '🧹' },
  { key: 'water', title: 'Agua fresca', desc: 'Llena los bebederos', action: 'water', target: 2, reward: 14, icon: '💧' },
  { key: 'shop', title: 'Despensa surtida', desc: 'Compra suministros en la tienda', action: 'shop', target: 1, reward: 14, icon: '🛒' },
  { key: 'adopt', title: 'Un nuevo hogar', desc: 'Consigue una adopción', action: 'adopt', target: 1, reward: 50, icon: '🏡' },
];
