// ===== Configuración general del juego: constantes, clases, enemigos y progresión =====
import { bonosEquipo } from './data/items.js';

export const PLAYER_R = 14, PLAYER_SPEED = 180, INVULN_MS = 800;
export const REGEN_PER_SEC = 0.7;        // recuperación lenta en la cripta, solo sin enemigos alertados
export const TOWN_REGEN_PER_SEC = 3;     // en el pueblo (zona segura)
export const PLAZA_REGEN_PER_SEC = 16;   // en la plaza protegida del pueblo
export const POTION_HEAL = 40;
export const POTION_DROP = { soldado: 0.015, arquero: 0.025 };   // las pociones son un objeto raro
export const RESPAWN_MS = 240000;   // las criaturas reaparecen a los 4 min...
export const RESPAWN_FAR = 700;     // ...si el jugador está lejos

// ---- Esquiva (Espacio): igual para todas las clases ----
export const DODGE_SPEED = 520, DODGE_MS = 200, DODGE_CD = 1000;

// ---- Sensación de golpe ----
export const HITSTOP_MS = 70, FLASH_MS = 90, SHAKE_MS = 90, SHAKE_POWER = 0.006;

// ---- Progresión (lenta a propósito: al jugador le gusta el grindeo) ----
export const XP_BASE = 120, XP_EXP = 1.5;
export const HP_PER_LEVEL = 0.08;        // +8 % de vida máxima por nivel
export const DMG_PER_LEVEL = 0.06;       // +6 % de daño por nivel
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
export const levelDmgFor = c => levelDmg(c.nivel) * (c.arma ? 1 : UNARMED_MULT) * (1 + bonosEquipo(c).dmg);
export const levelHp = (base, lvl) => Math.round(base * (1 + HP_PER_LEVEL * (lvl - 1)));
// Vida máxima del personaje: clase + nivel + equipo
export const maxHpFor = c => levelHp(CLASSES[c.clase].hp, c.nivel) + bonosEquipo(c).hp;
export const levelDmg = lvl => 1 + DMG_PER_LEVEL * (lvl - 1);

// ---- Clases ----
//  Las habilidades (teclas 1 y 2) NO se tienen al inicio: se aprenden con el maestro de la clase (Fase B).
//  El personaje guarda en `aprendidas` los ids de las que ya sabe.
export const CLASSES = {
  guerrero: {
    nombre: 'GUERRERO', color: 0x44aaff, hp: 120,
    descripcion: 'Cuerpo a cuerpo\nAguanta y pelea de frente',
    basico: 'Espadazo con clic',
    maestro: 'Capitán Rolf',
    skills: [{ id: 'abanico', nombre: 'Abanico', cd: 3000 }, { id: 'onda', nombre: 'Onda', cd: 8000 }]
  },
  arquero: {
    nombre: 'ARQUERO', color: 0x55dd66, hp: 70, shootMoving: false,
    descripcion: 'A distancia (flecha)\nPega fuerte, aguanta poco',
    basico: 'Flecha dirigida con clic',
    maestro: 'Cazadora Mira',
    skills: [{ id: 'potente', nombre: 'Potente', cd: 8000 }, { id: 'empuje', nombre: 'Empuje', cd: 7000 }]
  },
  mago: {
    nombre: 'MAGO', color: 0xbb66ff, hp: 60, shootMoving: true,
    descripcion: 'A distancia (magia)\nDispara caminando',
    basico: 'Misil dirigido con clic',
    maestro: 'Maestro Orin',
    skills: [{ id: 'bola', nombre: 'Bola', cd: 6000 }, { id: 'area', nombre: 'Area', cd: 8000 }]
  }
};
export const CLASS_IDS = ['guerrero', 'arquero', 'mago'];

// Guerrero
export const SLASH = { range: 56, arc: 90, cd: 450, damage: 12, knockback: 0 };    // espadazo (clic izq.): no empuja ni interrumpe
export const FAN = { range: 70, arc: 150, damage: 25, knockback: 260 };             // habilidad 1: abanico (sí empuja)
export const SHOCK = { radius: 95, damage: 10, stunMs: 2000 };                       // habilidad 2: onda (aturde, sin empuje)

// Arquero
export const POWER_CAST_MS = 250;    // la flecha potente te frena un instante antes de salir
export const ARROW = { range: 300, cd: 500, damage: 8, speed: 620 };
export const POWER = { damage: 40 };
export const PUSH = { damage: 12, knockback: 650, stunMs: 1500 };

// Mago
export const MISSILE = { range: 260, cd: 1000, damage: 7, speed: 340 };
export const FIREBALL = { damage: 24, speed: 330 };
export const BLAST = { damage: 22, radius: 70, delayMs: 700, maxDist: 340 };
export const SKILL_RANGE = 400;      // alcance para habilidades dirigidas (bola, empuje)

// ---- Enemigos ----
export const WARN_COLOR = 0xffd23a;
export const ENEMY_TYPES = {
  soldado: {
    nombre: 'Soldado', sprite: 'orc_warrior', scale: 2, size: 28, hp: 150, speed: 90, aggroR: 200, leashR: 760,
    gold: [1, 3], xp: 12,
    melee: { reach: 48, hitR: 54, windup: 450, recover: 700, damage: 12 }
  },
  arquero: {
    nombre: 'Arquero enemigo', sprite: 'skelet', scale: 2, size: 26, hp: 60, speed: 85, aggroR: 260, leashR: 820,
    gold: [2, 4], xp: 18,
    ranged: { preferred: 210, min: 150, range: 320, windup: 600, cd: 1800, damage: 10, projSpeed: 260, recover: 300 }
  },
  jefe: {
    nombre: 'Jefe', sprite: 'big_demon', scale: 2.6, size: 46, hp: 700, speed: 60, aggroR: 280, leashR: 900,
    gold: [25, 40], xp: 150,
    stunMult: 0.5, kbMult: 0.3,
    melee: { reach: 70, hitR: 92, windup: 800, recover: 900, damage: 25 },
    // Habilidades del jefe (elige entre ellas); con menos de la mitad de vida se enfurece y suma la Nova
    boss: {
      gap: 700,
      lunge: { windup: 700, dur: 420, speed: 520, damage: 25 },          // embestida en línea recta
      fan:   { windup: 700, damage: 12, speed: 300, spread: 0.38 },        // 3 proyectiles en abanico
      nova:  { windup: 900, count: 10, damage: 10, speed: 220 }            // anillo de proyectiles (fase 2)
    }
  }
};

// Jefes de los pisos superiores: mismas habilidades que el jefe base, con otra apariencia y vida
const J = ENEMY_TYPES.jefe;
ENEMY_TYPES.jefe_ogro  = Object.assign({}, J, { nombre: 'Ogro de la cripta',   sprite: 'ogre',       scale: 2.4, size: 44, hp: 900 });
ENEMY_TYPES.jefe_zombi = Object.assign({}, J, { nombre: 'Coloso putrefacto',   sprite: 'big_zombie', scale: 2.4, size: 44, hp: 1100 });
ENEMY_TYPES.jefe_t1    = Object.assign({}, J, { nombre: 'Centinela de hueso',  sprite: 'ogre',       scale: 2.2, size: 40, hp: 450, xp: 100 });
ENEMY_TYPES.jefe_t2    = Object.assign({}, J, { nombre: 'Coloso menor',        sprite: 'big_zombie', scale: 2.2, size: 40, hp: 450, xp: 100 });
ENEMY_TYPES.jefe_t3    = Object.assign({}, J, { nombre: 'Demonio guardián',    sprite: 'chort',      scale: 3.2, size: 38, hp: 400, xp: 100 });
