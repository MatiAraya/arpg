// ===== Misiones y diálogos que cambian según el avance del personaje =====
// Estado de la misión "cripta" en char.misiones.cripta:
//   'nueva' (no aceptada) → 'activa' (aceptada) → 'lista' (cofre del jefe abierto, falta avisar al alcalde) → 'entregada'
import { WEAPONS, CLASSES, ENEMY_TYPES, addXp } from '../config.js';
import { PISOS, MAX_PISO, TEMA_CLASE, pisoMaxEntrada, jefesDePiso, riftPurgado } from './pisos.js';
import { giveAndEquip, giveItem, takeItem, countItem } from '../inventory.js';
import { LIBRO_DE_CLASE, invSize } from './items.js';

export const REWARD_CRIPTA = { oro: 60, xp: 80 };

// ---- Tomo de técnica (9-dic): el maestro lo entrega al calmar el Corazón del Rift; sube UNA habilidad a nivel 2 ----
const TEXTO_TOMO = 'Léelo desde tu mochila (I) y elige una de tus técnicas: la llevará a un nivel nuevo, más fuerte y más rápida. Piénsalo bien, porque sirve para una sola.';
function darTomo(ch) {
  if (ch.misiones.tomoTec) return false;
  if (!giveItem(ch, 'tomo_tecnica')) return false;
  ch.misiones = Object.assign({}, ch.misiones, { tomoTec: true });
  return true;
}

const minis = (c, piso, n) => Array.from({ length: n }, (_, i) => !!(c.cripta.minis || {})[piso + ':' + i]).filter(Boolean).length;   // guardianes menores vencidos en un piso

export function estado(c) { return (c.misiones && c.misiones.cripta) || 'nueva'; }

// ---- Misiones del maestro de clase (después de la del alcalde) ----
// Se miden por HECHOS (lo que el personaje ya logró), no por el orden en que se aceptaron: quien avanza rápido
// también cobra. Solo se guarda char.misiones[id] = 'entregada' cuando el maestro entrega la recompensa.
export const KILLS_M1 = 15, KILLS_M2 = 45;
const kills3 = c => (c.cripta.kills || {})[3] || 0;
export const MISIONES = [
  { id: 'mt', titulo: 'El tomo de maestría', objetivo: 'Baja al piso 2: en una sala cercana a la entrada hay un tomo antiguo. Tráelo y léelo desde tu mochila (I) para dominar tu primera habilidad', oro: 40, xp: 100,
    hecho: c => !!c.cripta.tomo, nota: 'el tomo de maestría' },
  { id: 'm1', titulo: 'Cazar en el piso 3 (I)', objetivo: 'Mata ' + KILLS_M1 + ' criaturas en el piso 3. Quiero ver cómo te desenvuelves', oro: 150, xp: 600,
    hecho: c => kills3(c) >= KILLS_M1, nota: 'la primera caza del piso 3' },
  { id: 'seg', titulo: 'Tu segunda técnica', objetivo: 'Alcanza el nivel 5 y vuelve conmigo: te enseñaré tu segunda técnica', oro: 60, xp: 150,
    hecho: c => c.nivel >= 5, nota: 'el nivel 5' },
  { id: 'm2', titulo: 'Cazar en el piso 3 (II)', objetivo: 'Mata ' + KILLS_M2 + ' criaturas en el piso 3. Con eso estarás listo para los jefes del piso 4', oro: 300, xp: 1500,
    hecho: c => kills3(c) >= KILLS_M2, nota: 'la segunda caza del piso 3' },
  { id: 'm4', titulo: 'La llave del piso 5', objetivo: 'Vence a los 3 jefes del piso 4: cada uno guarda un fragmento de la llave. Tráemelos', oro: 160, xp: 600,
    hecho: c => countItem(c, 'llave_pieza') >= 3, nota: 'la llave del piso 5' },
  { id: 'm5', titulo: 'El corazón del Rift', objetivo: 'Baja al piso 5 y vence al Corazón del Rift para calmar la Cripta', oro: 250, xp: 600,
    hecho: c => !!c.cripta.limpia, nota: 'el corazón del Rift' },
  { id: 'm6', titulo: 'Los artesanos atrapados (I)', objetivo: 'Rescata a 3 artesanos atrapados en los pisos 6 a 10 (ayudante de herrero, alquimista y refinador)', oro: 200, xp: 500,
    hecho: c => ['ayudante', 'alquimista', 'refinador'].every(k => c.rescatados[k]), nota: 'los artesanos de los pisos 6 a 10' },
  { id: 'm7', titulo: 'Los artesanos atrapados (II)', objetivo: 'Rescata a los maestros de los pisos 11 a 15 (encantadora, herrero y armera)', oro: 600, xp: 1500,
    hecho: c => ['encantador', 'herrero', 'armero'].every(k => c.rescatados[k]), nota: 'los maestros de los pisos 11 a 15' }
];

function mEstado(c, id) { return (c.misiones && c.misiones[id]) || null; }
// Misión del maestro en curso (la primera no entregada), o null
export function misionActual(c) {
  if (estado(c) !== 'entregada' || !c.misiones.maestroIntro) return null;
  return MISIONES.find(m => mEstado(c, m.id) !== 'entregada') || null;
}
// Misiones no entregadas cuyo objetivo ya está cumplido (puede ser más de una si avanzaste por tu cuenta)
export function cumplidas(c) {
  return MISIONES.filter(m => mEstado(c, m.id) !== 'entregada' && m.hecho(c));
}
export function cumplida(c, m) { return m.hecho(c); }
function progreso(c, m) {
  if (m.id === 'seg') return ' (nivel ' + Math.min(c.nivel, 5) + '/5)';
  if (m.id === 'm1') return ' (' + Math.min(kills3(c), KILLS_M1) + '/' + KILLS_M1 + ')';
  if (m.id === 'm2') return ' (' + Math.min(kills3(c), KILLS_M2) + '/' + KILLS_M2 + ')';
  if (m.id === 'm4') return ' (' + Math.min(countItem(c, 'llave_pieza'), 3) + '/3)';
  if (m.id === 'm6') return ' (' + ['ayudante', 'alquimista', 'refinador'].filter(k => c.rescatados[k]).length + '/3)';
  if (m.id === 'm7') return ' (' + ['encantador', 'herrero', 'armero'].filter(k => c.rescatados[k]).length + '/3)';
  return '';
}

// Texto corto del seguimiento de misión (arriba a la derecha)
function seguimientoBase(c) {
  switch (estado(c)) {
    case 'nueva':    return 'Habla con el alcalde Edgar';
    case 'activa':   return (c.aprendidas.length ? '' : 'Abre tu mochila (I) y lee el libro del alcalde\n') + 'Misión: Recuperar el equipo de la guardia\nVence a los 3 guardianes menores (' + minis(c, 1, 3) + '/3) y al jefe del piso 1, y abre su cofre';
    case 'lista':    return 'Misión: Recuperar el equipo de la guardia\nVuelve con el alcalde Edgar';
  }
  if (!c.misiones.maestroIntro) return 'Habla con tu maestro: ' + CLASSES[c.clase].maestro;
  const m = misionActual(c);
  if (!m) return '';
  return 'Misión: ' + m.titulo + '\n' + (cumplidas(c).length ? 'Vuelve con ' + CLASSES[c.clase].maestro : m.objetivo + progreso(c, m));
}

export function seguimiento(c) {
  let t = seguimientoBase(c);
  if (c.misiones.tiendaMis === 'activa') t += (t ? '\n' : '') + (countItem(c, 'caja_mercader') ? 'Misión del alcalde: lleva la caja de caudales a Tobías, en el mercado' : 'Misión del alcalde: vence al jefe del piso 2\n(se quedó con la caja de caudales de Tobías)');
  else if (c.misiones.mt === 'entregada' && !c.misiones.tienda && !c.misiones.tiendaMis) t += (t ? '\n' : '') + 'Habla con el alcalde Edgar: tiene un asunto para ti';
  if (c.nivel >= 5 && c.misiones.maestroIntro && (c.misiones || {}).seg !== 'entregada') t += (t ? '\n' : '') + 'Nivel 5: tu maestro te enseñará tu segunda técnica';
  if (countItem(c, 'tomo_tecnica')) t += (t ? '\n' : '') + 'Lee el tomo de técnica (I) y elige qué habilidad subir a nivel 2';
  if (infoNueva(c)) t += (t ? '\n' : '') + (c.misiones.expedHola ? 'Ismael tiene información nueva para ti' : 'Visita a Ismael, el expedicionario: tiene algo que contarte');
  if (c.misiones.expedHola && estado(c) === 'entregada' && minis(c, 1, 3) < 3) t += (t ? '\n' : '') + 'Consejo de Ismael: caza a los 3 guardianes del piso 1 (' + minis(c, 1, 3) + '/3); cada uno suelta una pieza de equipo';
  return t;
}

// ---- El Expedicionario: cuenta lo que sabe del mundo a medida que cumples cosas (conocimiento, no afinidad por encargos) ----
// ¿Venciste al jefe principal del piso p? (bajar ya no lo exige, así que no basta con 'completado')
const hecho = (c, p) => !!(((c.cripta || {}).pisos || {})[p] || {}).completo;
const limpio = (c, p, n) => Array.from({ length: n }, (_, i) => !!(c.cripta.minis || {})[p + ':' + i]).every(Boolean) && hecho(c, p);
export const INFO_EXP = [
  { id: 'loot', cond: c => limpio(c, 2, 2), pista: 'Limpia por completo el piso 2: vence a sus dos guardianes menores y a su jefe.',
    resumen: 'Cualquier jefe puede soltar equipo. El arma es de cualquier vocación, aunque cada jefe favorece una. Más profundo, mejor; un supremo siempre suelta algo.',
    lines: ['Veo que limpiaste el piso 2 entero. Eso te da derecho a saber cómo funciona el botín de los jefes.',
      'En cada piso hay tres clases de jefe: uno que pelea de cerca, un tirador y un hechicero. Cualquier jefe puede soltar equipo. El arma es de cualquier vocación, aunque cada jefe favorece una; yo te digo cuál cuando me preguntes por su piso. Cascos, armaduras y perneras los suelta cualquiera.',
      'Es poco frecuente, y los guardianes sueltan menos que los jefes. Más profundo, mejor; un supremo siempre suelta algo. Hay que insistir.'] },
  { id: 'caza', cond: c => ((c.cripta.kills || {})[3] || 0) >= 45, pista: 'Caza muchas criaturas en el piso 3 (unas 45).',
    resumen: 'Al principio manda el nivel y al final el equipo: cazar criaturas te hace más fuerte que cualquier arma.',
    lines: ['Has cazado a media cripta. Te cuento lo que aprendí en la ruta: al principio, el poder viene de tus niveles. Cada criatura que cae te acerca a uno.',
      'Más adelante, cuando los niveles rinden menos, el poder viene del equipo. Por eso los jefes de los pisos profundos sueltan cosas tan buenas.'] },
  { id: 'llave', cond: c => hecho(c, 4), pista: 'Vence a los tres jefes del piso 4.',
    resumen: 'La llave del piso 5 se forja con tres fragmentos; el piso 5 es el corazón del Rift, con tres guardianes y un jefe final.',
    lines: ['Tres jefes y tres fragmentos: así sellaron el piso 5 los que levantaron este pueblo. Nadie baja sin la llave completa.',
      'Abajo está el corazón del Rift, custodiado por tres guardianes y un jefe final. Entra bien equipado: es una zona enorme y llena de criaturas.'] },
  { id: 'rift', cond: c => !!c.cripta.limpia, pista: 'Calma el corazón del Rift, en el piso 5.',
    resumen: 'Con el Rift purgado, los pisos 1 a 5 quedan igual pero más claros, sin no-muertos: solo duendes y orcos que dejan trofeos baratos para vender. Los materiales de verdad están más abajo, donde el Rift sigue corrompido hasta vencer a los supremos de los pisos 10 y 15. Hay más Rifts en el mundo y más pueblos nacidos a su alrededor.',
    lines: ['Calmaste el Rift. Lo que eso significa: los no-muertos de los pisos 1 a 5 desaparecen. La cripta queda igual, pero más clara, y la habitan criaturas comunes: duendes y orcos que solo dejan trofeos baratos, que Tobías compra por unas monedas. Ojo: solo se limpió hasta el piso 5. Más abajo el Rift sigue corrompido y lleno de no-muertos; se limpia por partes, venciendo al supremo de los pisos 10 y 15.',
      'Pero este no es el único Rift. En mis viajes he visto otros, y pueblos enteros levantados a su alrededor, cada uno con su propia gente y sus propios recursos. Algún día querrás conocerlos.'] }
];
// ---- Logros de exploración: al descubrir el 100 % del mapa de un piso (c.logros['explora' + piso]), Ismael da información NUEVA y útil:
//  qué suelta cada guardián/jefe de ESE piso (y para qué clase), aunque ya estén vencidos, para poder volver a cazarlos si falta equipo.
// Ismael no da porcentajes: solo dice a qué vocación favorece cada jefe (Matías, 9-dic)
const VOCACION = { guerrero: 'guerreros', arquero: 'arqueros', mago: 'magos' };
const afinidad = (c, j) => { const cl = TEMA_CLASE[j.tema]; return cl ? 'favorece a los ' + VOCACION[cl] + (cl === c.clase ? ' ¡te conviene!' : '') : 'no favorece a nadie en particular'; };
const PIEZA_P1 = { casco_cripta: 'siempre suelta el casco de la cripta', armadura_cripta: 'siempre suelta la armadura de la cripta', perneras_cripta: 'siempre suelta las perneras de la cripta' };
const TACTICA = {
  1: ['El jefe del piso 1 es un caballero oscuro que embiste y lanza cadenas: si te alcanzan, te arrastran y te aturden. Muévete de lado o salta con el espacio, y castígalo cuando falle. De los guardianes, el tirador marca su tiro con una línea: sal de ella.'],
  2: ['El jefe del piso 2 es un coloso que escupe ácido y levanta zombis menores. No los dejes acumularse. El Tirador de hueso guarda distancia: si lo persigues, te llueven flechas; mira el suelo y sal de los círculos.'],
  3: ['El jefe del piso 3 es un ogro: golpea fuerte, embiste y da pisotones que lanzan un anillo de ondas. El Chamán mayor lanza orbes lentos y se teletransporta si lo acorralas. Este piso es el mejor sitio para cazar y subir de nivel.'],
  4: ['En el piso 4 hay tres jefes en salas distintas: uno pelea de cerca, otro es hechicero y otro dispara de lejos. Cada uno guarda un fragmento de la llave del piso 5: ve por ellos de a uno.'],
  5: ['El piso 5 es el corazón del Rift: enorme, con tres guardianes (uno de cada tipo) y el Corazón al final, un jefe supremo que mezcla de todo. Si lo vences, la corrupción se va de los pisos 1 a 5 y se abre el camino al 6.']
};
// Con el Rift purgado, los pisos 1 y 2 ya no tienen no-muertos: los jefes son orcos con los mismos ataques
const TACTICA_PURGADO = {
  1: ['El jefe del piso 1 ahora es un caudillo orco, pero pelea igual: embiste y lanza cadenas que te arrastran y te aturden. Muévete de lado o salta con el espacio, y castígalo cuando falle. De los guardianes, el tirador marca su tiro con una línea: sal de ella.'],
  2: ['El jefe del piso 2 ahora es un ogro de la ciénaga que escupe ácido y llama a su banda de duendes. No los dejes acumularse. El Tirador orco guarda distancia: si lo persigues, te llueven flechas; mira el suelo y sal de los círculos.']
};
// Lo que suelta un guardián (mini) o un jefe del piso p, dicho para el jugador c
function lootDe(c, p, j) {
  const nom = j.nombre || (ENEMY_TYPES[j.t] || {}).nombre || 'Jefe';
  if (p === 1) return (j.mini || riftPurgado(c, p) ? nom : 'Caballero oscuro') + (j.mini ? ': ' + PIEZA_P1[j.drop] + ' (solo la primera vez)' : ': guarda el arma de la guardia en el cofre del fondo');
  if (p <= 5) return nom + ': ' + afinidad(c, j);
  return nom + (j.escolta ? ' (sub jefe): algo de materiales' : ': esencia del Rift y materiales') + (j.artesano ? '; vigila al artesano atrapado' : '');
}
// Versión corta para las páginas de Ismael (que quepa en el cuadro de diálogo)
function lootCorto(c, p, j) {
  if (p === 1 || p > 5) return lootDe(c, p, j);
  const nom = j.nombre || (ENEMY_TYPES[j.t] || {}).nombre || 'Jefe';
  return nom + ': ' + afinidad(c, j);
}
function paginas(cab, filas) {
  const out = [];
  for (let i = 0; i < filas.length; i += 3) out.push((i === 0 ? cab + '\n' : '') + filas.slice(i, i + 3).map(f => '• ' + f).join('\n'));
  return out;
}
// Información SOLO del piso elegido: qué suelta cada guardián y jefe (aunque ya los hayas vencido: se pueden volver a cazar)
const lineasExplora = p => c => {
  const jefes = jefesDePiso(c, p);   // con el Rift purgado, los jefes tienen otro nombre
  const cab = p === 1 ? 'Lo que suelta cada guardián y jefe del piso 1:' : p <= 5 ? 'Los jefes del piso ' + p + ':' : 'Sub jefes y jefes del piso ' + p + ':';
  const out = paginas(cab, jefes.map(j => lootCorto(c, p, j)));
  out.push((p >= 2 && p <= 5 ? 'Cualquier jefe puede soltar equipo. El arma es de cualquier vocación, aunque cada jefe favorece una: la que te dije arriba. Más profundo, mejor; un supremo siempre suelta algo. ' : '') + 'Vuelven a aparecer con el tiempo, así que puedes cazarlos otra vez. Te dejé el nombre de cada uno anotado en el mapa grande del piso (tecla M o botón Mapa, dentro de la cripta).');
  return out;
};
const explora = p => ({ id: 'explora' + p, cond: c => !!(c.logros && c.logros['explora' + p]), pista: 'Explora el piso ' + p + ' por completo (descubre todo el mapa).', lines: lineasExplora(p) });
for (let p = 1; p <= 15; p++) INFO_EXP.push(explora(p));
const infoNueva = c => INFO_EXP.find(i => !infoSabida(c, i.id) && i.cond(c));
const infoSabida = (c, id) => !!((c.misiones && c.misiones.exped) || []).includes(id);
const exploradoPiso = (c, p) => !!(c.logros && c.logros['explora' + p]);

// Pisos de los que Ismael puede hablar: los mismos que ofrece la entrada de la cripta
export function pisosAbiertos(c) {
  return pisoMaxEntrada(c);
}
// Pisos cuyos guardianes y jefes Ismael ya anotó en el mapa (c.cripta.marcas[piso], queda en el guardado).
// También cuenta si te lo había contado antes de que existieran las marcas.
export const pisoAnotado = (c, p) => !!(((c.cripta && c.cripta.marcas) || {})[p] || infoSabida(c, 'explora' + p));
// Etiqueta de un guardián/jefe para el mapa: solo su nombre (qué suelta lo cuenta Ismael; hay que recordarlo)
export function etiquetaJefe(c, p, j) {
  return { texto: p === 1 && !j.mini && !riftPurgado(c, p) ? 'Caballero oscuro' : j.nombre || (ENEMY_TYPES[j.t] || {}).nombre || 'Jefe' };
}

// ---- Cómo vas en un piso (una sola página, compacta) ----
const GUARDIANES = { 1: 3, 2: 2, 3: 2, 5: 3 };   // guardianes menores por piso
function estadoPisoExp(c, p) {
  const cr = c.cripta, out = [], g = GUARDIANES[p];
  if (g) { const n = minis(c, p, g); out.push('Guardianes ' + n + '/' + g + (n >= g ? ' ✓' : '')); }
  if (p === 2) out.push(cr.tomo ? 'Tomo de maestría ✓' : 'Tomo de maestría: en una sala cerca de la entrada');
  if (p === 3) { const k = Math.min(kills3(c), KILLS_M2); out.push('Caza ' + k + '/' + KILLS_M2 + (k >= KILLS_M2 ? ' ✓' : '')); }
  if (p === 5) out.push(cr.limpia ? 'Corazón del Rift calmado ✓' : 'Corazón del Rift sin vencer');
  else if (p === 4) out.push(hecho(c, 4) ? 'Los 3 jefes vencidos ✓' : 'Jefes: faltan fragmentos de la llave');
  else out.push(hecho(c, p) ? 'Jefe vencido ✓' : 'Jefe sin vencer');
  const medido = (cr.explPct || {})[p], pc = exploradoPiso(c, p) ? 100 : Math.min(99, medido || 0);
  out.push(!exploradoPiso(c, p) && !medido ? 'Explorado: sin medir (entra y se actualiza)' : 'Explorado ' + pc + ' %' + (pc >= 100 ? ' ✓' : ''));
  return 'Así vas en el piso ' + p + ':\n' + out.join('   ·   ');
}
// Lo que Ismael cuenta al elegir un piso en su menú; al cerrar, anota los jefes en el mapa de ese piso
function infoPiso(c, p) {
  const lines = [estadoPisoExp(c, p)], exp = exploradoPiso(c, p);
  if (exp) lines.push(...lineasExplora(p)(c));
  else lines.push('Cuando recorras este piso entero, te cuento qué suelta cada guardián y jefe y te los anoto en el mapa.');
  const tac = (riftPurgado(c, p) && TACTICA_PURGADO[p]) || TACTICA[p];
  if (!hecho(c, p) && tac) lines.push(...tac);
  return { lines, onClose(ch) {
    if (!exp) return false;
    ch.cripta.marcas = Object.assign({}, ch.cripta.marcas, { [p]: true });
    if (!infoSabida(ch, 'explora' + p)) ch.misiones = Object.assign({}, ch.misiones, { exped: (ch.misiones.exped || []).concat('explora' + p) });
    return true;
  } };
}
// Menú de Ismael: un botón por piso abierto (en dorado los que tienen información nueva) y "Nada más"
function menuExp(c, pregunta) {
  const opciones = [];
  for (let p = 1; p <= pisosAbiertos(c); p++) opciones.push({ texto: 'Piso ' + p, piso: p, nuevo: exploradoPiso(c, p) && !infoSabida(c, 'explora' + p), elegir: ch => infoPiso(ch, p) });
  opciones.push({ texto: 'Nada más', salir: true });
  return { pregunta, opciones, despues: ch => menuExp(ch, '¿Algo más? ¿De qué otro piso quieres saber?') };
}

// Cada función devuelve { lines, onClose(char) → true si hay que refrescar la pantalla }
export const DIALOGOS = {
  expedicionario(c) {
    const ms = c.misiones || {}, sabidas = ms.exped || [];
    const menu = menuExp(c, '¿De qué piso de la cripta quieres saber?');
    if (!ms.expedHola) return { lines: [
      'Me llamo Ismael. Soy expedicionario: llevo años recorriendo Rifts y los pueblos que nacen a su alrededor.',
      'Pregunta lo que quieras de la cripta, pero solo cuento lo que me consta. Cuando cumplas cosas notables ahí abajo, vuelve a verme y te cuento lo que he aprendido sobre el mundo.',
      'Por ejemplo: si limpias por completo el piso 2, te explico cómo funciona el botín de los jefes. Y cuando explores un piso entero, pregúntame por él: te digo qué suelta cada guardián y jefe, y te los anoto en el mapa.',
      ...(estado(c) === 'entregada' && minis(c, 1, 3) < 3 ? ['Y un consejo: en el piso 1 hay tres guardianes menores, en salas apartadas. Cada uno suelta una pieza de equipo (casco, armadura y perneras). Cázalos antes de bajar.'] : [])
    ], onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { expedHola: true, exped: ch.misiones.exped || [] }); return true; }, menu };
    // Novedades generales (botín, caza, llave, Rift): primero eso, después el menú de pisos
    const nueva = INFO_EXP.find(i => !i.id.startsWith('explora') && !sabidas.includes(i.id) && i.cond(c));
    if (nueva) return { lines: nueva.lines, onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { exped: (ch.misiones.exped || []).concat(nueva.id) }); return true; }, menu };
    const nuevos = menu.opciones.filter(o => o.nuevo).map(o => o.piso);
    menu.pregunta = nuevos.length
      ? 'Supe que recorriste entero ' + (nuevos.length > 1 ? 'los pisos ' + nuevos.slice(0, -1).join(', ') + ' y ' + nuevos[nuevos.length - 1] : 'el piso ' + nuevos[0]) + '. Pregúntame y te cuento qué suelta cada guardián y jefe, y te los anoto en el mapa.'
      : 'Qué bueno verte. ¿De qué piso de la cripta quieres saber?';
    return { lines: [], menu };
  },
  mercader(c) {
    const ms = c.misiones || {};
    if (estado(c) === 'entregada') {
      if (ms.tiendaMis === 'activa' && countItem(c, 'caja_mercader')) return { lines: [
        '¡Mi caja de caudales! Y con los sellos intactos... Te debo una grande.',
        'Con esto reabro hoy mismo. Te compraré lo que traigas de la cripta y te venderé pociones. Toma 50 monedas por las molestias.'
      ], onClose(ch) { takeItem(ch, 'caja_mercader', 1); ch.misiones = Object.assign({}, ch.misiones, { tienda: true, tiendaMis: 'entregada' }); ch.oro += 50; addXp(ch, 100); return true; } };
      if (ms.tiendaMis === 'activa') return { lines: [
        'Mi caja de caudales sigue en el piso 2 de la cripta: el jefe de ese piso se la quedó. Edgar ya sabe de esto.',
        'Sin ella no puedo abrir la tienda ni pagarte. Tráemela cuando lo venzas.'
      ] };
      return { lines: [
        'Perdona el desorden. Mi puesto está casi vacío: los saqueadores se llevaron todo, y mi caja de caudales quedó en la cripta cuando huí.',
        'Sin esa caja no puedo abrir ni pagar a nadie. El alcalde Edgar sabe dónde está: él te avisará cuando estés listo para ir por ella.'
      ] };
    }
    return { lines: [
      'Mi puesto está casi vacío... los saqueadores se llevaron todo.',
      'Habla primero con el alcalde Edgar: cuando la cripta esté más tranquila, hablaremos de reabrir.'
    ] };
  },
  alcalde(c) {
    const s = estado(c);
    if (s === 'nueva') return {
      lines: [
        'Bienvenido, forastero. Qué mala hora para llegar... Este pueblo fue mucho más grande en otros tiempos.',
        'Toma esta arma vieja, es lo único que me queda en el arsenal. Está oxidada y apenas sirve, pero algo es algo.',
        'El buen equipo de la guardia del pueblo lo guardamos en la cripta, al norte, junto a la muralla, bajo tierra. Hace poco las criaturas se lo apropiaron: tres guardianes menores cargan el casco, la armadura y las perneras, y un jefe custodia en su cofre el arma de la guardia.',
        'Yo ya no estoy para esas cosas. Si los vences, todo ese equipo es tuyo: te lo debo.',
        'Toma también este libro. Es una técnica de combate de tu oficio. Ábrelo en tu mochila (tecla I) y léelo. Por ahora la dominarás solo a medias; tu maestro sabrá cómo perfeccionarla.',
        'Ve con cuidado: ahí abajo no se perdona. Misión aceptada: recuperar el equipo de la guardia.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { cripta: 'activa', libro: true }); giveItem(ch, LIBRO_DE_CLASE[ch.clase]); return true; }
    };
    if (s === 'activa') return { lines: [
      'El equipo sigue allá abajo. Los tres guardianes menores están en salas apartadas, y el jefe lo encontrarás mucho más lejos, al fondo.',
      'Llevas ' + minis(c, 1, 3) + ' de 3 guardianes vencidos. ' + (hecho(c, 1) ? 'Ya venciste al jefe: te falta abrir su cofre y volver.' : 'Después deberás vencer al jefe y abrir su cofre.')
    ] };
    if (s === 'lista') return {
      lines: [
        '¡Lo lograste! Recuperaste el equipo de la guardia, y por ahora esas criaturas no se acercarán al pueblo.',
        'Toma ' + REWARD_CRIPTA.oro + ' monedas por las molestias.',
        'Ahora debes saber la verdad, porque ya eres parte de este pueblo: la cripta no es una cripta cualquiera. Es un Rift, una grieta que nunca deja de producir criaturas.',
        'Este pueblo se levantó alrededor de ella a propósito. De lo que sale de ahí sacamos cuero, hierro y oro: es lo que nos mantiene en pie.',
        'Pero un Rift hay que limpiarlo. Si nadie lo hace, las criaturas se desbordan: hoy se apropiaron del equipo de la guardia, mañana serán hordas por los caminos y contra las murallas.',
        'Por eso algún día necesitaremos una guardia, o alguien de confianza, que lo mantenga a raya. Y no es el único Rift del mundo; dicen que hay otros, con otros pueblos nacidos a su alrededor.',
        'Y no te quedes solo conmigo. Recorre el pueblo y habla con cada uno: tu maestro tiene mucho que enseñarte y encargos para ti; Tobías, en el mercado, necesita ayuda para volver a abrir su puesto; e Ismael, el expedicionario, sabe cosas del mundo que nadie más sabe.',
        'Cada uno tiene algo pendiente, y de lo que hagas por ellos depende cómo se levante este pueblo y hasta dónde llegue tu viaje. Empieza por tu maestro: te está esperando.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { cripta: 'entregada' }); ch.oro += REWARD_CRIPTA.oro; addXp(ch, REWARD_CRIPTA.xp); return true; }
    };
    const ms = c.misiones || {};
    if (ms.mt === 'entregada' && !ms.tienda) {   // el maestro te manda de vuelta con el alcalde: el jefe del piso 2 tiene la caja de Tobías
      if (!ms.tiendaMis) return { lines: [
        'Qué bueno verte. Tu maestro me contó que ya dominas tu técnica, y me alegra: necesito pedirte un favor más.',
        'Tobías, el mercader, perdió su caja de caudales en la cripta cuando huyó. Sin ella no puede reabrir su puesto, y sin comercio este pueblo no se levanta.',
        'El jefe del piso 2, un coloso putrefacto que escupe ácido y levanta zombis menores, se la quedó. Véncelo y llévale la caja a Tobías.',
        'Con su puesto abierto podrás vender lo que saques de la cripta y comprar pociones. Misión aceptada: la caja de Tobías.'
      ], onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { tiendaMis: 'activa' }); return true; } };
      if (countItem(c, 'caja_mercader')) return { lines: ['¡Tienes la caja de Tobías! Llévasela cuanto antes, al mercado: está esperando para reabrir.'] };
      return { lines: [
        'El jefe del piso 2 aún tiene la caja de Tobías. Véncelo, recoge la caja del suelo y llévasela a él, en el mercado.',
        hecho(c, 2) ? 'Ya lo venciste antes, pero la caja solo cae mientras esta misión está activa: tendrás que bajar y vencerlo otra vez.' : 'Es un jefe duro: baja bien equipado y con pociones.'
      ] };
    }
    // Después de la primera misión: lo que dice el alcalde cambia con el avance (sin prometer reconstrucción todavía)
    const conArtesanos = Object.keys(c.rescatados || {}).some(k => c.rescatados[k]);
    const lines = (c.rescatados || {}).herrero ? ['¿Viste la herrería? Es la primera casa que levantamos en años. Con oro y materiales podremos reconstruir más.', 'Pero no bajes la guardia: más abajo la corrupción sigue, y el Rift no deja de producir criaturas.']
      : conArtesanos ? ['Vuelve a sonar un yunque en el pueblo. Cada oficio que regresa nos hace más fuertes.', 'Pero no bajes la guardia: más abajo la corrupción sigue, y el Rift no deja de producir criaturas.']
      : c.cripta.limpia ? ['Gracias a ti el Rift se calmó: arriba ya no salen no-muertos, y la gente vuelve a dormir tranquila.', 'Pero más abajo la corrupción sigue. Si descuidamos el Rift, las criaturas vuelven con fuerza.']
      : ['El pueblo respira mejor desde que recuperaste el equipo de la guardia, pero el Rift sigue corrupto.', 'Si lo descuidamos, las criaturas vuelven con fuerza. Mantenerlo limpio es lo que protege al pueblo.'];
    if (ms.mt !== 'entregada' && !ms.tienda) lines.push('Sé lo de la caja de Tobías. Todavía no estás listo para el piso 2: termina primero lo que te pida tu maestro y te diré cómo recuperarla.');
    return { lines };
  },
  maestro(c, C) {
    if (estado(c) !== 'entregada') {
      if (!hecho(c, 1)) return { lines: [
        'Soy ' + C.maestro + '. Con esa arma oxidada no durarás mucho ahí abajo.',
        'Habla con el alcalde Edgar: el equipo de la guardia está en la cripta, custodiado por tres guardianes menores y un jefe. Con ese equipo sí podrás enfrentarte a lo que sigue.'
      ] };
      return { lines: estado(c) === 'lista' ? [
        'Veo que venciste al jefe de la cripta. Bien.',
        'Ve a hablar con el alcalde Edgar y cuéntale. Después hablamos.'
      ] : [
        'Veo que venciste al jefe de la cripta. Bien, pero no olvides abrir su cofre: ahí está el arma de la guardia.',
        'Después ve con el alcalde Edgar y cuéntale. Entonces hablamos.'
      ] };
    }
    if (!c.misiones.maestroIntro) return {
      lines: [
        'Soy ' + C.maestro + '. Edgar me contó que recuperaste el equipo de la guardia de la cripta. Eso ya dice algo de ti.',
        'Supongo que él ya te habló del Rift, esa grieta que produce criaturas sin parar. Te cuento lo que seguramente no te dijo: este pueblo está medio en ruinas por las raids que salieron de ahí.',
        'Y hubo un Rift break: cuando eso pasa, la esencia del Rift se corrompe. Por eso la cripta está llena de no-muertos. Hay que exterminarlos para que vuelva a la normalidad.',
        'La cripta tiene muchos pisos y puedes bajar cuando quieras: la escalera suele estar en una sala apartada del fondo. En cada piso hay tres jefes, uno que pelea de cerca, un tirador y un hechicero; vencerlos es cosa tuya, pero son los que sueltan el buen equipo.',
        'Hay pasos sellados. El piso 5 pide una llave de tres fragmentos: los tres jefes del piso 4 guardan uno cada uno; tráemelos y yo la forjo. Y desde el 5, cada cinco pisos manda un jefe supremo: hasta que lo vences, no se baja más.',
        'Te daré encargos para que crezcas y te ayudaré a dominar tu técnica. El buen equipo no te lo regalo yo: lo sueltan los jefes de la cripta. Primera tarea: ' + MISIONES[0].titulo + '. ' + MISIONES[0].objetivo + '.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { maestroIntro: true }); return true; }
    };
    // Tomo de técnica: quien calmó el Rift antes de que existiera (o no tenía espacio en la mochila) lo recibe ahora
    if (mEstado(c, 'm5') === 'entregada' && !c.misiones.tomoTec) return {
      lines: [
        'Espera, antes de seguir. Cuando el Corazón del Rift cayó, dejó un resto de esencia pura, ya sin corrupción. La recogí y la até a este tomo.',
        TEXTO_TOMO,
        ...(c.inventario.length >= invSize(c) && !countItem(c, 'tomo_tecnica') ? ['Pero tu mochila está llena. Haz espacio y vuelve por él.'] : [])
      ],
      onClose(ch) { return darTomo(ch); }
    };
    const m = misionActual(c);
    if (!m) return { lines: [
      'Has hecho todo lo que podía pedirte por ahora. Gana experiencia y sigue limpiando la cripta.',
      'Más adelante habrá nuevas misiones y habilidades que enseñarte.'
    ] };
    const hechas = cumplidas(c);
    if (!hechas.length) return { lines: [
      'Misión: ' + m.titulo + '. ' + m.objetivo + progreso(c, m) + '.',
      'Vuelve cuando lo tengas.'
    ] };
    // Entrega (una o varias a la vez, si el jugador avanzó por su cuenta)
    const oro = hechas.reduce((n, x) => n + x.oro, 0), xp = hechas.reduce((n, x) => n + x.xp, 0);
    const lines = [];
    if (hechas.length === 1) {
      const textos = {
        mt: 'Lo encontraste. Ese tomo te llevará más lejos de lo que crees: léelo con calma y tu técnica quedará completa.',
        seg: 'Nivel 5: ya puedes con más. Te enseño tu segunda técnica: ' + CLASSES[c.clase].skills[1].nombre + '. Ya la tienes en tu barra de habilidades, lista para usar.',
        m1: 'Quince menos. Te mueves bien, pero aún queda trabajo en ese piso.',
        m2: 'Cuarenta y cinco. Ya sabes lo que es cazar de verdad: cada criatura que cae te hace más fuerte. Con eso podrás con los jefes del piso 4.',
        m4: 'Las tres piezas encajan. Esa llave abre el piso 5 de la cripta, un lugar muy peligroso. Prepárate antes de bajar.',
        m5: 'Lo sentí desde aquí: el Rift se calmó. Veo que trajiste hierro, cuero y tela del Corazón: son los materiales con los que se forja todo. Más abajo, las criaturas y sus jefes los sueltan; los pisos de arriba, ya sin no-muertos, quedan para duendes y orcos que solo dejan trofeos baratos. Pero no te confíes: del piso 6 hacia abajo la corrupción sigue, y se limpia por partes. Con el pueblo en pie podrás fabricar tu equipo y mejorarlo; ahí se abre un mundo nuevo.',
        m6: 'Bruno, Elena y Nico ya trabajan en el pueblo. Hazles encargos para ganar su confianza: con el tiempo te ofrecerán mejores recetas y pociones más potentes.',
        m7: 'Gorm, Lyra y Kara... Con ellos el pueblo vuelve a ser un lugar con oficios de verdad. Hay mucho por forjar.'
      };
      lines.push(textos[hechas[0].id]);
    } else {
      lines.push('Veo que ya avanzaste por tu cuenta: ' + hechas.map(x => x.nota).join(', ') + '.');
      lines.push('No sabía que ibas tan rápido... pero no puedo no darte las recompensas que tenía planeadas para ti.');
    }
    if (hechas.some(x => x.id === 'm5')) lines.push('Y hay algo más: al caer, el Corazón dejó un resto de esencia pura, ya sin corrupción. La recogí y la até a un tomo para ti. ' + TEXTO_TOMO);
    if (hechas.some(x => x.id === 'm5') && c.inventario.length >= invSize(c)) lines.push('El tomo te lo guardo: tu mochila está llena. Haz espacio y vuelve a hablarme.');
    lines.push('Toma ' + oro + ' monedas.');
    if (hechas.some(x => x.id === 'mt') && !c.misiones.tienda && !c.misiones.tiendaMis) lines.push('Antes de seguir, ve a ver al alcalde Edgar: tiene un asunto pendiente en el piso 2 que ahora sí puedes cumplir.');
    const pendientes = MISIONES.filter(x => mEstado(c, x.id) !== 'entregada' && !hechas.includes(x));
    if (pendientes.length) lines.push('Siguiente tarea: ' + pendientes[0].titulo + '. ' + pendientes[0].objetivo + '.');
    else lines.push('Con esto ya no me queda nada que pedirte por ahora.');
    return {
      lines,
      onClose(ch) {
        hechas.forEach(x => {
          if (x.id === 'seg') { const sk = CLASSES[ch.clase].skills[1]; if (sk && !ch.aprendidas.includes(sk.id)) ch.aprendidas.push(sk.id); }   // a nivel 5 el maestro enseña la segunda técnica
          if (x.id === 'm4') { takeItem(ch, 'llave_pieza', 3); ch.cripta.piso5 = true; }
          if (x.id === 'm5') darTomo(ch);   // si la mochila está llena, se lo da en la próxima visita
        });
        ch.oro += oro; addXp(ch, xp);
        const ms = Object.assign({}, ch.misiones);
        hechas.forEach(x => { ms[x.id] = 'entregada'; });
        ch.misiones = ms;
        return true;
      }
    };
  }
};
