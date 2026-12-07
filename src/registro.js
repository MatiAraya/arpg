// ===== Registro de expediciones (para medir la economía) =====
// Mide cada visita a la Cripta: duración, monstruos, oro, XP, materiales y pociones usadas.
// Cada piso es un "tramo"; bajar por la escalera abre un tramo nuevo dentro de la misma expedición.
// Al volver al pueblo se muestra el resumen y se guarda una línea en saves/registro.jsonl (a través de server.py).
import { ITEMS } from './data/items.js';
import { getSlot } from './save.js';

let exp = null;     // expedición en curso: { inicio, clase, nivelIni, tramos: [] }
let tramo = null;   // tramo (piso) en curso
let ultimo = null;  // última expedición terminada, para el resumen del pueblo

const invMap = c => { const m = {}; (c.inventario || []).forEach(e => { m[e.id] = (m[e.id] || 0) + e.n; }); return m; };

// Llamar al crear la escena de la Cripta. sigue = true si se viene bajando por la escalera.
export function regIniciar(c, piso, sigue) {
  if (!sigue || !exp) exp = { inicio: Date.now(), clase: c.clase, nivelIni: c.nivel, tramos: [] };
  tramo = { piso, t0: Date.now(), nivel: c.nivel, inv0: invMap(c), muertes: {}, xp: 0, pocVida: 0, pocMana: 0 };
}
export function regMuerte(tipo) { if (tramo) tramo.muertes[tipo] = (tramo.muertes[tipo] || 0) + 1; }
export function regXp(n) { if (tramo) tramo.xp += n; }
export function regPocion(tipo) { if (tramo) { if (tipo === 'mana') tramo.pocMana++; else tramo.pocVida++; } }

function cerrarTramo(c, oro, murio, perdido = 0) {
  if (!tramo) return null;
  const inv1 = invMap(c), items = {};
  Object.keys(inv1).forEach(id => { const d = inv1[id] - (tramo.inv0[id] || 0); if (d > 0) items[id] = d; });
  const t = {
    piso: tramo.piso, seg: Math.round((Date.now() - tramo.t0) / 1000), nivel: tramo.nivel,
    muertes: tramo.muertes, xp: tramo.xp, oro, oroPerdido: murio ? perdido : 0, murio: !!murio,
    items, pocVida: tramo.pocVida, pocMana: tramo.pocMana
  };
  exp.tramos.push(t);
  tramo = null;
  return t;
}

// Bajar al piso siguiente: se cierra el tramo, la expedición sigue
export function regBajar(c, oro) { cerrarTramo(c, oro, false); }

// Volver al pueblo: se cierra la expedición, se guarda y queda lista para el resumen
export function regTerminar(c, oro, murio, perdido = 0) {
  if (!exp) return;
  cerrarTramo(c, oro, murio, perdido);
  const r = { fecha: new Date().toISOString(), nombre: c.nombre, clase: exp.clase, nivelIni: exp.nivelIni, nivelFin: c.nivel, tramos: exp.tramos };
  ultimo = r; exp = null;
  try { fetch('/api/registro?slot=' + getSlot(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) }).catch(() => {}); } catch (e) { /* sin servidor: solo se muestra */ }
}

// Devuelve (y consume) la última expedición para mostrarla en el pueblo
export function regTomarResumen() { const r = ultimo; ultimo = null; return r; }

// Texto del resumen para el panel del pueblo
export function regTexto(r) {
  const T = r.tramos, seg = T.reduce((n, t) => n + t.seg, 0), min = Math.max(1, seg / 60);
  const sum = k => T.reduce((n, t) => n + t[k], 0);
  const muertes = T.reduce((n, t) => n + Object.values(t.muertes).reduce((a, b) => a + b, 0), 0);
  const oro = sum('oro'), perdido = sum('oroPerdido'), xp = sum('xp');
  const items = {}; T.forEach(t => Object.entries(t.items).forEach(([id, n]) => { items[id] = (items[id] || 0) + n; }));
  const pisos = [...new Set(T.map(t => t.piso))].join(', ');
  const porHora = n => Math.round(n / min * 60);
  const lineas = [
    'RESUMEN DE LA EXPEDICIÓN  ·  piso ' + pisos + '  ·  ' + Math.floor(seg / 60) + ' min ' + (seg % 60) + ' s',
    'Monstruos: ' + muertes + '   (' + porHora(muertes) + ' por hora)',
    'Oro: ' + (oro - perdido) + (perdido ? '  (perdiste ' + perdido + ' al caer)' : '') + '   (' + porHora(oro) + ' por hora)',
    'XP: ' + xp + '   (' + porHora(xp) + ' por hora)',
    'Pociones usadas: ' + sum('pocVida') + ' de vida, ' + sum('pocMana') + ' de maná'
  ];
  const mats = Object.entries(items).map(([id, n]) => n + ' ' + (ITEMS[id] ? ITEMS[id].nombre : id));
  lineas.push('Objetos: ' + (mats.length ? mats.join(', ') : 'ninguno'));
  return lineas.join('\n');
}
