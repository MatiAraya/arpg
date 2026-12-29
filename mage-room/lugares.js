'use strict';
/* El interior de los rifts: cada uno con su piso, sus orillas y su luz, y la arena del boss aparte.
   Se dibuja UNA vez por rift en un lienzo chico (1/3, como el resto) y después es una sola imagen por cuadro.
   Todo lo que tiene altura queda fuera de donde se camina: no tapa ni choca. Para sacarlo: borrar este archivo y su <script>. */
const LUGARES = {}, ORILLA = { x: 102, arriba: 120, abajo: 111 };
(() => {
  const OX = ORILLA.x / LADO, OY = ORILLA.arriba / LADO, AB = ORILLA.abajo / LADO;
  // tinte: multiplica el piso (1 = igual); fuera: color más allá de la orilla; luz: color de las antorchas o cristales
  const TEMA = {
    ogro:    { tinte: [1.0, .98, .9],  fuera: [22, 15, 10], sombra: '20,10,4' },
    bosque:  { tinte: [.8, 1.12, .82],  fuera: [9, 14, 10],  sombra: '3,10,6' },
    pantano: { tinte: [.86, 1.1, .92],  fuera: [15, 27, 26], sombra: '4,14,12' },
    golems:  { tinte: [.82, 1.02, 1.2], fuera: [12, 17, 22], sombra: '3,8,14' },
    guardia: { tinte: [1.02, 1.03, .96], fuera: [13, 13, 14], sombra: '5,6,7' },
    mago:    { tinte: [1.1, .94, 1.24], fuera: [15, 11, 22], sombra: '9,4,18' },
    cruce:   { tinte: [1.06, .9, 1.12], fuera: [18, 8, 20],  sombra: '16,3,18' },
    fundicion: { tinte: [1.25, .85, .7], fuera: [24, 10, 6], sombra: '24,6,2' },
    camara:  { tinte: [.8, 1.05, 1.3], fuera: [10, 17, 24], sombra: '2,8,16' },
    geoda:   { tinte: [1.1, .95, 1.15], fuera: [20, 14, 18], sombra: '14,6,12' }
  };
  function pincel(q, sem) {
    let s = sem; const rn = () => (s = s * 16807 % 2147483647) / 2147483647, en = (a, b) => a + rn() * (b - a), R = (c, x, y, w = 1, h = 1) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const pone = (n, x, y, osc = 0) => { const k = DIBUJOS[n]; if (!k) return; q.drawImage(k, Math.round(x - k.width / 2), Math.round(y - k.height + 1)); if (osc) { const c = document.createElement('canvas'); c.width = k.width; c.height = k.height; const z = c.getContext('2d'); z.drawImage(k, 0, 0); z.globalCompositeOperation = 'source-atop'; z.fillStyle = `rgba(5,8,8,${osc})`; z.fillRect(0, 0, c.width, c.height); q.drawImage(c, Math.round(x - k.width / 2), Math.round(y - k.height + 1)); } };
    const brilla = (x, y, r, a, c) => { q.save(); q.globalCompositeOperation = 'lighter'; const l = q.createRadialGradient(x, y, 1, x, y, r); l.addColorStop(0, `rgba(${c},${a})`); l.addColorStop(1, `rgba(${c},0)`); q.fillStyle = l; q.fillRect(x - r, y - r, r * 2, r * 2); q.restore(); };
    const poli = (c, ...p) => { q.fillStyle = c; q.beginPath(); for (let i = 0; i < p.length; i += 2) q.lineTo(Math.round(p[i]), Math.round(p[i + 1])); q.fill(); };
    const antorcha = (x, y) => { R('#2c2015', x - 1, y, 2, 9); R('#5a4329', x - 1, y, 1, 9); R('#c8602a', x - 2, y - 5, 4, 5); R('#f0a040', x - 1, y - 6, 2, 5); R('#ffe9a0', x - 1, y - 3, 2, 2); brilla(x, y - 2, 46, .34, '255,150,60'); };
    const vela = (x, y) => { R('#d8d0b4', x - 1, y - 4, 2, 4); R('#ffcf6a', x - 1, y - 7, 1, 2); R('#fff0b8', x, y - 6, 1, 2); brilla(x, y - 5, 26, .3, '255,205,120'); };
    const anillo = (x, y, r, a, b, ap = .86) => { q.strokeStyle = a; q.lineWidth = b; q.beginPath(); q.ellipse(x, y, r, r * ap, 0, 0, TAU); q.stroke(); };
    return { q, rn, en, R, pone, brilla, poli, antorcha, vela, anillo };
  }
  /* ---------- Orillas: W y H son los del lienzo; la sala va de OX,OY a X1,Y1 ---------- */
  const ORILLAS = {
    // Empalizada de troncos con punta, estandartes y antorchas
    ogro({ R, en, rn, pone, antorcha, poli, brilla }, W, H, X1, Y1) {
      const tronco = (x, y0, y1, w = 7) => { const c = ['#4a3521', '#553d26', '#40301f'][Math.floor(rn() * 3)]; poli(c, x, y0 + 5, x + w / 2, y0, x + w, y0 + 5, x + w, y1, x, y1); R('#75583a', x + 1, y0 + 5, 1, y1 - y0 - 5); R('#281c12', x + w - 1, y0 + 5, 1, y1 - y0 - 5); };
      for (let x = 0; x < W; x += 7) tronco(x, en(6, 11), OY + 6); R('#8a7350', 0, 22, W, 2); R('#54432b', 0, 24, W, 1); R('rgba(0,0,0,.4)', 0, OY + 6, W, 4);
      for (let x = 0; x < W; x += 7) tronco(x, Y1 + 4 + en(0, 5), H + 4); R('#6a583c', 0, Y1 + 20, W, 2);
      for (let y = OY + 2; y < Y1 + 6; y += 6) for (const [a, s] of [[0, 1], [X1 + 5, -1]]) { const l = 25 + en(-2, 3), c = rn() < .5 ? '#4a3521' : '#40301f', x = s > 0 ? a : W; poli(c, x, y, x + s * l, y, x + s * (l + 5), y + 3, x + s * l, y + 6, x, y + 6); R('#6a5034', Math.min(x, x + s * l), y, l, 1); R('#22180f', Math.min(x, x + s * l), y + 5, l, 1); }
      for (let x = 46; x < W - 20; x += 96) { pone('ogro0', x, OY + 5); antorcha(x + 46, 22); } for (const x of [122, 314, W - 116]) { pone('carpa', x, OY + 6); pone('lenos', x + 44, OY + 6); R('#c8602a', x + 41, OY - 4, 6, 5); R('#ffd27a', x + 43, OY - 5, 3, 5); brilla(x + 44, OY, 40, .3, '255,150,60'); } for (const x of [84, W - 60]) pone('ogro1', x, OY + 8);
    },
    // Pinos cerrados y árboles secos; hongos con luz propia
    bosque({ R, en, rn, pone, brilla }, W, H, X1, Y1) {
      const arbol = () => rn() < .16 ? 'bosque1' : 'pino' + Math.floor(rn() * 3);
      for (const [y, o] of [[OY - 20, .72], [OY - 8, .5], [OY + 5, .24]]) for (let x = en(-8, 8); x < W + 10; x += en(13, 21)) pone(arbol(), x, y + en(-3, 2), o);
      for (let y = OY + 10; y < H + 30; y += en(9, 15)) { pone(arbol(), en(-4, 6), y, .5); pone(arbol(), en(12, 17), y + 5, .28); pone(arbol(), W - en(-4, 6), y, .5); pone(arbol(), W - en(12, 17), y + 5, .28); }
      for (let x = en(-8, 8); x < W + 10; x += en(12, 19)) pone('pino' + Math.floor(rn() * 3), x, Y1 + 60 + en(0, 8), .42);
      const hongo = (x, y) => { R('#9fc6b0', x, y - 3, 1, 4); R('#5fd0a8', x - 2, y - 5, 5, 2); R('#b8ffe0', x - 1, y - 6, 3, 1); brilla(x, y - 4, 24, .3, '90,220,170'); };
      for (let i = 0; i < 16; i++) { hongo(en(OX, X1), OY + en(6, 10)); } for (let i = 0; i < 9; i++) { hongo(OX - en(1, 6), en(OY + 20, Y1 - 10)); hongo(X1 + en(1, 6), en(OY + 20, Y1 - 10)); }
    },
    // Agua quieta alrededor, juncos y árboles ahogados
    pantano({ R, en, rn, pone, brilla, q }, W, H, X1, Y1) {
      for (let i = 0; i < 260; i++) { const x = en(0, W), y = en(0, H); if (x > OX - 6 && x < X1 + 6 && y > OY && y < Y1 + 6) continue; R(rn() < .5 ? 'rgba(96,140,124,.35)' : 'rgba(60,96,92,.5)', x, y, en(4, 12), 1); }
      for (let x = en(10, 30); x < W; x += en(46, 90)) pone('bosque1', x, OY - en(6, 14), .35);
      for (let x = en(0, 6); x < W; x += en(9, 24)) pone(rn() < .5 ? 'pantano0' : 'pantano1', x, OY + en(1, 6), rn() * .3);
      for (let y = OY + 14; y < Y1; y += en(16, 34)) { pone('pantano0', OX - en(8, 22), y, .15); pone('pantano1', X1 + en(8, 22), y + 8, .15); }
      for (let x = en(0, 8); x < W; x += en(10, 26)) pone(rn() < .5 ? 'pantano0' : 'pantano1', x, Y1 + en(32, 38), .2);
      for (let i = 0; i < 30; i++) { const x = en(0, W), y = rn() < .5 ? en(6, OY - 8) : en(Y1 + 10, H); q.fillStyle = '#3f6a3f'; q.beginPath(); q.ellipse(x, y, 5, 2.6, 0, .3, TAU - .2); q.fill(); R('#6b9a58', x - 2, y - 1, 3); }
      for (let i = 0; i < 14; i++) { const x = en(10, W - 10), y = rn() < .5 ? en(4, OY - 4) : en(Y1 + 8, H - 4); R('#d8ff9a', x, y); brilla(x, y, 16, .34, '170,230,90'); }
    },
    // Pared de roca de la cueva con cristales encendidos
    golems({ R, en, rn, pone, brilla, poli }, W, H, X1, Y1) {
      const roca = (x, y, w, h) => { const t = en(-.25, .25) * w; poli('#20282d', x, y, x + w * .1, y - h * .7, x + w / 2 + t, y - h, x + w * .9, y - h * .6, x + w, y); poli('#39444a', x + 1, y, x + w * .12, y - h * .7, x + w / 2 + t, y - h, x + w * .5, y - h * .45, x + w * .34, y); R('#5b6a71', x + w / 2 + t - 2, y - h, 3, 1); };
      for (const [y, h0, h1] of [[OY - 8, 24, 40], [OY + 6, 14, 26]]) for (let x = -8; x < W; x += en(12, 22)) roca(x, y, en(20, 34), en(h0, h1)); R('rgba(0,0,0,.4)', 0, OY + 6, W, 3);
      for (let y = OY + 14; y < H + 12; y += en(8, 13)) { roca(-10, y, en(26, 40), en(14, 24)); const w = en(26, 40); roca(W + 10 - w, y, w, en(14, 24)); }
      for (let x = -8; x < W; x += en(14, 24)) roca(x, H + 6, en(22, 36), en(20, 34));
      const cri = (x, y, k) => { pone(k, x, y); brilla(x, y - 12, 52, .36, '90,200,230'); };
      for (let x = 34; x < W - 10; x += en(58, 92)) cri(x, OY + 7, rn() < .6 ? 'golems0' : 'golems1'); for (let y = OY + 60; y < Y1; y += en(70, 110)) { cri(14, y, 'golems1'); cri(W - 14, y + 30, 'golems0'); }
    },
    // Muro de la cripta: ladrillo, nichos con velas y columnas
    guardia({ R, en, rn, vela, q }, W, H, X1, Y1) {
      const ladri = (x0, y0, w, h) => { R('#34373a', x0, y0, w, h); for (let y = y0, f = 0; y < y0 + h; y += 5, f++) { R('#222426', x0, y, w, 1); for (let x = x0 + (f % 2) * 6; x < x0 + w; x += 12) { R('#222426', x, y, 1, 5); if (rn() < .22) R(rn() < .5 ? '#3d4144' : '#2d3032', x + 1, y + 1, 11, 4); } } };
      ladri(0, 4, W, OY + 2); R('#5c6063', 0, 3, W, 2); R('#17191a', 0, OY + 5, W, 2); R('rgba(0,0,0,.4)', 0, OY + 7, W, 3);
      for (let x = 24, i = 0; x < W - 16; x += 44, i++) { if (i % 2) { R('#4a4e51', x - 5, 3, 11, OY + 3); R('#64696c', x - 5, 3, 2, OY + 3); R('#2a2d2f', x + 4, 3, 2, OY + 3); R('#64696c', x - 7, 3, 15, 3); R('#4a4e51', x - 7, OY + 2, 15, 4); }
        else { q.fillStyle = '#101112'; q.beginPath(); q.arc(x, 20, 9, PI, TAU); q.lineTo(x + 9, 36); q.lineTo(x - 9, 36); q.fill(); R('#5c6063', x - 10, 36, 21, 2); if (i % 4) { R('#b0ab98', x - 3, 29, 7, 6); R('#101112', x - 2, 31, 2, 2); R('#101112', x + 2, 31, 2, 2); } else { vela(x - 4, 36); vela(x + 1, 36); vela(x + 6, 36); } } }
      for (const x of [0, X1 + 6]) ladri(x, OY + 7, OX - 6, Y1 - OY); R('#5c6063', OX - 7, OY + 7, 1, Y1 - OY - 3); R('#5c6063', X1 + 6, OY + 7, 1, Y1 - OY - 3);
      R('#1a1c1d', 0, Y1 + 4, W, H); R('#5c6063', 0, Y1 + 4, W, 2); R('#3d4144', 0, Y1 + 6, W, 5); for (let x = 0; x < W; x += 14) R('#222426', x, Y1 + 6, 1, 5);
      for (let y = OY + 60; y < Y1 - 20; y += 90) { vela(OX - 14, y); vela(X1 + 14, y); }
    },
    // La biblioteca de la torre: estantes, ventanas a la noche y ribete dorado
    mago({ R, en, rn, vela, brilla, q }, W, H, X1, Y1) {
      const LIB = ['#6a3540', '#36506a', '#4a5a38', '#6b5488', '#7a5a2c', '#3a3f5c'];
      const estante = (x0, y0, w, h) => { R('#2a1c17', x0, y0, w, h); for (let y = y0 + 2; y + 9 <= y0 + h; y += 11) { for (let x = x0 + 2; x < x0 + w - 3;) { const a = Math.floor(en(2, 5)), alto = Math.floor(en(5, 9)); if (rn() < .9) { const c = LIB[Math.floor(rn() * LIB.length)]; R(c, x, y + 9 - alto, a, alto); R('rgba(255,235,190,.25)', x, y + 9 - alto + 2, a, 1); } x += a; } R('#59402e', x0, y + 9, w, 2); } R('#6b4d36', x0, y0, 1, h); R('#1a110e', x0 + w - 1, y0, 1, h); };
      R('#231a30', 0, 0, W, OY + 6);
      for (let x = 0, i = 0; x < W; x += 58, i++) { if (i % 3 === 2) { q.fillStyle = '#0d1230'; q.beginPath(); q.arc(x + 27, 18, 12, PI, TAU); q.lineTo(x + 39, 38); q.lineTo(x + 15, 38); q.fill(); for (let j = 0; j < 9; j++) R('#cfd8ff', x + en(17, 37), en(10, 35)); R('#8a7440', x + 27, 6, 1, 32); R('#8a7440', x + 14, 38, 27, 2); brilla(x + 27, 34, 60, .26, '130,120,240'); } else estante(x + 2, 4, 52, OY + 1); R('#8a7440', x - 2, 2, 3, OY + 4); R('#c9ac62', x - 2, 2, 1, OY + 4); }
      R('#c9ac62', 0, 1, W, 1); R('#8a7440', 0, 2, W, 1); R('#120c1a', 0, OY + 5, W, 2); R('rgba(0,0,0,.4)', 0, OY + 7, W, 3);
      for (const x of [0, X1 + 6]) { for (let y = OY + 8; y < Y1; y += 48) estante(x, y, OX - 6, 45); } R('#8a7440', OX - 7, OY + 7, 1, Y1 - OY - 3); R('#8a7440', X1 + 6, OY + 7, 1, Y1 - OY - 3);
      R('#1a1326', 0, Y1 + 4, W, H); R('#c9ac62', 0, Y1 + 4, W, 1); R('#8a7440', 0, Y1 + 5, W, 1); R('#33264a', 0, Y1 + 6, W, 6);
      for (let x = 58; x < W; x += 174) vela(x - 1, OY + 6); for (let y = OY + 55; y < Y1 - 20; y += 96) { vela(OX - 3, y); vela(X1 + 3, y); }
    },
    cruce(K, W, H, X1, Y1) { ORILLAS.golems(K, W, H, X1, Y1); }
  };
  /* ---------- Piso de la sala: marcas grandes y apagadas, para leer el lugar sin competir con el combate ---------- */
  const PISO = {
    ogro({ q, en, R }, cx, cy) { for (let i = 0; i < 7; i++) { const x = cx + en(-240, 240), y = cy + en(-160, 160), r = en(16, 30), l = q.createRadialGradient(x, y, 2, x, y, r); l.addColorStop(0, 'rgba(10,6,4,.5)'); l.addColorStop(1, 'rgba(10,6,4,0)'); q.fillStyle = l; q.fillRect(x - r, y - r, 2 * r, 2 * r); for (let j = 0; j < 7; j++) R('#2a1c12', x + en(-8, 8), y + en(-5, 5), 4, 1); } },
    bosque({ q, en, rn }, cx, cy) { for (let i = 0; i < 26; i++) { const x = cx + en(-280, 280), y = cy + en(-195, 195); q.fillStyle = rn() < .5 ? 'rgba(52,78,42,.2)' : 'rgba(18,28,16,.26)'; for (let j = 0; j < 5; j++) { q.beginPath(); q.ellipse(x + en(-14, 14), y + en(-8, 8), en(10, 22), en(6, 13), 0, 0, TAU); q.fill(); } } },
    pantano({ q, en }, cx, cy) { for (let i = 0; i < 14; i++) { q.fillStyle = 'rgba(28,58,52,.2)'; const x = cx + en(-270, 270), y = cy + en(-185, 185); for (let j = 0; j < 4; j++) { q.beginPath(); q.ellipse(x + en(-18, 18), y + en(-7, 7), en(14, 30), en(7, 14), 0, 0, TAU); q.fill(); } } },
    golems({ brilla, en }, cx, cy) { for (let i = 0; i < 9; i++) brilla(cx + en(-260, 260), cy + en(-180, 180), en(30, 56), .07, '80,190,225'); },
    guardia({ R, q }, cx, cy, H) { R('rgba(34,42,70,.42)', cx - 26, OY, 52, H - OY - AB); for (const s of [-1, 1]) R('rgba(168,134,72,.26)', cx + s * 23 - 1, OY, 2, H - OY - AB); },
    mago({ brilla, en, R }, cx, cy) { for (let i = 0; i < 90; i++) R('rgba(200,176,255,.28)', cx + en(-270, 270), cy + en(-190, 190)); brilla(cx, cy, 150, .07, '150,110,240'); },
    cruce() { }
  };
  /* ---------- Arena del boss: un gran dibujo en el piso ---------- */
  const ARENA = {
    ogro({ q, anillo, en, R, antorcha }, cx, cy) { const l = q.createRadialGradient(cx, cy, 60, cx, cy, 210); l.addColorStop(0, 'rgba(96,82,58,.2)'); l.addColorStop(1, 'rgba(12,6,3,.34)'); q.fillStyle = l; q.beginPath(); q.ellipse(cx, cy, 214, 178, 0, 0, TAU); q.fill();
      for (const r of [214, 150]) for (let i = 0; i < r / 5; i++) { const a = i * TAU / Math.floor(r / 5), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .83; q.strokeStyle = i % 2 ? 'rgba(150,140,124,.34)' : 'rgba(98,90,80,.4)'; q.lineWidth = 2; q.beginPath(); q.ellipse(x, y, 6, 3.4, a + PI / 2, 0, TAU); q.stroke(); }
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2, x = cx + Math.cos(a) * 182, y = cy + Math.sin(a) * 150; R('rgba(196,184,150,.4)', x - 4, y - 3, 8, 6); R('rgba(24,14,8,.7)', x - 3, y - 1, 2, 2); R('rgba(24,14,8,.7)', x + 1, y - 1, 2, 2); } },
    bosque({ q, anillo, en }, cx, cy) { q.fillStyle = 'rgba(96,66,36,.4)'; q.beginPath(); for (let i = 0; i <= 80; i++) { const a = i * TAU / 80, r = 1 + .035 * Math.sin(a * 7) + .02 * Math.sin(a * 13); q.lineTo(cx + Math.cos(a) * 222 * r, cy + Math.sin(a) * 176 * r); } q.fill(); q.strokeStyle = 'rgba(38,24,12,.7)'; q.lineWidth = 5; q.stroke();
      for (let r = 14; r < 212; r += en(9, 15)) { q.strokeStyle = 'rgba(40,25,12,.42)'; q.lineWidth = 1.4; q.beginPath(); for (let i = 0; i <= 70; i++) { const a = i * TAU / 70, k = 1 + .03 * Math.sin(a * 7) + .02 * Math.sin(a * 3 + r); q.lineTo(cx + 6 + Math.cos(a) * r * k, cy + Math.sin(a) * r * .79 * k); } q.stroke(); } for (let i = 0; i < 9; i++) { const a = en(0, TAU); q.strokeStyle = 'rgba(26,16,8,.5)'; q.lineWidth = 2; q.beginPath(); q.moveTo(cx + Math.cos(a) * en(60, 110), cy + Math.sin(a) * en(50, 86)); q.lineTo(cx + Math.cos(a) * 214, cy + Math.sin(a) * 170); q.stroke(); } },
    pantano({ q, anillo, brilla }, cx, cy) { const l = q.createRadialGradient(cx, cy, 20, cx, cy, 210); l.addColorStop(0, 'rgba(64,36,84,.42)'); l.addColorStop(.6, 'rgba(30,58,54,.4)'); l.addColorStop(1, 'rgba(20,44,42,0)'); q.fillStyle = l; q.beginPath(); q.ellipse(cx, cy, 220, 176, 0, 0, TAU); q.fill(); for (const r of [40, 78, 118, 160, 204]) anillo(cx, cy, r, 'rgba(128,176,150,.13)', 2, .8); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = cx + Math.cos(a) * 224, y = cy + Math.sin(a) * 178; q.fillStyle = 'rgba(70,112,64,.75)'; q.beginPath(); q.ellipse(x, y, 13, 7, 0, .3, TAU - .2); q.fill(); q.fillStyle = 'rgba(110,156,88,.6)'; q.fillRect(Math.round(x - 6), Math.round(y - 3), 8, 1); } },
    golems({ q, brilla, anillo }, cx, cy) { q.fillStyle = 'rgba(10,18,24,.36)'; q.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 214 : 178; q.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .82); } q.fill(); for (const [c, w] of [['rgba(60,150,180,.13)', 5], ['rgba(140,210,226,.24)', 1.5]]) { q.strokeStyle = c; q.lineWidth = w; for (const [n, r0, r1] of [[16, 214, 178], [16, 120, 96]]) { q.beginPath(); for (let i = 0; i <= n; i++) { const a = i * TAU / n, r = i % 2 ? r0 : r1; q.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .82); } q.stroke(); } for (let i = 0; i < 8; i++) { const a = i * TAU / 8; q.beginPath(); q.moveTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96 * .82); q.lineTo(cx + Math.cos(a) * 178, cy + Math.sin(a) * 178 * .82); q.stroke(); } } brilla(cx, cy, 200, .1, '70,190,230'); },
    guardia({ q, R, anillo, vela }, cx, cy, H) { q.fillStyle = 'rgba(28,34,60,.46)'; q.beginPath(); q.ellipse(cx, cy, 206, 168, 0, 0, TAU); q.fill(); anillo(cx, cy, 206, 'rgba(176,142,78,.5)', 3, .815); anillo(cx, cy, 196, 'rgba(176,142,78,.3)', 1, .815); q.strokeStyle = 'rgba(176,142,78,.36)'; q.lineWidth = 3; q.beginPath(); q.moveTo(cx - 62, cy - 74); q.lineTo(cx + 62, cy - 74); q.lineTo(cx + 62, cy + 10); q.quadraticCurveTo(cx + 56, cy + 58, cx, cy + 92); q.quadraticCurveTo(cx - 56, cy + 58, cx - 62, cy + 10); q.closePath(); q.stroke(); R('rgba(176,142,78,.3)', cx - 5, cy - 56, 10, 116); R('rgba(176,142,78,.3)', cx - 40, cy - 28, 80, 10); },
    mago({ q, anillo, brilla, R }, cx, cy) { const o = 'rgba(214,180,100,.3)', v = 'rgba(160,128,230,.17)'; q.fillStyle = 'rgba(20,10,38,.4)'; q.beginPath(); q.ellipse(cx, cy, 216, 180, 0, 0, TAU); q.fill(); for (const [r, c, w] of [[216, o, 3], [204, o, 1], [150, v, 2], [84, v, 2]]) anillo(cx, cy, r, c, w, .833); q.strokeStyle = v; q.lineWidth = 2; for (const [n, k, r] of [[9, 4, 204], [6, 2, 150]]) for (let g0 = 0; g0 < (n === 6 ? 2 : 1); g0++) { q.beginPath(); for (let i = 0; i <= n; i++) { const a = (i * k + g0) * TAU / n - PI / 2; q.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .833); } q.stroke(); } for (let i = 0; i < 36; i++) { const a = i * TAU / 36; R(o, cx + Math.cos(a) * 210 - 1, cy + Math.sin(a) * 175 - 1, 3, i % 3 ? 2 : 5); } brilla(cx, cy, 190, .12, '140,90,240'); },
    cruce({ q, brilla, en }, cx, cy) { brilla(cx, cy, 170, .2, '190,50,190'); grietas({ q, en, brilla }, cx, cy, 9, 190, .55); }
  };
  for (const [n, o] of [['fundicion', 'ogro'], ['camara', 'guardia'], ['geoda', 'golems']]) { ORILLAS[n] = ORILLAS[o]; PISO[n] = PISO[o]; ARENA[n] = ARENA[o]; }   // rifts elementales: mismo dibujo, otro tinte
  // Las grietas del rift: lo que tiene de propio El Cruce
  function grietas({ q, en, brilla }, cx, cy, n, largo, f) {
    for (let i = 0; i < n; i++) { let a = i * TAU / n + en(-.2, .2), x = cx + Math.cos(a) * 26, y = cy + Math.sin(a) * 20; const P0 = [[x, y]]; for (let j = 0; j < largo / 9; j++) { a += en(-.5, .5); x += Math.cos(a) * 9; y += Math.sin(a) * 7; P0.push([x, y]); }
      for (const [c, w] of [[`rgba(150,40,160,${.2 * f})`, 7], [`rgba(24,6,28,${.8 * f})`, 4], [`rgba(226,110,226,${.6 * f})`, 1.2]]) { q.strokeStyle = c; q.lineWidth = w; q.lineJoin = 'round'; q.beginPath(); P0.forEach(p => q.lineTo(...p)); q.stroke(); } }
  }
  /* ---------- Orillas con dibujos de Gemini (orillas/<tema>.png) ----------
     Van al doble de fineza que el piso, para que el píxel calce con el de los monstruos. Si la lámina no carga, queda la orilla de antes. */
  const LAMINA = { ogro: { valla: [0, 0, 109, 78], poste: [111, 0, 9, 64], estandarte: [122, 0, 44, 76], carpa: [168, 0, 102, 80], fogata: [272, 0, 51, 42], antorcha: [325, 0, 15, 56], cajas: [342, 0, 82, 54] } };
  for (const t in LAMINA) { const i = new Image(); i.onload = () => { LAMINA[t].img = i; for (const c in LUGARES) if (c.startsWith(t + '|')) delete LUGARES[c]; }; i.src = `orillas/${t}.png`; }
  const FINAS = {
    // Campamento cercado: la empalizada al fondo y, delante de ella, carpas, fogatas y cajas. Todo queda fuera de donde se camina
    ogro({ pon, brilla, sombra, rn }, W, H, X0, Y0, X1, Y1) {
      const luz = (x, y, r, a) => brilla(x, y, r, a, '255,146,58');
      for (let x = -30, i = 0; x < W + 50; x += 98, i++) pon('valla', x + 54, Y0 - 9, i % 2);
      for (let y = Y0 + 2; y < Y1 + 60; y += 13) { const j = Math.floor(rn() * 3); pon('poste', 7 + j, y + 6); pon('poste', W - 8 - j, y + 6, 1); }
      const fila = ['cajas', 'estandarte', 'fogata', 'carpa', 'antorcha', 'estandarte', 'cajas', 'antorcha'], ancho = { cajas: 96, estandarte: 88, fogata: 74, carpa: 128, antorcha: 70 };
      for (let x = X0 + 6, i = 0; x < X1 - 30; i++) { const n = fila[i % fila.length], c = x + ancho[n] / 2, y = Y0 + (n === 'carpa' ? 4 : 0); sombra(c, y, ancho[n] * .38); pon(n, c, y, i % 16 > 7); if (n === 'fogata') luz(c, y - 22, 105, .3); if (n === 'antorcha') luz(c, y - 46, 95, .3); x += ancho[n]; }
      for (let y = Y0 + 120, i = 0; y < Y1 - 20; y += 118, i++) for (const [x, d] of [[38, 0], [W - 38, 1]]) { const n = ['antorcha', 'estandarte', 'fogata'][(i + d) % 3]; sombra(x, y, 20); pon(n, x, y, d); if (n !== 'estandarte') luz(x, y - (n === 'fogata' ? 22 : 46), 85, .26); }
      for (let x = -30, i = 0; x < W + 50; x += 98, i++) pon('valla', x + 54, Y1 + 90, i % 2);
    }
  };
  function afinar(k, tema) {
    const L = LAMINA[tema], W = k.width * 2, H = k.height * 2, f = document.createElement('canvas'); f.width = W; f.height = H; f.fino = 2;
    const q = f.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(k, 0, 0, W, H); const K = pincel(q, 4711);
    K.pon = (n, x, y, inv) => { const [sx, sy, w, h] = L[n]; q.save(); q.translate(Math.round(x), Math.round(y)); if (inv) q.scale(-1, 1); q.drawImage(L.img, sx, sy, w, h, -Math.floor(w / 2), -h, w, h); q.restore(); };
    K.sombra = (x, y, r) => { q.fillStyle = 'rgba(0,0,0,.34)'; q.beginPath(); q.ellipse(Math.round(x), Math.round(y) - 3, r, 5, 0, 0, TAU); q.fill(); };
    FINAS[tema](K, W, H, OX * 2, OY * 2, W - OX * 2, H - AB * 2); return f;
  }
  function armar(tema, arena, cruce) {
    if (!DIBUJOS.pino0) hacerDibujos();
    const base = pisoDe(tema), w = base.width, h = base.height, W = Math.round(w + 2 * OX), H = Math.round(h + OY + AB), X1 = OX + w, Y1 = OY + h, V = TEMA[tema], k = document.createElement('canvas'); k.width = W; k.height = H;
    const q = k.getContext('2d'), K = pincel(q, 991 + tema.length * 77 + tema.charCodeAt(1) * 13 + arena * 7), cx = OX + w / 2, cy = OY + h / 2;
    q.drawImage(base, OX, OY); const im = q.getImageData(0, 0, W, H), d = im.data, u = V.tinte;
    // Tinte del piso y borde irregular hacia afuera
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, sx = Math.min(w - 1, Math.max(0, x - OX)), sy = Math.min(h - 1, Math.max(0, y - OY)), fuera = Math.max(OX - x, x - X1, OY - y, y - Y1), o = 3 + 2.4 * Math.sin(x * .13 + y * .07) + 1.6 * Math.sin(x * .31 - y * .23);
      if (fuera > o) { const n = (K.rn() - .5) * 4; for (let j = 0; j < 3; j++) d[i + j] = V.fuera[j] + n; } else { const s = (sy * w + sx) * 4, B = armar.b === base ? armar.d : (armar.b = base, armar.d = base.getContext('2d').getImageData(0, 0, w, h).data); for (let j = 0; j < 3; j++) d[i + j] = B[s + j] * u[j] * (fuera > o - 1.6 ? .6 : 1); } d[i + 3] = 255; }
    q.putImageData(im, 0, 0);
    if (arena) ARENA[tema](K, cx, cy, H); else PISO[tema](K, cx, cy, H);
    if (cruce && !arena) { for (const [x, y] of [[cx - 150, cy - 96], [cx + 160, cy + 88], [cx + 120, cy - 120]]) grietas(K, x, y, 5, 86, .6); }
    // La luz: el centro queda igual y las orillas se van a la sombra del lugar
    const l = q.createRadialGradient(cx, cy, h * .36, cx, cy, w * .62), sc = cruce ? TEMA.cruce.sombra : V.sombra; l.addColorStop(0, `rgba(${sc},0)`); l.addColorStop(1, `rgba(${sc},${arena ? .66 : .5})`); q.fillStyle = l; q.fillRect(0, 0, W, H);
    const fina = !!LAMINA[tema]?.img; if (!fina) ORILLAS[tema](K, W, H, X1, Y1);
    if (cruce) { for (let x = 60; x < W; x += 120) K.brilla(x, OY, 60, .22, '200,60,200'); q.fillStyle = 'rgba(70,14,80,.12)'; q.fillRect(0, 0, W, H); }
    return fina ? afinar(k, tema) : k;
  }
  window.lugarDe = () => {
    if (TUT) return LUGARES['mago|0|tut'] ??= armar('mago', false, false);      // Mage's Room: el inicio jugado es el taller de Magnus (la pieza de su torre)
    if (!RUN) return null;
    const arena = RUN.sala > salasRun(), cruce = RUN.tema === 'cruce', t = arena ? RUN.tema : RUN.piso; if (!TEMA[t]) return null;
    const c = `${t}|${+arena}|${+cruce}`; return LUGARES[c] ??= armar(t, arena, cruce);
  };
})();
