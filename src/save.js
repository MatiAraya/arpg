// ===== Partida guardada =====
// Se guarda en un archivo (saves/personaje.json) a través de server.py.
// Como respaldo secundario también se copia en el almacenamiento del navegador.

import { LIBRO_DE_CLASE } from './data/items.js';

const LS_KEY = 'arpg_personaje_v1';
let char = null;
let serverOk = false;

export function hasServer() { return serverOk; }
export function getChar() { return char; }

export function nuevoPersonaje(nombre, clase) {
  return { v: 1, nombre, clase, nivel: 1, xp: 0, oro: 0, aprendidas: [], pociones: 0, hp: null, arma: null, inventario: [], equipo: { arma: null, casco: null, armadura: null, perneras: null }, cripta: { completado: 0, llave: [false, false, false], piso5: false, tomo: false, limpia: false, cofres: {} }, maestria: {}, misiones: { cripta: 'nueva' }, pocionesMana: 0, mana: null, afinidad: {}, rescatados: {}, encargos: {}, bodega: [], runas: {}, creado: Date.now() };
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
  ['afinidad', 'rescatados', 'encargos', 'runas'].forEach(k => { if (!d[k] || typeof d[k] !== 'object') d[k] = {}; });
  if (!Array.isArray(d.bodega)) d.bodega = [];
  if (d.arma === undefined) d.arma = null;
  if (!Array.isArray(d.inventario)) d.inventario = [];
  if (!d.equipo || typeof d.equipo !== 'object') d.equipo = {};
  ['arma', 'casco', 'armadura', 'perneras'].forEach(s => { if (d.equipo[s] === undefined) d.equipo[s] = null; });
  if (d.arma && !d.equipo.arma) d.equipo.arma = d.arma;   // partidas anteriores: el arma ya estaba puesta
  if (!d.misiones || typeof d.misiones !== 'object') d.misiones = { cripta: 'nueva' };
  if (!d.cripta || typeof d.cripta !== 'object') d.cripta = {};
  if (!Number.isFinite(d.cripta.completado)) d.cripta.completado = 0;
  if (!Array.isArray(d.cripta.llave)) d.cripta.llave = [false, false, false];
  if (d.cripta.piso5 === undefined) d.cripta.piso5 = false;
  if (d.cripta.tomo === undefined) d.cripta.tomo = false;
  if (d.cripta.limpia === undefined) d.cripta.limpia = false;
  if (!d.cripta.cofres || typeof d.cripta.cofres !== 'object') d.cripta.cofres = {};
  if (!d.maestria || typeof d.maestria !== 'object') d.maestria = {};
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
  return d;
}

export async function loadSave() {
  let fromFile = null, fromLocal = null;
  try {
    const r = await fetch('/api/save', { cache: 'no-store' });
    serverOk = r.status === 200 || r.status === 404;
    if (r.status === 200) fromFile = await r.json();
  } catch (e) { serverOk = false; }
  try { fromLocal = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { fromLocal = null; }
  // El archivo manda; si no existe pero hay copia local, se restaura desde ella
  char = valido(fromFile) ? normalizar(fromFile) : valido(fromLocal) ? normalizar(fromLocal) : null;
  if (char && !valido(fromFile) && serverOk) persist();
  return char;
}

export function setChar(c) { char = c; persist(); }

export async function persist() {
  if (!char) return;
  const body = JSON.stringify(char);
  try { localStorage.setItem(LS_KEY, body); } catch (e) { /* sin almacenamiento local: no pasa nada */ }
  try {
    const r = await fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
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
