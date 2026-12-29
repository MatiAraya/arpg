'use strict';
/* Final de la historia: al vencer a Magnus en su torre hay dos escenas con globos, como en la inicio (primero la torre, después la pieza).
   Enter salta lo que quede. Las frases están en frases.js (FINAL_TORRE, FINAL_PIEZA, FINAL_CIERRE). */
let FIN = null, FINXY = null;
const FIN_COLOR = { mago: '#ece5d6', magnus: '#c4b3f0', buho: '#f0d48a' };
const finDur = txt => Math.max(3.8, txt.length * .066);
function empezarFinal(esc) {
  FIN = { esc, L: esc === 'torre' ? FINAL_TORRE : FINAL_PIEZA, i: 0, t: 0, hp: P.hp };
  if (esc === 'pieza') { P.x = BUHO.x + (window.PZ?.on() ? 150 : -300); P.y = BUHO.y - (window.PZ?.on() ? 10 : 20); FINXY = { x: BUHO.x + (window.PZ?.on() ? 85 : -175), y: BUHO.y - (window.PZ?.on() ? 10 : 20) }; }
  else FINXY = { x: P.x + 120, y: P.y - 20 };
}
function terminaFinal() {
  const f = FIN, A = PARTIDA; FIN = null; if (!f) return;
  if (f.esc === 'torre') { A.finalPend = 'pieza'; guardarPartida(); return; }
  A.finalPend = null; A.finalVisto = 1; guardarPartida();
  decir(FINAL_CIERRE[0]); msgT = 6; luego(6.4, () => { decir(FINAL_CIERRE[1]); msgT = 5; });
  luego(12.6, () => { if (PARTIDA.alza) return; PARTIDA.alza = 1; guardarPartida(); decir('Pergamino: «Ah, una cosa. Con lo que costó rescatarlo, el libro sube a sesenta y cinco por página. Un alza moderada, nada personal.»'); msgT = 7; });
}
function tickFinal(dt) {
  if (modo !== 'aventura' || TUT) return; const A = PARTIDA;
  if (RUN && RUN.tema === 'mago' && !RUN.cerrada) { const m = E.find(e => e.t === 'magoViejo' && !e.muerto); if (m) FINXY = { x: m.x, y: m.y }; }
  if (!FIN) {
    if (A.finalPend === 'torre' && RUN && RUN.tema === 'mago' && RUN.cerrada) empezarFinal('torre');
    else if (A.finalPend === 'pieza' && !RUN && !CARTA && !AVISO && grupo === 'campamento' && !ZSEG && document.getElementById('finRun')?.hidden !== false) empezarFinal('pieza');
  }
  if (FIN) { if (typeof EP !== 'undefined') EP.length = 0; if (typeof AV !== 'undefined') AV.length = 0; for (const e of E) if (!e.muerto && e.t !== 'magoViejo') e.muerto = true; if (P.hp < FIN.hp) P.hp = FIN.hp; FIN.t += dt; if (FIN.t > finDur(FIN.L[FIN.i][1])) { FIN.i++; FIN.t = 0; if (FIN.i >= FIN.L.length) terminaFinal(); } }
}
function pintaFinal() {
  if (!FIN) return; const [q, txt] = FIN.L[FIN.i], b = BUHO, m = FINXY ?? { x: P.x + 120, y: P.y - 40 };
  const z = lejania(), o = q === 'mago' ? { x: P.x, y: P.y - 70 / z } : q === 'magnus' ? { x: m.x, y: m.y - 118 / z } : { x: b.x, y: b.y - 150 / z };
  globo(o.x, o.y, txt, FIN_COLOR[q]); texto('Enter: saltar el final', VW - 20, VH - 24, 13, '#a89f8c', 'right');
}
function ordenFinal(orden) {
  if (!FIN || !FINXY) return; const R = retratoBoss(BOSS_DICE.mago), x = FINXY.x, y = FINXY.y;
  orden.push({ y, p: () => { sombra(x, y, 24); if (!R.ok) return; g.imageSmoothingEnabled = false; let sw, sh, sy = 0; if (R.hoja) [sw, sh] = R.hoja; else { sw = R.img.width / 9; sh = R.img.height / 4; sy = sh * 2; } const k = 92 / sh; g.drawImage(R.img, 0, sy, sw, sh, x - sw * k / 2, y - sh * k + 6, sw * k, sh * k); } });
}
{
  const t0 = tickInicio; tickInicio = function (dt) { t0(dt); tickFinal(dt); };
  const h0 = hudAventura; hudAventura = function () { h0.apply(this, arguments); pintaFinal(); };
  const o0 = ordenAventura; ordenAventura = function (orden) { o0(orden); ordenFinal(orden); };
  const c0 = cruzarPortal; cruzarPortal = function (O) { if (FIN) return; return c0(O); };
  addEventListener('keydown', ev => { if (FIN && ev.key === 'Enter') { ev.preventDefault(); ev.stopImmediatePropagation(); terminaFinal(); } }, true);
}
