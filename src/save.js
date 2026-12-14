// ===== Partida guardada =====
// Con cuenta: se guarda en la nube (Supabase), y sigue al jugador en cualquier equipo.
// Con Jugar.command: además en un archivo (saves/personaje.json) a través de server.py.
// Siempre queda también una copia en el almacenamiento del navegador.

import { LIBRO_DE_CLASE, ARMA_INICIAL } from './data/items.js';
import { registrarObjetos } from './data/equipo.js';
import { nubeConfigurada, restaurarSesion, leerPartidas, guardarPartida, borrarPartida, usuario, salir } from './nube.js';
import { pedirCuenta } from './ui/Login.js';

const LS_KEY = 'arpg_personaje_v1';
export const N_SLOTS = 3;
const lsKey = n => n === 0 ? LS_KEY : LS_KEY + '_' + n;
let char = null;
let slot = 0;
let slots = [null, null, null];   // resumen de cada ranura (el personaje completo)
let serverOk = false;
let slotsOk = false;   // el servidor entiende las ranuras (si no, hay que reiniciar el juego)
let nubeOk = false;
let hayServidor = false;   // el juego corre con Jugar.command (server.py)    // hay sesión iniciada: se guarda en la nube
const SIN_CUENTA = 'arpg_sin_cuenta';

export function hasServer() { return serverOk; }
export function enNube() { return nubeOk; }
export function cuenta() { return usuario(); }
export function ranurasEnServidor() { return slotsOk; }
export function getChar() { return char; }
export function getSlots() { return slots; }
export function getSlot() { return slot; }
export function elegirSlot(n) { slot = n; char = slots[n]; }

export function nuevoPersonaje(nombre, clase) {
  return normalizar({ v: 1, nombre, clase, nivel: 1, xp: 0, oro: 0, aprendidas: [], pociones: 0, hp: null, arma: ARMA_INICIAL[clase], inventario: [], equipo: { arma: ARMA_INICIAL[clase], casco: null, armadura: null, perneras: null }, cripta: { completado: 0, llave: [false, false, false], piso5: false, tomo: false, limpia: false, cofres: {} }, maestria: {}, nivelHab: {}, misiones: { cripta: 'nueva' }, pocionesMana: 0, mana: null, afinidad: {}, rescatados: {}, encargos: {}, bodega: [], runas: {}, pasivas: {}, creado: Date.now() });
}

function valido(d) {
  return d && typeof d === 'object' && typeof d.nombre === 'string' && typeof d.clase === 'string' &&
    Number.isFinite(d.nivel) && Number.isFinite(d.xp) && Number.isFinite(d.oro);
}

function normalizar(d) {
  if (!Array.isArray(d.aprendidas)) d.aprendidas = [];
  if (!Number.isFinite(d.pociones)) d.pociones = 0;
  if (d.hp === undefined) d.hp = null;
  if (!Number.isFinite(d.pocionesMana)) d.pocionesMana = 0;
  if (d.mana === undefined) d.mana = null;
  ['afinidad', 'rescatados', 'encargos', 'runas', 'vistos', 'mejoras'].forEach(k => { if (!d[k] || typeof d[k] !== 'object') d[k] = {}; });
  if (!Array.isArray(d.bodega)) d.bodega = [];
  if (d.arma === undefined) d.arma = null;
  if (!Array.isArray(d.inventario)) d.inventario = [];
  if (!d.equipo || typeof d.equipo !== 'object') d.equipo = {};
  ['arma', 'casco', 'armadura', 'perneras', 'anillo', 'amuleto'].forEach(s => { if (d.equipo[s] === undefined) d.equipo[s] = null; });
  if (d.arma && !d.equipo.arma) d.equipo.arma = d.arma;
  if (!d.equipo.arma && ARMA_INICIAL[d.clase]) { d.equipo.arma = ARMA_INICIAL[d.clase]; d.arma = d.equipo.arma; }   // todos parten con un arma muy básica   // partidas anteriores: el arma ya estaba puesta
  if (!d.misiones || typeof d.misiones !== 'object') d.misiones = { cripta: 'nueva' };
  if (!d.cripta || typeof d.cripta !== 'object') d.cripta = {};
  if (!Number.isFinite(d.cripta.completado)) d.cripta.completado = 0;
  if (!Number.isFinite(d.cripta.alcanzado)) d.cripta.alcanzado = Math.max(1, Math.min(d.cripta.completado + 1, 15));   // piso más hondo al que llegaste (bajar ya no exige vencer jefes)
  if (!Array.isArray(d.cripta.llave)) d.cripta.llave = [false, false, false];
  if (d.cripta.piso5 === undefined) d.cripta.piso5 = false;
  if (d.cripta.llave.some(Boolean) && !d.cripta.llave.every(Boolean) && !d.cripta.piso5) { d.cripta.llave = [false, false, false]; d.inventario = d.inventario.filter(e => e.id !== 'llave_pieza'); }   // la llave ahora se reúne en los pisos 2, 3 y 4
  if (d.cripta.tomo === undefined) d.cripta.tomo = false;
  if (d.cripta.limpia === undefined) d.cripta.limpia = false;
  if (!d.cripta.cofres || typeof d.cripta.cofres !== 'object') d.cripta.cofres = {};
  if (!d.cripta.minis || typeof d.cripta.minis !== 'object') d.cripta.minis = {};   // guardianes menores vencidos ('piso:número')
  if (!d.cripta.kills || typeof d.cripta.kills !== 'object') d.cripta.kills = {};   // criaturas cazadas por piso
  if (!d.cripta.explorado || typeof d.cripta.explorado !== 'object') d.cripta.explorado = {};
  if (!d.cripta.explPct || typeof d.cripta.explPct !== 'object') d.cripta.explPct = {};
  // Registro por piso (9-dic): lo que el jugador ya logró en cada piso, para que nada se repita ni se vuelva a bloquear.
  //   completo: el jefe del piso cayó al menos una vez (abre la escalera para siempre) · vencido: veces que lo has vencido
  //   jefes: { índice: hora en que cayó ese jefe } (reaparece a los JEFE_REAPARECE_MS) · cofre: hora en que abriste el cofre por última vez
  if (!d.cripta.pisos || typeof d.cripta.pisos !== 'object') d.cripta.pisos = {};
  for (let p = 1; p <= d.cripta.completado; p++) {   // partidas anteriores: se deduce de los pisos ya completados
    const e = d.cripta.pisos[p] = Object.assign({ completo: true, vencido: 1, jefes: {}, cofre: 0 }, d.cripta.pisos[p]);
    e.completo = true;
  }
  Object.values(d.cripta.pisos).forEach(e => { if (!e.jefes || typeof e.jefes !== 'object') e.jefes = {}; if (!Number.isFinite(e.cofre)) e.cofre = 0; if (!Number.isFinite(e.vencido)) e.vencido = 0; });
  if (!d.maestria || typeof d.maestria !== 'object') d.maestria = {};
  if (!d.pasivas || typeof d.pasivas !== 'object') d.pasivas = {};
  if (!d.nivelHab || typeof d.nivelHab !== 'object') d.nivelHab = {};   // nivel de cada habilidad (1 si no aparece)
  if (d.misiones.tienda === undefined && d.misiones.cripta === 'entregada' && (d.cripta.completado >= 2 || d.misiones.maestroIntro)) d.misiones.tienda = true;   // partidas anteriores: la tienda ya estaba abierta
  if (d.clase === 'guerrero') {   // el guerrero ahora usa furia: su primera habilidad es Sed de sangre
    if (d.aprendidas.includes('abanico') && !d.aprendidas.includes('sangre')) d.aprendidas.unshift('sangre');
    if (d.maestria.abanico && !d.maestria.sangre) d.maestria.sangre = true;
    d.inventario.forEach(e => { if (e.id === 'libro_abanico' && !d.aprendidas.includes('abanico') && !d.misiones.m1) e.id = 'libro_sangre'; });
  }
  // Partidas anteriores: los cofres de misiones ya cobrados y el libro inicial
  if (['lista', 'entregada'].includes(d.misiones.m1)) d.cripta.cofres[2] = true;
  if (['lista', 'entregada'].includes(d.misiones.m2)) d.cripta.cofres[3] = true;
  if (!d.misiones.libro && d.misiones.cripta && d.misiones.cripta !== 'nueva') {
    d.misiones.libro = true;
    if (!d.aprendidas.length && LIBRO_DE_CLASE[d.clase]) d.inventario.push({ id: LIBRO_DE_CLASE[d.clase], n: 1 });
  }
  if (d.cripta.completado < 1 && (d.misiones.cripta === 'lista' || d.misiones.cripta === 'entregada')) d.cripta.completado = 1;   // partidas anteriores: el jefe del piso 1 ya cayó
  registrarObjetos(d);   // equipo con rareza (raro, épico): vuelve a ITEMS con sus propiedades
  if (d.cripta.completado >= 1 && !(d.cripta.pisos[1] || {}).completo) d.cripta.pisos[1] = Object.assign({ vencido: 1, jefes: {}, cofre: 0 }, d.cripta.pisos[1], { completo: true });
  return d;
}

const huella = c => [c.creado, c.nombre, c.clase, c.nivel, c.xp, c.oro].join('|');

export async function loadSave() {
  try {   // ¿el juego corre con Jugar.command? (un servidor viejo ignora ?slot= y devolvería siempre el mismo personaje)
    const r = await fetch('/api/ping', { cache: 'no-store' });
    const j = r.ok ? await r.json() : null;
    hayServidor = !!(j && j.ok);
    slotsOk = !!(j && j.slots >= N_SLOTS);
  } catch (e) { slotsOk = false; }
  if (!hayServidor) {   // servidor muy viejo sin /api/ping: si entrega la partida como JSON, también cuenta
    try { const r = await fetch('/api/save?slot=0', { cache: 'no-store' }); hayServidor = (r.headers.get('Content-Type') || '').includes('json'); } catch (e) { /* nada */ }
  }
  for (let n = 0; n < N_SLOTS; n++) {
    let fromFile = null, fromLocal = null;
    if (hayServidor && (n === 0 || slotsOk)) {
      try {
        const r = await fetch('/api/save?slot=' + n, { cache: 'no-store' });
        if (r.status === 200 || r.status === 404) serverOk = true;
        if (r.status === 200) fromFile = await r.json();
      } catch (e) { /* sin servidor */ }
    }
    try { fromLocal = JSON.parse(localStorage.getItem(lsKey(n)) || 'null'); } catch (e) { fromLocal = null; }
    // El archivo manda; si no existe pero hay copia local, se restaura desde ella
    slots[n] = valido(fromFile) ? normalizar(fromFile) : valido(fromLocal) ? normalizar(fromLocal) : null;
    // Copias repetidas del personaje 1 (las dejó un servidor viejo que ignoraba las ranuras): se tratan como vacías
    if (n > 0 && slots[n] && slots[0] && huella(slots[n]) === huella(slots[0])) {
      slots[n] = null;
      try { localStorage.removeItem(lsKey(n)); } catch (e) { /* nada */ }
    }
    if (slots[n] && !valido(fromFile) && serverOk && (n === 0 || slotsOk)) { const keep = slot; slot = n; char = slots[n]; await persist(); slot = keep; }
  }
  await cargarNube();
  slot = slots.findIndex(c => c) >= 0 ? slots.findIndex(c => c) : 0;
  char = slots[slot];
  return char;
}

// ---- Nube: pide la cuenta (o recuerda que se eligió jugar sin cuenta) y junta las partidas ----
async function cargarNube(forzarLogin = false) {
  nubeOk = false;
  if (!nubeConfigurada()) return;
  let u = await restaurarSesion();
  if (!u) {
    let sinCuenta = false;
    try { sinCuenta = localStorage.getItem(SIN_CUENTA) === '1'; } catch (e) { /* nada */ }
    if (sinCuenta && !forzarLogin) return;
    const r = await pedirCuenta();
    try { r === 'local' ? localStorage.setItem(SIN_CUENTA, '1') : localStorage.removeItem(SIN_CUENTA); } catch (e) { /* nada */ }
    if (r !== 'cuenta') return;
    u = usuario();
  }
  let remotas;
  try { remotas = await leerPartidas(); } catch (e) {
    console.warn('Nube no disponible', e);
    if (/nube 40[13]/.test(e.message) && !forzarLogin) { salir(); return cargarNube(true); }   // la sesión guardada ya no sirve: pedir entrar de nuevo
    return;
  }
  nubeOk = true;
  for (let n = 0; n < N_SLOTS; n++) {
    const nube = valido(remotas[n]) ? normalizar(remotas[n]) : null, aqui = slots[n];
    // Gana la copia guardada más recientemente; lo que solo existe en este equipo se sube a la cuenta
    if (nube && (!aqui || (nube.guardado || 0) >= (aqui.guardado || 0))) {
      slots[n] = nube;
      try { localStorage.setItem(lsKey(n), JSON.stringify(nube)); } catch (e) { /* nada */ }
      if (serverOk && (n === 0 || slotsOk)) { try { await fetch('/api/save?slot=' + n, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nube) }); } catch (e) { /* nada */ } }
    } else if (aqui) guardarPartida(n, aqui);
  }
}

// Desde la pantalla de título: entrar con una cuenta o cerrar la sesión
export async function iniciarSesion() { await cargarNube(true); slot = slots.findIndex(c => c) >= 0 ? slots.findIndex(c => c) : 0; char = slots[slot]; }
export function cerrarSesion() {
  salir(); nubeOk = false;
  try { localStorage.setItem(SIN_CUENTA, '1'); } catch (e) { /* nada */ }
}

export function setChar(c) { char = c; slots[slot] = c; persist(); }

export async function borrarSlot(n) {
  slots[n] = null; if (slot === n) char = null;
  try { localStorage.removeItem(lsKey(n)); } catch (e) { /* nada */ }
  if (nubeOk) { try { await borrarPartida(n); } catch (e) { /* nada */ } }
  if (serverOk && (n === 0 || slotsOk)) { try { await fetch('/api/borrar?slot=' + n, { method: 'POST' }); } catch (e) { /* nada */ } }
}

export async function persist() {
  if (!char) return;
  char.guardado = Date.now();   // sirve para saber cuál copia es la más nueva (nube o equipo)
  const body = JSON.stringify(char);
  try { localStorage.setItem(lsKey(slot), body); } catch (e) { /* sin almacenamiento local: no pasa nada */ }
  if (nubeOk) guardarPartida(slot, char);
  if (!hayServidor) return;   // sin Jugar.command (por ejemplo, en la página web)
  if (slot > 0 && !slotsOk) return;   // un servidor viejo guardaría esto encima del personaje 1: solo queda en el navegador
  try {
    const r = await fetch('/api/save?slot=' + slot, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    serverOk = r.ok;
  } catch (e) { serverOk = false; }
}

export function exportSave() {
  if (!char) return;
  const blob = new Blob([JSON.stringify(char, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'personaje-' + char.nombre.replace(/[^\p{L}\p{N}]+/gu, '_') + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function importSave() {
  return new Promise(resolve => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      try {
        const d = JSON.parse(await inp.files[0].text());
        if (!valido(d)) return resolve(false);
        setChar(normalizar(d));
        resolve(true);
      } catch (e) { resolve(false); }
    };
    inp.click();
  });
}
