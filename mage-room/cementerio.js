'use strict';
/* Cementerio: donde reaparece el mago al caer en una run. Primero va el resumen de la run; al cerrarlo, el mago se levanta y recupera la vida en 2,5 s.
   Para sacarlo: borrar este archivo y su <script> en index.html. */
const CEMENTERIO = { x: 355, y: 590, seg: 2.5 };      // desde el centro del pueblo
let RENACE = null;
(() => {
  const C = CEMENTERIO, cx = () => CX + C.x, cy = () => CY + C.y;
  // Suelo de losas (el mismo de los no-muertos) y sendero hacia la plaza: los pinta pisoCampamento
  LUGAR.zonas = [{ x: C.x, y: C.y - 22, px: C.x * .8, py: C.y * .8, rx: 78, ry: 46, piso: 'guardia' }]; PISO_CAMP = null; if (typeof PISOS !== 'undefined') delete PISOS.campamento;
  const TUMBAS = [['guardia0', -150, -46], ['guardia1', -78, -74], ['guardia0', 0, -84], ['guardia1', 80, -74], ['guardia0', 152, -46], ['guardia1', -172, 34], ['guardia0', 174, 34]];
  let puesto = false;
  function poner() {
    if (puesto || !ADORNOS.length) return; puesto = true;
    for (const [n, x, y] of TUMBAS) { ADORNOS.push({ n, x: cx() + x, y: cy() + y, som: 18 }); if (x) SOLIDOS.push({ x: cx() + x, y: cy() + y - 4, r: 14 }); }      // la del centro no choca: queda en el camino a la plaza
  }
  const _armar = armarLugar; armarLugar = function () { _armar(); poner(); }; poner();
  const _orden = ordenLugar; ordenLugar = function (orden) {
    _orden(orden);
    orden.push({ y: -1e9 + 1, p: () => {
      if (RENACE) luz(cx(), cy() - 20, 130, .1 + .28 * Math.min(1, RENACE.t / C.seg), '170,200,235'); } });
    if (!RENACE && dist(P, { x: cx(), y: cy() }) < 190) LATE.push(() => texto('Cementerio', cx(), cy() + 78, 24, '#d8d2c4'));
  };
  const _caer = caerAventura; caerAventura = function () {
    if (TUT) return _caer();
    _caer(); if (RUN || TUT || grupo !== 'campamento') return;
    P.x = cx(); P.y = cy(); P.hp = 1; P.inv = 0; P.mira = Math.PI / 2; RENACE = { t: 0 };
  };
  const _act = actualizar; actualizar = function (dt) {
    if (RENACE) { P.clavado = 0; P.buf = null; P.casteo = null; P.salto = null; P.vol = 0; gcd = Math.max(gcd, .1); }
    _act(dt); if (!RENACE) return;
    if (RUN || TUT || grupo !== 'campamento' || dist(P, { x: cx(), y: cy() }) > 60) { RENACE = null; P.hp = Math.max(P.hp, P.max); return; }
    P.x = cx(); P.y = cy(); P.andando = false; P.vol = 0; P.buf = null;
    if (AVISO && AVISO.r) { P.hp = 1; return; }      // el resumen de la run va primero
    RENACE.t += dt; const k = Math.min(1, RENACE.t / C.seg); P.hp = Math.max(1, P.max * k);
    if (k >= 1) { RENACE = null; P.hp = P.max; }
  };
  const _pinta = pintaJugador; pintaJugador = function () {
    if (!RENACE) return _pinta();
    const k = RENACE.t / C.seg, f = k < .45 ? 5 : Math.max(0, 5 - Math.floor((k - .45) / .5 * 6));
    sombra(P.x, P.y, 17); sprite('mago_' + mago, 'hurt', f, 0, P.x, P.y, 1.5); if (RENACE.t > 0) LATE.push(vidaPies);
  };
})();
