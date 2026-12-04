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
    case 'activa':   return 'Misión: Despejar la cripta\nVence al Guardián y abre su cofre';
    case 'lista':    return 'Misión: Despejar la cripta\nVuelve con el alcalde Edgar';
    default:         return '';
  }
}

// Cada función devuelve { lines, onClose(char) → true si hay que refrescar la pantalla }
export const DIALOGOS = {
  alcalde(c) {
    const s = estado(c);
    if (s === 'nueva') return {
      lines: [
        'Bienvenido, forastero. Este pueblo fue mucho más grande en otros tiempos.',
        'Bajo la vieja capilla, al este, hay una cripta. Allí guardábamos el arsenal de la guardia... hasta que los muertos se despertaron.',
        'Un Guardián no-muerto custodia el cofre del arsenal. Sin armas no podemos defendernos, ni reconstruir nada.',
        'Si lo vences y abres su cofre, la primera arma que saques será tuya. Es lo mínimo que puedo ofrecerte.',
        'Ve preparado: ahí abajo no se perdona. Misión aceptada: despejar la cripta.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { cripta: 'activa' }); return true; }
    };
    if (s === 'activa') return { lines: [
      'El Guardián sigue en pie. La cripta tiene salas laterales con criaturas; el camino al jefe va siempre al este.',
      c.arma ? 'Ya tienes un arma, pero falta que el Guardián caiga. Vuelve cuando esté hecho.' : 'Recuerda: el cofre está en la sala del Guardián. Sin arma pegas bastante menos.'
    ] };
    if (s === 'lista') return {
      lines: [
        '¡Lo lograste! El Guardián ya no vigila la cripta. Esto cambia todo para el pueblo.',
        'Toma: ' + REWARD_CRIPTA.oro + ' monedas por el servicio.',
        'Hay mucho más abajo, y mucho por reconstruir. Habla con tu maestro: seguro tiene algo que enseñarte.'
      ],
      onClose(ch) { ch.misiones = Object.assign({}, ch.misiones, { cripta: 'entregada' }); ch.oro += REWARD_CRIPTA.oro; addXp(ch, REWARD_CRIPTA.xp); return true; }
    };
    return { lines: [
      'El pueblo respira un poco mejor desde que vencimos al Guardián. Con oro y materiales podremos reconstruir más.',
      'La cripta sigue infestada. Las criaturas vuelven con el tiempo.'
    ] };
  },
  maestro(c, C) {
    if (!c.arma) return { lines: [
      'Soy ' + C.maestro + '. Sin un arma de verdad no durarás ahí abajo.',
      'Habla con el alcalde: te mandará a la cripta, donde el Guardián custodia el arsenal.'
    ] };
    return { lines: [
      'Veo que ya empuñas la ' + WEAPONS[c.clase].nombre.toLowerCase() + '. Bien.',
      'Todavía no estás listo para aprender de mí. Gana experiencia y ayuda al pueblo, y entonces hablaremos.'
    ] };
  }
};
