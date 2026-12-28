'use strict';
// Trifter, el boss de El cruce: un solo cuerpo que va tomando la forma de Ogchained, Unsunny y Humud y pelea con los ataques de cada uno.
const FORMAS_TRIFTER = {
  ogro:    { esc: 3.1, r: 38, vel: 105, para: 95, atq: ATQ_OGRO, ops: (e, d) => d < 175 ? ['garrote', 'pisoton', ...(e.cdC <= 0 ? ['cadena'] : [])] : [...(e.cdG <= 0 && d < 480 ? ['gancho'] : []), ...(d < 300 && e.cdC <= 0 ? ['cadena'] : []), 'piedra'] },
  humud:   { esc: 1.6, r: 46, vel: 78, para: 120, vivo: true, atq: ATQ_HUMUD, ops: (e, d) => d < 300 ? ['manotazo', 'escupo', 'derrumbe'] : ['escupo', 'derrumbe'] },
  unsunny: { esc: 1.5, r: 48, vel: 60, para: 170, vivo: true, atq: ATQ_UNSUNNY, ops: (e, d) => d < 300 ? ['barrido', 'raices', 'frutos'] : ['raices', 'frutos'] }
};
const TRIFTER = {
  marcas: [.75, .5, .25],     // en cada marca cambia de forma; después de la última cambia cada dos ataques
  nace(e) {
    for (const k in FORMAS_TRIFTER) { teñir(k, 'trif_' + k, 'rgba(126,24,58,.4)'); if (HOJAS[k]) HOJAS['trif_' + k] = HOJAS[k]; }
    Object.assign(e, { etapa: 1, paso3: 0, tam: 1, cdC: 0, cdG: 2, golpes: 0, cd: 1, orden3: Object.keys(FORMAS_TRIFTER).sort(() => Math.random() - .5) }); this.toma(e, e.orden3[0]);
  },
  toma(e, k) { const F = FORMAS_TRIFTER[k]; e.forma = k; e.r = F.r; e.vel = F.vel; e.piel = { sprite: 'trif_' + k, esc: F.esc, vivo: F.vivo }; e.ultimo = null; e.golpes = 0; },
  recibe: doble,
  // Al mudar queda quieto y expuesto un momento
  mudar(e) {
    const final = e.paso3 >= 3; e.vueltas = (e.vueltas ?? 0) + 1; cancelar(e); e.carrera = null; e.clavado = 0; e.toca = false; e.muda = final ? 1 : 1.5; e.exp = e.muda + (final ? .8 : 1.5); const k = e.orden3[e.vueltas % 3]; sacudir(6); onda('fuego', e.x, e.y, 130, .6); gotas(e.x, e.y - 40, 30, 240, ['#4a1626', '#7e183a', '#c0486a']);
    luego(e.muda / 2, () => { if (e.muerto) return; this.toma(e, k); e.flash = .15; gotas(e.x, e.y - 40, 30, 260, ['#4a1626', '#7e183a', '#c0486a']); decir(`Tomó la forma de ${ENEMIGOS[k].nombre}: pégale ahora`); });
  },
  barra(e) { return e.exp > 0 ? [Math.min(1, e.exp / 3), '#ecd9a0', e.muda > 0 ? 'Cambiando de forma: recibe 50% más' : 'Expuesto: recibe 50% más'] : [1, '#c0486a', `Forma de ${ENEMIGOS[e.forma].nombre}`]; },
  tick(e, dt, quieto) {
    e.cdG -= dt; e.cdC -= dt; if (e.oculto || e.carrera) return HUMUD.tick(e, dt, true);
    if (e.muda > 0) { e.muda -= dt; e.fijo = .1; if (e.muda <= 0) e.cd = 1; return true; }
    if (quieto) return; const marca = e.paso3 < 3 && e.hp < e.max * this.marcas[e.paso3];
    if (marca) { e.paso3++; if (e.paso3 === 3) e.etapa = 2; this.mudar(e); return true; }
    if (e.toca && e.prep <= 0 && e.golpe <= 0 && !(e.clavado > 0)) { this.mudar(e); return true; }
  },
  ia(e, d, a) {
    const F = FORMAS_TRIFTER[e.forma]; if (e.cd <= 0 && d < 800) { F.atq[elige(e, F.ops(e, d))](e, a); if (++e.golpes >= 2 && e.paso3 >= 3) e.toca = true; }
    return d > F.para ? 1 : 0;
  },
  encima(e) { if (e.forma === 'humud') HUMUD.encima(e); if (e.muda > 0) luz(e.x, e.y - 60, 120, .5, '214,70,110'); }
};
sumarBoss('trifter', TRIFTER, { dano: 1.2, cd: .6 });
