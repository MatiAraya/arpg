// ===== Equipo: stats base por nivel oculto, rarezas y propiedades al azar (diseño en docs/combate-sistema.md, sección 6) =====
// Cada pieza de equipo tiene un NIVEL OCULTO (el jugador ve el tier y la rareza). Sus stats base salen de ese nivel:
// un set normal de cierto nivel aporta una fracción fija de lo que da el nivel del jugador (al principio manda el nivel; después, el equipo).
// Normal = solo base · Raro = base ×1,15 + 1 propiedad de la pool 1 · Épico = base ×1,30 + pool 1 + pool 2.
// Los objetos que caen con rareza son únicos: se registran en ITEMS con un id propio y su ficha se guarda en el personaje (c.objetos).
import { ITEMS } from './items.js';
import { COMBATE } from '../combate.js';

let STATS = null;   // lo entrega config.js al cargar (evita importar config desde aquí)
export function configurarEquipo(stats) { STATS = stats; rehacerBase(); }

// ---- Reparto nivel / equipo: fracción del total que aporta un set NORMAL del nivel L ----
const TRAMOS = [[1, 0.2], [5, 0.2], [10, 0.4], [15, 0.5], [20, 0.6], [25, 0.7]];
export function partEquipo(L) {
  if (L <= TRAMOS[0][0]) return TRAMOS[0][1];
  for (let i = 1; i < TRAMOS.length; i++) {
    const [l1, r1] = TRAMOS[i - 1], [l2, r2] = TRAMOS[i];
    if (L <= l2) return r1 + (r2 - r1) * (L - l1) / (l2 - l1);
  }
  return TRAMOS[TRAMOS.length - 1][1];
}
// Cómo se reparte cada stat entre las piezas, y armadura/RM según el material de la clase
const REPARTO = {
  poder: { arma: 0.6, armadura: 0.2, casco: 0.1, perneras: 0.1, anillo: 0.1, amuleto: 0.03 },   // anillo y amuleto van aparte del set: son un extra chico
  def:   { arma: 0,   armadura: 0.45, casco: 0.25, perneras: 0.3, anillo: 0, amuleto: 0.15 },
  hp:    { arma: 0.15, armadura: 0.4, casco: 0.2, perneras: 0.25, anillo: 0.08, amuleto: 0.2 }
};
const MATERIAL = { guerrero: [1, 0.5], arquero: [0.75, 0.75], mago: [0.5, 1], null: [0.75, 0.75] };   // [armadura, RM]
const DEF_CLASE = { guerrero: 1, arquero: 0.8, mago: 0.7, null: 0.8 };
const VIDA_EQUIPO = 0.5;   // la vida del equipo va a la mitad del reparto (para que la vida no se dispare)
const valorNivel = (cl, k, L) => STATS[cl][k].base + STATS[cl][k].sube * (L - 1);

// Stats base de una pieza (slot) para una clase (null = sirve a todas) con nivel oculto L
export function statsBase(slot, clase, L) {
  const r = partEquipo(L), f = r / (1 - r), b = {};
  const hpCl = clase || 'arquero';
  b.hp = Math.round(valorNivel(hpCl, 'hp', L) * f * VIDA_EQUIPO * REPARTO.hp[slot]);
  const def = valorNivel('guerrero', 'def', L) * f * DEF_CLASE[clase] * REPARTO.def[slot], [ma, mr] = MATERIAL[clase];
  b.def = Math.round(def * ma); b.rm = Math.round(def * mr);
  const poder = cl => Math.round(valorNivel(cl, STATS[cl].poder, L) * f * REPARTO.poder[slot]);
  if (clase === 'mago') b.int = poder('mago');
  else if (clase) b.atk = poder(clase);
  else { b.atk = poder('arquero'); b.int = poder('mago'); }   // piezas sin clase (cripta): sirven a todos
  if (clase === 'mago' || !clase) b.mana = Math.round(valorNivel('mago', 'mana', L) * f * 0.3 * REPARTO.hp[slot]);
  // Mínimos: toda pieza da algo de lo suyo (en la cripta los números son chicos y el redondeo los dejaría en 0)
  b.hp = Math.max(1, b.hp);
  if (slot === 'arma' || slot === 'anillo') ['atk', 'int'].forEach(k => { if (k in b) b[k] = Math.max(1, b[k]); });
  else if (slot === 'amuleto') { b.def = Math.max(1, b.def); b.rm = Math.max(1, b.rm); }
  else { b.def = Math.max(1, b.def); b.rm = Math.max(1, b.rm); }
  Object.keys(b).forEach(k => { if (!b[k]) delete b[k]; });
  return b;
}

// ---- Nivel oculto de las piezas que ya existen (las que no tienen nivel propio quedan como estaban) ----
const nivelPiso = COMBATE.nivelPiso;
export const NIVEL_OBJETO = {
  espada_guardia: 2, arco_guardia: 2, baston_guardia: 2,
  casco_cripta: 2, armadura_cripta: 2, perneras_cripta: 2, anillo_t1: 8, amuleto_t1: 8
};
['guerrero', 'arquero', 'mago'].forEach(cl => {
  [2, 3, 4, 5].forEach(n => { NIVEL_OBJETO[`arma_${cl}_p${n}`] = nivelPiso(n); });
  ['arma', 'casco', 'armadura', 'perneras'].forEach(sl => { NIVEL_OBJETO[`${sl}_${cl}_t1`] = 10; NIVEL_OBJETO[`${sl}_${cl}_t2`] = 15; });
});
[2, 3, 4, 5].forEach(n => ['casco', 'armadura', 'perneras'].forEach(sl => { NIVEL_OBJETO[`${sl}_p${n}`] = nivelPiso(n); }));
function rehacerBase() {
  Object.entries(NIVEL_OBJETO).forEach(([id, L]) => {
    const it = ITEMS[id];
    if (!it) return;
    it.nivelObj = L; it.tier = tierDe(L);
    it.bonus = statsBase(it.slot, it.clase || null, L);
  });
}

// ---- Tier (lo que ve el jugador) según el nivel oculto ----
// 0 = cripta (pisos 1-5), I = pisos 6-10, II = 11-15, III = 16-20 (futuro)
export const tierDe = L => L <= 7 ? 0 : L <= 13 ? 1 : L <= 19 ? 2 : 3;
export const TIER_TXT = ['Cripta', 'Tier I', 'Tier II', 'Tier III'];

// ---- Rarezas del equipo ----
export const RAREZA_EQ = {
  normal: { nombre: 'Normal', color: '#c4bfb2', hex: 0xc4bfb2, n: 0, mult: 1,    pools: 0 },
  raro:   { nombre: 'Raro',   color: '#7ea7d8', hex: 0x7ea7d8, n: 1, mult: 1.15, pools: 1 },
  epico:  { nombre: 'Épico',  color: '#b48fdc', hex: 0xb48fdc, n: 2, mult: 1.30, pools: 2 }
};

// ---- Pools de propiedades: [mín, máx] por tier (0 cripta, 1, 2, 3). Los tramos de cada tier no se pisan ----
// k: clave del bono · pct: se muestra en % · tope: máximo sumando todo el equipo (lo aplica statsOf)
export const POOLS = {
  1: {
    pieza: [
      { k: 'hp',   nombre: 'vida',               r: [[2, 4], [5, 10], [11, 22], [23, 40]] },
      { k: 'mana', nombre: 'maná',               r: [[2, 4], [5, 12], [13, 28], [29, 50]] },
      { k: 'def',  nombre: 'armadura',           r: [[1, 1], [2, 3], [4, 7], [8, 12]] },
      { k: 'rm',   nombre: 'resistencia mágica', r: [[1, 1], [2, 3], [4, 7], [8, 12]] }
    ],
    arma: [
      { k: 'poderPct', nombre: 'poder', pct: true, r: [[1, 2], [3, 5], [6, 9], [10, 15]] },
      { k: 'hp',   nombre: 'vida',               r: [[2, 4], [5, 10], [11, 22], [23, 40]] },
      { k: 'mana', nombre: 'maná',               r: [[2, 4], [5, 12], [13, 28], [29, 50]] }
    ]
  },
  2: {
    pieza: [
      { k: 'resFuego', nombre: 'resistencia al fuego', pct: true, r: [[1, 2], [3, 5], [6, 9], [10, 16]] },
      { k: 'resHielo', nombre: 'resistencia al hielo', pct: true, r: [[1, 2], [3, 5], [6, 9], [10, 16]] },
      { k: 'cdr',      nombre: 'reducción de cooldown', pct: true, r: [null, [1, 1], [2, 3], [4, 5]] },
      { k: 'dr',       nombre: 'reducción de daño',     pct: true, r: [null, [1, 1], [2, 2], [3, 3]] }
    ],
    arma: [
      { k: 'elemFuego', nombre: 'del golpe como fuego', pct: true, r: [[5, 9], [10, 14], [15, 24], [25, 35]] },
      { k: 'elemHielo', nombre: 'del golpe como hielo', pct: true, r: [[5, 9], [10, 14], [15, 24], [25, 35]] },
      { k: 'crit',      nombre: 'de crítico',           pct: true, r: [[1, 2], [3, 4], [5, 7], [8, 12]] },
      { k: 'pen',       nombre: 'de penetración',       pct: true, r: [[1, 2], [3, 4], [5, 7], [8, 12]] }
    ]
  }
};
// Topes sumando todo el equipo (fracciones)
export const TOPES = { resFuego: 0.5, resHielo: 0.5, cdr: 0.15, dr: 0.09, crit: 0.5, pen: 0.5 };
export const CRITICO = 1.5;   // un crítico pega ×1,5

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const elegir = lista => lista[Math.floor(Math.random() * lista.length)];

// Texto de una propiedad ("+12 vida", "+4 % resistencia al fuego")
// Qué pool de propiedades usa cada ranura: el arma y el anillo, las ofensivas; el resto, las defensivas
export const tipoPool = slot => slot === 'arma' || slot === 'anillo' ? 'arma' : 'pieza';
export const textoProp = p => '+' + p.v + (p.pct ? ' % ' : ' ') + p.nombre;

// Crea un objeto con rareza a partir de una pieza base (para la forma y el nombre) y un nivel oculto.
// Devuelve el id nuevo, ya registrado en ITEMS y guardado en c.objetos.
export function crearObjeto(c, baseId, rareza, L, elegida) {   // elegida: clave de la propiedad de la pool 1 que se pide (pieza fina)
  const base = ITEMS[baseId];
  if (!base || !base.slot) return baseId;
  const R = RAREZA_EQ[rareza] || RAREZA_EQ.normal, t = tierDe(L), tipo = tipoPool(base.slot);
  const bonus = statsBase(base.slot, base.clase || null, L);
  Object.keys(bonus).forEach(k => { bonus[k] = Math.round(bonus[k] * R.mult); });
  const props = [];
  for (let n = 1; n <= R.pools; n++) {
    const op = POOLS[n][tipo].filter(o => o.r[t] && !props.some(p => p.k === o.k || (p.k.startsWith('elem') && o.k.startsWith('elem'))));
    const o = (n === 1 && elegida && op.find(x => x.k === elegida)) || elegir(op), [a, b] = o.r[t], v = rnd(a, b);
    props.push({ k: o.k, v, pct: !!o.pct, nombre: o.nombre });
  }
  const bb = Object.assign({}, bonus);   // base sin propiedades (sirve para el refuerzo)
  aplicarProps(bonus, props, (base.clase || c.clase) === 'mago');
  const id = 'obj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const ficha = { b: baseId, r: rareza, l: L, p: props, bonus, bb, cl: c.clase };
  if (!c.objetos) c.objetos = {};
  c.objetos[id] = ficha;
  registrar(id, ficha);
  return id;
}
function aplicarProps(bonus, props, esMago) {
  props.forEach(p => {
    if (p.k === 'poderPct') { const P = esMago ? 'int' : 'atk'; bonus[P] = Math.round((bonus[P] || 0) * (1 + p.v / 100)); }
    else bonus[p.k] = (bonus[p.k] || 0) + (p.pct ? p.v / 100 : p.v);
  });
}
// ---- Refuerzo de la encantadora (14-dic, pedido de Matías): mejora el ÍTEM, no la ranura, y viaja con él ----
// Cada nivel (+1 a +5) sube un 6 % los números principales de la pieza; las propiedades de rareza no cambian.
export const REF_MAX = 5, REF_PCT = 0.06;
const PRINCIPALES = { arma: ['atk', 'int'], anillo: ['atk', 'int'], amuleto: ['hp', 'mana'], casco: ['def', 'rm', 'hp'], armadura: ['def', 'rm', 'hp'], perneras: ['def', 'rm', 'hp'] };
const bonoBase = (f, base) => {
  if (f.bb) return Object.assign({}, f.bb);
  const R = RAREZA_EQ[f.r] || RAREZA_EQ.normal, b = statsBase(base.slot, base.clase || null, f.l);
  Object.keys(b).forEach(k => { b[k] = Math.round(b[k] * R.mult); });
  return b;
};
// Bonos de una ficha con su refuerzo (si no tiene, los que ya trae)
export function calcBonus(f, base) {
  if (!f.ref) return f.bonus;
  const bb = bonoBase(f, base), pr = PRINCIPALES[base.slot] || [], bonus = {};
  Object.keys(bb).forEach(k => { bonus[k] = pr.includes(k) ? Math.ceil(bb[k] * (1 + REF_PCT * f.ref) - 1e-9) : bb[k]; });
  aplicarProps(bonus, f.p || [], (f.cl || base.clase) === 'mago');
  return bonus;
}
// Pone en ITEMS la ficha de un objeto con rareza (al crearlo y al cargar la partida)
export function registrar(id, f) {
  const base = ITEMS[f.b];
  if (!base) return false;
  ITEMS[id] = Object.assign({}, base, { nombre: base.nombre + (f.ref ? ' +' + f.ref : ''), bonus: calcBonus(f, base), rareza: f.r, nivelObj: f.l, tier: tierDe(f.l), props: f.p, base: f.b, ref: f.ref || 0 });
  return true;
}
// Ficha del objeto puesto en una ranura (si es una pieza común, la ficha que tendría al volverse única)
function fichaDe(c, slot) {
  const id = c.equipo[slot], it = ITEMS[id];
  if (!it) return null;
  const f = c.objetos && c.objetos[id];
  if (f) return { id, f, nueva: false, base: ITEMS[f.b] };
  return { id, nueva: true, base: it, f: { b: id, r: 'normal', l: it.nivelObj || 1, p: [], bonus: Object.assign({}, it.bonus), bb: Object.assign({}, it.bonus), cl: c.clase } };
}
// Bonos que tendría la pieza de la ranura con refuerzo n (para la vista previa)
export function bonusConRef(c, slot, n) {
  const x = fichaDe(c, slot);
  return x ? calcBonus(Object.assign({}, x.f, { ref: n }), x.base) : null;
}
// Sube el refuerzo de la pieza de la ranura a n; si era una pieza común, pasa a ser un objeto único (así el refuerzo viaja con ella)
export function reforzarItem(c, slot, n) {
  const x = fichaDe(c, slot);
  if (!x) return null;
  let id = x.id;
  if (x.nueva) {
    id = 'obj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (!c.objetos) c.objetos = {};
    c.objetos[id] = x.f; c.equipo[slot] = id; if (slot === 'arma') c.arma = id;
  }
  x.f.ref = n; registrar(id, x.f);
  return id;
}
// Al cargar: registra los objetos del personaje y borra las fichas de los que ya no tiene (vendidos o desarmados)
export function registrarObjetos(c) {
  if (!c.objetos || typeof c.objetos !== 'object') c.objetos = {};
  const usados = new Set([...(c.inventario || []), ...(c.bodega || [])].map(e => e.id).concat(Object.values(c.equipo || {})));
  Object.keys(c.objetos).forEach(id => { if (!usados.has(id) || !registrar(id, c.objetos[id])) delete c.objetos[id]; });
  // Partidas con runas de ranura (sistema anterior): cada runa pasa a ser refuerzo de la pieza que llevas en esa ranura
  Object.keys(c.runas || {}).forEach(sl => { const n = Math.min(REF_MAX, c.runas[sl] || 0); if (n > 0 && c.equipo && c.equipo[sl]) reforzarItem(c, sl, n); });
  c.runas = {};
}

// ---- Botín de equipo: cada criatura según su rol (ficha del monstruo; no depende del piso) ----
// prob: probabilidad de soltar UNA pieza · rareza: [normal, raro, épico]
export const BOTIN_EQUIPO = {
  normal:   { prob: 0.01, rareza: [0.90, 0.10, 0] },
  guardian: { prob: 0.20, rareza: [0.70, 0.23, 0.07] },
  subjefe:  { prob: 0.20, rareza: [0.70, 0.23, 0.07] },
  jefe:     { prob: 0.35, rareza: [0.60, 0.30, 0.10] },
  supremo:  { prob: 1.00, rareza: [0.40, 0.40, 0.20] }
};
export function tirarRareza(rol) {
  const [n, r] = (BOTIN_EQUIPO[rol] || BOTIN_EQUIPO.normal).rareza, x = Math.random();
  return x < n ? 'normal' : x < n + r ? 'raro' : 'epico';
}
// Pieza base (forma y nombre) para un slot, una clase y un nivel oculto
export function baseParaBotin(slot, clase, L, piso) {
  const t = tierDe(L);
  if (t >= 1) return `${slot}_${clase}_t${Math.min(2, t)}`;
  const p = Math.max(2, Math.min(5, piso));
  return slot === 'arma' ? `arma_${clase}_p${p}` : `${slot}_p${p}`;
}
