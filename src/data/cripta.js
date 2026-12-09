// ===== Mapas de la Cripta: cada piso es una zona de caza grande, generada con semilla fija (el mismo piso siempre es igual) =====
// Salas de distinto tamaño (algunas con forma de L), pasillos anchos con curvas y criaturas también en los pasillos.
// El jefe está en la sala más lejana de la entrada; los jefes menores, en otras salas lejanas.

function rng(seed) {   // generador pseudoaleatorio con semilla (mulberry32)
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const CW = 700, CH = 620, MARGEN = 120, PASILLO = 100;
const choca = (a, b, m = 0) => a.x < b.x + b.w + m && a.x + a.w > b.x - m && a.y < b.y + b.h + m && a.y + a.h > b.y - m;
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));

export function crearMapa(piso, nJefes = 1) {
  const R = rng(piso * 7919 + 101);
  const rnd = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = arr => arr[Math.floor(R() * arr.length)];

  // ---- 1. Cuadrícula de celdas: crece al azar desde la entrada (a la izquierda) ----
  const gw = Math.min(6 + Math.floor((piso - 1) / 2), 9), gh = gw >= 9 ? 6 : gw >= 7 ? 5 : 4;
  const key = (cx, cy) => cx + ',' + cy, cells = new Map(), edges = [];
  const start = { cx: 0, cy: ri(0, gh - 1) };
  cells.set(key(start.cx, start.cy), { cx: start.cx, cy: start.cy, nbr: [] });
  const target = Math.round(gw * gh * 0.78), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (cells.size < target) {
    const base = pick([...cells.values()]), d = pick(dirs), nx = base.cx + d[0], ny = base.cy + d[1];
    if (nx < 0 || ny < 0 || nx >= gw || ny >= gh || cells.has(key(nx, ny))) continue;
    const c = { cx: nx, cy: ny, nbr: [] }; cells.set(key(nx, ny), c);
    base.nbr.push(c); c.nbr.push(base); edges.push([base, c]);
  }
  [...cells.values()].forEach(a => [[1, 0], [0, 1]].forEach(d => {   // algunos pasillos extra para tener vueltas
    const b = cells.get(key(a.cx + d[0], a.cy + d[1]));
    if (b && !a.nbr.includes(b) && R() < 0.18) { a.nbr.push(b); b.nbr.push(a); edges.push([a, b]); }
  }));

  // ---- 2. Distancias desde la entrada: define dónde están los jefes ----
  const s0 = cells.get(key(start.cx, start.cy)); s0.dist = 0;
  const q = [s0];
  for (let i = 0; i < q.length; i++) q[i].nbr.forEach(n => { if (n.dist === undefined) { n.dist = q[i].dist + 1; q.push(n); } });
  const lejanas = [...cells.values()].filter(c => c !== s0).sort((a, b) => b.dist - a.dist || R() - 0.5);
  const jefeCell = lejanas[0], menores = [];
  for (const c of lejanas.slice(1)) {   // jefes menores: salas lejanas y separadas entre sí
    if (menores.length >= nJefes - 1) break;
    if ([jefeCell, ...menores].every(o => Math.abs(o.cx - c.cx) + Math.abs(o.cy - c.cy) >= 2)) menores.push(c);
  }
  for (const c of lejanas.slice(1)) { if (menores.length >= nJefes - 1) break; if (!menores.includes(c)) menores.push(c); }
  const reservadas = new Set([s0, jefeCell, ...menores]);
  const libres = [...cells.values()].filter(c => !reservadas.has(c));
  const tomoCell = libres.slice().sort((a, b) => a.dist - b.dist || R() - 0.5)[0] || libres[0];   // el tomo está en una sala cercana a la entrada
  const resto = libres.filter(c => c !== tomoCell);
  const especiales = [...resto.filter(c => c.nbr.length === 1), ...resto.filter(c => c.nbr.length > 1)].slice(0, 4);   // salas para artesanos
  [tomoCell, ...especiales].forEach(c => { if (c) c.especial = true; });

  // ---- 3. Salas ----
  const rooms = [], floors = [];
  cells.forEach(c => {
    const esJefe = c === jefeCell, esIni = c === s0, grande = esJefe || menores.includes(c);
    const w = grande ? ri(CW - 230, CW - 100) : esIni ? ri(380, 460) : ri(300, CW - 170);
    const h = grande ? ri(CH - 230, CH - 110) : esIni ? ri(340, 400) : ri(280, CH - 150);
    const x = MARGEN + c.cx * CW + ri(40, CW - 40 - w), y = MARGEN + c.cy * CH + ri(50, CH - 50 - h);
    const room = { x, y, w, h, c, cx: x + w / 2, cy: y + h / 2 };
    c.room = room; rooms.push(room); floors.push({ x, y, w, h, room: true });
    if (!esIni && !esJefe && !c.especial && R() < 0.4) {   // sala con forma de L: un ala extra
      const w2 = ri(180, Math.max(200, w - 40)), h2 = ri(170, Math.max(190, h - 40));
      const x2 = clamp(x + ri(-90, w - 110), MARGEN + c.cx * CW + 30, MARGEN + c.cx * CW + CW - 30 - w2);
      const y2 = clamp(y + ri(-90, h - 110), MARGEN + c.cy * CH + 40, MARGEN + c.cy * CH + CH - 40 - h2);
      const ala = { x: x2, y: y2, w: w2, h: h2 };
      if (choca(ala, room)) floors.push(ala);
    }
  });

  // ---- 4. Pasillos anchos con curvas (en Z) entre salas vecinas ----
  const T = PASILLO, corredores = [];
  const seg = (x1, y1, x2, y2) => ({ x: Math.min(x1, x2) - T / 2, y: Math.min(y1, y2) - T / 2, w: Math.abs(x2 - x1) + T, h: Math.abs(y2 - y1) + T, x1, y1, x2, y2 });
  edges.forEach(([a, b]) => {
    const A = a.room, B = b.room;
    let segs;
    if (a.cy === b.cy) {
      const [L, Rr] = A.x < B.x ? [A, B] : [B, A], mid = (L.x + L.w + Rr.x) / 2 + ri(-30, 30);
      segs = [seg(L.cx, L.cy, mid, L.cy), seg(mid, L.cy, mid, Rr.cy), seg(mid, Rr.cy, Rr.cx, Rr.cy)];
    } else {
      const [U, D] = A.y < B.y ? [A, B] : [B, A], mid = (U.y + U.h + D.y) / 2 + ri(-30, 30);
      segs = [seg(U.cx, U.cy, U.cx, mid), seg(U.cx, mid, D.cx, mid), seg(D.cx, mid, D.cx, D.cy)];
    }
    segs.forEach(s => floors.push({ x: s.x, y: s.y, w: s.w, h: s.h }));
    corredores.push(segs);
  });
  const W = { w: MARGEN * 2 + gw * CW, h: MARGEN * 2 + gh * CH };

  // ---- 5. Decoración y objetos sólidos (sin tapar los ejes por donde pasan los pasillos) ----
  const props = [], sol = [];
  const libreDeEje = (r, x, y) => Math.abs(x - r.cx) > 90 && Math.abs(y - r.cy) > 90;
  const solido = p => { props.push(p); sol.push(p); };
  rooms.forEach(r => {
    const esIni = r.c === s0;
    if (r.w * r.h > 120000) [[0.2, 0.22], [0.8, 0.22], [0.2, 0.78], [0.8, 0.78]].forEach(([fx, fy]) => solido({ k: 'pilar', x: Math.round(r.x + r.w * fx), y: Math.round(r.y + r.h * fy), solid: [26, 26] }));
    if (!esIni && !r.c.especial && R() < 0.35) [0.2, 0.8].forEach(fx => solido({ k: 'sarcofago', x: Math.round(r.x + r.w * fx), y: Math.round(r.y + 70), solid: [28, 50] }));
    for (let i = ri(2, 4); i > 0; i--) props.push({ k: 'huesos', x: Math.round(rnd(r.x + 40, r.x + r.w - 40)), y: Math.round(rnd(r.y + 40, r.y + r.h - 30)) });
    for (let i = ri(0, 3); i > 0; i--) {
      const x = Math.round(rnd(r.x + 40, r.x + r.w - 40)), y = Math.round(rnd(r.y + 50, r.y + r.h - 40));
      if (libreDeEje(r, x, y)) solido({ k: 'barril', x, y, solid: [18, 18] });
    }
    if (r.c === tomoCell || r.c === especiales[0]) [0.16, 0.3, 0.7, 0.84].forEach(fx => solido({ k: 'estante', x: Math.round(r.x + r.w * fx), y: Math.round(r.y + 24), solid: [60, 24] }));
  });
  // Validación: ningún objeto sólido puede dejar menos de ~44 px de paso en la franja por donde entra cada pasillo
  const PASO = 44;
  const tapa = (c, x, w) => { const l = Math.max(0, (x - w / 2) - (c - T / 2)), r = Math.max(0, (c + T / 2) - (x + w / 2)); return (x + w / 2 > c - T / 2 && x - w / 2 < c + T / 2) && l < PASO && r < PASO; };
  rooms.forEach(r => {
    for (let i = sol.length - 1; i >= 0; i--) {
      const p = sol[i];
      if (p.x < r.x - 10 || p.x > r.x + r.w + 10 || p.y < r.y - 10 || p.y > r.y + r.h + 10) continue;
      if (tapa(r.cx, p.x, p.solid[0]) || tapa(r.cy, p.y, p.solid[1])) { sol.splice(i, 1); const j = props.indexOf(p); if (j >= 0) props.splice(j, 1); }
    }
  });
  const enSolido = (x, y, m = 26) => sol.some(p => Math.abs(p.x - x) < p.solid[0] / 2 + m && Math.abs(p.y - y) < p.solid[1] / 2 + m);
  const dentro = (x, y) => floors.some(f => x >= f.x + 30 && x <= f.x + f.w - 30 && y >= f.y + 30 && y <= f.y + f.h - 30);

  // ---- 6. Criaturas: en salas y también por los pasillos ----
  const spawns = [], tipo = () => (R() < 0.62 ? 'soldado' : 'arquero');
  let g = 1;
  const poner = (t, x, y) => {
    if (enSolido(x, y) || !dentro(x, y) || spawns.some(s => Math.hypot(s.x - x, s.y - y) < 70)) return false;
    spawns.push({ t, x: Math.round(x), y: Math.round(y), g: g++ }); return true;
  };
  rooms.forEach(r => {
    if (r.c === s0) return;
    const esJefe = r.c === jefeCell || menores.includes(r.c);
    let n = esJefe ? 2 : Math.max(1, Math.min(4, Math.round(r.w * r.h / 105000)));
    if (r.c.dist <= 1) n = Math.max(1, n - 1);
    if (piso === 5 && !esJefe) n = Math.min(6, Math.ceil(n * 1.8));   // el piso 5 está lleno de criaturas
    for (let tries = 0; n > 0 && tries < 40; tries++) if (poner(esJefe ? 'arquero' : tipo(), rnd(r.x + 50, r.x + r.w - 50), rnd(r.y + 60, r.y + r.h - 50))) n--;
  });
  corredores.forEach(segs => {   // monstruos en los pasillos
    const largo = segs.reduce((n, s) => n + Math.max(s.w, s.h) - T, 0);
    if (largo < 280) return;
    const mayor = segs.slice().sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h))[0];
    if (R() < (piso === 5 ? 0.9 : 0.55)) poner(tipo(), (mayor.x1 + mayor.x2) / 2, (mayor.y1 + mayor.y2) / 2);
    if (largo > 700 && R() < 0.35) poner(tipo(), mayor.x1 + (mayor.x2 - mayor.x1) * 0.25, mayor.y1 + (mayor.y2 - mayor.y1) * 0.25);
  });

  // ---- 7. Entrada, escalera, cofre, jefes y salas especiales ----
  const ini = s0.room, EXIT = { x: Math.round(ini.x + 50), y: Math.round(ini.cy) }, PLAYER_START = { x: Math.round(ini.x + 140), y: Math.round(ini.cy) };
  const jr = jefeCell.room, w = 140, h = 200;
  // Escalera (Matías, 9-dic): en una sala chica pegada a una sala profunda que NO es de jefe (bajar ya no exige vencerlos)
  const hondas = [...cells.values()].filter(c => !reservadas.has(c) && c !== tomoCell && !c.especial).sort((a, b) => b.dist - a.dist);
  const candidatas = [...hondas.slice(0, 3).map(c => c.room), jr];
  let stairs = null;
  for (const sr of candidatas) {
    if (stairs) break;
    for (const rect of [{ x: sr.cx - w / 2, y: sr.y - h + 24, w, h }, { x: sr.x + sr.w - 24, y: sr.cy - h / 2, w, h }, { x: sr.x - w + 24, y: sr.cy - h / 2, w, h }, { x: sr.cx - w / 2, y: sr.y + sr.h - 24, w, h }]) {   // sala chica de la escalera pegada a la sala del jefe
    if (rect.x < 40 || rect.y < 90 || rect.x + w > W.w - 40 || rect.y + h > W.h - 40) continue;
    if (floors.some(f => choca(rect, f, 16) && !(f.x === sr.x && f.y === sr.y))) continue;
    floors.push(rect); stairs = { x: Math.round(rect.x + w / 2), y: Math.round(rect.y + h / 2) }; break;
    }
  }
  if (!stairs) stairs = { x: Math.round(jr.x + 60), y: Math.round(jr.y + 70) };
  const chest = { x: Math.round(jr.x + jr.w - 70), y: Math.round(jr.cy) };
  const centro = c => ({ x: Math.round(c.room.cx), y: Math.round(c.room.cy) });
  const sala = i => centro(especiales[i] || lejanas[lejanas.length - 1 - i]);
  const jefes = [...menores.slice(0, nJefes - 1).map(centro), centro(jefeCell)];

  // despeja la entrada y los jefes de criaturas comunes
  const enF = (x, y) => floors.some(f => x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h);
  const alcanzables = new Set(), pila = [[Math.round(PLAYER_START.x / 20), Math.round(PLAYER_START.y / 20)]];   // solo se queda lo que se puede alcanzar a pie
  while (pila.length) {
    const [a, b] = pila.pop(), k = a + ',' + b;
    if (alcanzables.has(k) || !enF(a * 20, b * 20) || enSolido(a * 20, b * 20, 14)) continue;
    alcanzables.add(k); pila.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
  }
  const quedan = spawns.filter(s => alcanzables.has(Math.round(s.x / 20) + ',' + Math.round(s.y / 20))).filter(s => Math.hypot(s.x - PLAYER_START.x, s.y - PLAYER_START.y) > 380 && jefes.every(j => Math.hypot(s.x - j.x, s.y - j.y) > 140));
  return {
    id: 'G' + piso, WORLD: W, FLOORS: floors.map(f => ({ x: Math.round(f.x), y: Math.round(f.y), w: Math.round(f.w), h: Math.round(f.h), room: !!f.room })),
    PLAYER_START, EXIT, SPAWNS: quedan, PROPS: props,
    chest, stairs, tomo: centro(tomoCell), salas: { biblioteca: sala(0), osario: sala(1), camara: sala(2) }, jefes
  };
}
