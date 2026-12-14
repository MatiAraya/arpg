// ===== Configuración general del juego: constantes, clases, enemigos y progresión =====
import { bonosEquipo } from './data/items.js';
import { reduccion } from './combate.js';
import { configurarEquipo, TOPES } from './data/equipo.js';

// ---- Ritmo general: multiplica TODAS las velocidades (jugador, esquiva, monstruos, embestidas, proyectiles) ----
// y alarga en la misma proporción la preparación de los ataques enemigos. 1 = sin cambios.
// (9-dic: se probó 0.88 y Matías prefirió dejarlo como estaba.)
export const RITMO = 1;
const rit = v => Math.round(v * RITMO);
export const PLAYER_R = 14, PLAYER_SPEED = rit(120), INVULN_MS = 800;
export const POCION_ESPERA_MS = 8000;      // espera compartida entre pociones de vida y de maná (14-dic: más peligro)
export const REGEN_PER_SEC = 0.4;        // vida que se recupera por segundo en la cripta (mínimo), solo sin enemigos alertados
export const REGEN_PCT = 0.005;           // ...o el 2 % de la vida máxima por segundo, lo que sea mayor
export const TOWN_REGEN_PER_SEC = 3;     // en el pueblo (zona segura)
export const PLAZA_REGEN_PER_SEC = 16;   // en la plaza protegida del pueblo
export const POTION_HEAL = 40;
export const MANA_POTION = 50;           // maná que devuelve una poción azul
export const POTION_DROP = { soldado: 0.015, arquero: 0.025 };   // las pociones son un objeto raro
export const RESPAWN_MS = 240000;   // las criaturas reaparecen a los 4 min...
export const RESPAWN_FAR = 700;     // ...si el jugador está lejos
export const JEFE_REAPARECE_MS = 300000;   // un jefe vencido vuelve a su sala a los 5 min (reloj real, queda en el guardado): cambiar de piso o volver al pueblo no lo revive antes

// ---- Esquiva (Espacio): igual para todas las clases ----
export const DODGE_SPEED = rit(520), DODGE_MS = 200, DODGE_CD = 1000;
// Voltereta del arquero (nivel 7): reemplaza la esquiva. Salto atrás de 140 px, invulnerable mientras dura; la siguiente flecha básica es crítica segura.
export const VOLTERETA = { nivel: 7, dist: 140, ms: 220, cd: 6000, mana: 10, critMs: 5000 };

// ---- Volver al pueblo (tecla T): igual para todas las clases ----
// Se canaliza unos segundos; se corta si caminas, esquivas, atacas, usas una habilidad o te golpean.
export const RECALL_MS = 4500;

// ---- Sensación de golpe ----
export const HITSTOP_MS = 70, FLASH_MS = 90, SHAKE_MS = 90, SHAKE_POWER = 0.006;

// ---- Progresión (lenta a propósito: al jugador le gusta el grindeo) ----
export const POCION_MANA_DROP = 0.02;
export const XP_BASE = 160, XP_EXP = 1.8;
export const xpToNext = n => Math.round(XP_BASE * Math.pow(n, XP_EXP));
// Suma XP a un personaje (sube de nivel las veces que haga falta); devuelve true si subió
export function addXp(c, n) {
  c.xp += n; let up = false;
  while (c.xp >= xpToNext(c.nivel)) { c.xp -= xpToNext(c.nivel); c.nivel++; up = true; }
  return up;
}

// ---- Armas iniciales (salen del cofre del jefe de la cripta) ----
export const UNARMED_MULT = 0.7;   // sin arma pegas menos
export const WEAPONS = {
  guerrero: { id: 'espada_guardia', nombre: 'Espada de la guardia', frame: 'weapon_regular_sword' },
  arquero:  { id: 'arco_guardia',   nombre: 'Arco de la guardia',   frame: 'weapon_bow' },
  mago:     { id: 'baston_guardia', nombre: 'Bastón de la guardia', frame: 'weapon_green_magic_staff' }
};
// ---- Estadísticas: ataque, defensa, vida, inteligencia (+ maná) ----
// base = valor al nivel 1; sube = lo que gana cada nivel (distinto para cada clase).
// El daño depende del ataque (guerrero, arquero) o de la inteligencia (mago): cada punto extra suma +3 %.
// La defensa reduce el daño recibido: def / (def + 60).
export const STATS = {
  guerrero: { atk: { base: 10, sube: 2.6 },   def: { base: 6, sube: 1.6 }, hp: { base: 120, sube: 9 }, rm: { base: 3, sube: 0.8 }, int: { base: 2, sube: 0.3 },  mana: { base: 100, sube: 0 }, manaRegen: 0, poder: 'atk' },   // el guerrero no tiene maná: acumula furia (0-100)
  arquero:  { atk: { base: 10, sube: 2.8 }, def: { base: 3, sube: 0.7 }, hp: { base: 70,  sube: 6 },  rm: { base: 3, sube: 0.8 }, int: { base: 3, sube: 0.6 },  mana: { base: 60, sube: 10 }, manaRegen: 1.0, sinManaPorInt: true, poder: 'atk' },
  mago:     { atk: { base: 3,  sube: 0.5 }, def: { base: 2, sube: 0.5 }, hp: { base: 60,  sube: 5 },  rm: { base: 5, sube: 1.4 }, int: { base: 10, sube: 2.9 }, mana: { base: 100, sube: 10 }, manaRegen: 1.4, poder: 'int' }
};
export const SOFT_NIVEL = 20;
configurarEquipo(STATS);   // stats base del equipo según su nivel oculto (src/data/equipo.js)
// ---- Pasivas simples del arquero (14-dic, pedido de Matías): se ganan por nivel y se suman; cada una sube hasta nivel 3 pagando caro ----
export const PASIVAS = {
  arquero: [
    { id: 'regenMana', nombre: 'Regeneración de maná', gana: 8,  valores: [0.5, 1.0, 1.6],    fmt: v => '+' + String(v).replace('.', ',') + ' maná por segundo' },
    { id: 'roboVida',  nombre: 'Robo de vida',         gana: 12, valores: [0.02, 0.035, 0.05], fmt: v => String(Math.round(v * 1000) / 10).replace('.', ',') + ' % del daño se convierte en vida' },
    { id: 'critico',   nombre: 'Crítico',              gana: 16, valores: [0.04, 0.07, 0.10],  fmt: v => Math.round(v * 100) + ' % de probabilidad de golpe crítico (×1,5)' }
  ]
};
// Mejoras de pasivas: del nivel 1 al 2 y del 2 al 3 (oro, esencias del Rift y nivel del personaje)
export const PASIVA_MEJORAS = [{ oro: 600, esencia: 8, nivel: 14 }, { oro: 1800, esencia: 24, nivel: 19 }];
export const ROBO_VIDA_TOPE = 0.12;
export const MANA_POR_FLECHA = 2;            // maná que devuelve cada flecha básica que acierta (arquero)
export const MANA_REGEN_POR_NIVEL = 0.05;    // la regeneración de maná del arquero crece con el nivel
// Nivel actual de una pasiva (0 = aún no se gana): se gana a cierto nivel del personaje y se mejora con c.pasivas[id]
export function pasivaNivel(c, id) {
  const l = (PASIVAS[c.clase] || []).find(p => p.id === id);
  if (!l || c.nivel < l.gana) return 0;
  return Math.max(1, Math.min(3, ((c.pasivas || {})[id]) || 1));
}
export function pasivaValor(c, id) {
  const l = (PASIVAS[c.clase] || []).find(p => p.id === id), n = pasivaNivel(c, id);
  return l && n ? l.valores[n - 1] : 0;
}
// ---- Elixires de Elena (14-dic): mejoran una estadística durante 10 minutos; solo uno activo a la vez (c.elixir = { id, hasta }) ----
export const ELIXIR_MS = 600000;
export const ELIXIR_EFECTO = { vigor: { hp: 0.10 }, claridad: { regen: 0.30 }, sangre: { robo: 0.03 }, cazador: { dmg: 0.10 }, reserva_vida: { hp: 0.10 }, reserva_mana: { mana: 0.10 } };
export const elixirDe = c => { const e = c.elixir; return e && e.hasta > Date.now() && ELIXIR_EFECTO[e.id] ? Object.assign({ id: e.id, resta: e.hasta - Date.now() }, ELIXIR_EFECTO[e.id]) : null; };
export const MANA_POR_INT = 1.5;   // cada punto de inteligencia sobre la base suma maná (más adelante la inteligencia será la fuente principal)
export const DMG_PER_POINT = 0.045;
export function statsOf(c) {
  const S = STATS[c.clase], b = bonosEquipo(c), L = c.nivel - 1, el = elixirDe(c) || {};
  const Leff = Math.min(L, SOFT_NIVEL - 1) + 0.5 * Math.max(0, L - (SOFT_NIVEL - 1));   // desde el nivel 20 cada nivel rinde la mitad: el poder pasa a venir del equipo
  const v = k => Math.floor(S[k].base + S[k].sube * Leff);
  const manaInt = S.manaRegen && !S.sinManaPorInt ? Math.round(MANA_POR_INT * (v('int') - S.int.base)) : 0;   // el guerrero no usa maná
  return {
    atk: v('atk') + b.atk, def: v('def') + b.def, rm: c.clase === 'arquero' ? v('def') + b.def : v('rm') + (b.rm || 0), int: v('int') + b.int,   // arquero: Guardia = armadura y RM en una sola (reduce igual el daño físico y el mágico)
    hp: Math.round((v('hp') + b.hp) * (1 + (el.hp || 0))), mana: Math.round((v('mana') + manaInt + b.mana) * (1 + (el.mana || 0))), poder: S.poder,
    manaRegen: (S.manaRegen + (c.clase === 'arquero' ? MANA_REGEN_POR_NIVEL * (c.nivel - 1) + pasivaValor(c, 'regenMana') : 0)) * (1 + (el.regen || 0)),
    robo: Math.min(ROBO_VIDA_TOPE, pasivaValor(c, 'roboVida') + (el.robo || 0)),
    // propiedades del equipo (fracciones, con tope): resistencias a elementos, cooldown, reducción de daño, crítico, penetración y daño elemental del arma
    resFuego: Math.min(TOPES.resFuego, b.resFuego), resHielo: Math.min(TOPES.resHielo, b.resHielo), cdr: Math.min(TOPES.cdr, b.cdr), dr: Math.min(TOPES.dr, b.dr),
    crit: Math.min(TOPES.crit, b.crit + pasivaValor(c, 'critico')), pen: Math.min(TOPES.pen, b.pen), elemFuego: b.elemFuego, elemHielo: b.elemHielo,
    baseAtk: v('atk'), baseDef: v('def'), baseRm: v('rm'), baseInt: v('int'), baseHp: v('hp'), baseMana: v('mana') + manaInt
  };
}
export const levelDmgFor = c => {
  const s = statsOf(c), S = STATS[c.clase];
  const p = s[s.poder], p0 = S[s.poder].base;
  return Math.max(0.3, 1 + DMG_PER_POINT * (p - p0)) * (c.arma ? 1 : UNARMED_MULT) * (1 + b0(c)) * (1 + ((elixirDe(c) || {}).dmg || 0));
};
const b0 = c => bonosEquipo(c).dmg;
// Reducción de daño contra una criatura del mismo nivel que tú (solo para mostrar en el panel; el combate usa src/combate.js)
export const defReduction = c => reduccion(statsOf(c).def, c.nivel);
export const rmReduction = c => reduccion(statsOf(c).rm, c.nivel);
// Vida y maná máximos del personaje: clase + nivel + equipo
export const maxHpFor = c => statsOf(c).hp;
export const maxManaFor = c => statsOf(c).mana;

// ---- Clases ----
//  REGLA (Matías, 8-dic): todo lo que se desarrolla debe ser IGUAL para las 3 clases. Las habilidades se consiguen igual:
//  skills[0] → libro del alcalde (50 %) → tomo de maestría del piso 2 (100 %); skills[1] → el maestro la enseña a nivel 5 (misión 'seg').
//  Solo cambia el contenido de cada clase, nunca la forma de conseguirlo. (La 3.ª del guerrero, 'onda', aún no se puede conseguir: reservada.)
//  Las habilidades (teclas 1 y 2) NO se tienen al inicio: se aprenden con el maestro de la clase (Fase B).
//  El personaje guarda en `aprendidas` los ids de las que ya sabe.
export const CLASSES = {
  guerrero: {
    nombre: 'GUERRERO', color: 0x44aaff, hp: 120, furia: true,
    descripcion: 'Cuerpo a cuerpo\nGana furia al pegar y la gasta en curarse o golpear',
    basico: 'Espadazo con clic',
    maestro: 'Capitán Rolf',
    skills: [{ id: 'sangre', nombre: 'Sed de sangre', corto: 'Sangre', cd: 10000, rabia: 20, desc: 'Gasta toda tu furia y te cura: cada punto devuelve 0,12 % de tu vida máxima (100 de furia = 12 %). Pide al menos 20 de furia.' }, { id: 'abanico', nombre: 'Golpes furiosos', corto: 'Furiosos', cd: 6000, rabia: 40, desc: 'Gasta 40 de furia: tres golpes seguidos, más fuertes, en área alrededor tuyo.' }, { id: 'onda', nombre: 'Onda', cd: 8000, rabia: 40, desc: 'Gasta 40 de furia: onda de choque que aturde 2 s a los enemigos cercanos.' }]
  },
  arquero: {
    nombre: 'ARQUERO', color: 0x55dd66, hp: 70, shootMoving: false,
    descripcion: 'A distancia (flecha)\nPega fuerte, aguanta poco',
    basico: 'Flecha dirigida con clic',
    maestro: 'Cazadora Mira',
    skills: [{ id: 'potente', nombre: 'Potente', cd: 8000, mana: 15, desc: 'Potencia tu siguiente flecha: sale cargada y pega mucho más fuerte a un objetivo.' }, { id: 'empuje', nombre: 'Flecha lastrante', cd: 7000, mana: 25, desc: 'Flecha pesada a tu objetivo: pega fuerte y, al impactar, deja un círculo que ralentiza a todos los monstruos cercanos.' },
      { id: 'multiple', nombre: 'Disparo múltiple', corto: 'Múltiple', cd: 5000, mana: 20, nivelAprende: 4, desc: 'Abanico de 5 flechas hacia donde apuntas, cada una con 70 % del daño de tu flecha: limpia grupos cercanos.' },
      { id: 'aturdidora', nombre: 'Flecha aturdidora', corto: 'Aturdir', cd: 9000, mana: 20, nivelAprende: 9, desc: 'Flecha al objetivo con 250 % del daño: lo aturde 1,2 s (a los jefes, 0,4 s) y corta el ataque que estaba cargando.' },
      { id: 'trampa', nombre: 'Trampa de púas', corto: 'Trampa', cd: 10000, mana: 25, nivelAprende: 11, desc: 'Pones una trampa donde apuntas (hasta 2 a la vez). Al pisarla, 300 % del daño de tu flecha en 80 px y enraíza 1,5 s.' },
      { id: 'lluvia', nombre: 'Lluvia de flechas', corto: 'Lluvia', cd: 12000, mana: 35, nivelAprende: 16, desc: 'Zona de 120 px donde apuntas: 8 golpes de 45 % durante 4 s (360 % en total) y ralentiza un 20 %.' },
      { id: 'marca', nombre: 'Marca del cazador', corto: 'Marca', cd: 10000, mana: 15, nivelAprende: 18, desc: 'Marca a un objetivo 8 s: recibe +25 % de daño. Si muere marcado, recuperas 15 % de vida y 20 de maná y la marca salta al más cercano.' }]
  },
  mago: {
    nombre: 'MAGO', color: 0xbb66ff, hp: 60, shootMoving: true,
    descripcion: 'A distancia (magia)\nDispara caminando',
    basico: 'Misil dirigido con clic',
    maestro: 'Maestro Orin',
    skills: [{ id: 'bola', nombre: 'Bola', cd: 6000, mana: 20, desc: 'Bola de fuego que lanzas hacia donde apuntas con el mouse: pega muy fuerte al primer enemigo que toque y explota, dañando a los cercanos.' }, { id: 'area', nombre: 'Meteorito', cd: 8000, mana: 30, desc: 'Marca una zona grande con el mouse: tras un instante cae un meteorito que pega muy fuerte, una sola vez, a todos los de dentro.' }]
  }
};
// Barra de habilidades: char.barra guarda el id de la habilidad en cada tecla (1 a 6); el jugador puede cambiarlas.
// Asegura que toda habilidad aprendida tenga su tecla (en la primera libre) y quita las que ya no están aprendidas.
export const BARRA_N = { arquero: 4 };   // ranuras de habilidad (arquero: 4; las demás clases, por ahora 6)
export const nRanuras = c => BARRA_N[c.clase] || 6;
// Habilidades que se aprenden solas al llegar a cierto nivel (arquero); devuelve las nuevas
export function aprenderPorNivel(c) {
  const nuevas = [];
  CLASSES[c.clase].skills.forEach((s, i) => { if (s.nivelAprende && c.nivel >= s.nivelAprende && !c.aprendidas.includes(s.id) && c.aprendidas.length >= Math.min(i, 2)) { c.aprendidas.push(s.id); nuevas.push(s); } });
  return nuevas;
}
export function barraDe(c) {
  aprenderPorNivel(c);
  const ids = CLASSES[c.clase].skills.map(s => s.id), N = nRanuras(c);
  let b = Array.isArray(c.barra) ? c.barra.slice(0, N) : [];
  while (b.length < N) b.push(null);
  b = b.map(id => (id && c.aprendidas.includes(id) && ids.includes(id)) ? id : null);
  ids.forEach(id => { if (c.aprendidas.includes(id) && !b.includes(id)) { const k = b.indexOf(null); if (k >= 0) b[k] = id; } });
  c.barra = b;
  return b;
}
export const CLASS_IDS = ['guerrero', 'arquero', 'mago'];
// Poder de una habilidad aprendida: 50 % con el libro inicial, 100 % tras el tomo de maestría
// Solo la primera habilidad parte al 50 % (hasta leer el tomo de maestría)
// Coste de maná de una habilidad: cuanto más la mejoras (maestría, refuerzo), más maná consume
export const skillCost = (c, sk) => {
  if (sk.rabia || !sk.mana) return sk.rabia || sk.mana || 0;
  const l = CLASSES[c.clase].skills, idx = l.findIndex(k => k.id === sk.id);
  const mult = skillMultOf(c, sk.id), inicial = idx > 0 ? 1 : 0.5;
  return Math.round(sk.mana * (1 + 0.3 * (mult / inicial - 1)));
};
export const skillPower = (c, id) => { const l = CLASSES[c.clase].skills; if (l.findIndex(k => k.id === id) > 0) return 1; return (c.maestria && c.maestria[id]) ? 1 : 0.5; };

// ---- Nivel de habilidad (9-dic, pedido de Matías) ----
//  Toda habilidad parte en nivel 1. El tomo de técnica (lo da el maestro al calmar el Corazón del Rift) sube UNA habilidad,
//  a elección del jugador, a nivel 2. Igual para las 3 clases. char.nivelHab = { idHabilidad: nivel }.
//  Cada nivel multiplica el poder y la espera. A futuro se pueden sumar aquí efectos por nivel (elemento, etc.), aunque
//  esos cambios quizás vengan de las armas.
export const SKILL_NIVELES = { 1: { poder: 1, espera: 1 }, 2: { poder: 1.25, espera: 0.85 } };
export const SKILL_NIVEL_MAX = 2;
export const skillNivel = (c, id) => Math.max(1, Math.min(SKILL_NIVEL_MAX, ((c.nivelHab || {})[id]) || 1));
// Multiplicador total de poder de una habilidad: maestría (50/100 %) × refuerzo antiguo (+30 %) × nivel
export const skillMultOf = (c, id) => skillPower(c, id) * (c.refuerzo === id ? 1.3 : 1) * SKILL_NIVELES[skillNivel(c, id)].poder;
// Espera (ms) de una habilidad para este personaje: refuerzo antiguo (-25 %) × nivel
export const skillCd = (c, sk) => Math.round(sk.cd * (c.refuerzo === sk.id ? 0.75 : 1) * SKILL_NIVELES[skillNivel(c, sk.id)].espera * (1 - statsOf(c).cdr));   // cdr: reducción de cooldown del equipo

// Guerrero
export const SLASH = { range: 50, arc: 75, cd: 1200, damage: 24, knockback: 0 };   // espadazo: golpea a UN solo objetivo    // espadazo (clic izq.): no empuja ni interrumpe
export const FURIOSOS = { range: 78, damage: 32, gapMs: 640 };   // habilidad 2 del guerrero: 3 golpes en área
export const FAN = { range: 70, arc: 150, damage: 42, knockback: 260 };             // habilidad 1: abanico (sí empuja)
export const SHOCK = { radius: 95, damage: 17, stunMs: 2000 };                       // habilidad 2: onda (aturde, sin empuje)

// Arquero
export const POWER_CAST_MS = 250;    // la flecha potente te frena un instante antes de salir
export const ARROW = { range: 290, cd: 800, damage: 14, speed: rit(620) };
export const POWER = { damage: 75 };
export const PUSH = { damage: 50, knockback: 0, speed: rit(700), stunMs: 0, slowRadio: 110, slowPct: 0.5, slowMs: 3000 };   // 'Flecha lastrante' (id 'empuje'): 50 al objetivo (dirigida, como el básico); al impactar, círculo de 110 px que ralentiza 50 % por 3 s a todos dentro (jefes 25 %: usa stunMult 0,5). Sin empuje ni daño en área (antes Escopeta: cono 190 px/100° con 25 de salpicadura, empuje 620, slow 40 % 2,5 s)

// Mago
export const MISSILE = { range: 250, cd: 1350, damage: 10, speed: rit(340) };
export const FIREBALL = { damage: 52, speed: rit(460), alcance: 460, splashRadio: 70, splashDano: 35 };   // al chocar explota: el objetivo recibe todo, los vecinos el daño de salpicadura
export const BLAST = { damage: 110, radius: 100, delayMs: 700, maxDist: 340, golpes: 1, gapMs: 450 };   // meteorito: un solo golpe grande a todos los de la zona
export const FURIA = { porGolpe: 0.3, decaeTrasMs: 5000, decaePorSeg: 4, cura: 0.0012 };   // furia = 30 % del daño que pegas; Sed de sangre cura 0,12 % de vida por punto (100 de furia = 12 % de la vida)
export const SKILL_RANGE = 400;      // alcance para habilidades dirigidas (bola, empuje)

// ---- Enemigos ----
export const WARN_COLOR = 0xffd23a;
export const ENEMY_TYPES = {
  soldado: {
    nombre: 'Soldado', sprite: 'esqueleto', scale: 2, size: 28, hp: 180, speed: 70, aggroR: 170, leashR: 760,
    gold: [1, 3], xp: 12,
    melee: { reach: 48, hitR: 54, windup: 450, recover: 700, damage: 15 }
  },
  arquero: {
    nombre: 'Arquero enemigo', sprite: 'esqueleto_arquero', scale: 2, size: 26, hp: 75, speed: 70, aggroR: 230, leashR: 820,
    gold: [2, 4], xp: 18,
    ranged: { preferred: 210, min: 150, range: 320, windup: 600, cd: 1800, damage: 12, projSpeed: 260, recover: 300 }
  },
  jefe: {
    nombre: 'Jefe', sprite: 'jefe_cripta', scale: 2.6, size: 46, hp: 700, speed: 54, aggroR: 280, leashR: 900,
    gold: [25, 40], xp: 150,
    stunMult: 0.5, kbMult: 0.3,
    melee: { reach: 70, hitR: 92, windup: 800, recover: 900, damage: 25 },
    // Habilidades del jefe (elige entre ellas); con menos de la mitad de vida se enfurece y suma la Nova
    boss: {
      gap: 700,
      lunge: { windup: 700, dur: 420, speed: 520, damage: 25 },          // embestida en línea recta
      fan:   { windup: 700, damage: 12, speed: 300, spread: 0.38 },        // 3 proyectiles en abanico
      nova:  { windup: 900, count: 10, damage: 10, speed: 220 },           // anillo de proyectiles (fase 2)
      chain: { windup: 850, range: 400, damage: 12, stunMs: 650 }          // cadenas: si te alcanzan, te arrastran hasta el jefe y te aturden
    }
  }
};

// Criaturas de los pisos superiores
ENEMY_TYPES.zombi = {
  nombre: 'Zombi', sprite: 'zombi', scale: 2, size: 26, hp: 240, speed: 56, aggroR: 170, leashR: 780, gold: [2, 4], xp: 18,
  melee: { reach: 46, hitR: 54, windup: 550, recover: 800, damage: 17 }
};
ENEMY_TYPES.zombi_menor = {
  nombre: 'Zombi menor', sprite: 'zombi', scale: 1.7, size: 22, hp: 60, speed: 68, aggroR: 400, leashR: 1000, gold: [0, 1], xp: 4,
  melee: { reach: 42, hitR: 48, windup: 480, recover: 700, damage: 8 }
};
ENEMY_TYPES.orco = {
  nombre: 'Orco enmascarado', sprite: 'orco_enmascarado', scale: 2, size: 28, hp: 230, speed: 82, aggroR: 185, leashR: 800, gold: [3, 5], xp: 22,
  melee: { reach: 48, hitR: 54, windup: 380, recover: 600, damage: 18 }
};
ENEMY_TYPES.chaman = {
  nombre: 'Chamán orco', sprite: 'chaman_orco', scale: 2, size: 26, hp: 85, speed: 70, aggroR: 240, leashR: 840, gold: [3, 6], xp: 26,
  ranged: { preferred: 240, min: 170, range: 360, windup: 550, cd: 1500, damage: 14, projSpeed: 280, recover: 300 }
};
ENEMY_TYPES.goblin = {
  nombre: 'Duende', sprite: 'duende', scale: 1.8, size: 24, hp: 160, speed: 78, aggroR: 195, leashR: 800, gold: [3, 6], xp: 24,
  melee: { reach: 44, hitR: 50, windup: 340, recover: 520, damage: 16 }
};
ENEMY_TYPES.diablillo = {
  nombre: 'Diablillo', sprite: 'diablillo', scale: 1.8, size: 24, hp: 100, speed: 72, aggroR: 250, leashR: 860, gold: [4, 7], xp: 30,
  ranged: { preferred: 250, min: 180, range: 380, windup: 520, cd: 1400, damage: 16, projSpeed: 300, recover: 280 }
};
ENEMY_TYPES.chaman.magico = true; ENEMY_TYPES.diablillo.magico = true;
// Elementos (etapa 2): con qué elemento pega la magia de cada criatura y qué resiste (+) o le entra más (−). Las físicas son neutras.
ENEMY_TYPES.chaman.elem = 'hielo'; ENEMY_TYPES.chaman.res = { hielo: 0.5, fuego: -0.25 };
ENEMY_TYPES.diablillo.elem = 'fuego'; ENEMY_TYPES.diablillo.res = { fuego: 0.5, hielo: -0.25 };
  // sus proyectiles son mágicos (los frena la RM)
POTION_DROP.goblin = 0.015; POTION_DROP.diablillo = 0.025;
POTION_DROP.zombi = 0.015; POTION_DROP.orco = 0.015; POTION_DROP.chaman = 0.025;

// Jefes de los pisos superiores: mismo marco que el jefe base, pero cada uno con su propio repertorio de ataques (boss.kit)
const J = ENEMY_TYPES.jefe;
const jefe = (extra, bossExtra) => Object.assign({}, J, extra, { boss: Object.assign({}, J.boss, bossExtra) });
const STOMP = { windup: 1000, count: 10, damage: 14, speed: 210 };
const SPIT = { windup: 650, damage: 9, speed: 215, count: 5, spread: 0.3 };
// Piso 2: el coloso zombi no pelea cuerpo a cuerpo a la ligera: escupe ácido y levanta zombis
// Zombi que levanta el coloso del piso 2: más fuerte que el zombi menor y el coloso solo puede invocar cada 22 s
ENEMY_TYPES.zombi_siervo = Object.assign({}, ENEMY_TYPES.zombi_menor, { nombre: 'Zombi siervo', hp: 130, speed: 66, xp: 0, melee: { reach: 42, hitR: 48, windup: 480, recover: 700, damage: 14 } });
ENEMY_TYPES.jefe_zombi = jefe({ nombre: 'Coloso putrefacto', sprite: 'coloso_zombi', scale: 2.4, size: 44, hp: 1300, speed: 47, melee: Object.assign({}, J.melee, { damage: 34 }) },
  { kit: ['slam', 'spit', 'summon', 'nova'], spit: Object.assign({}, SPIT, { damage: 12 }), nova: Object.assign({}, J.boss.nova, { damage: 13 }), summon: { windup: 1100, count: 2, tipo: 'zombi_siervo', cdMs: 22000 } });
// Piso 3: el ogro es pura fuerza bruta: golpes, embestidas y pisotones en anillo
ENEMY_TYPES.jefe_ogro = jefe({ nombre: 'Ogro de la cripta', sprite: 'ogro', scale: 2.4, size: 44, hp: 900, speed: 64, melee: Object.assign({}, J.melee, { damage: 30 }) },
  { kit: ['slam', 'lunge', 'stomp'], stomp: STOMP });
// ===== Jefes en 4 tipos (rework 9-dic, pedido de Matías) =====
// guerrero: pelea encima (golpe, embestida, pisotón). arquero: guarda distancia (abanico de flechas, lluvia de flechas, tiro cargado).
// mago: guarda distancia (orbe lento, anillo de energía cerca, se teletransporta, a veces invoca). supremo: jefe de los pisos 5, 10 y 15, mezcla todo.
// tipo decide también la afinidad de botín (ver pisos.js: tema).
const VOLLEY = { windup: 900, count: 4, radius: 46, delay: 750, damage: 16, spread: 120 };
const SNIPE = { windup: 1150, damage: 30, speed: 720 };
const ORB = { windup: 750, damage: 18, speed: 165, r: 13, count: 1 };
const BLINK = { windup: 420, dist: 280 };
const DIST_ARQ = { preferred: 290, min: 180, range: 470 };
const DIST_MAG = { preferred: 250, min: 160, range: 420 };
const TIRO = { windup: 420, cd: 1300 };   // disparo básico entre habilidades (arqueros y magos)
const jefeTipo = {
  guerrero: (x, b) => jefe(Object.assign({ tipo: 'guerrero' }, x), Object.assign({ kit: ['slam', 'lunge', 'stomp'], stomp: STOMP }, b)),
  arquero: (x, b) => jefe(Object.assign({ tipo: 'arquero', speed: 74 }, x), Object.assign({ kit: ['fan', 'volley', 'snipe'], estilo: 'distancia', dist: DIST_ARQ, tiro: TIRO, proyectil: 'flecha', volley: VOLLEY, snipe: SNIPE, fan: Object.assign({}, J.boss.fan, { speed: 380, spread: 0.22 }) }, b)),
  mago: (x, b) => jefe(Object.assign({ tipo: 'mago', speed: 66 }, x), Object.assign({ kit: ['orb', 'nova', 'blink'], estilo: 'distancia', dist: DIST_MAG, tiro: TIRO, proyectil: 'orbe', orb: ORB, blink: BLINK, novaCerca: true }, b)),
  supremo: (x, b) => jefe(Object.assign({ tipo: 'supremo' }, x), Object.assign({ kit: ['slam', 'lunge', 'stomp', 'volley', 'orb', 'nova', 'summon', 'blink'], stomp: STOMP, volley: VOLLEY, orb: ORB, blink: BLINK, summon: { windup: 1100, count: 2 } }, b))
};
ENEMY_TYPES.jefe.tipo = 'guerrero';   // el caballero oscuro del piso 1
ENEMY_TYPES.jefe_zombi.tipo = 'mago';   // el coloso del piso 2 escupe ácido, levanta zombis y suelta anillos
ENEMY_TYPES.jefe_zombi.boss.proyectil = 'orbe';
ENEMY_TYPES.jefe_ogro.tipo = 'guerrero';
// Piso 1: los tres guardianes, uno de cada tipo
ENEMY_TYPES.mini_c1 = jefeTipo.guerrero({ nombre: 'Guardián del casco', sprite: 'ogro', scale: 2.1, size: 38, hp: 330, xp: 70, speed: 58 }, { kit: ['slam', 'lunge'] });
ENEMY_TYPES.mini_c2 = jefeTipo.mago({ nombre: 'Guardián de la armadura', sprite: 'nigromante', scale: 2.1, size: 34, hp: 290, xp: 70 }, { kit: ['orb', 'blink'], orb: Object.assign({}, ORB, { damage: 14 }) });
ENEMY_TYPES.mini_c3 = jefeTipo.arquero({ nombre: 'Guardián de las perneras', sprite: 'tirador_hueso', scale: 2.1, size: 34, hp: 270, xp: 70 }, { kit: ['fan', 'snipe'], snipe: Object.assign({}, SNIPE, { damage: 22 }) });
// Piso 2
ENEMY_TYPES.mini_p2a = jefeTipo.guerrero({ nombre: 'Centinela menor', sprite: 'centinela_hueso', scale: 2.2, size: 40, hp: 400, xp: 100 }, { kit: ['slam', 'lunge'] });
ENEMY_TYPES.mini_p2b = jefeTipo.arquero({ nombre: 'Tirador de hueso', sprite: 'tirador_hueso', scale: 2.2, size: 36, hp: 340, xp: 100 });
// Piso 3
ENEMY_TYPES.mini_p3a = jefeTipo.mago({ nombre: 'Chamán mayor', sprite: 'chaman_mayor', scale: 2.2, size: 36, hp: 370, xp: 140 });
ENEMY_TYPES.mini_p3b = jefeTipo.arquero({ nombre: 'Cazador orco', sprite: 'cazador_orco', scale: 2.3, size: 38, hp: 380, xp: 140 });
// Piso 4: tres jefes separados, uno de cada tipo; cada uno guarda un fragmento de la llave
ENEMY_TYPES.jefe_t1 = jefeTipo.guerrero({ nombre: 'Centinela de la llave', sprite: 'centinela_hueso', scale: 2.4, size: 42, hp: 720, xp: 160 }, { kit: ['slam', 'lunge', 'stomp'] });
ENEMY_TYPES.jefe_t2 = jefeTipo.mago({ nombre: 'Nigromante de la llave', sprite: 'nigromante', scale: 2.4, size: 38, hp: 620, xp: 160 }, { kit: ['orb', 'nova', 'blink', 'summon'], summon: { windup: 1100, count: 2, cdMs: 20000 } });
ENEMY_TYPES.jefe_t3 = jefeTipo.arquero({ nombre: 'Tirador de la llave', sprite: 'cazador_orco', scale: 2.4, size: 38, hp: 600, xp: 160 });
// (sin uso por ahora)
ENEMY_TYPES.mini_p4a = jefe({ nombre: 'Centinela de hierro', sprite: 'ogro', scale: 2.4, size: 42, hp: 450, xp: 190 }, { kit: ['slam', 'lunge', 'fan'] });
ENEMY_TYPES.mini_p4b = jefe({ nombre: 'Demonio de ceniza', sprite: 'demonio', scale: 2.4, size: 40, hp: 420, xp: 190, speed: 135 }, { kit: ['fan', 'lunge', 'nova'] });
ENEMY_TYPES.jefe_p4 = jefe({ nombre: 'Señor de la llave', sprite: 'coloso_zombi', scale: 2.6, size: 46, hp: 1000, xp: 300, speed: 58, melee: Object.assign({}, J.melee, { damage: 32 }) }, { kit: ['slam', 'spit', 'stomp', 'lunge'], spit: SPIT, stomp: STOMP });
// Piso 5: tres guardianes del corazón (uno de cada tipo) y el supremo
ENEMY_TYPES.mini_rift1 = jefeTipo.guerrero({ nombre: 'Guardián espectral', sprite: 'demonio', scale: 2.5, size: 42, hp: 650, xp: 200, speed: 70, gold: [30, 50] }, { kit: ['slam', 'lunge', 'stomp'] });
ENEMY_TYPES.mini_rift2 = jefeTipo.mago({ nombre: 'Guardián de ceniza', sprite: 'brujo_ceniza', scale: 2.4, size: 38, hp: 560, xp: 200, gold: [30, 50] }, { kit: ['orb', 'nova', 'blink'], orb: Object.assign({}, ORB, { count: 2 }) });
ENEMY_TYPES.mini_rift3 = jefeTipo.arquero({ nombre: 'Guardián de sombra', sprite: 'cazador_sombra', scale: 2.3, size: 38, hp: 540, xp: 200, gold: [30, 50] });
ENEMY_TYPES.jefe_rift = jefeTipo.supremo({ nombre: 'Corazón del Rift', sprite: 'corazon_rift', scale: 2.7, size: 48, hp: 1700, xp: 500, speed: 100, gold: [60, 90], melee: Object.assign({}, J.melee, { damage: 34, windup: 700 }) },
  { gap: 500, lunge: Object.assign({}, J.boss.lunge, { damage: 30 }), nova: Object.assign({}, J.boss.nova, { count: 12, damage: 13 }), summon: { windup: 1100, count: 2, cdMs: 22000 } });
// Pisos 6 a 15: tres jefes por piso (uno de cada tipo; el principal rota) y un supremo en el 10 y el 15
const G6 = [['Verdugo orco', 'orco_guerrero'], ['Capitán enmascarado', 'orco_enmascarado'], ['Ogro de guerra', 'ogro'], ['Minotauro', 'demonio'], ['Gran duende', 'duende']];
const A6 = [['Rastreador orco', 'cazador_orco'], ['Cazador de sombra', 'cazador_sombra'], ['Tirador de hueso', 'tirador_hueso']];
const M6 = [['Brujo orco', 'chaman_mayor'], ['Brujo de ceniza', 'brujo_ceniza'], ['Nigromante', 'nigromante']];
for (let n = 6; n <= 15; n++) {
  const g = G6[n % G6.length], a = A6[n % A6.length], m = M6[(n + 1) % M6.length];
  ENEMY_TYPES['p' + n + '_g'] = jefeTipo.guerrero({ nombre: g[0], sprite: g[1], scale: 2.4, size: 42, hp: 760, xp: 150 + 25 * n }, { kit: ['slam', 'lunge', 'stomp', 'fan'] });
  ENEMY_TYPES['p' + n + '_a'] = jefeTipo.arquero({ nombre: a[0], sprite: a[1], scale: 2.4, size: 38, hp: 640, xp: 150 + 25 * n });
  ENEMY_TYPES['p' + n + '_m'] = jefeTipo.mago({ nombre: m[0], sprite: m[1], scale: 2.4, size: 38, hp: 620, xp: 150 + 25 * n }, { kit: ['orb', 'nova', 'blink', 'summon'], summon: { windup: 1100, count: 2, tipo: n <= 10 ? 'zombi_siervo' : 'zombi', cdMs: 20000 } });
}
// Sub jefes de los pisos 6 a 15 (Matías, 9-dic): más débiles que los jefes (vida ~70 %), uno de cada tipo; el carcelero vigila al artesano atrapado
for (let n = 6; n <= 15; n++) {
  const xp = 100 + 15 * n, ap = n <= 10 ? ' del osario' : ' de las profundidades';   // apellido por tramo (Matías, 13-dic)
  ENEMY_TYPES['e' + n + '_c'] = jefeTipo.guerrero({ nombre: 'Carcelero' + ap, sprite: 'centinela_hueso', scale: 2.2, size: 40, hp: 540, xp }, { kit: ['slam', 'lunge', 'stomp'] });
  ENEMY_TYPES['e' + n + '_g'] = jefeTipo.guerrero({ nombre: 'Centinela' + ap, sprite: 'centinela_hueso', scale: 2.2, size: 40, hp: 520, xp }, { kit: ['slam', 'lunge', 'fan'] });
  ENEMY_TYPES['e' + n + '_a'] = jefeTipo.arquero({ nombre: 'Vigía' + ap, sprite: 'tirador_hueso', scale: 2.2, size: 36, hp: 440, xp });
  ENEMY_TYPES['e' + n + '_m'] = jefeTipo.mago({ nombre: 'Acólito' + ap, sprite: 'nigromante', scale: 2.2, size: 36, hp: 430, xp }, { kit: ['orb', 'nova', 'blink'] });
}
ENEMY_TYPES.supremo_10 = jefeTipo.supremo({ nombre: 'Tirano del abismo', sprite: 'corazon_rift', scale: 2.8, size: 50, hp: 2000, xp: 900, speed: 105, gold: [90, 130], melee: Object.assign({}, J.melee, { damage: 36, windup: 680 }) }, { gap: 450, summon: { windup: 1100, count: 2, tipo: 'zombi_siervo', cdMs: 22000 } });
ENEMY_TYPES.supremo_15 = jefeTipo.supremo({ nombre: 'Soberano del Rift', sprite: 'corazon_rift', scale: 3, size: 52, hp: 2400, xp: 1400, speed: 110, gold: [120, 180], melee: Object.assign({}, J.melee, { damage: 40, windup: 650 }) }, { gap: 400, summon: { windup: 1100, count: 2, tipo: 'zombi', cdMs: 22000 } });
// Elementos de los jefes magos y supremos (antes de crear sus versiones purgadas, que los heredan)
Object.entries(ENEMY_TYPES).forEach(([k, T]) => {
  if (!T.boss) return;
  if (T.tipo === 'supremo') { T.elem = 'fuego'; return; }   // orbes del supremo: fuego (sin debilidades: es un muro)
  if (T.tipo !== 'mago') return;
  const m = /^[pe](\d+)_m$/.exec(k), n = m ? +m[1] : null;
  // Jefes magos: los de piso par usan hielo y los impares fuego; el acólito (sub jefe) usa el contrario de su piso
  let el = { jefe_zombi: 'hielo', mini_c2: 'hielo', mini_p3a: 'fuego', jefe_t2: 'fuego', mini_rift2: 'hielo' }[k];
  if (n !== null) el = (n % 2 === 0) === k.startsWith('p') ? 'hielo' : 'fuego';
  T.elem = el || 'fuego';
  T.res = { [T.elem]: 0.5, [T.elem === 'fuego' ? 'hielo' : 'fuego']: -0.4 };   // resiste su elemento; débil al otro (premia llegar preparado)
}); // ===== Rift purgado (Matías, 9-dic) =====
// El Rift se limpia por tramos de 5 pisos (Matías, 9-dic): vencer al supremo del piso 5 purga los pisos 1-5; a futuro, el del 10 purga
// el 6-10 y el del 15 el 11-15. Mientras un tramo sigue corrompido, lo habitan no-muertos; purgado, duendes y orcos de varios tipos.
// Los jefes conservan su tipo y sus ataques; solo cambian de aspecto y de nombre (pisos.js: JEFES_PURGADO).
ENEMY_TYPES.orco_bruto = {
  nombre: 'Orco bruto', sprite: 'orco_guerrero', scale: 2.15, size: 30, hp: 290, speed: 64, aggroR: 175, leashR: 780, gold: [3, 6], xp: 28,
  melee: { reach: 50, hitR: 58, windup: 560, recover: 820, damage: 24 }   // lento pero pega fuerte
};
ENEMY_TYPES.arquero_orco = {
  nombre: 'Arquero orco', sprite: 'cazador_orco', scale: 1.5, size: 26, hp: 90, speed: 72, aggroR: 240, leashR: 840, gold: [3, 5], xp: 24,
  ranged: { preferred: 230, min: 160, range: 340, windup: 600, cd: 1700, damage: 14, projSpeed: 280, recover: 300 }
};
ENEMY_TYPES.duende_menor = Object.assign({}, ENEMY_TYPES.zombi_menor, { nombre: 'Duende menor', sprite: 'duende', scale: 1.5 });
ENEMY_TYPES.duende_siervo = Object.assign({}, ENEMY_TYPES.zombi_siervo, { nombre: 'Duende de la banda', sprite: 'duende', scale: 1.6 });
POTION_DROP.orco_bruto = 0.015; POTION_DROP.arquero_orco = 0.025;
// Versión purgada de un jefe: mismo tipo, vida y ataques; otro aspecto y nombre. Los que invocan, llaman duendes.
const purgado = (id, nombre, sprite, extra) => {
  const T = ENEMY_TYPES[id], b = Object.assign({}, T.boss);
  const vivo = { zombi_siervo: 'duende_siervo', zombi: 'orco' };   // a quién llama en vez de levantar muertos
  if (b.summon) b.summon = Object.assign({}, b.summon, { tipo: vivo[b.summon.tipo] || (b.summon.tipo && !/zombi/.test(b.summon.tipo) ? b.summon.tipo : 'duende_menor') });
  ENEMY_TYPES[id + '_purgado'] = Object.assign({}, T, { nombre: nombre || T.nombre, sprite: sprite || T.sprite, boss: b }, extra || {});
};
purgado('jefe', 'Caudillo orco', 'orco_guerrero');
purgado('mini_c2', null, 'chaman_mayor');
purgado('mini_c3', null, 'cazador_orco');
purgado('mini_p2a', 'Bruto enmascarado', 'orco_enmascarado');
purgado('mini_p2b', 'Tirador orco', 'cazador_orco');
purgado('jefe_zombi', 'Ogro de la ciénaga', 'ogro');
purgado('jefe_t1', null, 'orco_guerrero');
purgado('jefe_t2', 'Brujo de la llave', 'chaman_mayor');
purgado('mini_rift1', 'Guardián minotauro');
purgado('jefe_rift');
// Pisos 6-15 (tramos aún sin purgar en el juego): los de hueso y los nigromantes pasan a orcos
const VIVO = { tirador_hueso: ['cazador_orco', 'Tirador orco'], nigromante: ['chaman_orco', 'Chamán de guerra'] };
for (let n = 6; n <= 15; n++) ['_g', '_a', '_m'].forEach(suf => { const T = ENEMY_TYPES['p' + n + suf], v = VIVO[T.sprite]; purgado('p' + n + suf, v && v[1], v && v[0]); });
for (let n = 6; n <= 15; n++) {
  purgado('e' + n + '_c', 'Carcelero orco', 'orco_enmascarado'); purgado('e' + n + '_g', 'Centinela orco', 'orco_guerrero');
  purgado('e' + n + '_a', 'Vigía orco', 'cazador_orco'); purgado('e' + n + '_m', 'Acólito orco', 'chaman_orco');
}
purgado('supremo_10'); purgado('supremo_15');
export const BOSS_EXTRAS = { spit: SPIT, stomp: STOMP, summon: { windup: 1100, count: 2 } };

// Aplica el RITMO a todos los monstruos (una sola vez por objeto: varios tipos comparten SPIT, STOMP, J.melee...)
(function aplicaRitmo() {
  const visto = new Set();
  const pasa = o => {
    if (!o || typeof o !== 'object' || visto.has(o)) return; visto.add(o);
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'number' && (k === 'speed' || k === 'projSpeed')) o[k] = rit(v);
      else if (typeof v === 'number' && k === 'windup') o[k] = Math.round(v / RITMO);
      else if (v && typeof v === 'object' && !Array.isArray(v)) pasa(v);
    }
  };
  Object.values(ENEMY_TYPES).forEach(pasa); pasa(BOSS_EXTRAS);
})();
