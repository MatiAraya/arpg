// ===== Simulador de combate: "nivel X con equipo Y contra el jefe del piso Z" =====
// Uso (desde la carpeta ARPG):
//   node tools/simular-combate.mjs                              -> tablas resumen del juego actual (src/combate.js) y del modelo B (propuesta antigua)
//   node tools/simular-combate.mjs guerrero 12 t1 8 [criatura]  -> un combate puntual: clase nivel equipo piso [criatura]
//        equipo (modelo actual): ninguno | guardia | cripta | p3 | p5 | t1 | t2
//        equipo (modelos B y C): un número = nivel de objeto (IL); "esp" = el esperado para ese piso
//   --modelo=actual|B|C   --uptime=0.7 (fracción del tiempo que atacas)   --acierto=0.5 (fracción de golpes enemigos que te llegan)
//
// No cambia nada del juego: lee los números reales de src/config.js, src/data/pisos.js y src/data/items.js
// y aplica las fórmulas de docs/combate-formulas.md. Modelo simplificado (objetivo único, sin pociones,
// sin Sed de sangre, sin esquivas reales): sirve para COMPARAR, no para predecir al segundo.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(path.join(RAIZ, p));
const C = await imp('src/config.js');
const { PISOS } = await imp('src/data/pisos.js');
const { ITEMS } = await imp('src/data/items.js');
const { CLASSES, ENEMY_TYPES, statsOf, levelDmgFor } = C;
const CB = await imp('src/combate.js');   // modelo "actual" = el sistema que usa el juego (nivel de criaturas, armadura/RM, diferencia de nivel)
const CLASES = ['guerrero', 'arquero', 'mago'];

// =====================================================================================
// Parámetros del modelo B (propuesto). Todo lo que Matías decida se cambia AQUÍ.
// =====================================================================================
export const B = {
  // Nivel de las criaturas de cada piso = nivel recomendado para el jugador
  nivelPiso: p => Math.round(1 + 1.65 * (p - 1)),   // p1 = 1, p3 = 4, p5 = 8, p8 = 13, p10 = 16, p15 = 24
  extraJefe: 2,                                     // guardianes, jefes y supremos: +2 niveles sobre su piso
  // Presupuesto de equipo por nivel de objeto (IL). Igual para las 3 clases: solo cambia si da ataque o inteligencia.
  // Crece más que lineal: al principio pesa más el nivel del personaje, al final pesa más el equipo.
  arma:  IL => ({ poder: Math.round(2 + 0.07 * IL * IL + 0.6 * IL), hp: Math.round(4 + 1.2 * IL) }),
  pecho: IL => ({ def: Math.round(2 + 0.9 * IL), hp: Math.round(10 + 2.2 * IL), poder: Math.round(0.02 * IL * IL) }),
  pieza: IL => ({ def: Math.round(1 + 0.55 * IL), hp: Math.round(5 + 1.3 * IL), poder: Math.round(0.012 * IL * IL) }),   // casco y perneras
  // Mitigación: porcentual con rendimientos decrecientes; K sube con el nivel del que te pega
  defK: N => 30 + 6 * N, defTope: 0.70,
  // Diferencia de nivel (opcional): +2 % por nivel sobre la criatura (máx +10 %), -4 % por nivel bajo ella (máx -40 %)
  difSobre: 0.02, difBajo: 0.04, difMaxSobre: 5, difMaxBajo: 10,
  // Crítico (opcional): igual para las 3 clases; el equipo podría subirlo más adelante
  critProb: 0.05, critMult: 1.5,
  // OBJETIVOS DE DISEÑO para el jugador "esperado" (nivel = nivel del piso, equipo de ese piso)
  ttk:    { normal: 8, guardian: 40, jefe: 70, supremo: 110 },   // segundos que debería tardar en matarlo
  golpes: { normal: 12, guardian: 8, jefe: 6, supremo: 5 },      // golpes que aguanta (personaje promedio de las 3 clases)
  extraVida: 0.01   // +1 % de vida por nivel de criatura: combates algo más largos al fondo
};
// Modelo C (números grandes estilo Tibia): todo ×10 y la armadura RESTA puntos fijos a cada golpe
export const MC = { escala: 10, armaduraCriatura: N => 40 + 8 * N, minimo: 0.15, restaDef: 2 };

const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const pos = process.argv.slice(2).filter(a => !a.startsWith('--'));
// Supuestos por clase: el guerrero pelea encima (ataca más tiempo, recibe más); el arquero se detiene para disparar
export const SUPUESTOS = { guerrero: { uptime: 0.75, acierto: 0.6 }, arquero: { uptime: 0.6, acierto: 0.4 }, mago: { uptime: 0.7, acierto: 0.4 } };
const GCD = 400;   // tras una habilidad, 0,4 s antes de la siguiente acción

// ---------------- Equipo ----------------
const EQUIPOS = {
  ninguno: cl => ({ arma: { guerrero: 'espada_vieja', arquero: 'arco_viejo', mago: 'baston_viejo' }[cl] }),
  guardia: cl => ({ arma: { guerrero: 'espada_guardia', arquero: 'arco_guardia', mago: 'baston_guardia' }[cl] }),
  cripta: cl => Object.assign(EQUIPOS.guardia(cl), { casco: 'casco_cripta', armadura: 'armadura_cripta', perneras: 'perneras_cripta' }),
  p3: cl => ({ arma: `arma_${cl}_p3`, casco: 'casco_p3', armadura: 'armadura_p3', perneras: 'perneras_p3' }),
  p5: cl => ({ arma: `arma_${cl}_p5`, casco: 'casco_p5', armadura: 'armadura_p5', perneras: 'perneras_p5' }),
  t1: cl => ({ arma: `arma_${cl}_t1`, casco: `casco_${cl}_t1`, armadura: `armadura_${cl}_t1`, perneras: `perneras_${cl}_t1` }),
  t2: cl => ({ arma: `arma_${cl}_t2`, casco: `casco_${cl}_t2`, armadura: `armadura_${cl}_t2`, perneras: `perneras_${cl}_t2` })
};
// Equipo sintético de nivel IL según el presupuesto (se agrega a ITEMS solo dentro del simulador)
function equipoIL(cl, IL) {
  const st = cl === 'mago' ? 'int' : 'atk', id = s => `_sim_${s}_${cl}_${IL}`;
  const mk = (s, o) => { const b = { hp: o.hp, def: o.def || 0 }; b[st] = o.poder || 0; ITEMS[id(s)] = { nombre: s + ' IL' + IL, slot: s, bonus: b }; return id(s); };
  return { arma: mk('arma', B.arma(IL)), armadura: mk('armadura', B.pecho(IL)), casco: mk('casco', B.pieza(IL)), perneras: mk('perneras', B.pieza(IL)) };
}
function personaje(clase, nivel, eq, piso) {
  const equipo = /^\d+$/.test(String(eq)) ? equipoIL(clase, +eq) : eq === 'esp' ? equipoIL(clase, B.nivelPiso(piso)) : EQUIPOS[eq](clase);
  Object.values(equipo).forEach(id => { if (!ITEMS[id]) throw new Error('Objeto desconocido: ' + id); });
  const ids = CLASSES[clase].skills.map(s => s.id);
  return { clase, nivel, equipo, arma: equipo.arma, runas: {}, aprendidas: nivel >= 5 ? ids.slice(0, 2) : [], maestria: Object.fromEntries(ids.map(i => [i, true])), barra: [] };
}

// ---------------- Kit de cada clase (daño base, recarga, coste), leído de config.js ----------------
function kit(clase) {
  const S = CLASSES[clase].skills;
  if (clase === 'guerrero') return { basico: { dano: C.SLASH.damage, cd: C.SLASH.cd }, skills: [{ id: 'abanico', dano: 3 * C.FURIOSOS.damage, golpes: 3, cd: S[1].cd, coste: S[1].rabia }] };
  if (clase === 'arquero') return { basico: { dano: C.ARROW.damage, cd: C.ARROW.cd }, skills: [{ id: 'potente', potencia: C.POWER.damage, cd: S[0].cd, coste: S[0].mana }, { id: 'empuje', dano: C.PUSH.damage, cd: S[1].cd, coste: S[1].mana }] };
  return { basico: { dano: C.MISSILE.damage, cd: C.MISSILE.cd }, skills: [{ id: 'bola', dano: C.FIREBALL.damage, cd: S[0].cd, coste: S[0].mana }, { id: 'area', dano: C.BLAST.damage, cd: S[1].cd, coste: S[1].mana }] };
}

// ---------------- Rol y ataque de las criaturas ----------------
function rolDe(t, piso) {
  if (t.startsWith('supremo') || t === 'jefe_rift') return 'supremo';
  const j = (PISOS[piso].jefes || []).find(x => x.t === t);
  if (!j && !ENEMY_TYPES[t].boss) return 'normal';
  return j && j.mini ? 'guardian' : 'jefe';
}
const ataqueDe = T => T.melee ? { dano: T.melee.damage, ciclo: T.melee.windup + T.melee.recover + (T.boss ? T.boss.gap : 0) } : { dano: T.ranged.damage, ciclo: T.ranged.cd };

// ---------------- Golpes del jugador (tiempo activo; maná y furia se recuperan en tiempo real) ----------------
function simularGolpes(c, modelo, nivelE, hpE, tope, uptime, armadura = 0, E = null) {
  const s = statsOf(c), K = kit(c.clase);
  let mult = levelDmgFor(c);
  if (modelo === 'actual' && E) mult *= (1 - CB.reduccion(CB.tipoDanoClase(c.clase) === 'magico' ? E.rm : E.arm, c.nivel)) * CB.difNivel(c.nivel, E.nivel);
  if (modelo === 'B' && nivelE != null) {
    const d = c.nivel - nivelE;
    mult *= d >= 0 ? 1 + B.difSobre * Math.min(d, B.difMaxSobre) : 1 - B.difBajo * Math.min(-d, B.difMaxBajo);
    mult *= 1 + B.critProb * (B.critMult - 1);
  }
  const esc = modelo === 'C' ? MC.escala : 1;
  const golpe = (base, n = 1) => { const g = base / n * mult * esc; return n * Math.max(1, Math.round(armadura ? Math.max(g * MC.minimo, g - armadura) : g)); };
  const dt = 50; let t = 0, hp = hpE, dano = 0, rec = c.clase === 'guerrero' ? 0 : s.mana, listo = 0, pot = false, gcd = 0;
  const cd = K.skills.map(() => 0), hab = c.aprendidas.length > 0;
  const pega = d => { hp -= d; dano += d; if (c.clase === 'guerrero') rec = Math.min(100, rec + d / esc * C.FURIA.porGolpe); };
  while (hp > 0 && t < tope) {
    if (c.clase !== 'guerrero') rec = Math.min(s.mana, rec + s.manaRegen * dt / 1000 / uptime);
    if (hab) K.skills.forEach((sk, i) => {
      if (t < gcd || t < cd[i] || rec < sk.coste || hp <= 0) return;
      if (sk.potencia) { if (pot) return; pot = true; } else pega(golpe(sk.dano, sk.golpes || 1));
      rec -= sk.coste; cd[i] = t + sk.cd; gcd = t + GCD;
    });
    if (t >= listo && t >= gcd && hp > 0) {
      const base = pot ? K.skills[0].potencia : K.basico.dano; pot = false;
      pega(golpe(base)); listo = t + K.basico.cd;
    }
    t += dt;
  }
  return { t, dano, golpeBasico: golpe(K.basico.dano) };
}

// ---------------- El "jugador esperado" de cada nivel (modelo B): de aquí salen las criaturas ----------------
const cacheRef = new Map();
export function referencia(N) {
  if (cacheRef.has(N)) return cacheRef.get(N);
  let dps = 0, hp = 0, def = 0;
  CLASES.forEach(cl => {
    const c = personaje(cl, N, N), s = statsOf(c);
    const u = SUPUESTOS[cl].uptime;   // DPS REAL (activo × uptime) contra un muñeco durante 90 s
    dps += simularGolpes(c, 'B', N, 1e12, 90000 * u, u).dano / 90 / 3;
    hp += s.hp / 3; def += s.def / 3;
  });
  const r = { dps, hp, def, mit: Math.min(B.defTope, def / (def + B.defK(N))), mitJefe: Math.min(B.defTope, def / (def + B.defK(N + B.extraJefe))) };
  cacheRef.set(N, r); return r;
}

// ---------------- Criatura según el modelo ----------------
function enemigo(t, piso, modelo) {
  const T = ENEMY_TYPES[t], P = PISOS[piso], rol = rolDe(t, piso), at = ataqueDe(T);
  if (modelo === 'actual') {
    const j = (P.jefes || []).find(x => x.t === t), k = CB.statsCriatura(T, piso, j);
    return { nombre: T.nombre, rol, nivel: k.nivel, hp: k.hp, dano: at.dano * k.golpe, ciclo: at.ciclo, arm: k.arm, rm: k.rm, tipo: T.magico || T.tipo === 'mago' ? 'magico' : 'fisico' };
  }
  const NP = B.nivelPiso(piso), N = NP + (rol === 'normal' ? 0 : B.extraJefe), ref = referencia(NP);   // el jugador esperado es el del nivel del piso
  const peso = rol === 'normal' ? T.hp / ENEMY_TYPES.soldado.hp : 1;   // un chamán sigue siendo más frágil que un orco
  const hp = Math.round(ref.dps * B.ttk[rol] * peso * (1 + B.extraVida * (N - 1)));
  const pesoG = rol === 'normal' ? at.dano / (T.melee ? ENEMY_TYPES.soldado.melee.damage : ENEMY_TYPES.arquero.ranged.damage) : 1;
  const dano = ref.hp / B.golpes[rol] / (1 - (rol === 'normal' ? ref.mit : ref.mitJefe)) * pesoG;
  const e = { nombre: T.nombre, rol, nivel: N, hp, dano, ciclo: at.ciclo };
  if (modelo === 'C') { e.hp *= MC.escala; e.dano *= MC.escala; e.armadura = MC.armaduraCriatura(N); }
  return e;
}

// ---------------- Un combate ----------------
export function combate({ clase, nivel, equipo, piso, criatura, modelo = 'actual', uptime, acierto }) {
  uptime = +(arg.uptime || uptime || SUPUESTOS[clase].uptime); acierto = +(arg.acierto || acierto || SUPUESTOS[clase].acierto);
  const c = personaje(clase, nivel, equipo, piso), s = statsOf(c), E = enemigo(criatura, piso, modelo);
  const g = simularGolpes(c, modelo, E.nivel, E.hp, 600000, uptime, E.armadura || 0, E);
  const ttk = g.t / 1000 / uptime, hpJ = s.hp * (modelo === 'C' ? MC.escala : 1);
  let rec;
  if (modelo === 'actual') rec = E.dano * (1 - CB.reduccion(E.tipo === 'magico' ? s.rm : s.def, E.nivel)) * CB.difNivel(E.nivel, c.nivel);
  else if (modelo === 'B') rec = E.dano * (1 - Math.min(B.defTope, s.def / (s.def + B.defK(E.nivel))));
  else rec = Math.max(E.dano * MC.minimo, E.dano - s.def * MC.restaDef * MC.escala);
  rec = Math.max(1, Math.round(rec));
  const ttd = hpJ / (rec * acierto / (E.ciclo / 1000));
  return { clase, nivel, equipo, piso, criatura, modelo, E, golpeBasico: g.golpeBasico, rec, golpesMorir: Math.ceil(hpJ / rec), ttk, ttd, margen: ttd / ttk };
}

// ---------------- Salida ----------------
const n1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
export const fila = r => `| ${r.clase} | ${r.nivel} | ${r.equipo} | ${r.piso} | ${r.E.nombre}${r.E.nivel ? ' (nv ' + r.E.nivel + ')' : ''} | ${r.E.hp} | ${r.golpeBasico} | ${r.rec} | ${r.golpesMorir} | ${n1(r.ttk)} s | ${n1(r.ttd)} s | ${n1(r.margen)} |`;
export const CAB = '| Clase | Nivel | Equipo | Piso | Contra | Vida | Tu golpe básico | Golpe que recibes | Golpes que aguantas | Tardas en matarlo | Tardas en morir | Margen |\n|---|---|---|---|---|---|---|---|---|---|---|---|';
// Escenarios: nivel y equipo que un jugador tendría razonablemente en cada piso hoy (supuesto, ver documento)
export const JEFES = [[1, 2, 'guardia', 'jefe'], [3, 4, 'cripta', 'jefe_ogro'], [5, 8, 'p3', 'jefe_rift'], [8, 13, 't1', 'p8_g'], [10, 16, 't1', 'supremo_10'], [15, 24, 't2', 'supremo_15']];
export const NORMALES = [[1, 1, 'guardia', 'soldado'], [3, 4, 'cripta', 'orco'], [5, 8, 'p3', 'orco'], [8, 13, 't1', 'goblin'], [10, 16, 't1', 'goblin'], [15, 24, 't2', 'orco']];
const eqDe = (m, eq) => m === 'actual' ? eq : 'esp';

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const modelos = arg.modelo ? [arg.modelo] : ['actual', 'B'];
  if (pos.length >= 4) {
    const [clase, nivel, equipo, piso, criatura] = pos, p = +piso;
    const cr = criatura || PISOS[p].jefes[PISOS[p].jefes.length - 1].t;
    console.log(CAB); modelos.forEach(m => console.log(fila(combate({ clase, nivel: +nivel, equipo, piso: p, criatura: cr, modelo: m }))));
  } else {
    modelos.forEach(m => {
      console.log(`\n### Modelo ${m}: jefes\n\n${CAB}`);
      JEFES.forEach(([p, nv, eq, cr]) => CLASES.forEach(cl => console.log(fila(combate({ clase: cl, nivel: nv, equipo: eqDe(m, eq), piso: p, criatura: cr, modelo: m })))));
      console.log(`\n### Modelo ${m}: criaturas normales\n\n${CAB}`);
      NORMALES.forEach(([p, nv, eq, cr]) => CLASES.forEach(cl => console.log(fila(combate({ clase: cl, nivel: nv, equipo: eqDe(m, eq), piso: p, criatura: cr, modelo: m })))));
    });
  }
}
