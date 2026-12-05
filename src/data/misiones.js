// ===== Misiones y diálogos que cambian según el avance del personaje =====
// Estado de la misión "cripta" en char.misiones.cripta:
//   'nueva' (no aceptada) → 'activa' (aceptada) → 'lista' (jefe vencido, falta avisar al alcalde) → 'entregada'
import { WEAPONS, addXp } from '../config.js';

export const REWARD_CRIPTA = { oro: 60, xp: 80 };

export function estado(c) { return (c.misiones && c.misiones.cripta) || 'nueva'; }

// Texto corto del seguimiento de misión (arriba a la derecha)
export function seguimiento(c) {
  switch (estado(c)) {
    case 'nueva':    return 'Habla con el alcalde Edgar';
    case 'activa':   return 'Misión: Recuperar tu arma\nVence a la criatura de la cripta y abre su cofre';
    case 'lista':    return 'Misión: Recuperar tu arma\nVuelve con el alcalde Edgar';
    default:         return '';
  }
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
    if (!c.arma) return { lines: [
      'Soy ' + C.maestro + '. Sin un arma de verdad no durarás ahí abajo.',
      'Habla con el alcalde: una criatura de la cripta le robó el arma que te tenía guardada.'
    ] };
    return { lines: [
      'Veo que ya empuñas la ' + WEAPONS[c.clase].nombre.toLowerCase() + '. Bien.',
      'Todavía no estás listo para aprender de mí. Gana experiencia y ayuda al pueblo, y entonces hablaremos.'
    ] };
  }
};
