// ===== Misiones y diálogos que cambian según el avance del personaje =====
// Estado de la misión "cripta" en char.misiones.cripta:
//   'nueva' (no aceptada) → 'activa' (aceptada) → 'lista' (jefe vencido, falta avisar al alcalde) → 'entregada'
import { WEAPONS, CLASSES, addXp } from '../config.js';
import { giveAndEquip, giveItem, takeItem, countItem } from '../inventory.js';
import { LIBRO_DE_CLASE } from './items.js';

export const REWARD_CRIPTA = { oro: 60, xp: 80 };

export function estado(c) { return (c.misiones && c.misiones.cripta) || 'nueva'; }

// ---- Misiones del maestro de clase (después de la del alcalde) ----
// Se miden por HECHOS (lo que el personaje ya logró), no por el orden en que se aceptaron: quien avanza rápido
// también cobra. Solo se guarda char.misiones[id] = 'entregada' cuando el maestro entrega la recompensa.
export const HUESOS_M3 = 6;
export const MISIONES = [
  { id: 'mt', titulo: 'El tomo de maestría', objetivo: 'Encuentra el tomo escondido en una sala lateral del piso 2 y léelo desde tu mochila (I)', oro: 40, xp: 100,
    hecho: c => !!c.cripta.tomo, nota: 'el tomo de maestría' },
  { id: 'm1', titulo: 'El casco del guardián', objetivo: 'Baja al piso 2, vence a su jefe y abre su cofre', oro: 50, xp: 100,
    hecho: c => !!c.cripta.cofres[2], nota: 'el casco del piso 2' },
  { id: 'm2', titulo: 'La armadura caída', objetivo: 'Baja al piso 3, vence a su jefe y abre su cofre', oro: 70, xp: 160,
    hecho: c => !!c.cripta.cofres[3], nota: 'la armadura del piso 3' },
  { id: 'm3', titulo: 'Huesos para las perneras', objetivo: 'Reúne ' + HUESOS_M3 + ' huesos antiguos (los sueltan las criaturas de los pisos 2 y 3)', oro: 40, xp: 120,
    hecho: c => countItem(c, 'hueso_antiguo') >= HUESOS_M3, nota: 'los huesos antiguos' },
  { id: 'm4', titulo: 'La llave del piso 5', objetivo: 'Vence a los 3 jefes del piso 4 y reúne las 3 piezas de la llave', oro: 120, xp: 300,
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
  if (m.id === 'm3') return ' (' + Math.min(countItem(c, 'hueso_antiguo'), HUESOS_M3) + '/' + HUESOS_M3 + ')';
  if (m.id === 'm4') return ' (' + Math.min(countItem(c, 'llave_pieza'), 3) + '/3)';
  if (m.id === 'm6') return ' (' + ['ayudante', 'alquimista', 'refinador'].filter(k => c.rescatados[k]).length + '/3)';
  if (m.id === 'm7') return ' (' + ['encantador', 'herrero', 'armero'].filter(k => c.rescatados[k]).length + '/3)';
  return '';
}

// Texto corto del seguimiento de misión (arriba a la derecha)
export function seguimiento(c) {
  switch (estado(c)) {
    case 'nueva':    return 'Habla con el alcalde Edgar';
    case 'activa':   return (c.aprendidas.length ? '' : 'Abre tu mochila (I) y lee el libro del alcalde\n') + 'Misión: Recuperar tu arma\nVence a la criatura de la cripta y abre su cofre';
    case 'lista':    return 'Misión: Recuperar tu arma\nVuelve con el alcalde Edgar';
  }
  if (!c.misiones.maestroIntro) return 'Habla con tu maestro: ' + CLASSES[c.clase].maestro;
  const m = misionActual(c);
  if (!m) return '';
  return 'Misión: ' + m.titulo + '\n' + (cumplidas(c).length ? 'Vuelve con ' + CLASSES[c.clase].maestro : m.objetivo + progreso(c, m));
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
        'Toma también este libro. Es una técnica de combate de tu oficio. Ábrelo en tu mochila (tecla I) y léelo. Por ahora la dominarás solo a medias; tu maestro sabrá cómo perfeccionarla.',
        'Ve con cuidado: ahí abajo no se perdona. Misión aceptada: recuperar tu arma.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { cripta: 'activa', libro: true }); giveItem(ch, LIBRO_DE_CLASE[ch.clase]); return true; }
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
        'Habla con tu maestro: seguro tiene algo que enseñarte. Y pasa por el mercado: Tobías siempre necesita materiales, y paga bien por ellos.'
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
        'La cripta tiene muchos pisos. Se baja de uno en uno, venciendo al jefe de cada piso. Cada piso tiene una escalera bloqueada que se abre cuando lo vences por primera vez.',
        'Yo te ayudaré a equiparte y a dominar tu técnica. Primera tarea: ' + MISIONES[0].titulo + '. ' + MISIONES[0].objetivo + '.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { maestroIntro: true }); return true; }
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
        m1: 'Ese casco aguantó mucho tiempo ahí abajo. Póntelo.' + (c.clase === 'guerrero' ? ' Y toma este libro: Golpes furiosos, tres golpes en área que gastan furia.' : ''),
        m2: 'Buen trabajo. Esa armadura te va a salvar más de una vez.',
        m3: 'Con estos huesos y un poco de cuero viejo te armé unas perneras. Pruébatelas.',
        m4: 'Las tres piezas encajan. Esa llave abre el piso 5 de la cripta, un lugar muy peligroso. Prepárate antes de bajar.',
        m5: 'Lo sentí desde aquí: el Rift se calmó. Veo que trajiste hierro, cuero y tela del Corazón: son los materiales con los que se forja todo. Los guardianes desde el piso 6 los sueltan, y los pisos de arriba vuelven a dar materiales comunes. Con el pueblo en pie podrás fabricar tu equipo y mejorarlo; ahí se abre un mundo nuevo.',
        m6: 'Bruno, Elena y Nico ya trabajan en el pueblo. Hazles encargos para ganar su confianza: con el tiempo te ofrecerán mejores recetas y pociones más potentes.',
        m7: 'Gorm, Lyra y Kara... Con ellos el pueblo vuelve a ser un lugar con oficios de verdad. Hay mucho por forjar.'
      };
      lines.push(textos[hechas[0].id]);
    } else {
      lines.push('Veo que ya avanzaste por tu cuenta: ' + hechas.map(x => x.nota).join(', ') + '.');
      lines.push('No sabía que ibas tan rápido... pero no puedo no darte las recompensas que tenía planeadas para ti.');
    }
    lines.push('Toma ' + oro + ' monedas.');
    const pendientes = MISIONES.filter(x => mEstado(c, x.id) !== 'entregada' && !hechas.includes(x));
    if (pendientes.length) lines.push('Siguiente tarea: ' + pendientes[0].titulo + '. ' + pendientes[0].objetivo + '.');
    else lines.push('Con esto ya no me queda nada que pedirte por ahora.');
    return {
      lines,
      onClose(ch) {
        hechas.forEach(x => {
          if (x.id === 'm1' && ch.clase === 'guerrero' && !ch.aprendidas.includes('abanico') && !countItem(ch, 'libro_abanico')) giveItem(ch, 'libro_abanico');
          if (x.id === 'm3') { takeItem(ch, 'hueso_antiguo', HUESOS_M3); giveAndEquip(ch, 'perneras_cripta'); }
          if (x.id === 'm4') { takeItem(ch, 'llave_pieza', 3); ch.cripta.piso5 = true; }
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
