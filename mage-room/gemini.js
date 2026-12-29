'use strict';
// Dibujos de Gemini: objetos de la pieza del mago y de cada bioma. Cada uno es un PNG recortado en gemini/. Si un archivo no carga, se usa el dibujo de antes.
const GEM = {};
const gem = n => { let i = GEM[n]; if (!i) { i = GEM[n] = new Image(); i.src = 'gemini/' + n + '.png'; } return i.complete && i.naturalWidth ? i : null; };
// Dibuja con el pie centrado en (x, y). alto = alto en el mundo; ancho (opcional) lo limita
function gemDibuja(n, x, y, alto, ancho = 1e9) {
  const i = gem(n); if (!i) return false; let h = alto, w = h * i.naturalWidth / i.naturalHeight; if (w > ancho) { w = ancho; h = w * i.naturalHeight / i.naturalWidth; }
  g.imageSmoothingEnabled = true; g.drawImage(i, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h)); return true;
}
// Objetos de cada bioma: [archivo, alto]
const DECO = {
  ogro: [['orcos_1', 150], ['orcos_2', 170], ['orcos_4', 140], ['orcos_5', 110], ['orcos_0', 120]],
  bosque: [['bosque_0', 230], ['bosque_1', 230], ['bosque_2', 210], ['bosque_3', 90], ['bosque_4', 110], ['bosque_5', 100]],
  pantano: [['pantano_0', 220], ['pantano_1', 150], ['pantano_2', 210], ['pantano_3', 90], ['pantano_4', 100], ['pantano_5', 70]],
  golems: [['golems_1', 120], ['golems_2', 130], ['golems_3', 110], ['golems_4', 200], ['golems_5', 110]],
  guardia: [['cripta_1', 190], ['cripta_2', 90], ['cripta_3', 140], ['cripta_4', 190], ['cripta_5', 200]],
  mago: [['magnus_0', 200], ['magnus_1', 200], ['magnus_2', 170], ['magnus_4', 170], ['magnus_5', 100]],
  cruce: [['cruce_0', 120], ['cruce_1', 190], ['cruce_2', 120], ['cruce_3', 130]],
  fundicion: [['fundicion_1', 120], ['fundicion_2', 190], ['fundicion_3', 90], ['fundicion_4', 190]],
  camara: [['camara_fria_5', 140], ['camara_fria_2', 110], ['camara_fria_3', 70], ['camara_fria_4', 80]],
  geoda: [['geoda_1', 110], ['geoda_2', 110], ['geoda_3', 130], ['geoda_4', 90]]
};
const FOGATA_GEM = { fundicion: 'fundicion_5', geoda: 'geoda_5' };
for (const l of Object.values(DECO)) for (const [n] of l) gem(n);
for (const n of ['pieza_mago_0', 'pieza_mago_1', 'pieza_mago_2', 'pieza_mago_4', 'magnus_0', 'magnus_4', 'orcos_3', 'fundicion_5', 'geoda_5']) gem(n);
// En la orilla de cada sala, fuera de donde se pelea: arriba y a los lados (y abajo, chicos), siempre los mismos de ese bioma
function decoBioma(orden, t) {
  const L = DECO[t]; if (!L || !gem(L[0][0])) return; let s = 0; for (const c of t) s = (s * 31 + c.charCodeAt(0)) % 9973;
  const rn = () => (s = s * 16807 % 2147483647) / 2147483647, pick = i => L[(i + Math.floor(rn() * 3)) % L.length];
  const poner = (n, x, y, alto, ancho) => orden.push({ y, p: () => gemDibuja(n, x, y, alto, ancho) });
  for (let i = 0; i < 6; i++) { const [n, a] = pick(i); poner(n, MW * (i + .5) / 6 + (rn() - .5) * 60, -8, Math.min(a, 118), 200); }
  if (t === 'camara') for (let i = 0; i < 4; i++) poner('camara_fria_1', MW * (i + .5) / 4 + (rn() - .5) * 120, -6, 105, 160); // carámbanos: solo colgando del muro de arriba
  for (const lado of [-1, 1]) for (let i = 0; i < 3; i++) { const [n, a] = pick(i + lado + 2); poner(n, lado < 0 ? -52 : MW + 52, MH * (.28 + i * .28) + (rn() - .5) * 40, a, 92); }
  // adentro: objetos chicos y apagados, al fondo (bajo monstruos y avisos), lejos del centro; no bloquean el paso
  for (let i = 0; i < 9; i++) { const ang = i * 2.4 + rn() * .6, r = 230 + rn() * 190, [n, a] = pick(i), x = MW / 2 + Math.cos(ang) * r * 1.5, y = MH / 2 + Math.sin(ang) * r * .8; if (x < 90 || x > MW - 90 || y < 70 || y > MH - 40) continue; orden.push({ y: -1e8 + y, p: () => { g.globalAlpha = .55; gemDibuja(n, x, y, Math.min(a, 90) * .8, 90); g.globalAlpha = 1; } }); }
  for (let i = 0; i < 4; i++) { const [n, a] = pick(i + 3); poner(n, MW * (i + .5) / 4 + (rn() - .5) * 80, MH + 106, Math.min(a, 96), 190); }
}
