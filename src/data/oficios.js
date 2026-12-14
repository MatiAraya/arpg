// ===== Artesanos, afinidad, recetas y encargos =====
// Los artesanos están atrapados en la Cripta (pisos 6-15). Al rescatarlos se mudan al pueblo y ofrecen sus servicios.
// La afinidad con cada NPC sube al entregarle encargos. No da descuentos: desbloquea acceso (recetas, pociones mejores, runas de más nivel...).
import { ITEMS } from './items.js';
import { POTION_HEAL, MANA_POTION, xpToNext } from '../config.js';
import { statsBase, tierDe, TIER_TXT, POOLS, tipoPool } from './equipo.js';

export const AFINIDAD_NIVELES = [0, 5, 14, 30, 55];   // puntos necesarios para el nivel 1..5
export function afinidad(c, id) { return (c.afinidad && c.afinidad[id]) || 0; }
export function nivelAfin(c, id) { const a = afinidad(c, id); let n = 1; AFINIDAD_NIVELES.forEach((m, i) => { if (a >= m) n = i + 1; }); return n; }
export function sumaAfin(c, id, n = 1) { c.afinidad = Object.assign({}, c.afinidad); c.afinidad[id] = afinidad(c, id) + n; }

// Cada artesano: dónde está atrapado (piso y sala) y dónde trabaja en el pueblo
export const SALAS = { biblioteca: { x: 870, y: 330 }, osario: { x: 2250, y: 330 }, camara: { x: 1600, y: 1690 } };
export const ARTESANOS = {
  ayudante:   { nombre: 'Bruno, ayudante de herrero', corto: 'Ayudante de herrero', sprite: 'ayudante', piso: 6,  sala: 'biblioteca', x: 276,  y: 770, rescate: 'Salí a buscar hierro para el maestro Gorm y las criaturas me taparon la salida. ¡Gracias! Te arreglo lo que necesites en el pueblo.' },
  alquimista: { nombre: 'Elena, alquimista',          corto: 'Alquimista',          sprite: 'alquimista',      piso: 8,  sala: 'osario',     x: 900,  y: 600, rescate: 'Buscaba hierbas en el osario... Si me llevas al pueblo, te preparo pociones.' },
  refinador:  { nombre: 'Nico, refinador',            corto: 'Refinador',           sprite: 'refinador',   piso: 10, sala: 'camara',     x: 640,  y: 560, rescate: 'Mi horno se quedó sin leña y yo, sin salida. Te refino lo que traigas.' },
  encantador: { nombre: 'Lyra, encantadora',          corto: 'Encantadora',         sprite: 'encantadora',    piso: 11, sala: 'biblioteca', x: 1010, y: 560, rescate: 'La esencia del Rift me atrajo hasta aquí. Tráeme esencia y encantaré tu equipo.' },
  herrero:    { nombre: 'Gorm, herrero',              corto: 'Herrero',             sprite: 'herrero',  piso: 13, sala: 'osario',     x: 366,  y: 770, rescate: c => (c.rescatados || {}).ayudante ? 'Mi aprendiz Bruno ya está en el pueblo, qué alivio. Vamos: tengo armaduras que forjar.' : 'Mi aprendiz salió a buscar hierro y no volvió; si lo ves en la cripta, sácalo. Vamos al pueblo: tengo armaduras que forjar.' },
  armero:     { nombre: 'Kara, armera',               corto: 'Armera',              sprite: 'armera', piso: 14, sala: 'camara',     x: 456,  y: 770, rescate: 'Tantos años sin tocar un yunque... Te forjaré armas dignas del Rift.' }
};
export const ARTESANO_IDS = Object.keys(ARTESANOS);
export const BODEGUERO = { id: 'bodega', nombre: 'Guardabodega Pol', sprite: 'bodeguero', x: 660, y: 440 };

// ---- Recetas ----
const mat = { guerrero: ['lingote_hierro', 'mineral_hierro'], arquero: ['cuero_curtido', 'cuero_crudo'], mago: ['tela_tejida', 'tela_rustica'] };
const nom = id => ITEMS[id].nombre;
// Refinador: tres crudos dan uno refinado (dos, con afinidad 3)
export function recetasRefinador(c) {
  const n = nivelAfinSafe(c, 'refinador') >= 3 ? 2 : 3;
  return [['mineral_hierro', 'lingote_hierro'], ['cuero_crudo', 'cuero_curtido'], ['tela_rustica', 'tela_tejida']].map(([a, b]) => ({
    id: 'ref_' + b, texto: 'Refinar ' + n + ' × ' + nom(a) + ' → 1 × ' + nom(b), entra: [[a, n]], oro: 2, sale: b, lvl: 1
  }));
}
function nivelAfinSafe(c, id) { return nivelAfin(c, id); }

// ---- Nivel del equipo fabricado (decisión de Matías, 14-dic): el del piso donde rescataste al artesano, y sube con la afinidad.
// Así lo fabricado es ayuda real y nunca queda por debajo de lo que caen en ese piso. Tope 19: el tier III es de los pisos 16 en adelante.
export const NIVEL_FAB = { ayudante: [8, 8, 9, 10, 11], herrero: [17, 17, 18, 18, 19], armero: [18, 18, 18, 18, 18] };
export const nivelFab = (c, npc) => NIVEL_FAB[npc][nivelAfin(c, npc) - 1];
// Nivel de las criaturas del piso donde está atrapado cada artesano (para el XP de sus encargos)
export const NIVEL_RESCATE = { ayudante: 8, alquimista: 10, refinador: 13, encantador: 14, herrero: 17, armero: 18 };
export const FINA_AFIN = 4;   // desde esta afinidad el artesano ofrece la "pieza fina": Raro garantizado, con la propiedad que tú eliges

function pieza(slot, tier, c, npc) {
  const id = `${slot}_${c.clase}_t${tier}`, m = mat[c.clase][0];
  const base = { casco: 2, armadura: 4, perneras: 3 }[slot];
  const r = tier === 1 ? { id: 'fab_' + id, texto: nom(id), entra: [[m, base]], oro: 15 + base * 5, sale: id, lvl: slot === 'armadura' ? 2 : 1 }
    : { id: 'fab_' + id, texto: nom(id), entra: [[m, base * 2], ['esencia_rift', slot === 'armadura' ? 2 : 1]], oro: 80 + base * 25, sale: id, lvl: slot === 'armadura' ? 3 : 2 };
  return Object.assign(r, { L: nivelFab(c, npc), slot, npc });
}
// Accesorios de Bruno (Matías, 14-dic): los hace desde que llega Gorm y te cuenta del tema. Sirven a todas las clases; el material es el de tu clase.
function acceso(slot, c, npc) {
  const m = mat[c.clase][0], id = slot + '_t1';
  const r = slot === 'anillo' ? { id: 'fab_' + id, texto: nom(id), entra: [[m, 3], ['esencia_rift', 1]], oro: 90, sale: id, lvl: 2 }
    : { id: 'fab_' + id, texto: nom(id), entra: [[m, 4], ['esencia_rift', 2]], oro: 120, sale: id, lvl: 3 };
  return Object.assign(r, { L: nivelFab(c, npc), slot, npc });
}
// Lo que Bruno cuenta de los accesorios; al terminar, el jugador puede equiparlos (c.accesorios)
export const DIALOGO_ACCES = ['Gorm me está enseñando el oficio fino, y de él aprendí algo que te va a servir: anillos y amuletos.', 'Son un extra aparte de tu equipo: el anillo afina el golpe y el amuleto te protege. Desde hoy tu mochila los acepta y tienes ranuras para ellos en la pantalla del personaje (I).', 'Yo los hago con material de tu clase y algo de esencia del Rift. Con más confianza me salen mejores.'];
export const cuentaAcceso = c => !!(c.rescatados || {}).herrero && !c.accesorios;
function arma(tier, c, npc) {
  const id = `arma_${c.clase}_t${tier}`, m = mat[c.clase][0];
  const r = tier === 1 ? { id: 'fab_' + id, texto: nom(id), entra: [[m, 5]], oro: 60, sale: id, lvl: 3 }
    : { id: 'fab_' + id, texto: nom(id), entra: [[m, 10], ['esencia_rift', 3]], oro: 250, sale: id, lvl: 3 };
  return Object.assign(r, { L: nivelFab(c, npc), slot: 'arma', npc });
}
// Pieza fina: el mismo objeto con Raro garantizado; cuesta 2 esencias más y 50 % más de oro
export function recetaFina(r) {
  const entra = r.entra.map(([i, n]) => [i, n]), e = entra.find(([i]) => i === 'esencia_rift');
  if (e) e[1] += 2; else entra.push(['esencia_rift', 2]);
  return Object.assign({}, r, { id: r.id + '_fina', entra, oro: Math.round(r.oro * 1.5), fina: true });
}
// Qué se fabrica en cada puesto de la herrería (Matías, 14-dic): Gorm el equipo, Kara las armas, Bruno lo básico hasta que ellos lleguen
export function recetasDe(npc, c) {
  const r = c.rescatados || {};
  switch (npc) {
    case 'refinador': return recetasRefinador(c);
    case 'ayudante': {
      const l = [];
      if (!r.herrero) l.push(pieza('casco', 1, c, npc), pieza('perneras', 1, c, npc), pieza('armadura', 1, c, npc));
      if (!r.armero) l.push(arma(1, c, npc));
      if (r.herrero && c.accesorios) l.push(acceso('anillo', c, npc), acceso('amuleto', c, npc));
      return l;
    }
    case 'herrero': return [pieza('casco', 2, c, npc), pieza('perneras', 2, c, npc), pieza('armadura', 2, c, npc)];
    case 'armero': return [arma(2, c, npc)];
    default: return [];
  }
}
// Lo que muestra el panel de cada recetas: tier y stats base del objeto que saldría (normal)
export function fichaReceta(r) {
  const it = ITEMS[r.sale], b = statsBase(it.slot, it.clase || null, r.L);
  return { nombre: it.nombre, slot: it.slot, tier: TIER_TXT[tierDe(r.L)], bonus: b, L: r.L };
}
// Opciones de la pieza fina: las propiedades de la pool 1 del tipo de pieza, con su rango en el tier
export function opcionesFina(r) {
  const tipo = tipoPool(r.slot), t = tierDe(r.L);
  return POOLS[1][tipo].filter(o => o.r[t]).map(o => ({ k: o.k, nombre: o.nombre, pct: !!o.pct, min: o.r[t][0], max: o.r[t][1] }));
}

// Lo que dice cada artesano la primera vez que le hablas en el pueblo (después la ventana se abre directo en su servicio)
export const INTRO = {
  ayudante: c => (c.rescatados || {}).herrero
    ? ['Soy Bruno, el aprendiz de Gorm. Ahora que el maestro está en el pueblo, él forja el equipo' + ((c.rescatados || {}).armero ? ' y Kara las armas' : '') + '.']
    : ['Soy Bruno, el aprendiz del herrero Gorm. Por ahora me ocupo del equipo básico: casco, perneras, armadura y armas de Tier I.', 'Trabajo con material refinado: si te faltan lingotes, cuero curtido o tela tejida, busca a Nico, el refinador.'],
  alquimista: ['Soy Elena, alquimista. Te preparo pociones de vida con hueso antiguo y de maná con tela rústica, por unas pocas monedas.', 'Con más confianza, mis pociones salen más potentes.'],
  refinador: ['Soy Nico, refinador. Tráeme material crudo y te lo dejo listo para forjar, coser o tejer.', 'Me pagas por cada pieza; cuanto más confiemos, menos crudo me hace falta.'],
  encantador: ['Soy Lyra, encantadora. Refuerzo tu equipo con esencia del Rift: cada nivel (+1 a +5) mejora la pieza, y el refuerzo se va con ella si la cambias.', 'Mientras más fina es la pieza que llevas, más cuesta la runa. Mira la ficha de la derecha antes de gastar.'],
  herrero: ['Soy Gorm, herrero. Yo forjo el equipo: casco, armadura y perneras de Tier II.', 'Lo que fabrico sale al nivel de los pisos donde me encontraste, y mejora con la afinidad. Con la suficiente, forjo piezas finas a tu medida.'],
  armero: ['Soy Kara, armera. Todas las armas pasan por mis manos desde que llegué.', 'Lo que forjo sale al nivel del piso 14 y, con confianza, te hago piezas finas con la propiedad que elijas.']
};

// Lo que abre cada nivel de afinidad con un artesano (para mostrarlo antes de alcanzarlo)
export function abreAfin(c, npc, n) {
  const out = [];
  recetasDe(npc, c).filter(r => r.lvl === n).forEach(r => out.push('Fabrica ' + r.texto));
  if (NIVEL_FAB[npc] && NIVEL_FAB[npc][n - 1] > NIVEL_FAB[npc][n - 2]) out.push('Lo que fabrica sube a nivel ' + NIVEL_FAB[npc][n - 1]);
  if (NIVEL_FAB[npc] && n === FINA_AFIN) out.push('Piezas finas: Raro garantizado con la propiedad que elijas');
  if (npc === 'refinador' && n === 3) out.push('Refina con 2 crudos en vez de 3');
  if (npc === 'alquimista' && (n === 3 || n === 5)) out.push('Sus pociones curan 15 % más');
  if (npc === 'alquimista') ELIXIRES.filter(e => e.afin === n).forEach(e => out.push('Prepara el ' + e.nombre.toLowerCase() + ' (' + e.efecto + ', 10 min)'));
  if (npc === 'encantador') out.push('Refuerza hasta +' + n);
  return out;
}

// ---- Elixires de Elena (Matías, 14-dic): suben una estadística 10 minutos; se pagan con materiales y oro, nunca solo con oro ----
export const ELIXIRES = [
  { id: 'vigor',    nombre: 'Elixir de vigor',    afin: 2, efecto: '+10 % de vida máxima',          pide: [['hueso_antiguo', 4], ['tela_rustica', 3]], oro: 60 },
  { id: 'claridad', nombre: 'Elixir de claridad', afin: 3, efecto: '+30 % de regeneración de maná', pide: [['hueso_antiguo', 4], ['tela_rustica', 4]], oro: 80 },
  { id: 'sangre',   nombre: 'Elixir de sangre',   afin: 4, efecto: '+3 % de robo de vida',          pide: [['hueso_antiguo', 6], ['esencia_rift', 1]], oro: 120 },
  { id: 'cazador',  nombre: 'Elixir del cazador', afin: 5, efecto: '+10 % de daño',                 pide: [['hueso_antiguo', 6], ['tela_rustica', 6], ['esencia_rift', 1]], oro: 200 }
];
// ---- Pociones: mejoran solo con afinidad 3 y 5 de la alquimista, +15 % cada vez (decisión de Matías, 14-dic) ----
export const mejorasElena = c => c.rescatados && c.rescatados.alquimista ? (nivelAfin(c, 'alquimista') >= 3 ? 1 : 0) + (nivelAfin(c, 'alquimista') >= 5 ? 1 : 0) : 0;
export function curaPocion(c) { return Math.round(POTION_HEAL * (1 + 0.15 * mejorasElena(c))); }
export function manaPocion(c) { return Math.round(MANA_POTION * (1 + 0.15 * mejorasElena(c))); }
export function precioPocion(c, tipo) {
  return tipo === 'mana' ? 34 : 28;   // precio fijo: la afinidad no da descuentos (decisión de Matías, 6-dic)
}
// Lo que Tobías vende además de pociones, según la afinidad (Matías, 14-dic: la afinidad no da descuentos, abre acceso)
export const PRECIO_REFINADO = 40, PRECIO_ESENCIA = 120;
export function ventasMercader(c) {
  const lv = nivelAfin(c, 'mercader'), l = [];
  if (lv >= 2) l.push({ id: mat[c.clase][0], precio: PRECIO_REFINADO, desde: 2 });
  if (lv >= 4) l.push({ id: 'esencia_rift', precio: PRECIO_ESENCIA, desde: 4 });
  return l;
}
export const TEXTO_AFIN_MERCADER = 'Afinidad 2: vende refinado. 3: amplía tu mochila. 4: esencia del Rift y bodega mayor. 5: elixir de reserva.';
// Mejoras de Tobías (Matías, 6 y 14-dic): sumideros de oro que abre la afinidad
export const MEJORAS_TOBIAS = [
  { id: 'mochila', nombre: 'Mochila más grande', afin: 3, precio: 1200, det: '+4 espacios en la mochila (20 → 24).' },
  { id: 'bodega', nombre: 'Bodega más grande', afin: 4, precio: 900, det: '+4 espacios en la bodega (60 → 64).' }
];
export const ELIXIRES_TOBIAS = [
  { id: 'reserva_vida', nombre: 'Elixir de reserva (vida)', afin: 5, precio: 450, efecto: '+10 % de vida máxima, 10 min' },
  { id: 'reserva_mana', nombre: 'Elixir de reserva (maná)', afin: 5, precio: 450, efecto: '+10 % de maná máximo, 10 min' }
];
export const nombreElixir = id => (ELIXIRES.concat(ELIXIRES_TOBIAS).find(e => e.id === id) || { nombre: id }).nombre;
// Precio al que el mercader compra un objeto: bajo a propósito, los materiales valen más por lo que se fabrica con ellos
export function precioVenta(c, id) {
  const it = ITEMS[id];
  if (!it || !it.precio) return 0;
  return it.precio;
}

// ---- Encargos de afinidad: traer materiales a cambio de oro, XP y afinidad ----
// Se hacen en orden y la lista da la vuelta (con recompensas algo mayores cada vuelta).
export const ENCARGOS = {
  mercader: [
    { pide: [['cuerno_duende', 6]], oro: 25, xp: 30, purgado: true, texto: 'Un tallador de baratijas compra cuernos de duende. Tráeme 6.' },
    { pide: [['colmillo_orco', 5]], oro: 30, xp: 40, purgado: true, texto: 'Hay quien colecciona colmillos de orco. Tráeme 5.' },
    { pide: [['trapo_tosco', 8]], oro: 25, xp: 35, purgado: true, texto: 'Un boticario usa retazos de tela para sus vendas. Tráeme 8 trapos toscos.' },
    { pide: [['ceniza_funeraria', 6]], oro: 25, xp: 30, corrupto: true, texto: 'Un boticario compra ceniza de la cripta. Tráeme 6 cenizas funerarias.' },
    { pide: [['colmillo_podrido', 5]], oro: 30, xp: 40, corrupto: true, texto: 'Un tallador de baratijas busca colmillos. Tráeme 5 colmillos podridos.' },
    { pide: [['mortaja_raida', 5]], oro: 30, xp: 40, corrupto: true, texto: 'Hay coleccionistas de telas funerarias. Tráeme 5 mortajas raídas.' },
    { pide: [['hueso_antiguo', 4]], oro: 35, xp: 45, texto: 'Necesito huesos para un cliente que hace tallas. Tráeme 4 huesos antiguos.' },
    { pide: [['mineral_hierro', 5]], oro: 40, xp: 60, purgado: true, texto: 'Un herrero ambulante me pidió mineral. Tráeme 5 de mineral de hierro.' },
    { pide: [['cuero_crudo', 5], ['tela_rustica', 5]], oro: 60, xp: 80, purgado: true, texto: 'Llegó una caravana y quiere de todo. Tráeme 5 de cuero crudo y 5 de tela rústica.' },
    { pide: [['esencia_rift', 2]], oro: 90, xp: 100, purgado: true, texto: 'Un coleccionista paga muy bien la esencia del Rift. Tráeme 2.' }
  ],
  ayudante: [
    { pide: [['mineral_hierro', 6]], oro: 25, xp: 40, texto: 'Estoy corto de mineral. Tráeme 6 de mineral de hierro.' },
    { pide: [['cuero_crudo', 6]], oro: 25, xp: 40, texto: 'Necesito cuero para los forros. Tráeme 6 de cuero crudo.' }
  ],
  alquimista: [
    { pide: [['hueso_antiguo', 8]], oro: 30, xp: 50, texto: 'El polvo de hueso es la base de mis tónicos. Tráeme 8 huesos antiguos.' },
    { pide: [['tela_rustica', 7]], oro: 30, xp: 50, texto: 'Necesito filtros de tela. Tráeme 7 de tela rústica.' }
  ],
  refinador: [
    { pide: [['mineral_hierro', 9]], oro: 35, xp: 60, texto: 'Mi horno está vacío. Tráeme 9 de mineral de hierro para encenderlo.' },
    { pide: [['cuero_crudo', 9]], oro: 35, xp: 60, texto: 'Para probar mi curtidor: tráeme 9 de cuero crudo.' }
  ],
  encantador: [
    { pide: [['esencia_rift', 1]], oro: 70, xp: 120, texto: 'Para mis estudios necesito una esencia del Rift. Tráeme 1.' },
    { pide: [['hueso_antiguo', 8]], oro: 50, xp: 90, texto: 'Los huesos antiguos guardan energía. Tráeme 8.' }
  ],
  herrero: [
    { pide: [['lingote_hierro', 4]], oro: 80, xp: 120, texto: 'Mis lingotes se acabaron. Tráeme 4 lingotes de hierro (el refinador los hace).' }
  ],
  armero: [
    { pide: [['lingote_hierro', 5], ['esencia_rift', 1]], oro: 120, xp: 160, texto: 'Para templar un arma necesito 5 lingotes de hierro y 1 esencia del Rift.' }
  ]
};
// Encargos vigentes: los de restos de no-muertos solo con el Rift corrompido; los de trofeos y materiales, con el Rift purgado (antes no hay cómo conseguirlos)
export function encargosDe(c, npc) {
  const purgado = !!(c.cripta && c.cripta.limpia);
  return (ENCARGOS[npc] || []).filter(e => !(e.corrupto && purgado) && !(e.purgado && !purgado));
}
// Recompensa de un encargo: el XP es el 4 % del nivel donde rescataste al artesano y el oro, lo que darían esos materiales
// vendidos al mercader ×1,5 (entregar conviene más que vender, sin inflar el oro). El mercader conserva lo que ya tenía.
export function pagoEncargo(npc, e) {
  if (!NIVEL_RESCATE[npc]) return { oro: e.oro, xp: e.xp };
  const venta = e.pide.reduce((t, [id, n]) => t + (ITEMS[id].precio || 0) * n, 0);
  return { oro: venta ? Math.round(venta * 1.5) : e.oro, xp: Math.round(0.04 * xpToNext(NIVEL_RESCATE[npc])) };
}
export function encargoActual(c, npc) {
  const l = encargosDe(c, npc); if (!l.length) return null;
  const k = (c.encargos && c.encargos[npc]) || 0, e = l[k % l.length];
  return Object.assign({}, e, pagoEncargo(npc, e), { n: k });
}

// ---- Encantamientos del encantador: cada nivel de runa suma poder a la ranura (máximo +5) ----
export const RUNA_MAX = 5;
export { RUNA_BONO } from './items.js';
// Costo del siguiente nivel de runa. Crece con el tier de la pieza que llevas en la ranura y mucho más con su rareza (Matías, 14-dic)
const RUNA_TIER = [1, 1.5, 2.5, 4], RUNA_RAREZA = { normal: 1, raro: 2, epico: 4 };
export function runaCosto(n, it) {
  const t = RUNA_TIER[(it && it.tier) || 0] || 1, r = RUNA_RAREZA[(it && it.rareza) || 'normal'] || 1;
  return { esencia: Math.ceil((1 + n) * r), oro: Math.round((60 + 40 * n) * t * r) };
}
// Refuerzo (Matías, 14-dic): esencias = paso × tier × rareza; oro = esencias × 40. +4 sale el 70 % de las veces y +5 el 45 %;
// si falla, pierdes el oro y la mitad de las esencias, pero la pieza no baja ni se rompe.
const REF_PASO = [1, 2, 4, 7, 11], REF_TIER = [1, 2, 3, 5], REF_RAR = { normal: 1, raro: 3, epico: 8 }, REF_PROB = [1, 1, 1, 0.7, 0.45];
export function refuerzoCosto(n, it) {   // n = refuerzo actual; el costo es el del paso n+1
  const es = REF_PASO[n] * (REF_TIER[(it && it.tier) || 0] || 1) * (REF_RAR[(it && it.rareza) || 'normal'] || 1);
  return { esencia: es, oro: es * 40, prob: REF_PROB[n], falla: Math.ceil(es / 2) };
}
