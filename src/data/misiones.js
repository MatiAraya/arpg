// ===== Misiones y diálogos que cambian según el avance del personaje =====
// Estado de la misión "cripta" en char.misiones.cripta:
//   'nueva' (no aceptada) → 'activa' (aceptada) → 'lista' (jefe vencido, falta avisar al alcalde) → 'entregada'
import { WEAPONS, CLASSES, addXp } from '../config.js';
import { giveAndEquip, takeItem, countItem } from '../inventory.js';

export const REWARD_CRIPTA = { oro: 60, xp: 80 };

export function estado(c) { return (c.misiones && c.misiones.cripta) || 'nueva'; }

// ---- Misiones del maestro de clase (después de la del alcalde) ----
// Estado en char.misiones[id]: 'activa' → 'lista' → 'entregada'. Cada una se abre al entregar la anterior.
export const HUESOS_M3 = 6;
export const MISIONES = [
  { id: 'm1', titulo: 'El casco del guardián', objetivo: 'Baja al piso 2, vence a su jefe y abre su cofre', oro: 50, xp: 100 },
  { id: 'm2', titulo: 'La armadura caída', objetivo: 'Baja al piso 3, vence a su jefe y abre su cofre', oro: 70, xp: 160 },
  { id: 'm3', titulo: 'Huesos para las perneras', objetivo: 'Reúne ' + HUESOS_M3 + ' huesos antiguos (los sueltan las criaturas de los pisos 2 y 3)', oro: 40, xp: 120 },
  { id: 'm4', titulo: 'La llave del piso 5', objetivo: 'Vence a los 3 jefes del piso 4 y reúne las 3 piezas de la llave', oro: 120, xp: 300 }
];

function mEstado(c, id) { return (c.misiones && c.misiones[id]) || null; }
// Misión del maestro en curso (la primera no entregada), o null
export function misionActual(c) {
  if (estado(c) !== 'entregada' || !c.misiones.maestroIntro) return null;
  return MISIONES.find(m => mEstado(c, m.id) !== 'entregada') || null;
}
// ¿Ya cumpliste lo que pide? (m3 y m4 se miden con lo que llevas en la mochila)
export function cumplida(c, m) {
  if (m.id === 'm3') return countItem(c, 'hueso_antiguo') >= HUESOS_M3;
  if (m.id === 'm4') return countItem(c, 'llave_pieza') >= 3;
  return mEstado(c, m.id) === 'lista';
}
function progreso(c, m) {
  if (m.id === 'm3') return ' (' + Math.min(countItem(c, 'hueso_antiguo'), HUESOS_M3) + '/' + HUESOS_M3 + ')';
  if (m.id === 'm4') return ' (' + Math.min(countItem(c, 'llave_pieza'), 3) + '/3)';
  return '';
}

// Texto corto del seguimiento de misión (arriba a la derecha)
export function seguimiento(c) {
  switch (estado(c)) {
    case 'nueva':    return 'Habla con el alcalde Edgar';
    case 'activa':   return 'Misión: Recuperar tu arma\nVence a la criatura de la cripta y abre su cofre';
    case 'lista':    return 'Misión: Recuperar tu arma\nVuelve con el alcalde Edgar';
  }
  if (!c.misiones.maestroIntro) return 'Habla con tu maestro: ' + CLASSES[c.clase].maestro;
  const m = misionActual(c);
  if (!m) return '';
  const lista = cumplida(c, m);
  return 'Misión: ' + m.titulo + '\n' + (lista ? 'Vuelve con ' + CLASSES[c.clase].maestro : m.objetivo + progreso(c, m));
}

// Cada función devuelve { lines, onClose(char) → true si hay que refrescar la pantalla }
export const DIALOGOS = {
  alcalde(c) {
    const s = estado(c);
    if (s === 'nueva') return {
      lines: [
        'Bienvenido, forastero. Qué mala hora para llegar... Este pueblo fue mucho más grande en otros tiempos.',
        'Te tenía preparada un arma para que pudieras defenderte. La guardaba en mi casa, junto a la plaza.',
        'Anoche una criatura salió de la cripta, al este, y se la llevó. Se metió con ella bajo tierra, y también con la llave del arsenal.',
        'Yo ya no estoy para esas cosas. Si la vences y abres su cofre, recupera el arma: es tuya, te la debo.',
        'Ve con cuidado: ahí abajo no se perdona. Misión aceptada: recuperar tu arma.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { cripta: 'activa' }); return true; }
    };
    if (s === 'activa') return { lines: [
      'La criatura sigue allá abajo. La cripta tiene salas laterales con monstruos; el camino hacia ella va siempre al este.',
      c.arma ? 'Ya tienes un arma, pero falta acabar con la criatura. Vuelve cuando esté hecho.' : 'Recuerda: el cofre está en la sala de la criatura, al fondo. Sin arma pegas bastante menos.'
    ] };
    if (s === 'lista') return {
      lines: [
        '¡Lo lograste! Esa criatura no volverá a asomarse por el pueblo, y recuperaste lo que se llevó.',
        'Toma ' + REWARD_CRIPTA.oro + ' monedas por las molestias.',
        'Ahora debes saber la verdad, porque ya eres parte de este pueblo: la cripta no es una cripta cualquiera. Es un Rift, una grieta que nunca deja de producir criaturas.',
        'Este pueblo se levantó alrededor de ella a propósito. De lo que sale de ahí sacamos cuero, hierro y oro: es lo que nos mantiene en pie.',
        'Pero un Rift hay que limpiarlo. Si nadie lo hace, las criaturas se desbordan: hoy fue una que me robó tu arma, mañana serán hordas por los caminos y contra las murallas.',
        'Por eso algún día necesitaremos una guardia, o alguien de confianza, que lo mantenga a raya. Y no es el único Rift del mundo; dicen que hay otros, con otros pueblos nacidos a su alrededor.',
        'Habla con tu maestro: seguro tiene algo que enseñarte.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { cripta: 'entregada' }); ch.oro += REWARD_CRIPTA.oro; addXp(ch, REWARD_CRIPTA.xp); return true; }
    };
    return { lines: [
      'El pueblo respira mejor desde que la criatura cayó. Con oro y materiales podremos reconstruir más.',
      'El Rift sigue produciendo criaturas: si lo descuidamos, vuelven con fuerza. Mantenerlo limpio es lo que protege al pueblo.'
    ] };
  },
  maestro(c, C) {
    if (estado(c) !== 'entregada') {
      if (!c.arma) return { lines: [
        'Soy ' + C.maestro + '. Sin un arma de verdad no durarás ahí abajo.',
        'Habla con el alcalde: una criatura de la cripta le robó el arma que te tenía guardada.'
      ] };
      return { lines: [
        'Veo que ya empuñas la ' + WEAPONS[c.clase].nombre.toLowerCase() + '. Bien.',
        'Ve a hablar con el alcalde Edgar y entrégale lo que recuperaste. Después hablamos.'
      ] };
    }
    if (!c.misiones.maestroIntro) return {
      lines: [
        'Soy ' + C.maestro + '. Edgar me contó que sacaste tu arma de la cripta. Eso ya dice algo de ti.',
        'Te explico lo que Edgar no se atrevió: cada ciudad nace alrededor de un Rift, una grieta que produce monstruos sin parar y que a la vez nos entrega recursos.',
        'Hay que limpiarlo. Si se descuida, los monstruos salen al mundo y atacan la ciudad. Por eso este pueblo está medio en ruinas: han sido raids.',
        'Y hubo un Rift break: cuando eso pasa, la esencia del Rift se corrompe. Por eso la cripta está llena de no-muertos. Hay que exterminarlos para que vuelva a la normalidad.',
        'La cripta tiene muchos pisos. Se baja de uno en uno, venciendo al jefe de cada piso. Yo te ayudaré a equiparte para ir más profundo.',
        'Primera tarea: ' + MISIONES[0].titulo + '. ' + MISIONES[0].objetivo + '.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { maestroIntro: true, m1: 'activa' }); return true; }
    };
    const m = misionActual(c);
    if (!m) return { lines: [
      'Has hecho todo lo que podía pedirte por ahora. Gana experiencia y sigue limpiando la cripta.',
      'Más adelante habrá nuevas misiones y habilidades que enseñarte.'
    ] };
    if (!cumplida(c, m)) return { lines: [
      'Misión: ' + m.titulo + '. ' + m.objetivo + progreso(c, m) + '.',
      'Vuelve cuando lo tengas.'
    ] };
    // Entrega
    const idx = MISIONES.indexOf(m), sig = MISIONES[idx + 1];
    const textos = {
      m1: ['Ese casco aguantó mucho tiempo ahí abajo. Póntelo.'],
      m2: ['Buen trabajo. Esa armadura te va a salvar más de una vez.'],
      m3: ['Con estos huesos y un poco de cuero viejo te armé unas perneras. Pruébatelas.'],
      m4: ['Las tres piezas encajan. Esa llave abre el piso 5 de la cripta, un lugar muy peligroso. Prepárate antes de bajar.']
    };
    const lines = textos[m.id].concat(['Toma ' + m.oro + ' monedas.']);
    if (sig) lines.push('Siguiente tarea: ' + sig.titulo + '. ' + sig.objetivo + '.');
    return {
      lines,
      onClose(ch) {
        if (m.id === 'm3') { takeItem(ch, 'hueso_antiguo', HUESOS_M3); giveAndEquip(ch, 'perneras_cripta'); }
        if (m.id === 'm4') { takeItem(ch, 'llave_pieza', 3); ch.cripta.piso5 = true; }
        ch.oro += m.oro; addXp(ch, m.xp);
        const ms = Object.assign({}, ch.misiones, { [m.id]: 'entregada' });
        if (sig) ms[sig.id] = 'activa';
        ch.misiones = ms;
        return true;
      }
    };
  }
};
