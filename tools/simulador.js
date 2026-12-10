// ===== Simulador de economía =====
// Estima oro, XP y materiales por hora en cada piso de la Cripta usando los MISMOS números del juego
// (vida de criaturas, daño del básico de cada clase, subida por nivel, probabilidades de botín).
// No reemplaza jugar: el tiempo "muerto" entre monstruos (caminar, esperar a regenerar) es un supuesto.
// Se usa desde tools/simulador.html (en el navegador) o con:  node tools/simular.mjs
import { ENEMY_TYPES, SLASH, ARROW, MISSILE, WEAPONS, POTION_DROP, levelDmgFor, xpToNext } from '../src/config.js';
import { PISOS, MAX_PISO, HUESO_DROP, BOTIN, BOTIN_JEFE, BASURA_RIFT } from '../src/data/pisos.js';
import { ITEMS } from '../src/data/items.js';
import { statsCriatura } from '../src/combate.js';

export const SUPUESTOS = {
  horasPorPiso: 1,        // cuánto se caza en cada piso antes de bajar
  eficiencia: 0.7,        // fracción del tiempo de pelea en que de verdad se está pegando (moverse, esquivar, fallar)
  segExtra: 10,           // segundos por monstruo caminando, buscando o regenerando vida
  mezcla: { soldado: 0.62, arquero: 0.38 }   // proporción de criaturas en los mapas (cripta.js)
};
const BASICO = { guerrero: SLASH, arquero: ARROW, mago: MISSILE };

// Equipo que suponemos que lleva el personaje en cada piso
function personaje(clase, nivel, piso) {
  const eq = { arma: WEAPONS[clase].id, casco: null, armadura: null, perneras: null };
  if (piso >= 3) eq.casco = 'casco_cripta';
  if (piso >= 4) { eq.armadura = 'armadura_cripta'; eq.perneras = 'perneras_cripta'; }
  const t = piso >= 13 ? 2 : piso >= 8 ? 1 : 0;
  if (t) {
    ['casco', 'armadura', 'perneras'].forEach(s => { const id = `${s}_${clase}_t${t}`; if (ITEMS[id]) eq[s] = id; });
    const a = `arma_${clase}_t${t}`; if (ITEMS[a]) eq.arma = a;
  }
  return { clase, nivel, arma: eq.arma, equipo: eq, runas: {}, maestria: {}, aprendidas: [] };
}

const prom = ([lo, hi]) => (lo + hi) / 2;

// Valores esperados por monstruo en un piso (sin contar el tiempo)
function porMonstruo(piso, limpia) {
  const cfg = PISOS[piso], corrupto = piso <= 5 && !limpia;
  const out = { tipos: {} };
  Object.entries(SUPUESTOS.mezcla).forEach(([t0, p]) => {
    const sust = (limpia && piso <= 5) ? {} : (cfg.sustituye || {});   // con el Rift calmado, criaturas normales
    const t = sust[t0] || t0;
    const T = ENEMY_TYPES[t]; if (!T) return;
    const mats = {};
    const tabla = corrupto ? (BASURA_RIFT[t] || []).map(b => [b[0], b[1]]) : (BOTIN[t] || []).filter(b => piso >= b[2]).map(b => [b[0], b[1]]);
    tabla.forEach(([id, pr]) => { mats[id] = (mats[id] || 0) + pr; });
    if (piso >= 2 && HUESO_DROP[t]) mats.hueso_antiguo = (mats.hueso_antiguo || 0) + HUESO_DROP[t];
    out.tipos[t] = { p, hp: statsCriatura(T, piso).hp, oro: prom(T.gold), xp: Math.round(T.xp * cfg.xp), mats, pocion: POTION_DROP[t] || 0 };
  });
  return out;
}

// Simula a un personaje que caza horasPorPiso en cada piso, del 1 al 15
export function simular(clase, opts = {}) {
  const S = Object.assign({}, SUPUESTOS, opts);
  let nivel = 1, xp = 0, oroTotal = 0, horas = 0, limpia = false;
  const filas = [];
  for (let piso = 1; piso <= MAX_PISO; piso++) {
    const pm = porMonstruo(piso, limpia), nivelIni = nivel;
    const r = { piso, nivelIni, muertes: 0, oro: 0, xp: 0, mats: {}, pociones: 0, segPorMonstruo: 0 };
    const pasos = 12, segPaso = S.horasPorPiso * 3600 / pasos;   // se recalcula el daño cada 5 minutos (sube de nivel)
    for (let k = 0; k < pasos; k++) {
      const c = personaje(clase, nivel, piso), B = BASICO[clase];
      const dps = B.damage * levelDmgFor(c) / (B.cd / 1000) * S.eficiencia;
      let seg = 0; Object.values(pm.tipos).forEach(t => { seg += t.p * (t.hp / dps + S.segExtra); });
      const n = segPaso / seg;
      r.segPorMonstruo = seg;
      Object.values(pm.tipos).forEach(t => {
        const m = n * t.p;
        r.muertes += m; r.oro += m * t.oro; r.xp += m * t.xp; r.pociones += m * t.pocion;
        Object.entries(t.mats).forEach(([id, pr]) => { r.mats[id] = (r.mats[id] || 0) + m * pr; });
        xp += m * t.xp;
      });
      while (xp >= xpToNext(nivel)) { xp -= xpToNext(nivel); nivel++; }
    }
    // Jefe y cofre del piso (una vez, al completarlo)
    const jefes = PISOS[piso].jefes || [];
    jefes.forEach(j => { const T = ENEMY_TYPES[j.t]; if (T) r.oro += prom(T.gold); });
    r.oro += piso >= 5 ? 30 + piso * 8 : 25;
    if (piso === 5) limpia = true;   // vencer el Corazón del Rift calma la Cripta
    try { (BOTIN_JEFE(piso, limpia) || []).forEach(([id, n]) => { r.mats[id] = (r.mats[id] || 0) + n; }); } catch (e) { /* tabla de jefe distinta */ }
    r.nivelFin = nivel;
    r.valorMats = Object.entries(r.mats).reduce((s, [id, n]) => s + n * ((ITEMS[id] && ITEMS[id].precio) || 0), 0);
    oroTotal += r.oro; horas += S.horasPorPiso;
    r.oroAcum = oroTotal; r.horasAcum = horas;
    filas.push(r);
  }
  return filas;
}

export const nombreItem = id => (ITEMS[id] ? ITEMS[id].nombre : id);
