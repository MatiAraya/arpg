// Mage's Room con el dibujo V2 (escenas/pieza_V2.jpg, 1920x1080). El mapa se mide en píxeles del dibujo:
// mundo = centro + (dibujo - (960,540)) * S. Todo lo de la pieza (libro, portal, Pergamino, muros) calza con lo pintado.
var PZ = (() => {
  const S = .7, IMG = new Image(); IMG.src = 'escenas/pieza_V2.jpg';
  const A = (ax, ay) => [MW / 2 + (ax - 960) * S, MH / 2 + (ay - 540) * S];
  const IMGP = new Image(); IMGP.src = 'escenas/pasillo_V2.jpg';
  const tut = () => modo === 'aventura' && !!TUT && grupo === 'tutorial', pasillo = () => tut() && ['puerta', 'abrir'].includes(TUT.fase), act = () => on() || tut();
  const on = () => modo === 'aventura' && grupo === 'campamento' && !RUN && !ZSEG && !TUT && !!PARTIDA;
  const listo = () => (pasillo() ? IMGP : IMG).complete && (pasillo() ? IMGP : IMG).naturalWidth > 0;
  const k = () => Math.max(VW / 1920, VH / 1080);
  // Puntos del dibujo
  const ATRIL = [960, 765], PORTAL = [960, 492], BUHOP = [335, 690], INICIO = [960, 905];
  // Obstáculos pintados (x, y, radio) en píxeles del dibujo
  const SOL = [[960, 748, 58], [300, 600, 115], [225, 735, 78], [178, 825, 62], [272, 885, 48], [385, 905, 55], [462, 702, 26],
    [1400, 575, 62], [1535, 565, 80], [1640, 565, 48], [1282, 590, 34], [1655, 700, 46], [1605, 905, 42], [1672, 812, 26], [1160, 480, 40]];
  const solidos = () => SOL.map(([x, y, r]) => { const [wx, wy] = A(x, y); return { x: wx, y: wy, r: r * S }; });
  const limites = () => {
    // trapecio del piso: muros en diagonal a los lados, muro bajo abajo
    const [px, py] = [(P.x - MW / 2) / S + 960, (P.y - MH / 2) / S + 540];
    const y = lim(py, 505, 925), x0 = 310 - (y - 505) * .5, x1 = 1625 + (y - 505) * .18;
    const x = lim(px, x0, x1); [P.x, P.y] = A(x, y);
  };
  function pon() {
    [COFRE.x, COFRE.y] = A(...ATRIL); [BUHO.x, BUHO.y] = A(...BUHOP);
    const r = PORTALES.find(O => O.entrada === 'rift'); if (r) [r.x, r.y] = A(...PORTAL);
  }
  const limitesP = () => { const [px, py] = [(P.x - MW / 2) / S + 960, (P.y - MH / 2) / S + 540]; [P.x, P.y] = A(lim(px, 350, 1570), lim(py, 596, 1045)); };
  const pulso = (t, f, a = .5) => 1 - a + a * (.5 + .5 * Math.sin(t * f));
  const luzA = (ax, ay, r, a, c) => { const [x, y] = A(ax, ay); luz(x, y, r * S, a, c); };
  const [W0, H0] = [1920 * S, 1080 * S];
  // el escritorio de la izquierda se despeja: la cubierta (con su borde en diagonal) queda de madera limpia donde se para Pergamino
  let madera = null;
  function escritorio() {
    if (!madera) { const c = document.createElement('canvas'); c.width = 60; c.height = 10; const q = c.getContext('2d'); q.drawImage(IMG, 270, 684, 60, 10, 0, 0, 60, 10); const d = q.getImageData(0, 0, 60, 10).data; let r = 0, gg = 0, b = 0, n = 0; for (let k = 0; k < d.length; k += 4) { const l = d[k] + d[k + 1] + d[k + 2]; if (l > 150 && l < 520) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; } } n ||= 1; madera = [r / n, gg / n, b / n].map(Math.round); }
    const [r, gg, b] = madera, P4 = [[268, 546], [428, 546], [351, 694], [262, 694]].map(([x, y]) => A(x, y));
    g.save(); g.beginPath(); P4.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
    const [ya] = A(0, 546), [, yb] = A(0, 694), q = g.createLinearGradient(0, A(0, 546)[1], 0, yb); q.addColorStop(0, `rgb(${Math.min(255, r + 14)},${Math.min(255, gg + 11)},${Math.min(255, b + 8)})`); q.addColorStop(1, `rgb(${r},${gg},${b})`);
    g.fillStyle = q; g.fillRect(...A(250, 540), 200 * S, 160 * S);
    // vetas: costuras de tablón paralelas al borde derecho del escritorio
    for (let i = 0; i < 5; i++) { const x0 = 262 + i * 46; g.strokeStyle = `rgba(40,26,14,.55)`; g.lineWidth = Math.max(1, 1.6 * S); g.beginPath(); g.moveTo(...A(x0 + 86, 540)); g.lineTo(...A(x0 - 6, 700)); g.stroke(); g.strokeStyle = 'rgba(255,214,150,.10)'; g.beginPath(); g.moveTo(...A(x0 + 90, 540)); g.lineTo(...A(x0 - 2, 700)); g.stroke(); }
    for (let i = 0; i < 18; i++) { const x = 268 + (i * 53) % 150, y = 552 + (i * 37) % 138, [px, py] = A(x, y); g.fillStyle = 'rgba(30,20,10,.16)'; g.fillRect(px, py, (12 + i % 3 * 6) * S, 1.4 * S); }
    g.restore();
  }
  function fondo() {
    if (on()) pon();
    const [x0, y0] = A(0, 0);
    g.fillStyle = '#0a0810'; g.fillRect(x0 - 400, y0 - 400, W0 + 800, H0 + 800);
    if (!listo()) return;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (pasillo()) { g.drawImage(IMGP, x0, y0, W0, H0); g.imageSmoothingEnabled = false; return; }
    g.drawImage(IMG, x0, y0, W0, H0); g.imageSmoothingEnabled = false;
    escritorio();
    // remolino del portal: la misma imagen girada despacio, solo dentro del arco
    g.save(); g.beginPath(); { const [a, b] = A(960, 440); g.moveTo(a - 92 * S, b); g.lineTo(a - 92 * S, b - 190 * S); g.quadraticCurveTo(a - 92 * S, b - 262 * S, a, b - 262 * S); g.quadraticCurveTo(a + 92 * S, b - 262 * S, a + 92 * S, b - 190 * S); g.lineTo(a + 92 * S, b); g.closePath(); } g.clip();
    { const [cx, cy] = A(960, 320); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34; g.imageSmoothingEnabled = true;
      g.translate(cx, cy); g.rotate(.42 * Math.sin(T * .55) + T * .18); g.translate(-cx, -cy); g.drawImage(IMG, x0, y0, W0, H0); }
    g.restore(); g.imageSmoothingEnabled = false;
    // luz del portal sobre el piso, respirando
    luzA(960, 470, 330, .13 * pulso(T, 1.3, .6), '170,90,255'); luzA(960, 330, 160, .22 * pulso(T, 1.9, .5), '190,120,255');
  }
  // velas, farol y polvo (sobre el dibujo, bajo los personajes)
  const VELAS = [[727, 448], [748, 462], [388, 495], [410, 520], [492, 890], [528, 905], [1372, 940], [1404, 918], [1832, 876]];
  function vida() {
    for (const [i, [ax, ay]] of VELAS.entries()) { const f = pulso(T + i * 1.7, 11 + i, .5) * (.85 + .15 * Math.sin(T * 23 + i * 5)); luzA(ax, ay - 8, 70, .2 * f, '255,176,84'); luzA(ax, ay - 8, 16, .55 * f, '255,222,140'); }
    // humo de las pociones
    for (let i = 0; i < 9; i++) { const u = (T * .16 + i / 9) % 1, [x, y] = A(1440 + (i % 3) * 52 + Math.sin(T + i) * 6 * u, 462 - u * 120); g.fillStyle = `rgba(214,222,230,${.16 * Math.sin(u * Math.PI)})`; g.beginPath(); g.arc(x, y, (5 + 12 * u) * S, 0, TAU); g.fill(); }
    // polvo en el aire
    for (let i = 0; i < 34; i++) { const sx = (i * 977 % 1000) / 1000, sy = (i * 613 % 1000) / 1000, u = (T * .02 + sx) % 1;
      const [x, y] = A(160 + u * 1560 + Math.sin(T * .6 + i) * 18, 260 + sy * 640 + Math.sin(T * .45 + i * 2) * 22);
      g.fillStyle = `rgba(255,226,170,${.12 + .1 * Math.sin(T * 1.3 + i)})`; g.fillRect(Math.round(x), Math.round(y), 2, 2); }
  }
  // el atril pintado se redibuja en su lugar para que el mago pase por detrás de él
  function atril() { if (!listo()) return; g.imageSmoothingEnabled = true; for (const [sx, sy, w, h] of [[893, 535, 137, 97], [912, 630, 100, 114], [903, 742, 116, 36]]) { const [x, y] = A(sx, sy); g.drawImage(IMG, sx, sy, w, h, x, y, w * S, h * S); } g.imageSmoothingEnabled = false; }
  function libroBrilla() { const oro = typeof doradoListo === 'function' && doradoListo(), pl = (PARTIDA.plumas | 0) > 0; if (oro || pl) luzA(960, 560, 120, .3 * pulso(T, 3, .5), pl ? '120,200,255' : '255,208,96'); }
  // oscurece los bordes y da el tinte cálido/violeta a todo, personajes incluidos
  function velo() {
    const [x0, y0] = A(0, 0), [cx, cy] = A(960, 560);
    g.save(); g.globalCompositeOperation = 'multiply'; const q = g.createRadialGradient(cx, cy, 200 * S, cx, cy, 1250 * S); q.addColorStop(0, 'rgba(255,248,240,1)'); q.addColorStop(1, 'rgba(130,112,150,1)'); g.fillStyle = q; g.fillRect(x0 - 600, y0 - 600, W0 + 1200, H0 + 1200); g.restore();
    g.save(); g.globalCompositeOperation = 'soft-light'; const [px, py] = A(...PORTAL), r = g.createRadialGradient(px, py, 20, px, py, 700 * S); r.addColorStop(0, 'rgba(170,100,255,.5)'); r.addColorStop(1, 'rgba(170,100,255,0)'); g.fillStyle = r; g.fillRect(x0 - 600, y0 - 600, W0 + 1200, H0 + 1200); g.restore();
  }
  // pasillo: antorchas y velas que parpadean, luz violeta bajo la puerta, polvo
  const ANTORCHAS = [[710, 262], [1212, 268], [410, 440], [1512, 452], [112, 640], [1812, 640]], VELAS_P = [[605, 545], [432, 765], [1492, 760], [1520, 785]];
  function vidaP() {
    for (const [i, [ax, ay]] of ANTORCHAS.entries()) { const f = pulso(T + i * 1.3, 13 + i, .45) * (.85 + .15 * Math.sin(T * 27 + i * 3)); luzA(ax, ay, 190, .24 * f, '255,170,70'); luzA(ax, ay, 26, .6 * f, '255,225,150'); }
    for (const [i, [ax, ay]] of VELAS_P.entries()) { const f = pulso(T + i * 1.9, 12, .5); luzA(ax, ay - 10, 60, .22 * f, '255,176,84'); luzA(ax, ay - 10, 14, .5 * f, '255,222,140'); }
    const f = pulso(T, 1.6, .5); luzA(960, 400, 150, .18 * f, '180,100,255'); luzA(960, 560, 260, .2 * f, '170,90,255');
    for (let i = 0; i < 30; i++) { const sx = (i * 977 % 1000) / 1000, sy = (i * 613 % 1000) / 1000, u = (T * .02 + sx) % 1, [x, y] = A(200 + u * 1500 + Math.sin(T * .6 + i) * 18, 300 + sy * 650 + Math.sin(T * .45 + i * 2) * 22);
      g.fillStyle = `rgba(255,226,170,${.12 + .1 * Math.sin(T * 1.3 + i)})`; g.fillRect(Math.round(x), Math.round(y), 2, 2); }
    if (TUT.fase === 'abrir') { const a = Math.min(1, TUT.abre); luzA(960, 380, 160 + 1500 * a, .9 * a, '225,185,255'); }
  }
  function ordenP(o) {
    o.push({ y: -1e9, p: vidaP });
    o.push({ y: 1e8, p: () => { const [x0, y0] = A(0, 0), [cx, cy] = A(960, 640); g.save(); g.globalCompositeOperation = 'multiply'; const q = g.createRadialGradient(cx, cy, 250 * S, cx, cy, 1300 * S); q.addColorStop(0, 'rgba(255,246,236,1)'); q.addColorStop(1, 'rgba(120,104,138,1)'); g.fillStyle = q; g.fillRect(x0 - 600, y0 - 600, W0 + 1200, H0 + 1200); g.restore(); } });
  }
  function orden(o) {
    if (pasillo()) return ordenP(o);
    o.push({ y: -1e9, p: () => { vida(); } });
    o.push({ y: ATRIL[1] ? A(...ATRIL)[1] : 0, p: atril });
    o.push({ y: 1e8, p: velo });
    o.push({ y: -1e8, p: libroBrilla });
  }
  return { on, tut, pasillo, act, S, z: () => k() / S, cx: vw => MW / 2 - vw / 2, cy: vh => MH / 2 - vh / 2, fondo, orden, pon, solidos, limites, limitesP, A, BUHOP, interior: () => tut() && !pasillo() };
})();

// Colisiones y límites de la pieza pintada
{
  const choca0 = chocarLugar;
  chocarLugar = function () {
    if (!PZ.on()) return choca0();
    for (const o of [...PZ.solidos(), { x: BUHO.x, y: BUHO.y, r: 24 }]) { const d = dist(P, o), m = o.r + P.r * .7; if (d < m && d) { P.x = o.x + (P.x - o.x) * m / d; P.y = o.y + (P.y - o.y) * m / d; } }
    PZ.limites();
  };
  const orden0 = ordenLugar;
  ordenLugar = function (orden) { if (PZ.on()) return PZ.orden(orden); return orden0(orden); };
  const portal0 = pintaPortal;
  pintaPortal = function (O) { if (PZ.on() && O.entrada === 'rift') return; return portal0(O); };
  const camp0 = campamento;
  campamento = function () { const r = camp0(); if (PZ.on()) { PZ.pon(); [P.x, P.y] = PZ.A(960, 905); } return r; };
  const act0 = actualizar;
  actualizar = function (dt) { if (PZ.on()) PZ.pon(); return act0(dt); };
}

// Portal mágico vertical (reemplaza puertas y óvalos planos): brillo en el piso, remolino con brazos que giran, borde que respira, chispas
function portalMagico(x, y, k, rgb, m = 1) {
  const [r, gg, b] = rgb, c = (a, f = 1) => `rgba(${Math.min(255, Math.round(r * f))},${Math.min(255, Math.round(gg * f))},${Math.min(255, Math.round(b * f))},${a})`;
  const cy = y - 58 * k * m, rx = 38 * k * m, ry = 60 * k * m, p = .5 + .5 * Math.sin(T * 2.4 + x);
  g.fillStyle = c(.22 + .08 * p); g.beginPath(); g.ellipse(x, y + 2, 62 * k * m, 20 * k * m, 0, 0, TAU); g.fill();
  luz(x, cy, 120 * k * m, .26 + .08 * p, `${r},${gg},${b}`);
  g.save(); g.beginPath(); g.ellipse(x, cy, rx, ry, 0, 0, TAU); g.clip();
  const q = g.createRadialGradient(x, cy, 4, x, cy, ry); q.addColorStop(0, c(.95, 1.5)); q.addColorStop(.5, c(.85, .8)); q.addColorStop(1, c(.95, .35)); g.fillStyle = q; g.fillRect(x - rx, cy - ry, rx * 2, ry * 2);
  g.lineCap = 'round'; for (let a = 0; a < 3; a++) { g.strokeStyle = c(.7, 1.7); g.lineWidth = 3.2 * k * m; g.beginPath(); for (let i = 0; i <= 22; i++) { const u = i / 22, ang = a * TAU / 3 + T * 1.3 + u * 5.2; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(ang) * u * rx * .95, cy + Math.sin(ang) * u * ry * .95); } g.stroke(); }
  g.restore();
  g.lineWidth = 4 * k * m; g.strokeStyle = c(.55 + .35 * p, 1.8); g.beginPath(); g.ellipse(x, cy, rx, ry, 0, 0, TAU); g.stroke(); g.lineWidth = 2; g.strokeStyle = c(.6, .4); g.beginPath(); g.ellipse(x, cy, rx + 3, ry + 3, 0, 0, TAU); g.stroke();
  for (let i = 0; i < 7; i++) { const u = (T * .45 + i / 7) % 1, px = x + Math.sin(i * 7.3 + T) * rx * .9, py = y - u * ry * 2.1; g.fillStyle = c(.8 * (1 - u), 1.9); g.fillRect(Math.round(px), Math.round(py), 3, 3); }
}
FONDO.src = 'escenas/pieza_V2.jpg';   // el fondo oscurecido de las cartas es la propia pieza, no otra imagen
