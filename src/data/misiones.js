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
const ARMAS_P = { guerrero: 'espada', arquero: 'arco', mago: 'bastón' };
export const HUESOS_M3 = 6;
export const KILLS_M2 = 25;
const minis = (c, piso, n) => Array.from({ length: n }, (_, i) => !!(c.cripta.minis || {})[piso + ':' + i]).filter(Boolean).length;
export const MISIONES = [
  { id: 'mt', titulo: 'El tomo de maestría', objetivo: 'Encuentra el tomo escondido en una sala lateral del piso 2 y léelo desde tu mochila (I)', oro: 40, xp: 100,
    hecho: c => !!c.cripta.tomo, nota: 'el tomo de maestría' },
  { id: 'm1', titulo: 'Los guardianes del piso 2', objetivo: 'Vence a los 2 guardianes menores del piso 2 (están lejos del jefe, en salas apartadas)', oro: 60, xp: 140,
    hecho: c => minis(c, 2, 2) >= 2, nota: 'los guardianes del piso 2' },
  { id: 'm2', titulo: 'Limpiar el piso 3', objetivo: 'Caza ' + KILLS_M2 + ' criaturas en el piso 3. Quiero saber cuánto resistes', oro: 90, xp: 200,
    hecho: c => ((c.cripta.kills || {})[3] || 0) >= KILLS_M2, nota: 'la caza del piso 3' },
  { id: 'm3', titulo: 'Los guardianes del piso 4', objetivo: 'Vence a los 2 guardianes menores del piso 4', oro: 120, xp: 280,
    hecho: c => minis(c, 4, 2) >= 2, nota: 'los guardianes del piso 4' },
  { id: 'm4', titulo: 'La llave del piso 5', objetivo: 'Vence al jefe de cada uno de los pisos 2, 3 y 4: cada uno guarda un fragmento de la llave. Tráemelos', oro: 160, xp: 350,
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
  if (m.id === 'm1') return ' (' + minis(c, 2, 2) + '/2)';
  if (m.id === 'm2') return ' (' + Math.min((c.cripta.kills || {})[3] || 0, KILLS_M2) + '/' + KILLS_M2 + ')';
  if (m.id === 'm3') return ' (' + minis(c, 4, 2) + '/2)';
  if (m.id === 'm4') return ' (' + Math.min(countItem(c, 'llave_pieza'), 3) + '/3)';
  if (m.id === 'm6') return ' (' + ['ayudante', 'alquimista', 'refinador'].filter(k => c.rescatados[k]).length + '/3)';
  if (m.id === 'm7') return ' (' + ['encantador', 'herrero', 'armero'].filter(k => c.rescatados[k]).length + '/3)';
  return '';
}

// Texto corto del seguimiento de misión (arriba a la derecha)
export function seguimiento(c) {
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

// Cada función devuelve { lines, onClose(char) → true si hay que refrescar la pantalla }
export const DIALOGOS = {
  mercader() {   // solo se oye antes de que el alcalde dé por cerrada la misión de la cripta; después se abre la tienda
    return { lines: [
      'Mi puesto está casi vacío... los saqueadores se llevaron todo.',
      'Cuando el alcalde Edgar me confirme que la cripta está a salvo, volveré a abrir: te compraré lo que traigas de ahí abajo y te venderé pociones.',
      'Vuelve entonces.'
    ] };
  },
  alcalde(c) {
    const s = estado(c);
    if (s === 'nueva') return {
      lines: [
        'Bienvenido, forastero. Qué mala hora para llegar... Este pueblo fue mucho más grande en otros tiempos.',
        'Toma esta arma vieja, es lo único que me queda en el arsenal. Está oxidada y apenas sirve, pero algo es algo.',
        'El buen equipo de la guardia del pueblo lo guardamos en la cripta, al este, bajo tierra. Hace poco las criaturas se lo apropiaron: tres guardianes menores cargan el casco, la armadura y las perneras, y un jefe custodia en su cofre el arma de la guardia.',
        'Yo ya no estoy para esas cosas. Si los vences, todo ese equipo es tuyo: te lo debo.',
        'Toma también este libro. Es una técnica de combate de tu oficio. Ábrelo en tu mochila (tecla I) y léelo. Por ahora la dominarás solo a medias; tu maestro sabrá cómo perfeccionarla.',
        'Ve con cuidado: ahí abajo no se perdona. Misión aceptada: recuperar el equipo de la guardia.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { cripta: 'activa', libro: true }); giveItem(ch, LIBRO_DE_CLASE[ch.clase]); return true; }
    };
    if (s === 'activa') return { lines: [
      'El equipo sigue allá abajo. Los tres guardianes menores están en salas apartadas, y el jefe lo encontrarás mucho más lejos, al fondo.',
      'Llevas ' + minis(c, 1, 3) + ' de 3 guardianes vencidos. ' + (c.cripta.completado >= 1 ? 'Ya venciste al jefe: te falta abrir su cofre y volver.' : 'Después deberás vencer al jefe y abrir su cofre.')
    ] };
    if (s === 'lista') return {
      lines: [
        '¡Lo lograste! Esas criaturas no volverán a asomarse por el pueblo, y recuperaste el equipo de la guardia.',
        'Toma ' + REWARD_CRIPTA.oro + ' monedas por las molestias.',
        'Ahora debes saber la verdad, porque ya eres parte de este pueblo: la cripta no es una cripta cualquiera. Es un Rift, una grieta que nunca deja de producir criaturas.',
        'Este pueblo se levantó alrededor de ella a propósito. De lo que sale de ahí sacamos cuero, hierro y oro: es lo que nos mantiene en pie.',
        'Pero un Rift hay que limpiarlo. Si nadie lo hace, las criaturas se desbordan: hoy se apropiaron del equipo de la guardia, mañana serán hordas por los caminos y contra las murallas.',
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
      if (c.cripta.completado < 1) return { lines: [
        'Soy ' + C.maestro + '. Con esa arma oxidada no durarás mucho ahí abajo.',
        'Habla con el alcalde Edgar: el equipo de la guardia está en la cripta, custodiado por tres guardianes menores y un jefe. Con ese equipo sí podrás enfrentarte a lo que sigue.'
      ] };
      return { lines: [
        'Veo que venciste al jefe de la cripta. Bien.',
        'Ve a hablar con el alcalde Edgar y cuéntale. Después hablamos.'
      ] };
    }
    if (!c.misiones.maestroIntro) return {
      lines: [
        'Soy ' + C.maestro + '. Edgar me contó que recuperaste el equipo de la guardia de la cripta. Eso ya dice algo de ti.',
        'Te explico lo que Edgar no se atrevió: cada ciudad nace alrededor de un Rift, una grieta que produce monstruos sin parar y que a la vez nos entrega recursos.',
        'Hay que limpiarlo. Si se descuida, los monstruos salen al mundo y atacan la ciudad. Por eso este pueblo está medio en ruinas: han sido raids.',
        'Y hubo un Rift break: cuando eso pasa, la esencia del Rift se corrompe. Por eso la cripta está llena de no-muertos. Hay que exterminarlos para que vuelva a la normalidad.',
        'La cripta tiene muchos pisos. Se baja de uno en uno, venciendo al jefe de cada piso. Cada piso tiene una escalera bloqueada que se abre cuando vences a su jefe por primera vez. Ojo: en los pisos 1 a 4 hay también guardianes menores en salas apartadas.',
        'El piso 5 es distinto: su puerta pide una llave de tres fragmentos. Los jefes de los pisos 2, 3 y 4 guardan uno cada uno. Cuando los tengas, tráemelos y yo la forjo.',
        'Te daré encargos y, a cambio, mejores armas; además te ayudaré a dominar tu técnica. Primera tarea: ' + MISIONES[0].titulo + '. ' + MISIONES[0].objetivo + '.'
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
        m1: 'Esos guardianes llevaban años sin que nadie los molestara. Toma esta ' + ARMAS_P[c.clase] + ' templada: es mejor que lo que traes.' + (c.clase === 'guerrero' ? ' Y este libro: Golpes furiosos, tres golpes en área que gastan furia.' : ''),
        m2: 'Veinticinco menos. Ya sé que aguantas. Esta ' + ARMAS_P[c.clase] + ' de la cripta es tuya: pegarás bastante más fuerte.',
        m3: 'Los guardianes del piso 4 eran los más duros hasta ahora. Esta ' + ARMAS_P[c.clase] + ' del guardián estaba reservada para quien los venciera.',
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
          const P = { m1: 2, m2: 3, m3: 4 }[x.id];
          if (P) { const w = 'arma_' + ch.clase + '_p' + P; if (!giveItem(ch, w)) ch.bodega.push({ id: w, n: 1 }); }   // recompensa: arma de ese nivel (queda en la mochila; tú decides cuándo equiparla)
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
