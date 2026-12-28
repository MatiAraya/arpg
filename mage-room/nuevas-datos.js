'use strict';
/* Segundo mazo: 12 habilidades nuevas. Va después de datos.js y antes de juego.js; el motor está en nuevas.js.
   Para sacar una habilidad: ponerla en false. No borrar la fila ni el <script>: las partidas que la tenían la devuelven solas
   (se desequipa, se pagan sus páginas y se guarda su rango por si vuelve a true). */
const NUEVAS_ACTIVAS = {
  rebote: false, chispa: false,                                  // tecla 1: Chill Pill, Spitfire
  cubo: false, tiro: false, ola: false, arena: false,              // tecla 2: Cold Storage, Backdraft, Surf's Up, Sinking Feeling
  fresco: false, racha: false, piedra: false,                     // tecla 3: Cool Down, Hot Streak, Stone Cold
  tiempo: false, flash: false, iman: false                        // tecla 4: Freeze Frame, Flashover, Magnetic Personality
};
// El mazo se abre al llegar al tier 2, o antes si la partida ya descubrió esta cantidad de las 26 primeras
const MAZO2 = { tier: 2, descubiertas: 18 };
Object.assign(FORMAS, {
  rebote:  { rol: 0, casa: 'hielo', nombre: 'Chill Pill', dano: 32, cd: 2.6, rango: 520, fuerza: 0, base: 3, paso: 1, cantidad: 'Saltos',
             que: 'Proyectil que pega, salta al enemigo más cercano y vuelve a pegar. Cada golpe deja frío.' },
  chispa:  { rol: 0, casa: 'fuego', nombre: 'Spitfire', dano: 18, cd: 2.6, rango: 520, fuerza: 0, base: 1, paso: 1, cantidad: 'Bolas',
             que: 'Bola grande que atraviesa a todos y deja un rastro de brasas en el piso por 2 s.' },
  cubo:    { rol: 1, casa: 'hielo', nombre: 'Cold Storage', dano: 36, cd: 9, rango: 480, fuerza: 1.2, base: 1, paso: 1, cantidad: 'Cubos',
             que: 'Encierra en un cubo de hielo al enemigo más cercano al cursor por 1,2 s. Al romperse, salpica frío a los de al lado.' },
  tiro:    { rol: 1, casa: 'fuego', nombre: 'Backdraft', dano: 32, cd: 8, rango: 330, fuerza: .3, base: 3, paso: 1, cantidad: 'Ancho',
             que: 'Aspira el fuego de los enemigos del frente y se los devuelve en una explosión: pega más mientras más brasas tengan, y las gasta.' },
  // boss: multiplica el daño contra bosses, solo con el elemento de origen (en hordas la tierra ya va pareja)
  ola:     { rol: 1, casa: 'tierra', tierra: ['frena', .6, 1.5], nombre: "Surf's Up", dano: 28, boss: 2.2, cd: 8, rango: 330, fuerza: .8, base: 1.5, paso: .3, cantidad: 'Segundos',
             que: 'El mago se sube a una ola que avanza 1,5 s hacia el cursor, que la va guiando. Pega y empuja a los lados, sin levantar. Pega más a los bosses.' },
  arena:   { rol: 1, casa: 'tierra', tierra: ['nada'], nombre: 'Sinking Feeling', dano: 4, boss: 2.2, cd: 12, rango: 360, radio: 150, fuerza: 0, base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
             que: 'Zona grande por 8 s. Mientras más cerca del centro, más lentos. Los que se quedan 2 s adentro quedan atrapados un momento. Pega más a los bosses.' },
  fresco:  { rol: 2, casa: 'hielo', nombre: 'Cool Down', dano: 0, cd: 18, rango: 0, fuerza: 0, base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
             que: '6 s en que cada enemigo congelado (hasta 4) hace correr más rápido los cooldowns de todas las habilidades.' },
  racha:   { rol: 2, casa: 'fuego', nombre: 'Hot Streak', dano: 9, cd: 15, rango: 0, radio: 92, fuerza: .4, base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
             que: '6 s con aura de llamas alrededor del mago. Cada enemigo quemado cerca (hasta 4) acelera los cooldowns.' },
  piedra:  { rol: 2, casa: 'tierra', tierra: ['frena', .6, 1], nombre: 'Stone Cold', dano: 30, boss: 1.3, cd: 16, rango: 0, radio: 150, fuerza: 0, base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
             que: '4 s recibiendo 60 % menos daño. Al terminar, devuelve en área parte de lo que aguantó. Pega más a los bosses.' },
  tiempo:  { rol: 3, casa: 'hielo', nombre: 'Freeze Frame', dano: 90, cd: 26, rango: 330, fuerza: 1, base: 2, paso: .4, cantidad: 'Segundos',
             que: 'Detiene a los enemigos y sus proyectiles por 2 s; a los bosses solo los frena. Parte del daño que reciban mientras tanto se guarda y revienta al final.' },
  flash:   { rol: 3, casa: 'fuego', nombre: 'Flashover', dano: 46, cd: 24, rango: 360, fuerza: .5, base: 5, paso: 1, cantidad: 'Segundos',
             que: 'Prende a todos los cercanos. Por 5 s, cada enemigo quemado que muere explota y pasa la quemadura a los vecinos. Un boss quemado estalla cada segundo.' },
  iman:    { rol: 3, casa: 'tierra', tierra: ['frena', .5, .6], nombre: 'Magnetic Personality', dano: 13, boss: 2.2, cd: 24, rango: 340, fuerza: .5, base: 5, paso: 1, cantidad: 'Golpes',
             que: 'Atrae de golpe a los enemigos cercanos y por 2 s los sigue arrastrando hacia el mago mientras les pega. A los jefes los arrastra menos. Pega más a los bosses.' }
});
for (const f in NUEVAS_ACTIVAS) if (!NUEVAS_ACTIVAS[f]) delete FORMAS[f];
PERSONAJE.movilidad.push('fresco');      // no pega: como la movilidad, no cuenta ni corta la racha de Foco y Maestría

/* Partidas guardadas, antes de que el juego las lea. Una habilidad apagada se desequipa, se pagan sus páginas y rangos en monedas
   y se anota su rango en `sacadas`; si se vuelve a encender, reaparece con ese rango. */
for (const clave of ['salaMagosMageRoom', 'salaMagosMageRoomInicio', 'salaMagosMageRoomDios']) try {
  const d = JSON.parse(localStorage.getItem(clave)); if (!d?.tengo) continue; let toco = false;
  for (const f in NUEVAS_ACTIVAS) {
    const p = d.tengo[f], s = d.sacadas?.[f];
    if (!NUEVAS_ACTIVAS[f] && p) {
      d.monedas += AVENTURA.precioCofre * (1 + p.copias) + NIVELES_HAB.slice(0, p.nivel).reduce((t, N) => t + N.oro, 0);
      (d.sacadas ??= {})[f] = p; delete d.tengo[f]; d.equipo = d.equipo.map(k => k === f ? null : k); toco = true;
    } else if (NUEVAS_ACTIVAS[f] && s) { d.tengo[f] ??= s; delete d.sacadas[f]; toco = true; }
  }
  if (d.pendiente?.par?.some(f => !FORMAS[f])) { d.pendiente = null; d.gratis = (d.gratis | 0) + 1; toco = true; }   // página a medio elegir: se lee de nuevo gratis
  if (d.encargo?.f && !FORMAS[d.encargo.f]) { d.encargo = null; toco = true; }
  if (toco) localStorage.setItem(clave, JSON.stringify(d));
} catch { }
