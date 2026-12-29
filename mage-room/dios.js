'use strict';
// Modo dios (solo para probar): partida aparte con oro de sobra, las 26 habilidades, nivel a elección, todos los rifts abiertos,
// salto directo al boss e invencibilidad. Usa otra clave de guardado: la partida normal no se toca.
// Todo vive en este archivo; depende de aventura.js, inicio.js, rifts.js y personaje.js, y no los modifica.
const DIOS = { clave: 'salaMagosMageRoomDios', monedas: 999999999, bosses: 5 };

// Partida con todo desbloqueado. nivel: 1 a PERSONAJE.tope; tier: 1 o 2
function partidaDios(nivel = PERSONAJE.tope, tier = 1) {
  const P0 = partidaNueva(); let xp = 0; for (let n = 1; n < nivel; n++) xp += xpPara(n);
  P0.tengo = {}; for (const f of POZO) P0.tengo[f] = { nivel: 1, copias: COPIAS_MAX };     // copias de sobra: subir de rango solo cuesta oro
  P0.equipo = [0, 1, 2, 3].map(r => POZO.find(f => FORMAS[f].rol === r) ?? POZO.find(f => !FORMAS[f].rol) ?? null);
  const rifts = Object.keys(RUNS).filter(t => !RUNS[t].cierra);
  Object.assign(P0, { monedas: DIOS.monedas, xp, tier, bosses: DIOS.bosses, abiertos: rifts, vencidos: Object.fromEntries(rifts.map(t => [t, 1])), ulti: 'fuego' });
  return P0;
}
const enDios = () => CUENTA === 'dios';
const nivelElegido = () => +$('dNivel').value, tierElegido = () => +$('dTier').value;

function cambiarADios() {
  if (RUN) cerrarRun('abandonó'); TUT = TUTC = null; Object.assign(S, S_BASE); escVida = escDano = 1; CARTA = SERIE = AVISO = null;
  if (CUENTA === 'principal') GUARDADA = PARTIDA;
  CLAVE_AV = DIOS.clave; PARTIDA = partidaDios(nivelElegido(), tierElegido()); CUENTA = 'dios'; guardarPartida();
  ajustarUlti(); limpiarJugador(); ceroM(); campamento(); pintarCuenta(); pintarPanel();
}
function irAlBoss(tema) {
  if (!enDios() || modo !== 'aventura') return;
  if (RUN) cerrarRun('abandonó');
  campamento(); empezarRun(tema); entrarSala(salasRun() + 1, P.max);
}

/* ---------- Panel (se arma desde aquí para no tocar index.html) ---------- */
(function armar() {
  const ref = $('notaInicio').previousElementSibling, caja = document.createElement('div'); caja.id = 'dios';
  caja.innerHTML = `<h2>Modo dios (partida aparte)</h2><p class="nota" id="notaDios"></p>
    <div class="fila"><label>Nivel <select id="dNivel">${Array.from({ length: PERSONAJE.tope }, (_, i) => `<option value="${i + 1}"${i + 1 === PERSONAJE.tope ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label>
    <label>Dificultad <select id="dTier"><option value="1">1</option><option value="2">2</option></select></label></div>
    <button id="bDios" class="suave">Entrar al modo dios</button>
    <label class="check"><input type="checkbox" id="dInvencible"> Invencible</label>
    <div id="dBosses" hidden><h2>Ir directo al jefe</h2><div class="fila" id="dBotones"></div></div>`;
  ref.parentNode.insertBefore(caja, ref);
})();
function pintarDios() {
  const d = enDios();
  $('bDios').textContent = d ? 'Rehacer partida de modo dios' : 'Entrar al modo dios';
  $('notaDios').textContent = d ? 'Partida de modo dios: oro sin límite, todas las habilidades con copias para subirlas de rango, rifts abiertos. La partida de siempre no se tocó; el botón "Volver a mi partida" regresa a ella. Sirve para probar mecánicas, no para juzgar la dificultad.'
    : 'Parte directo en la pieza con oro sin límite, todas las habilidades y todos los rifts abiertos. Parte aparte: la partida guardada queda intacta.';
  $('dBosses').hidden = !d;
  if (d) $('dBotones').innerHTML = Object.keys(RUNS).map(t => `<button class="suave" data-dboss="${t}">${RUNS[t].nombre}</button>`).join('');
  $('bVolver').hidden = CUENTA === 'principal';
  $('dInvencible').checked = !!opc.inmortal;
}
// Los demás botones de cuenta repintan solo lo suyo: aquí se agrega lo del modo dios
const _pintarCuenta = pintarCuenta;
pintarCuenta = function () { _pintarCuenta(); if (enDios()) { $('bInicio').textContent = 'Probar el inicio (partida aparte)'; $('notaInicio').textContent = 'Modo dios activo. El botón de abajo vuelve a la partida de siempre.'; } pintarDios(); };
const _pintarPanel = pintarPanel;
pintarPanel = function () { _pintarPanel(); $('dInvencible').checked = !!opc.inmortal; };

$('dios').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || modo !== 'aventura') return;
  if (b.id === 'bDios') cambiarADios(); else if (b.dataset.dboss) irAlBoss(b.dataset.dboss); else return;
  b.blur(); ev.stopPropagation();
});
$('dInvencible').addEventListener('change', e => { opc.inmortal = e.target.checked; $('oInmortal').checked = e.target.checked; });
pintarDios();
