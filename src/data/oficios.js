// ===== Artesanos, afinidad, recetas y encargos =====
// Los artesanos están atrapados en la Cripta (pisos 6-15). Al rescatarlos se mudan al pueblo y ofrecen sus servicios.
// La afinidad con cada NPC sube al entregarle encargos. No da descuentos: desbloquea acceso (recetas, pociones mejores, runas de más nivel...).
import { ITEMS } from './items.js';
import { POTION_HEAL, MANA_POTION } from '../config.js';

export const AFINIDAD_NIVELES = [0, 5, 14, 30, 55];   // puntos necesarios para el nivel 1..5
export function afinidad(c, id) { return (c.afinidad && c.afinidad[id]) || 0; }
export function nivelAfin(c, id) { const a = afinidad(c, id); let n = 1; AFINIDAD_NIVELES.forEach((m, i) => { if (a >= m) n = i + 1; }); return n; }
export function sumaAfin(c, id, n = 1) { c.afinidad = Object.assign({}, c.afinidad); c.afinidad[id] = afinidad(c, id) + n; }

// Cada artesano: dónde está atrapado (piso y sala) y dónde trabaja en el pueblo
export const SALAS = { biblioteca: { x: 870, y: 330 }, osario: { x: 2250, y: 330 }, camara: { x: 1600, y: 1690 } };
export const ARTESANOS = {
  ayudante:   { nombre: 'Bruno, ayudante de herrero', corto: 'Ayudante de herrero', sprite: 'ayudante', piso: 6,  sala: 'biblioteca', x: 440,  y: 600, rescate: 'Salí a buscar hierro para el maestro Gorm y las criaturas me taparon la salida. ¡Gracias! Te arreglo lo que necesites en el pueblo.' },
  alquimista: { nombre: 'Elena, alquimista',          corto: 'Alquimista',          sprite: 'alquimista',      piso: 8,  sala: 'osario',     x: 900,  y: 600, rescate: 'Buscaba hierbas en el osario... Si me llevas al pueblo, te preparo pociones.' },
  refinador:  { nombre: 'Nico, refinador',            corto: 'Refinador',           sprite: 'refinador',   piso: 10, sala: 'camara',     x: 640,  y: 560, rescate: 'Mi horno se quedó sin leña y yo, sin salida. Te refino lo que traigas.' },
  encantador: { nombre: 'Lyra, encantadora',          corto: 'Encantadora',         sprite: 'encantadora',    piso: 11, sala: 'biblioteca', x: 1010, y: 560, rescate: 'La esencia del Rift me atrajo hasta aquí. Tráeme esencia y encantaré tu equipo.' },
  herrero:    { nombre: 'Gorm, herrero',              corto: 'Herrero',             sprite: 'herrero',  piso: 13, sala: 'osario',     x: 1100, y: 625, rescate: c => (c.rescatados || {}).ayudante ? 'Mi aprendiz Bruno ya está en el pueblo, qué alivio. Vamos: tengo armaduras que forjar.' : 'Mi aprendiz salió a buscar hierro y no volvió; si lo ves en la cripta, sácalo. Vamos al pueblo: tengo armaduras que forjar.' },
  armero:     { nombre: 'Kara, armera',               corto: 'Armera',              sprite: 'armera', piso: 15, sala: 'camara',     x: 1240, y: 540, rescate: 'Tantos años sin tocar un yunque... Te forjaré armas dignas del Rift.' }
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

function pieza(slot, tier, c) {
  const id = `${slot}_${c.clase}_t${tier}`, m = mat[c.clase][0];
  const base = { casco: 2, armadura: 4, perneras: 3 }[slot];
  if (tier === 1) return { id: 'fab_' + id, texto: nom(id), entra: [[m, base]], oro: 15 + base * 5, sale: id, lvl: slot === 'armadura' ? 2 : 1 };
  return { id: 'fab_' + id, texto: nom(id), entra: [[m, base * 2], ['esencia_rift', slot === 'armadura' ? 2 : 1]], oro: 80 + base * 25, sale: id, lvl: slot === 'armadura' ? 3 : 2 };
}
function arma(tier, c) {
  const id = `arma_${c.clase}_t${tier}`, m = mat[c.clase][0];
  if (tier === 1) return { id: 'fab_' + id, texto: nom(id), entra: [[m, 5]], oro: 60, sale: id, lvl: 3 };
  return { id: 'fab_' + id, texto: nom(id), entra: [[m, 10], ['esencia_rift', 3]], oro: 250, sale: id, lvl: 3 };
}
export function recetasDe(npc, c) {
  switch (npc) {
    case 'refinador': return recetasRefinador(c);
    case 'ayudante': return [pieza('casco', 1, c), pieza('perneras', 1, c), pieza('armadura', 1, c), arma(1, c)];
    case 'herrero': return [pieza('casco', 2, c), pieza('perneras', 2, c), pieza('armadura', 2, c)];
    case 'armero': return [arma(2, c)];
    default: return [];
  }
}

// ---- Pociones: su fuerza sube con la afinidad del alquimista ----
export function curaPocion(c) { return POTION_HEAL + (c.rescatados && c.rescatados.alquimista ? 12 * (nivelAfin(c, 'alquimista') - 1) : 0); }
export function manaPocion(c) { return MANA_POTION + (c.rescatados && c.rescatados.alquimista ? 12 * (nivelAfin(c, 'alquimista') - 1) : 0); }
export function precioPocion(c, tipo) {
  return tipo === 'mana' ? 34 : 28;   // precio fijo: la afinidad no da descuentos (decisión de Matías, 6-dic)
}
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
    { pide: [['hueso_antiguo', 5]], oro: 30, xp: 50, texto: 'El polvo de hueso es la base de mis tónicos. Tráeme 5 huesos antiguos.' },
    { pide: [['tela_rustica', 4]], oro: 30, xp: 50, texto: 'Necesito filtros de tela. Tráeme 4 de tela rústica.' }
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
export function encargoActual(c, npc) {
  const l = encargosDe(c, npc); if (!l.length) return null;
  const k = (c.encargos && c.encargos[npc]) || 0, vuelta = Math.floor(k / l.length), e = l[k % l.length];
  const m = 1;   // el encargo paga siempre lo mismo
  return Object.assign({}, e, { oro: Math.round(e.oro * m), xp: Math.round(e.xp * m), n: k });
}

// ---- Encantamientos del encantador: cada nivel de runa suma poder a la ranura (máximo +5) ----
export const RUNA_MAX = 5;
export { RUNA_BONO } from './items.js';
export function runaCosto(n) { return { esencia: 1 + n, oro: 60 + 40 * n }; }
