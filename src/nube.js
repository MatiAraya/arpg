// ===== Guardado en la nube (Supabase) =====
// Cuenta con correo y contraseña; cada cuenta guarda sus 3 ranuras de personaje en la tabla "partidas".
// Se habla directo con la API de Supabase (sin librerías extra). La tabla está protegida: cada cuenta solo ve lo suyo.
import { SUPABASE_URL, SUPABASE_KEY } from './nube-config.js';

const SES_KEY = 'arpg_sesion_v1';
const URL0 = (SUPABASE_URL || '').replace(/\/+$/, '');
let ses = null;   // { access_token, refresh_token, expires_at, user: { id, email } }

export const nubeConfigurada = () => !!(URL0 && SUPABASE_KEY);
export const usuario = () => ses && ses.user;

function guardarSesion(s) {
  ses = s;
  try { s ? localStorage.setItem(SES_KEY, JSON.stringify(s)) : localStorage.removeItem(SES_KEY); } catch (e) { /* nada */ }
}
function deRespuesta(j) {
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: j.user.id, email: j.user.email } };
}

async function auth(ruta, cuerpo, metodo = 'POST', token) {
  const r = await fetch(URL0 + '/auth/v1/' + ruta, {
    method: metodo,
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined
  });
  let j = null; try { j = await r.json(); } catch (e) { /* sin cuerpo */ }
  if (!r.ok) throw new Error(traducir(j));
  return j;
}
function traducir(j) {
  const m = ((j && (j.error_description || j.msg || j.message || j.error_code || j.error)) || '').toString().toLowerCase();
  if (m.includes('invalid login') || m.includes('invalid_credentials')) return 'Correo o contraseña incorrectos.';
  if (m.includes('not confirmed')) return 'Falta confirmar el correo: revisa tu bandeja de entrada (y el spam).';
  if (m.includes('already registered') || m.includes('already exists')) return 'Ese correo ya tiene cuenta: usa "Entrar".';
  if (m.includes('password') && (m.includes('6') || m.includes('short') || m.includes('weak'))) return 'La contraseña debe tener al menos 6 caracteres.';
  if (m.includes('email') && m.includes('invalid')) return 'Ese correo no parece válido.';
  if (m.includes('rate') || m.includes('too many')) return 'Demasiados intentos seguidos. Espera unos minutos.';
  return 'No se pudo conectar con la cuenta (' + (m || 'sin respuesta') + ').';
}

// Sesión guardada en este equipo: se renueva sola si venció
export async function restaurarSesion() {
  if (!nubeConfigurada()) return null;
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SES_KEY) || 'null'); } catch (e) { s = null; }
  if (!s || !s.refresh_token) return null;
  ses = s;
  try { await tokenVigente(); } catch (e) { if (e.message !== 'sin red') guardarSesion(null); }
  return ses && ses.user;
}

async function tokenVigente() {
  if (!ses) throw new Error('sin sesión');
  if (ses.expires_at - 60 > Date.now() / 1000) return ses.access_token;
  let j;
  try { j = await auth('token?grant_type=refresh_token', { refresh_token: ses.refresh_token }); }
  catch (e) { if (e instanceof TypeError) throw new Error('sin red'); throw e; }
  guardarSesion(deRespuesta(j));
  return ses.access_token;
}

export async function entrar(correo, clave) {
  guardarSesion(deRespuesta(await auth('token?grant_type=password', { email: correo, password: clave })));
  return ses.user;
}
// Devuelve el usuario si quedó dentro; null si Supabase pide confirmar el correo primero
export async function crearCuenta(correo, clave) {
  const j = await auth('signup', { email: correo, password: clave });
  if (j && j.access_token) { guardarSesion(deRespuesta(j)); return ses.user; }
  return null;
}
export async function recuperarClave(correo) {
  await auth('recover', { email: correo, redirect_to: location.origin + location.pathname });
}
export async function cambiarClave(token, clave) {
  await auth('user', { password: clave }, 'PUT', token);
}
export function salir() {
  const t = ses && ses.access_token;
  guardarSesion(null);
  if (t) fetch(URL0 + '/auth/v1/logout', { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + t } }).catch(() => {});
}

// Si el link del correo "recuperar contraseña" abrió el juego, trae el permiso para poner una clave nueva
export function tokenDeRecuperacion() {
  const h = new URLSearchParams(location.hash.slice(1));
  return h.get('type') === 'recovery' ? h.get('access_token') : null;
}

// ---------- Partidas ----------
async function rest(ruta, opciones = {}) {
  const token = await tokenVigente();
  const r = await fetch(URL0 + '/rest/v1/' + ruta, {
    ...opciones,
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...(opciones.headers || {}) }
  });
  if (!r.ok) throw new Error('nube ' + r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}

export async function leerPartidas() {   // → [datos de ranura 0, 1, 2] (null si está vacía)
  const filas = await rest('partidas?select=slot,data');
  const out = [null, null, null];
  (filas || []).forEach(f => { if (f.slot >= 0 && f.slot < 3) out[f.slot] = f.data; });
  return out;
}

// Guardado en la nube: si llegan varios seguidos, se manda solo el último
const cola = {};
let enviando = false;
export function guardarPartida(slot, data) {
  if (!ses) return;
  cola[slot] = data;
  if (!enviando) vaciarCola();
}
async function vaciarCola() {
  enviando = true;
  try {
    while (Object.keys(cola).length) {
      const slot = Number(Object.keys(cola)[0]), data = cola[slot];
      delete cola[slot];
      try {
        await rest('partidas?on_conflict=user_id,slot', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: ses.user.id, slot, data, updated_at: new Date().toISOString() }) });
        estado.ok = true; estado.at = Date.now();
      } catch (e) {
        estado.ok = false;
        if (!(slot in cola)) cola[slot] = data;   // se reintenta en el próximo guardado
        break;
      }
    }
  } finally { enviando = false; }
}
export const estado = { ok: true, at: 0 };

export async function borrarPartida(slot) {
  if (!ses) return;
  delete cola[slot];
  await rest('partidas?slot=eq.' + slot, { method: 'DELETE' });
}
