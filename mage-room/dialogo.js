'use strict';
/* Cuadro de diálogo: el juego se detiene, se oscurece el fondo, quien habla se ilumina y sube y baja, el texto aparece de a poco con una voz corta.
   Primer toque (E, espacio o clic) completa la frase; el segundo pasa a la siguiente. */
const CARAS = {
  buho: { nombre: 'Pergamino', color: '#f0d48a', src: 'sprites/buho.png', rec: [20, 0, 200, 190], tono: 640 },
  mago: { nombre: 'El mago', color: '#ece5d6', src: 'retrato/mago.png', rec: [100, 10, 290, 270], tono: 300 },
  magnus: { nombre: 'Magnus', color: '#c4b3f0', src: 'retrato/mago.png', rec: [100, 10, 290, 270], tono: 240 }
};
const CARA_ATUENDO = [0, 1, 2].map(i => { const im = new Image(); im.src = `retrato/c${i}.png`; return { ...CARAS.mago, img: im, rec: [0, 0, 300, 300] }; });
for (const k in CARAS) { const i = new Image(); i.src = CARAS[k].src; CARAS[k].img = i; }
let CAJA = { k: null, t: 0, n: 0, ult: 0 };
const VEL_TEXTO = 46;   // letras por segundo
function cajaLista() { return CAJA.k !== null && CAJA.n >= CAJA.k.length; }
function cajaCompleta() { if (CAJA.k !== null && CAJA.n < CAJA.k.length) { CAJA.n = CAJA.k.length; return true; } return false; }   // true: ese toque solo completó la frase
let _ac = null;
function voz(tono) {
  try {
    _ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === 'suspended') _ac.resume();
    const o = _ac.createOscillator(), v = _ac.createGain(), t = _ac.currentTime; o.type = 'square'; o.frequency.value = tono * (.9 + Math.random() * .25);
    v.gain.setValueAtTime(.022, t); v.gain.exponentialRampToValueAtTime(.0001, t + .06); o.connect(v); v.connect(_ac.destination); o.start(t); o.stop(t + .07);
  } catch { }
}
// q: quién habla; txt: frase; w: {x,y} del que habla en el mundo (para iluminarlo)
function cajaDialogo(q, txt, w) {
  let C = CARAS[q] ?? CARAS.mago; const ahora = performance.now();
  if (q === 'mago' && PARTIDA?.atuendo < 3) C = CARA_ATUENDO[PARTIDA.atuendo | 0];   // el retrato sigue lo que lleva puesto
  if (CAJA.k !== txt) CAJA = { k: txt, t: ahora, n: 0, ult: 0, f: ahora };
  const n0 = CAJA.n; CAJA.n = Math.min(txt.length, Math.max(CAJA.n, Math.floor((ahora - CAJA.t) / 1000 * VEL_TEXTO)));
  if (CAJA.n > n0 && CAJA.n < txt.length && /\S/.test(txt[CAJA.n - 1]) && ahora - CAJA.ult > 55) { CAJA.ult = ahora; voz(C.tono); }
  g.save(); g.fillStyle = 'rgba(6,4,3,.58)'; g.fillRect(0, 0, VW, VH);
  if (w) {   // el que habla: un halo y una flecha que sube y baja
    const z = lejania(), x = (w.x - cam.x) * z, y = (w.y - cam.y) * z, r = 95, pulso = .5 + .5 * Math.sin(ahora / 260);
    g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y - 30, 8, x, y - 30, r); gr.addColorStop(0, `rgba(255,224,150,${.42 + .14 * pulso})`); gr.addColorStop(1, 'rgba(255,224,150,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y - 30, r, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over'; const b = Math.sin(ahora / 180) * 5; g.fillStyle = C.color; g.strokeStyle = '#1a120a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 11, y - (w.alto ?? 120) + b); g.lineTo(x + 11, y - (w.alto ?? 120) + b); g.lineTo(x, y - (w.alto ?? 120) + 16 + b); g.closePath(); g.stroke(); g.fill();
  }
  const W = Math.min(VW - 40, 820), H = 138, x0 = (VW - W) / 2, y0 = VH - H - 150;
  g.fillStyle = 'rgba(16,12,9,.96)'; g.strokeStyle = C.color; g.lineWidth = 3; g.beginPath(); g.roundRect(x0, y0, W, H, 12); g.fill(); g.stroke();
  const P0 = 100; g.fillStyle = '#2a2018'; g.beginPath(); g.roundRect(x0 + 14, y0 + 14, P0, P0, 8); g.fill(); g.strokeStyle = C.color; g.lineWidth = 2; g.stroke();
  if (C.img.complete && C.img.naturalWidth) { g.save(); g.beginPath(); g.roundRect(x0 + 14, y0 + 14, P0, P0, 8); g.clip(); const [sx, sy, sw, sh] = C.rec; g.drawImage(C.img, sx, sy, sw, sh, x0 + 14, y0 + 14, P0, P0 * sh / sw > P0 ? P0 : P0 * sh / sw); g.restore(); }
  texto(C.nombre, x0 + 14 + P0 / 2, y0 + P0 + 30, 15, C.color);
  g.font = `600 19px ${typeof FUENTE !== 'undefined' ? FUENTE : 'sans-serif'}`; const vis = txt.slice(0, CAJA.n), L = []; let l = '';
  for (const p of txt.split(' ')) { if (g.measureText(l + ' ' + p).width > W - P0 - 70 && l) { L.push(l); l = p; } else l = l ? l + ' ' + p : p; } L.push(l);
  let c = 0; L.forEach((ln, i) => { const s = vis.slice(c, c + ln.length); c += ln.length + 1; if (s) texto(s, x0 + P0 + 40, y0 + 34 + i * 26, 19, '#ece5d6', 'left'); });
  if (cajaLista() && Math.sin(ahora / 230) > -.2) texto('E o clic: seguir ▸', x0 + W - 18, y0 + H - 14, 14, C.color, 'right');
  g.restore();
}
