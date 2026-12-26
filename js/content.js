// Escenarios, clima y eventos exclusivos de cada entorno.
export const WEATHERS = {
  sol: { id: 'sol', name: 'Despejado', icon: '☀️', desc: 'Un día luminoso y tranquilo.', fx: { happiness: 0.7, stress: -0.3 } },
  nubes: { id: 'nubes', name: 'Nublado', icon: '⛅', desc: 'Nubes suaves cubren el cielo.', fx: { happiness: -0.1 } },
  lluvia: { id: 'lluvia', name: 'Lluvia', icon: '🌧️', desc: 'La lluvia limpia el ambiente y relaja.', fx: { happiness: -0.5, hygiene: 1.2, stress: -0.2, thirstMul: 0.9 } },
  tormenta: { id: 'tormenta', name: 'Tormenta', icon: '⛈️', desc: 'Truenos y rayos ponen nerviosos a los gatos.', fx: { happiness: -0.9, stress: 1.6, energyMul: 1.1 } },
  nieve: { id: 'nieve', name: 'Nevada', icon: '🌨️', desc: 'Copos de nieve bailan sin parar.', fx: { happiness: 0.4, energyMul: 1.15, stress: -0.2 } },
  ventisca: { id: 'ventisca', name: 'Ventisca', icon: '🌬️', desc: 'El viento helado corta el aliento.', fx: { happiness: -0.8, stress: 1.2, energyMul: 1.3, hungerMul: 1.2 } },
  niebla: { id: 'niebla', name: 'Niebla', icon: '🌫️', desc: 'Una niebla espesa envuelve el lugar.', fx: { stress: 0.5, happiness: -0.2 } },
  brisa: { id: 'brisa', name: 'Brisa suave', icon: '🍃', desc: 'El aire fresco invita a explorar.', fx: { happiness: 0.5, stress: -0.4, energyMul: 0.95 } },
  calor: { id: 'calor', name: 'Ola de calor', icon: '🌡️', desc: 'Hace mucho calor; hay que beber más.', fx: { thirstMul: 1.45, energyMul: 1.15, stress: 0.3 } },
  aurora: { id: 'aurora', name: 'Aurora boreal', icon: '🌌', desc: 'Luces verdes y violetas danzan en el cielo.', fx: { happiness: 1.6, stress: -0.9 } },
  ceniza: { id: 'ceniza', name: 'Lluvia de ceniza', icon: '🌋', desc: 'Ceniza tibia flota en el aire.', fx: { hygiene: -1.8, stress: 0.5, thirstMul: 1.1 } },
  magia: { id: 'magia', name: 'Brisa mágica', icon: '✨', desc: 'Destellos luminosos acarician el refugio.', fx: { happiness: 1.5, stress: -0.8, hygiene: 0.6 } },
  arcoiris: { id: 'arcoiris', name: 'Arcoíris', icon: '🌈', desc: 'Tras la lluvia, un arcoíris abraza el paisaje.', fx: { happiness: 1.4, stress: -0.6 } },
};

const BASE = [
  ['comedero', 66, 160], ['comedero', 100, 164], ['bebedero', 136, 160],
  ['arenero', 44, 226], ['arenero', 86, 232], ['cama', 386, 174], ['cama', 422, 178],
  ['rascador', 302, 190], ['juguete', 240, 228], ['transportadora', 446, 224],
];
const START = {
  casa: [...BASE, ['sofa', 340, 156, 1], ['manta', 208, 216, 1]],
  callejon: [...BASE, ['casita', 420, 154, 1], ['manta', 206, 214, 1]],
  cementerio: [...BASE, ['casita', 420, 154, 1], ['manta', 204, 214, 1]],
  'polo-norte': [...BASE, ['casita', 428, 158, 1], ['manta', 204, 212, 1]],
  parque: [...BASE.filter(b => b[0] !== 'rascador'), ['arbol-gatos', 314, 196, 1], ['tunel', 268, 230, 1], ['manta', 204, 212, 1]],
  castillo: [...BASE, ['sofa', 342, 154, 1], ['manta', 206, 214, 1]],
  cielo: [...BASE.filter(b => b[0] !== 'rascador'), ['arbol-gatos', 314, 196, 1], ['plataforma', 352, 224, 1], ['manta', 204, 212, 1]],
  infierno: [...BASE.slice(0, 6), ['refugio', 430, 160, 1], ['rascador', 302, 190], ['juguete', 240, 228], ['transportadora', 446, 226], ['manta', 204, 214, 1]],
  hospital: [...BASE, ['estacion-veterinaria', 240, 162, 1], ['manta', 204, 214, 1]],
};

export const SCENARIOS = [
  {
    id: 'casa', name: 'Casa', subtitle: 'Hogar cálido', icon: '🏡', color: '#e9a25f', sky: '#ffcf8a',
    desc: 'Un refugio doméstico con habitaciones acogedoras, sofás, jardín interior y rincones para dormir junto a la chimenea.',
    special: 'Visitas familiares, tardes de película y donativos de vecinos.',
    tags: ['Interior', 'Acogedor', 'Fácil'], indoor: true, weatherAffect: 0.55,
    weather: [['sol', 5], ['nubes', 3], ['lluvia', 2], ['brisa', 1]], startWeather: 'sol',
    money: 150, inventory: { food: 14, water: 14, medicine: 2, snack: 3, litter: 2, materials: 1 },
    facilities: START.casa, ambient: ['motas', 'polvo'],
    events: ['visita-familiar', 'tarde-peliculas', 'raton-juguete'],
  },
  {
    id: 'callejon', name: 'Callejón', subtitle: 'Urbanita y canalla', icon: '🌆', color: '#d97a9e', sky: '#f39a6b',
    desc: 'Un rincón urbano entre edificios, con neones, contenedores, ropa tendida y refugios improvisados para gatos callejeros.',
    special: 'Lluvias callejeras, hallazgos junto a contenedores y gatos callejeros que buscan cobijo.',
    tags: ['Urbano', 'Rescates', 'Normal'], indoor: false, weatherAffect: 1,
    weather: [['nubes', 4], ['lluvia', 3], ['tormenta', 1], ['niebla', 2], ['sol', 2]], startWeather: 'nubes',
    money: 110, inventory: { food: 12, water: 10, medicine: 2, snack: 2, litter: 2, materials: 1 },
    facilities: START.callejon, ambient: ['papeles', 'vapor'],
    events: ['lluvia-callejera', 'contenedor-tesoro', 'mural-gatuno'],
  },
  {
    id: 'cementerio', name: 'Cementerio', subtitle: 'Misterio nocturno', icon: '🪦', color: '#9a8be0', sky: '#3f3a79',
    desc: 'Un viejo cementerio bajo la luna, con lápidas cubiertas de musgo, mausoleos, árboles retorcidos y farolillos fantasma.',
    special: 'Noches de ánimas, farolillos espectrales y gatos elegantes llegados de la niebla.',
    tags: ['Nocturno', 'Misterio', 'Normal'], indoor: false, weatherAffect: 1,
    weather: [['niebla', 5], ['nubes', 2], ['lluvia', 2], ['sol', 1]], startWeather: 'niebla',
    money: 120, inventory: { food: 12, water: 12, medicine: 3, snack: 2, litter: 2, materials: 1 },
    facilities: START.cementerio, ambient: ['fuegos', 'niebla', 'murcielagos'],
    events: ['noche-animas', 'farolillo-perdido', 'visita-misteriosa'],
  },
  {
    id: 'polo-norte', name: 'Polo Norte', subtitle: 'Hielo y auroras', icon: '🧊', color: '#7cc8ee', sky: '#4b6fb5',
    desc: 'Un refugio ártico entre nieve, hielo, cuevas e iglús. Auroras boreales, ventiscas y temperaturas extremas ponen a prueba tu cuidado.',
    special: 'Auroras boreales, ventiscas y una ventana de pesca en el hielo.',
    tags: ['Frío', 'Auroras', 'Reto'], indoor: false, weatherAffect: 1,
    weather: [['nieve', 6], ['ventisca', 3], ['aurora', 2], ['sol', 1]], startWeather: 'nieve',
    money: 130, inventory: { food: 14, water: 12, medicine: 2, snack: 3, litter: 2, materials: 2 },
    facilities: START['polo-norte'], ambient: ['nieve', 'aurora'],
    events: ['aurora-boreal', 'ventisca-helada', 'pesca-en-el-hielo'],
  },
  {
    id: 'parque', name: 'Parque', subtitle: 'Prado y mariposas', icon: '🌳', color: '#7fc97a', sky: '#8fd3ff',
    desc: 'Un parque frondoso con árboles, fuentes, bancos, flores y zonas de juego. El lugar perfecto para pasear, trepar y conocer visitantes.',
    special: 'Picnics vecinales, mariposas y tardes de juegos al aire libre.',
    tags: ['Exterior', 'Alegre', 'Fácil'], indoor: false, weatherAffect: 1,
    weather: [['sol', 6], ['brisa', 3], ['nubes', 2], ['lluvia', 1], ['arcoiris', 1]], startWeather: 'sol',
    money: 140, inventory: { food: 13, water: 13, medicine: 2, snack: 4, litter: 2, materials: 1 },
    facilities: START.parque, ambient: ['hojas', 'mariposas'],
    events: ['picnic-vecinal', 'mariposas', 'fuente-de-los-deseos'],
  },
  {
    id: 'castillo', name: 'Castillo', subtitle: 'Salones reales', icon: '🏰', color: '#d8b36a', sky: '#7a5fa8',
    desc: 'Un castillo de piedra con torres, pasillos alfombrados, salones con antorchas, armaduras y jardines señoriales.',
    special: 'Banquetes reales, ecos en las torres y visitas de la realeza.',
    tags: ['Interior', 'Elegante', 'Normal'], indoor: true, weatherAffect: 0.6,
    weather: [['sol', 3], ['nubes', 3], ['tormenta', 2], ['niebla', 2], ['brisa', 1]], startWeather: 'nubes',
    money: 170, inventory: { food: 14, water: 14, medicine: 2, snack: 3, litter: 2, materials: 2 },
    facilities: START.castillo, ambient: ['polvo', 'chispas'],
    events: ['banquete-real', 'eco-torres', 'torneo-caballeros'],
  },
  {
    id: 'cielo', name: 'Cielo', subtitle: 'Islas flotantes', icon: '☁️', color: '#f3b6dd', sky: '#f5b9c8',
    desc: 'Un archipiélago de islas flotantes entre nubes, cascadas que caen al vacío, jardines celestiales y construcciones luminosas.',
    special: 'Lluvias de estrellas, islas errantes y brisas mágicas.',
    tags: ['Mágico', 'Relajado', 'Fácil'], indoor: false, weatherAffect: 1,
    weather: [['magia', 4], ['arcoiris', 3], ['brisa', 3], ['sol', 2], ['aurora', 1]], startWeather: 'magia',
    money: 160, inventory: { food: 14, water: 14, medicine: 2, snack: 4, litter: 2, materials: 2 },
    facilities: START.cielo, ambient: ['destellos', 'plumas'],
    events: ['lluvia-estrellas', 'isla-errante', 'nube-curiosa'],
  },
  {
    id: 'infierno', name: 'Infierno', subtitle: 'Fuego y obsidiana', icon: '🌋', color: '#ef7c54', sky: '#5a1f2e',
    desc: 'Un refugio volcánico entre rocas negras, ríos de lava, grietas ardientes y fortalezas de obsidiana. Un calor que pone a prueba tu gestión.',
    special: 'Erupciones menores, lluvia de ceniza y criaturas nacidas de las brasas.',
    tags: ['Volcánico', 'Extremo', 'Reto'], indoor: false, weatherAffect: 1,
    weather: [['ceniza', 5], ['calor', 3], ['sol', 1], ['tormenta', 1]], startWeather: 'ceniza',
    money: 150, inventory: { food: 14, water: 16, medicine: 3, snack: 2, litter: 3, materials: 2 },
    facilities: START.infierno, ambient: ['ascuas', 'humo'],
    events: ['erupcion-menor', 'huevo-igneo', 'rio-de-lava'],
  },
  {
    id: 'hospital', name: 'Hospital', subtitle: 'Clínica veterinaria', icon: '🏥', color: '#6fc9c2', sky: '#bfe9e5',
    desc: 'Una clínica veterinaria con consultorios, enfermería, sala de recuperación, monitores y todo lo necesario para curar y cuidar.',
    special: 'Campañas de vacunación, emergencias veterinarias y donaciones anónimas.',
    tags: ['Interior', 'Cuidados', 'Normal'], indoor: true, weatherAffect: 0.5,
    weather: [['sol', 4], ['nubes', 3], ['lluvia', 2], ['brisa', 1]], startWeather: 'sol',
    money: 190, inventory: { food: 14, water: 14, medicine: 4, snack: 3, litter: 2, materials: 2 },
    facilities: START.hospital, ambient: ['destellos', 'polvo'],
    events: ['campana-vacunacion', 'emergencia-veterinaria', 'donacion-anonima'],
  },
];

export const SCENARIO_MAP = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));

// Eventos: cada elección tiene un efecto declarativo que engine.applyEventEffect interpreta.
export const EVENTS = {
  'visita-familiar': {
    id: 'visita-familiar', title: 'Llaman al timbre', icon: '🚪', tone: '#f2b36b',
    text: 'Una familia del barrio quiere conocer el refugio y pasar un rato con los gatos.',
    choices: [
      { label: 'Ofrecer una merienda', hint: 'Cuesta 8 🪙 · donativo y alegría', effect: { money: -8, rep: 3, needsAll: { happiness: 6, affection: 6 }, result: 'La merienda fue todo un éxito. Dejan un donativo de 32 monedas.' }, bonusMoney: 32 },
      { label: 'Organizar juegos con los gatos', hint: 'Diversión y raciones extra', effect: { needsAll: { happiness: 8, energy: -5 }, rep: 2, items: { food: 2 }, result: 'Los niños juegan con los gatos y traen comida para el refugio.' } },
    ],
  },
  'tarde-peliculas': {
    id: 'tarde-peliculas', title: 'Tarde de películas', icon: '📺', tone: '#e6a56c',
    text: 'La televisión del salón emite un maratón de documentales sobre gatos. El ambiente invita a quedarse.',
    choices: [
      { label: 'Sesión de siestas', hint: 'Energía y menos estrés', effect: { needsAll: { energy: 14, stress: -8, happiness: 4 }, result: 'Los gatos se reparten por sofás y mantas. Ronroneo general.' } },
      { label: 'Palomitas gatunas', hint: 'Snacks y afecto', effect: { items: { snack: 2 }, needsAll: { affection: 10, happiness: 5 }, result: 'Preparas palomitas de pollo. ¡Todos quieren su ración!' } },
    ],
  },
  'raton-juguete': {
    id: 'raton-juguete', title: 'Un ratón bajo el sofá', icon: '🐭', tone: '#d9b07a',
    text: 'Algo se mueve bajo el sofá. Los gatos más curiosos ya están en posición de acecho.',
    choices: [
      { label: 'Investigar juntos', hint: 'Diversión y estrés', effect: { needsAll: { happiness: 7, stress: -5, energy: -4 }, result: 'Era un ratón de juguete olvidado. La caza ha sido épica.' } },
      { label: 'Dejar que ellos lo descubran', hint: 'Instinto y afecto', effect: { needsAll: { affection: 6, happiness: 4 }, rep: 1, result: 'Los gatos resuelven el misterio por su cuenta. ¡Qué espabilados!' } },
    ],
  },
  'lluvia-callejera': {
    id: 'lluvia-callejera', title: 'La lluvia arrecia', icon: '🌧️', tone: '#7f9fe0',
    text: 'Las gotas repiquetean en los edificios del callejón. Algo maúlla bajo un cartón.',
    choices: [
      { label: 'Salir a buscar refugio', hint: 'Llega un gato callejero', effect: { spawnIntake: 'callejero', rep: 2, needsAll: { stress: 4, hygiene: 8 }, result: 'Entre la lluvia encuentras una bolita de pelo temblorosa y la traes al refugio.' } },
      { label: 'Abrir las puertas del refugio', hint: 'Bienestar y calma', effect: { needsAll: { happiness: 6, stress: -6, energy: 8 }, rep: 1, result: 'Los gatos escuchan la lluvia desde dentro, calentitos y seguros.' } },
    ],
  },
  'contenedor-tesoro': {
    id: 'contenedor-tesoro', title: 'Junto a los contenedores', icon: '📦', tone: '#d0a15a',
    text: 'Una caja de cartón se mueve ligeramente. Algo (o alguien) hay dentro.',
    choices: [
      { label: 'Acercarse con cuidado', hint: 'Nuevo rescate', effect: { spawnIntake: 'abandonado', rep: 2, result: 'Dentro hay un gato asustado pero sano. Lo acoges en el refugio.' } },
      { label: 'Dejar comida y observar', hint: 'Raciones y reputación', effect: { items: { food: 3 }, rep: 1, needsAll: { joy: 5 }, result: 'El gato come y te mira agradecido antes de perderse calle abajo.' } },
    ],
  },
  'mural-gatuno': {
    id: 'mural-gatuno', title: 'Un mural en la pared', icon: '🎨', tone: '#e27b9d',
    text: 'Un artista callejero está pintando un enorme gato en el ladrillo del callejón.',
    choices: [
      { label: 'Posar con tus gatos', hint: 'Reputación y donativos', effect: { rep: 3, money: 18, needsAll: { happiness: 6, stress: 3 }, result: 'El mural se hace viral en el barrio. Llueven pequeñas donaciones.' } },
      { label: 'Invitarle a un café', hint: 'Afecto y calma', effect: { needsAll: { affection: 8, stress: -6 }, rep: 1, result: 'El artista pinta también un pez diminuto junto a la puerta. Los gatos lo adoran.' } },
    ],
  },
  'noche-animas': {
    id: 'noche-animas', title: 'Noche de ánimas', icon: '👻', tone: '#a99be8',
    text: 'Farolillos espectrales flotan entre las lápidas y susurran nombres de gatos antiguos.',
    choices: [
      { label: 'Seguir los farolillos', hint: 'Un visitante muy especial', effect: { spawnIntake: 'elegante', rep: 3, needsAll: { stress: 6 }, result: 'Los farolillos guían a un gato distinguido hasta la verja. Parece salido de otra época.' } },
      { label: 'Quedarse junto a los gatos', hint: 'Calma y afecto', effect: { needsAll: { stress: -9, affection: 10, happiness: 5 }, rep: 1, result: 'Los gatos se acurrucan a tu lado. Hasta las sombras parecen sonreír.' } },
    ],
  },
  'farolillo-perdido': {
    id: 'farolillo-perdido', title: 'Farolillo perdido', icon: '🏮', tone: '#f0c36b',
    text: 'Un farolillo de papel se ha posado sobre una lápida y desprende un calorcillo extraño.',
    choices: [
      { label: 'Colgarlo en el refugio', hint: 'Luz y calma', effect: { needsAll: { stress: -7, energy: 8 }, rep: 2, result: 'El farolillo ilumina el refugio toda la noche. Se respira paz.' } },
      { label: 'Examinarlo con curiosidad', hint: 'Medicina y salud', effect: { items: { medicine: 1, litter: 1 }, healthAll: 4, rep: 1, result: 'Dentro hay un extraño polvo curativo. Lo guardas por si acaso.' } },
    ],
  },
  'visita-misteriosa': {
    id: 'visita-misteriosa', title: 'Una visita en la niebla', icon: '🌫️', tone: '#8f9bd8',
    text: 'Una figura encapuchada acaricia a los gatos y desaparece entre la niebla sin decir palabra.',
    choices: [
      { label: 'Seguirla hasta la verja', hint: 'Donativo inesperado', effect: { money: 26, rep: 2, needsAll: { happiness: 5 }, result: 'Junto a la verja hay una bolsa con monedas antiguas y una nota: «Cuidad de ellos».' } },
      { label: 'Revisar a los gatos', hint: 'Salud y afecto', effect: { healthAll: 6, needsAll: { affection: 8, stress: -4 }, result: 'Los gatos ronronean tranquilos. La visita no era una amenaza.' } },
    ],
  },
  'aurora-boreal': {
    id: 'aurora-boreal', title: 'Aurora boreal', icon: '🌌', tone: '#7de0c3',
    text: 'El cielo se enciende con cortinas verdes y violetas. Hasta la nieve parece brillar.',
    choices: [
      { label: 'Sacar a los gatos a mirar', hint: 'Felicidad y calma', effect: { needsAll: { happiness: 10, stress: -6 }, rep: 1, result: 'Los gatos observan hipnotizados las luces del cielo. Momento inolvidable.' } },
      { label: 'Preparar chocolate caliente', hint: 'Energía y afecto', effect: { needsAll: { energy: 10, affection: 12 }, items: { snack: 2 }, result: 'Nadie quiere moverse de las mantas. Calentitos y felices.' } },
    ],
  },
  'ventisca-helada': {
    id: 'ventisca-helada', title: 'Ventisca helada', icon: '🌬️', tone: '#a7c5e8',
    text: 'El viento sopla con fuerza y la nieve se arremolina. Hay que proteger a los gatos del frío.',
    choices: [
      { label: 'Reforzar mantas y refugios', hint: 'Cuesta 6 🪙 · calma y energía', effect: { money: -6, needsAll: { stress: -8, energy: 9, happiness: 3 }, result: 'Con mantas extra y calefacción, la ventisca casi parece acogedora.' } },
      { label: 'Jugar en la nieve', hint: 'Diversión, pero mojados', effect: { needsAll: { happiness: 9, energy: -7, hygiene: -8 }, rep: 1, items: { food: 2 }, result: 'Los gatos saltan entre copos y luego entran corriendo a secarse junto a los comederos.' } },
    ],
  },
  'pesca-en-el-hielo': {
    id: 'pesca-en-el-hielo', title: 'Pesca en el hielo', icon: '🐟', tone: '#7fc6e8',
    text: 'Un pescador del norte te ofrece pescado fresco recién sacado del agujero en el hielo.',
    choices: [
      { label: 'Aceptar el pescado', hint: 'Comida extra y fiesta', effect: { items: { food: 3 }, needsAll: { happiness: 7, hunger: 10 }, result: 'El olor del pescado fresco reúne a todos los gatos en un instante.' } },
      { label: 'Intercambiar historias', hint: 'Donativo y reputación', effect: { money: 24, rep: 2, needsAll: { affection: 6 }, result: 'El pescador queda encantado con el refugio y promete volver con más pescado.' } },
    ],
  },
  'picnic-vecinal': {
    id: 'picnic-vecinal', title: 'Picnic vecinal', icon: '🧺', tone: '#9bd47e',
    text: 'Varias familias han extendido mantas de cuadros en el prado. Huele a bocadillos y a sol.',
    choices: [
      { label: 'Unirse al picnic', hint: 'Donativo y felicidad', effect: { money: 24, needsAll: { happiness: 8, hunger: 8 }, rep: 1, result: 'Compartís comida y risas. Los vecinos dejan una colecta para el refugio.' } },
      { label: 'Organizar juegos', hint: 'Reputación y snacks', effect: { rep: 3, items: { snack: 2 }, needsAll: { happiness: 6, energy: -5 }, result: 'Carreras de obstáculos y saltos entre aros. ¡El parque entero aplaude!' } },
    ],
  },
  mariposas: {
    id: 'mariposas', title: 'Nube de mariposas', icon: '🦋', tone: '#c7a0ea',
    text: 'Decenas de mariposas revolotean sobre las flores y los gatos no les quitan ojo.',
    choices: [
      { label: 'Dejar que las persigan', hint: 'Diversión y energía', effect: { needsAll: { happiness: 10, energy: -6, stress: -4 }, result: 'Saltos, zarpazos al aire y colas temblorosas. Las mariposas ganan por poco.' } },
      { label: 'Plantar un jardín de hierbas', hint: 'Calma y salud', effect: { needsAll: { stress: -7, hygiene: 6 }, healthAll: 4, rep: 1, result: 'Plantáis hierba gatera y lavanda. El aroma relaja a todo el mundo.' } },
    ],
  },
  'fuente-de-los-deseos': {
    id: 'fuente-de-los-deseos', title: 'La fuente de los deseos', icon: '⛲', tone: '#7ec8e8',
    text: 'Alguien ha lanzado una moneda a la fuente del parque y ha pedido un deseo para los gatos.',
    choices: [
      { label: 'Lanzar otra moneda', hint: 'Cuesta 4 🪙 · salud y suerte', effect: { money: -4, healthAll: 7, needsAll: { happiness: 6 }, rep: 1, result: 'El agua brilla con el sol. Esa noche todos duermen especialmente bien.' } },
      { label: 'Buscar monedas para el refugio', hint: 'Donativo y higiene', effect: { money: 20, needsAll: { hygiene: 5 }, rep: 1, items: { litter: 1 }, result: 'Recoges algunas monedas del fondo. La fuente os lo agradece con un chapoteo.' } },
    ],
  },
  'banquete-real': {
    id: 'banquete-real', title: 'Banquete real', icon: '👑', tone: '#e8c15a',
    text: 'El salón principal huele a asado y a pastel. La corte ha preparado un festín y los gatos son invitados de honor.',
    choices: [
      { label: 'Aceptar la donación real', hint: 'Donativo generoso', effect: { money: 42, rep: 2, needsAll: { happiness: 8, affection: 6 }, result: 'La reina deja una bolsa de monedas de oro para el refugio. ¡Larga vida a los gatos!' } },
      { label: 'Compartir el festín', hint: 'Comida y barrigas llenas', effect: { items: { food: 3 }, needsAll: { hunger: 18, happiness: 8 }, result: 'Los gatos degustan manjares reales. Hoy nadie se queja del comedero.' } },
    ],
  },
  'eco-torres': {
    id: 'eco-torres', title: 'Eco en las torres', icon: '🔔', tone: '#b9a1d8',
    text: 'Un estruendo sacude las almenas y retumba en los pasillos. Los gatos erizan el lomo.',
    choices: [
      { label: 'Rondar y proteger', hint: 'Reputación y estrés', effect: { rep: 3, needsAll: { stress: 7, energy: -5 }, result: 'Solo era un torneo de caballeros en el patio. Tu valentía impresiona a la corte.' } },
      { label: 'Acariciar y calmar', hint: 'Calma y afecto', effect: { needsAll: { stress: -11, affection: 12, happiness: 4 }, result: 'Con mimos y voz suave, el miedo se disuelve en ronroneos.' } },
    ],
  },
  'torneo-caballeros': {
    id: 'torneo-caballeros', title: 'Torneo de caballeros', icon: '⚔️', tone: '#c9b28c',
    text: 'Los caballeros compiten en el patio. Los estandartes ondean y los gatos observan desde las almenas.',
    choices: [
      { label: 'Apoyar al caballero más amable', hint: 'Donativo y reputación', effect: { money: 28, rep: 3, needsAll: { happiness: 5 }, result: 'El caballero vencedor dona su premio al refugio y se lleva un bigote de gato pintado en el escudo.' } },
      { label: 'Preparar un puesto de mimos', hint: 'Afecto y snacks', effect: { needsAll: { affection: 10, happiness: 6 }, items: { snack: 2 }, result: 'Los escuderos hacen cola para acariciar a los gatos entre justa y justa.' } },
    ],
  },
  'lluvia-estrellas': {
    id: 'lluvia-estrellas', title: 'Lluvia de estrellas', icon: '🌠', tone: '#f0c6e8',
    text: 'El cielo se llena de estrellas fugaces que dejan estelas doradas entre las nubes.',
    choices: [
      { label: 'Pedir un deseo por cada gato', hint: 'Felicidad y afecto', effect: { needsAll: { happiness: 9, affection: 12, stress: -6 }, rep: 1, result: 'Cierras los ojos y pides un deseo por cada uno. El cielo parece responder con un brillo extra.' } },
      { label: 'Recoger polvo de estrella', hint: 'Donativo mágico', effect: { money: 30, rep: 2, items: { litter: 1 }, needsAll: { happiness: 5 }, result: 'Un comerciante de nubes te compra el polvo de estrella. ¡Excelente trueque!' } },
    ],
  },
  'isla-errante': {
    id: 'isla-errante', title: 'Isla errante', icon: '🏝️', tone: '#a7d8e8',
    text: 'Una isla flotante se acerca lentamente a la tuya, arrastrada por corrientes de aire cálido.',
    choices: [
      { label: 'Enviar una barca de nubes', hint: 'Llega un gato celestial', effect: { spawnIntake: 'celestial', rep: 3, result: 'De la isla salta un gato con destellos en el pelaje. Trae olor a lluvia limpia.' } },
      { label: 'Observar el desfile de luces', hint: 'Felicidad y calma', effect: { needsAll: { happiness: 8, stress: -7 }, rep: 1, result: 'Farolillos y peces voladores desfilan entre ambas islas. Pura magia.' } },
    ],
  },
  'nube-curiosa': {
    id: 'nube-curiosa', title: 'Una nube curiosa', icon: '☁️', tone: '#b9c9f0',
    text: 'Una nube pequeña se cuela por el jardín y sigue a los gatos de un lado a otro.',
    choices: [
      { label: 'Jugar con la nube', hint: 'Diversión y calma', effect: { needsAll: { happiness: 8, stress: -6, energy: -4 }, result: 'La nube se deja atrapar y suelta una llovizna de purpurina sobre los gatos.' } },
      { label: 'Ordeñar la nube', hint: 'Agua extra', effect: { items: { water: 3 }, needsAll: { hygiene: 6 }, rep: 1, result: 'La nube, algo ofendida, deja caer agua fresquísima. Los bebederos quedan llenos.' } },
    ],
  },
  'erupcion-menor': {
    id: 'erupcion-menor', title: 'Erupción menor', icon: '🌋', tone: '#f07c4a',
    text: 'El volcán cercano escupe una columna de humo y chispas. La temperatura sube de golpe.',
    choices: [
      { label: 'Refugiar a los gatos en las cuevas', hint: 'Calma y seguridad', effect: { needsAll: { stress: -8, energy: -4, thirst: 8 }, rep: 2, result: 'Todos se cobijan en las cuevas de basalto. La erupción pasa sin daños.' } },
      { label: 'Bailar entre brasas', hint: 'Felicidad y caos', effect: { needsAll: { happiness: 9, hygiene: -9, energy: -6 }, rep: 1, items: { water: 2 }, result: 'Los gatos más traviesos persiguen chispas saltarinas. Acaban negros de ceniza pero felices.' } },
    ],
  },
  'huevo-igneo': {
    id: 'huevo-igneo', title: 'Un huevo entre las brasas', icon: '🥚', tone: '#f0a04a',
    text: 'Entre las rocas ardientes hay un huevo oscuro que palpita suavemente.',
    choices: [
      { label: 'Cuidarlo con mantas', hint: 'Nace un gato ígneo', effect: { spawnIntake: 'igneo', rep: 3, items: { food: 2 }, result: 'Del huevo emerge un gatito de pelaje cálido como una brasa. ¡Un milagro ígneo!' } },
      { label: 'Dejarlo junto al calor', hint: 'Donativo de un viajero', effect: { money: 26, rep: 1, needsAll: { energy: 6 }, result: 'Un viajero del desierto te paga por señalarle el huevo. Los gatos descansan junto a las brasas.' } },
    ],
  },
  'rio-de-lava': {
    id: 'rio-de-lava', title: 'El río de lava crece', icon: '🔥', tone: '#e8663e',
    text: 'La lava avanza lentamente y deja al descubierto rocas con vetas brillantes.',
    choices: [
      { label: 'Construir un puente de piedra', hint: 'Cuesta 10 🪙 · seguridad', effect: { money: -10, needsAll: { stress: -6, happiness: 4 }, rep: 2, items: { materials: 2 }, result: 'Con piedras y pericia levantáis un puente. Los gatos lo cruzan orgullosos.' } },
      { label: 'Recoger vetas brillantes', hint: 'Materiales y calor', effect: { items: { materials: 2, water: 2 }, needsAll: { thirst: -5, happiness: 4 }, rep: 1, result: 'Las vetas resultan ser metales útiles. El calor aprieta, pero hay agua fresca.' } },
    ],
  },
  'campana-vacunacion': {
    id: 'campana-vacunacion', title: 'Campaña de vacunación', icon: '💉', tone: '#7fd1c8',
    text: 'El hospital organiza una jornada de vacunación y revisión gratuita para todos los gatos del refugio.',
    choices: [
      { label: 'Vacunar a todos', hint: 'Cuesta 10 🪙 · salud para todos', effect: { money: -10, healthAll: 12, needsAll: { stress: 4 }, rep: 2, result: 'Algunos protestan con maullidos, pero todos quedan protegidos y más sanos.' } },
      { label: 'Dar una charla de cuidados', hint: 'Reputación y donativo', effect: { rep: 3, money: 20, healthAll: 5, result: 'Tu charla sobre cuidados felinos convence al público, que hace una colecta.' } },
    ],
  },
  'emergencia-veterinaria': {
    id: 'emergencia-veterinaria', title: 'Emergencia veterinaria', icon: '🚨', tone: '#ef7c7c',
    text: 'Llaman a la puerta: alguien ha encontrado un gato herido junto a la carretera.',
    choices: [
      { label: 'Atender al paciente', hint: 'Llega un gato enfermo', effect: { spawnIntake: 'enfermo', rep: 3, result: 'Preparas la camilla. El gato recibe las primeras curas y pasa a observación.' } },
      { label: 'Preparar la sala de recuperación', hint: 'Medicina y salud', effect: { items: { medicine: 1 }, healthAll: 5, needsAll: { stress: -4 }, rep: 1, result: 'Ordenas vendas y medicinas. Todo está listo para la próxima urgencia.' } },
    ],
  },
  'donacion-anonima': {
    id: 'donacion-anonima', title: 'Donación anónima', icon: '✉️', tone: '#f0d07a',
    text: 'Un sobre con monedas y una nota aparece bajo la puerta: «Para los bigotes más afortunados».',
    choices: [
      { label: 'Agradecer con una foto de los gatos', hint: 'Donativo y reputación', effect: { money: 22, rep: 2, needsAll: { happiness: 5 }, result: 'Cuelgas una foto dedicada en la puerta. Quien lo haya dejado seguro que sonríe.' } },
      { label: 'Comprar caprichos', hint: 'Snacks y medicina', effect: { items: { snack: 3, medicine: 1 }, money: 8, needsAll: { affection: 6 }, result: 'Compras golosinas y un botiquín. Aún sobra algo de dinero.' } },
    ],
  },
  'visita-veterinaria': {
    id: 'visita-veterinaria', title: 'Visita veterinaria', icon: '🩺', tone: '#8fd1c9',
    text: 'Una veterinaria voluntaria pasa la tarde por el refugio para echar una mano.',
    choices: [
      { label: 'Revisión general', hint: 'Salud para todos', effect: { healthAll: 9, rep: 1, needsAll: { stress: 3 }, result: 'Todo en orden. La doctora deja recomendaciones y algún que otro mimito.' } },
      { label: 'Charlar sobre genética', hint: 'Reputación y conocimiento', effect: { rep: 3, money: 10, needsAll: { happiness: 4 }, result: 'Aprendes trucos sobre herencia felina y compartes anécdotas. Una tarde muy productiva.' } },
    ],
  },
};
