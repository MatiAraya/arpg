// ===== Inventario y equipo del personaje =====
// char.inventario: lista de { id, n } (los materiales se apilan). char.equipo: { arma, casco, armadura, perneras } con ids.
import { ITEMS, SLOTS, invSize } from './data/items.js';

export function giveItem(c, id, n = 1) {
  const it = ITEMS[id];
  if (!it) return false;
  const apila = !it.slot;
  if (apila) {
    const e = c.inventario.find(x => x.id === id);
    if (e) { e.n += n; return true; }
  }
  if (c.inventario.length >= invSize(c)) return false;
  c.inventario.push({ id, n: apila ? n : 1 });
  return true;
}

export function countItem(c, id) {
  const e = c.inventario.find(x => x.id === id);
  let n = e ? e.n : 0;
  if (c.equipo && Object.values(c.equipo).includes(id)) n++;
  return n;
}

export function takeItem(c, id, n = 1) {
  const e = c.inventario.find(x => x.id === id);
  if (!e || e.n < n) return false;
  e.n -= n;
  if (e.n <= 0) c.inventario.splice(c.inventario.indexOf(e), 1);
  return true;
}

// ¿Puede esta clase usar el objeto?
export function puedeUsar(c, id) {
  const it = ITEMS[id];
  if (it && (it.slot === 'anillo' || it.slot === 'amuleto') && !c.accesorios) return false;   // Bruno aún no te enseñó a usarlos
  return !!it && !!it.slot && (!it.clase || it.clase === c.clase);
}

// Equipa lo que hay en la posición idx del inventario; el objeto que estaba puesto vuelve a la mochila
export function equipFromInv(c, idx) {
  const e = c.inventario[idx];
  if (!e || !puedeUsar(c, e.id)) return false;
  const slot = ITEMS[e.id].slot, previo = c.equipo[slot];
  c.inventario.splice(idx, 1);
  if (previo) c.inventario.push({ id: previo, n: 1 });
  setSlot(c, slot, e.id);
  return true;
}

export function unequip(c, slot) {
  const id = c.equipo[slot];
  if (!id || c.inventario.length >= invSize(c)) return false;
  c.inventario.push({ id, n: 1 });
  setSlot(c, slot, null);
  return true;
}

// Entrega un objeto de equipo y lo viste solo si la ranura estaba vacía
export function giveAndEquip(c, id) {
  const it = ITEMS[id];
  if (it && it.slot && !c.equipo[it.slot] && puedeUsar(c, id)) { setSlot(c, it.slot, id); return true; }
  return giveItem(c, id);
}

function setSlot(c, slot, id) {
  c.equipo[slot] = id;
  if (slot === 'arma') c.arma = id;   // `arma` se conserva para el combate y las misiones
}

export { SLOTS };
