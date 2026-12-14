// ===== Panel de servicios del pueblo: mercader, artesanos y bodega (rework de ventanas, etapa 3, estilo B "Piedra y oro tenue") =====
// Los artesanos comparten una sola forma: cabecera con retrato, nombre, oficio y rombos de afinidad; pestañas (el servicio y los encargos);
// columna derecha fija con tu oro y los materiales de ese oficio, y debajo la ficha comparada (lo que llevas contra lo que saldría);
// pie con el resultado del último clic. Todo sale de src/ui/Tema.js.
import { addXp, statsOf, xpToNext, elixirDe, ELIXIR_MS } from '../config.js';
import { ITEMS, invSize, bodegaSize, SLOTS, SLOTS_TODOS, ACCES, SLOT_NOMBRE } from '../data/items.js';
import { crearObjeto, textoProp, RAREZA_EQ, REF_MAX, bonusConRef, reforzarItem } from '../data/equipo.js';
import { giveItem, takeItem, countItem } from '../inventory.js';
import { persist } from '../save.js';
import { editarNumero, cerrarNumero } from './Numero.js';
import { COL, EST, FUENTE, marco, filete, boton, rombos, retratoNpc, globo } from './Tema.js';
import { LPC } from '../data/lpc.js';
import {
  ARTESANOS, AFINIDAD_NIVELES, afinidad, nivelAfin, sumaAfin, recetasDe, recetaFina, opcionesFina, fichaReceta, abreAfin, encargoActual, encargosDe,
  precioPocion, precioVenta, curaPocion, manaPocion, refuerzoCosto, ELIXIRES, MEJORAS_TOBIAS, ELIXIRES_TOBIAS, nombreElixir, FINA_AFIN, ventasMercader, TEXTO_AFIN_MERCADER
} from '../data/oficios.js';

const D = 60;
const nom = id => ITEMS[id] ? ITEMS[id].nombre : id;
// Colores de los textos viejos → colores del tema
const MAPA = { '#ffffff': COL.texto, '#e8e8f0': COL.texto, '#c8c8d8': COL.texto, '#9a9ab0': COL.suave, '#a8a8c0': COL.suave, '#a8c8e8': COL.suave, '#777788': COL.apagado,
  '#666677': COL.apagado, '#888899': COL.apagado, '#ffd23a': '#d9b96a', '#c8b070': '#d9b96a', '#88c8ff': COL.azul, '#a8e8a8': COL.verde };
const ETIQ = { atk: 'Ataque', int: 'Inteligencia', def: 'Armadura', rm: 'Res. mágica', hp: 'Vida', mana: 'Maná' };
// Materiales que cada oficio usa (para la columna "Tu bolsa")
const BOLSA = {
  refinador: ['mineral_hierro', 'lingote_hierro', 'cuero_crudo', 'cuero_curtido', 'tela_rustica', 'tela_tejida'],
  alquimista: ['hueso_antiguo', 'tela_rustica'], encantador: ['esencia_rift']
};
const TABS = {
  ayudante: [['servicio', 'Básicas']], herrero: [['servicio', 'Fabricar']], armero: [['servicio', 'Fabricar']],
  refinador: [['servicio', 'Refinar']], alquimista: [['servicio', 'Preparar'], ['elixires', 'Elixires']], encantador: [['servicio', 'Reforzar']]
};

export default class ServicePanel {
  constructor(scene, char, onChange) {
    this.scene = scene; this.char = char; this.onChange = onChange || (() => {});
    this.open = false; this.items = []; this.npc = null; this.msg = ''; this.cant = {}; this.tab = 'servicio'; this.fichaObjs = [];
    scene.input.on('pointerup', () => this.pararRepetir());
    scene.input.keyboard.on('keydown-ESC', () => { if (this.open) { if (this.fina) { this.fina = null; this.render(); } else this.close(); scene.escGate = scene.time.now + 250; } });
  }
  close() { cerrarNumero(false); this.pararRepetir(); this.open = false; this.fina = null; this.clear(); this.onChange(); }
  clear() { this.soltarFicha(); this.items.forEach(o => o.destroy()); this.items = []; }
  add(o) { o.setScrollFactor(0); this.items.push(o); return o; }
  put(o) { this.items.push(o); return o; }   // objetos del tema, que ya traen su scrollFactor
  txt(x, y, s, size, color, extra) { return this.add(this.scene.add.text(x, y, s, Object.assign({ fontFamily: FUENTE.texto, fontSize: (size + 1) + 'px', color: MAPA[color] || color }, extra)).setDepth(D + 2)); }
  tit(x, y, s) { return this.add(this.scene.add.text(x, y, s, Object.assign({}, EST.rotulo, { color: '#d9b96a', fontSize: '14px' })).setDepth(D + 2)); }

  show(npcId) { this.open = true; this.npc = npcId; this.msg = ''; this.tab = npcId === 'mercader' ? 'comprar' : 'servicio'; this.page = 0; this.cant = {}; this.fina = null; this.render(); }
  changed(msg) { if (msg !== undefined) this.msg = msg; persist(); this.onChange(); this.render(); }

  // ---------- marco común (mercader y bodega) ----------
  frame(titulo) {
    const s = this.scene;
    this.add(s.add.rectangle(400, 300, 800, 600, 0x000000, 0.62).setDepth(D).setInteractive());
    this.put(marco(s, 400, 300, 760, 560, { depth: D + 1 }));
    this.add(s.add.text(50, 30, titulo, Object.assign({}, EST.titulo)).setDepth(D + 2));
    this.cerrarX();
    this.oroPie();
  }
  cerrarX() {
    const x = this.add(this.scene.add.text(752, 36, '✕', { fontFamily: FUENTE.texto, fontSize: '18px', color: COL.suave }).setOrigin(1, 0.5).setDepth(D + 3).setInteractive({ useHandCursor: true }));
    x.on('pointerover', () => x.setColor('#ffffff')); x.on('pointerout', () => x.setColor(COL.suave)); x.on('pointerdown', () => this.close());
    this.txt(702, 30, 'Esc', 11, COL.apagado).setOrigin(1, 0);
  }
  oroPie() {
    this.add(this.scene.add.image(704, 549, 'dng', 'coin_anim_f0').setScale(2).setDepth(D + 3));
    this.txt(722, 540, String(this.char.oro), 15, '#d9b96a');
  }
  // Pestañas con subrayado dorado en la activa
  pestanas(lista, y, x0 = 50) {
    let x = x0;
    lista.forEach(([k, nombre]) => {
      const on = this.tab === k, t = this.add(this.scene.add.text(x, y, nombre.toUpperCase(), Object.assign({}, EST.rotulo, { fontSize: '15px', color: on ? '#f1e3bf' : COL.apagado })).setDepth(D + 2).setInteractive({ useHandCursor: true }));
      if (on) this.add(this.scene.add.rectangle(x, y + 22, t.width, 2, COL.oro).setOrigin(0, 0).setDepth(D + 2));
      t.on('pointerover', () => { if (!on) t.setColor(COL.texto); }); t.on('pointerout', () => { if (!on) t.setColor(COL.apagado); });
      t.on('pointerdown', () => { cerrarNumero(false); this.tab = k; this.page = 0; this.msg = ''; this.cant = {}; this.fina = null; this.render(); });
      x += t.width + 26;
    });
  }
  filaFondo(x, y, w, h, op = {}) {
    const g = this.add(this.scene.add.graphics().setDepth(D + 2));
    g.fillStyle(op.resalta ? 0x232820 : COL.fondo2, op.tenue ? 0.5 : 1).fillRect(x, y, w, h);
    g.lineStyle(1, op.resalta ? COL.oroOsc : 0x34312a, 1).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    return g;
  }
  btn(x, y, w, h, label, on, fn) {
    const b = boton(this.scene, x, y, w, h, label, () => { cerrarNumero(true); const m = fn(); this.changed(m); }, { depth: D + 2, activo: on, fontSize: '13px' });
    return this.put(b);
  }
  icono(it, x, y, size) {
    const s = this.scene;
    const img = it.icon.dng ? s.add.image(x, y, 'dng', it.icon.dng) : s.add.image(x, y, it.icon.tex);
    if (it.icon.tint) img.setTint(it.icon.tint);
    this.add(img).setDepth(D + 3).setScale(Math.min(size / img.width, size / img.height));
  }
  // Ingredientes como fichitas "ícono 3/5" (verde si alcanza, rojo si falta). Devuelve el x donde terminan.
  chips(x, y, lista, mult = 1, oro) {
    const c = this.char;
    lista.forEach(([id, n]) => {
      const need = n * mult, has = countItem(c, id), ok = has >= need;
      this.icono(ITEMS[id], x + 8, y + 8, 16);
      const t = this.txt(x + 20, y, need + ' × ' + nom(id) + (ok ? '' : '  (tienes ' + has + ')'), 12, ok ? COL.verde : COL.rojo);
      x += 24 + t.width + 8;
    });
    if (oro != null) {
      const ok = c.oro >= oro * mult, t = this.txt(x, y, oro * mult + ' oro', 12, ok ? '#d9b96a' : COL.rojo);
      x += t.width + 8;
    }
    return x;
  }

  // ---------- globos y ficha comparada ----------
  tooltip(zona, x, y, lineas, ancho) {
    let obj = [];
    zona.on('pointerover', () => { obj.forEach(o => o.destroy()); obj = globo(this.scene, x, y, lineas, D + 20, ancho); });
    zona.on('pointerout', () => { obj.forEach(o => o.destroy()); obj = []; });
    this.items.push({ destroy: () => obj.forEach(o => o.destroy()) });
  }
  soltarFicha() { this.fichaObjs.forEach(o => o.destroy()); this.fichaObjs = []; }
  // Ficha en la columna derecha: { titulo, sub, color, lineas:[{t, color}], pie:[...] } o null (vuelve la pista)
  mostrarFicha(f) {
    this.soltarFicha();
    const s = this.scene, X = 588, Y = this.yFicha || 300, mk = o => { o.setScrollFactor(0); this.fichaObjs.push(o); return o; };
    const t = (x, y, str, sz, col, ex) => mk(s.add.text(x, y, str, Object.assign({ fontFamily: FUENTE.texto, fontSize: sz + 'px', color: col }, ex)).setDepth(D + 3));
    if (!f) { t(X, Y, 'Pasa el mouse sobre una opción para ver qué cambia.', 12, COL.apagado, { wordWrap: { width: 160 }, fontStyle: 'italic' }); return; }
    let y = Y;
    y += t(X, y, f.titulo, 15, f.color || COL.texto, { fontStyle: 'bold', wordWrap: { width: 164 } }).height + 1;
    if (f.sub) y += t(X, y, f.sub, 12, COL.suave).height + 5;
    (f.lineas || []).forEach(l => { y += t(X, y, l.t, 13, l.color || COL.texto, { wordWrap: { width: 164 } }).height + 1; });
    if (f.pie && f.pie.length) {
      y += 5; mk(s.add.rectangle(X, y, 164, 1, COL.oroTenue).setOrigin(0, 0).setDepth(D + 3)); y += 6;
      f.pie.forEach(l => { y += t(X, y, l.t, 12, l.color || COL.suave, { wordWrap: { width: 164 } }).height + 1; });
    }
  }
  // Una línea "Ataque 42 → 46 (+4)" con su color
  lineaCambio(etiq, a, b, pct) {
    const d = Math.round((b - a) * 100) / 100, f = v => pct ? Math.round(v * 100) + ' %' : String(Math.round(v * 100) / 100);
    if (!d) return { t: etiq + '  ' + f(b), color: COL.suave };
    return { t: etiq + '  ' + f(a) + ' → ' + f(b) + '  (' + (d > 0 ? '+' : '') + f(d) + ')', color: d > 0 ? COL.verde : COL.rojo };
  }
  // Tus totales con una pieza distinta o una runa distinta
  totalesCon(cambio) {
    const c = this.char, c2 = Object.assign({}, c, cambio), a = statsOf(c), b = statsOf(c2);
    const p = a.poder, out = [];
    out.push(this.lineaCambio(p === 'int' ? 'Tu inteligencia' : 'Tu ataque', a[p], b[p]));
    out.push(this.lineaCambio('Tu armadura', a.def, b.def));
    out.push(this.lineaCambio('Tu vida', a.hp, b.hp));
    if (c.clase !== 'guerrero') out.push(this.lineaCambio('Tu maná', a.mana, b.mana));
    return out.filter(l => /→/.test(l.t));
  }
  fichaDeReceta(r) {
    const c = this.char, F = fichaReceta(r), it = ITEMS[r.sale], act = ITEMS[c.equipo[it.slot]] || null, ab = (act && act.bonus) || {};
    const rar = r.fina ? RAREZA_EQ.raro : RAREZA_EQ.normal;
    const lineas = [], bb = {};
    Object.keys(F.bonus).forEach(k => { bb[k] = Math.round(F.bonus[k] * rar.mult); });   // Raro: ×1,15
    ['atk', 'int', 'def', 'rm', 'hp', 'mana'].forEach(k => { const n = bb[k] || 0, o = ab[k] || 0; if (n || o) lineas.push(this.lineaCambio(ETIQ[k], o, n)); });
    if (r.fina) lineas.push({ t: 'Y una propiedad a tu elección', color: rar.color });
    // totales con la pieza puesta
    const bonus = Object.assign({}, bb);
    ITEMS.__prev = Object.assign({}, it, { bonus });
    const pie = this.totalesCon({ equipo: Object.assign({}, c.equipo, { [it.slot]: '__prev' }) });
    delete ITEMS.__prev;
    return { titulo: it.nombre, sub: F.tier + ' · ' + rar.nombre + (act ? '   (contra ' + act.nombre + ')' : '   (no llevas nada puesto)'), color: rar.color, lineas, pie };
  }
  fichaDeRefuerzo(sl, n) {
    const c = this.char, eq = ITEMS[c.equipo[sl]], lineas = [], cost = refuerzoCosto(n, eq);
    const nuevo = bonusConRef(c, sl, n + 1) || {}, ab = eq.bonus || {};
    ['atk', 'int', 'def', 'rm', 'hp', 'mana'].forEach(k => { const x = ab[k] || 0, y = nuevo[k] || 0; if (x !== y) lineas.push(this.lineaCambio(ETIQ[k], x, y)); });
    ITEMS.__prev = Object.assign({}, eq, { bonus: nuevo });
    const pie = this.totalesCon({ equipo: Object.assign({}, c.equipo, { [sl]: '__prev' }) });
    delete ITEMS.__prev;
    pie.push({ t: cost.prob < 1 ? 'Probabilidad de éxito: ' + Math.round(cost.prob * 100) + ' %. Si falla pierdes el oro y ' + cost.falla + ' esencias; la pieza no baja ni se rompe.' : 'Siempre resulta.', color: cost.prob < 1 ? '#d9b96a' : COL.apagado });
    pie.push({ t: 'El refuerzo viaja con la pieza: si la cambias, la vendes o la guardas, se va con ella.', color: COL.apagado });
    return { titulo: SLOT_NOMBRE[sl] + ': refuerzo +' + n + ' → +' + (n + 1), sub: eq.nombre, lineas, pie };
  }

  // ---------- render ----------
  render() {
    this.clear();
    if (this.npc === 'bodega') return this.renderBodega();
    if (this.npc === 'mercader') return this.renderMercader();
    this.renderArtesano();
  }

  // ================= Artesanos =================
  renderArtesano() {
    const c = this.char, id = this.npc, A = ARTESANOS[id], s = this.scene;
    const lvl = nivelAfin(c, id), a = afinidad(c, id), next = AFINIDAD_NIVELES[lvl];
    this.add(s.add.rectangle(400, 300, 800, 600, 0x000000, 0.62).setDepth(D).setInteractive());
    this.put(marco(s, 400, 300, 760, 560, { depth: D + 1 }));
    // cabecera
    retratoNpc(s, A.sprite, 44, 36, 72, 90, D + 3, LPC).forEach(o => this.put(o));
    const i = A.nombre.indexOf(', '), nombre = i > 0 ? A.nombre.slice(0, i) : A.nombre, rol = i > 0 ? A.nombre.slice(i + 2) : '';
    const tn = this.add(s.add.text(134, 34, nombre, EST.titulo).setDepth(D + 2));
    this.add(s.add.text(134 + tn.width + 12, 46, rol.toUpperCase(), EST.rotulo).setDepth(D + 2));
    this.cerrarX();
    this.put(filete(s, 134, 744, 72, D + 2));
    this.put(rombos(s, 134, 92, lvl, 5, D + 3));
    this.txt(134 + 5 * 14 + 10, 84, 'Afinidad ' + lvl + (next != null ? '  ·  ' + a + ' / ' + next : '  ·  máxima'), 12, COL.azul);
    const zr = this.add(s.add.zone(134, 82, 190, 20).setOrigin(0, 0).setDepth(D + 5).setInteractive());
    const proximo = next != null ? abreAfin(c, id, lvl + 1) : [];
    this.tooltip(zr, 134, 106, next != null
      ? ['Nivel ' + (lvl + 1) + ' (faltan ' + (next - a) + ' puntos):'].concat(proximo.length ? proximo.map(t => '· ' + t) : ['· Más encargos y mejores recompensas'])
      : ['Afinidad al máximo.'], 270);
    const dicho = this.dicho(c, id);
    if (dicho) this.txt(134, 106, dicho, 13, COL.suave, { fontStyle: 'italic', wordWrap: { width: 610 } });
    // pestañas
    const tabs = (TABS[id] || []).concat([['encargos', 'Encargos']]);
    if (!tabs.some(([k]) => k === this.tab)) this.tab = tabs[0][0];
    this.pestanas(tabs, 146, 50);
    this.put(filete(s, 44, 560, 176, D + 2));
    this.columnaDerecha(id);
    if (this.fina) this.vistaFina();
    else if (this.tab === 'encargos') this.tabEncargos(id);
    else if (this.tab === 'elixires') this.tabElixires(lvl);
    else if (id === 'refinador') this.tabRefinar();
    else if (id === 'alquimista') this.tabPreparar(lvl);
    else if (id === 'encantador') this.tabEncantar(lvl);
    else this.tabFabricar(id, lvl);
    // pie: el resultado del último clic
    this.put(filete(s, 44, 560, 536, D + 2));
    this.txt(50, 544, this.msg || 'Tu oro y tus materiales están a la derecha.', 13, this.msg ? COL.verde : COL.apagado, { wordWrap: { width: 480 } });
  }
  // Columna fija: tu oro y los materiales de este oficio
  columnaDerecha(id) {
    const c = this.char, s = this.scene, X = 588;
    this.add(s.add.rectangle(570, 140, 1, 400, COL.oroTenue).setOrigin(0, 0).setDepth(D + 2));
    this.tit(X, 146, 'TU BOLSA');
    this.add(s.add.image(X + 8, 180, 'dng', 'coin_anim_f0').setScale(1.6).setDepth(D + 3));
    this.txt(X + 24, 171, c.oro + ' oro', 14, '#d9b96a');
    let ids = BOLSA[id];
    if (!ids) { const m = c.clase === 'guerrero' ? ['lingote_hierro', 'mineral_hierro'] : c.clase === 'arquero' ? ['cuero_curtido', 'cuero_crudo'] : ['tela_tejida', 'tela_rustica']; ids = [m[0], 'esencia_rift']; }
    let y = 198;
    ids.forEach(mid => {
      const n = countItem(c, mid);
      this.icono(ITEMS[mid], X + 8, y + 9, 18);
      this.txt(X + 24, y, nom(mid), 12, n ? COL.texto : COL.apagado, { wordWrap: { width: 118 } });
      this.txt(750, y, String(n), 13, n ? COL.texto : COL.apagado).setOrigin(1, 0);
      y += 21;
    });
    this.txt(X, y + 2, 'Mochila ' + c.inventario.length + '/' + invSize(c), 11, c.inventario.length >= invSize(c) ? COL.rojo : COL.apagado);
    y += 24;
    this.add(s.add.rectangle(X, y, 164, 1, COL.oroTenue).setOrigin(0, 0).setDepth(D + 2));
    this.tit(X, y + 8, 'FICHA');
    this.yFicha = y + 30;
    this.mostrarFicha(null);
  }

  // Comentario corto del artesano: Bruno cambia lo que dice según quién más llegó al pueblo
  dicho(c, id) {
    const r = c.rescatados || {};
    if (id === 'ayudante') {
      if (r.herrero && r.armero) return '«Gorm forja el equipo y Kara las armas. Yo ya solo trabajo los detalles finos.»';
      if (r.herrero) return '«El maestro Gorm se encarga de las armaduras ahora; yo me quedo con las armas y tengo otra idea.»';
      return r.refinador ? '«Trabajo con material refinado: llévale lo crudo a Nico, el refinador, y tráeme lo que te entregue.»'
        : '«Trabajo con material refinado, y Nico, el refinador, sigue atrapado en el piso 10. Sin él no hay lingotes.»';
    }
    if (id === 'herrero') return r.ayudante ? '«Mi aprendiz Bruno trabaja a mi lado. Las armaduras, de aquí en adelante, corren por mi cuenta.»' : '«Si ves a mi aprendiz en la cripta, sácalo de ahí.»';
    if (id === 'armero') return '«Cada arma sale del nivel de la cripta donde me rescataste, y mejora conmigo.»';
    if (id === 'refinador') return '«Con confianza refino de a menos. Tráeme lo crudo y lo dejo listo para forjar.»';
    if (id === 'alquimista') return '«Con más confianza, mis pociones salen más potentes.»';
    if (id === 'encantador') return '«Refuerzo la pieza, no la ranura: el refuerzo se va con ella. Mientras más fina la pieza, más cuesta.»';
    return '';
  }
  hayEspacio() { return this.char.inventario.length < invSize(this.char); }

  // ---- Fabricar (Bruno, Gorm, Kara) ----
  tabFabricar(id, lvl) {
    const c = this.char, rec = recetasDe(id, c);
    if (!rec.length) { this.txt(50, 196, 'Ya no tengo nada básico que fabricar: Gorm y Kara se encargan.\nCuando tenga mis recetas de accesorios, las verás aquí.', 13, COL.suave, { lineSpacing: 4 }); return; }
    const y0 = 188;
    rec.forEach((r, i) => {
      const y = y0 + i * 80, it = ITEMS[r.sale], bloq = lvl < r.lvl;
      const hay = r.entra.every(([m, n]) => countItem(c, m) >= n) && c.oro >= r.oro, ok = hay && !bloq && this.hayEspacio();
      this.filaFondo(44, y, 516, 72, { resalta: ok });
      const zona = this.add(this.scene.add.zone(44, y, 516, 72).setOrigin(0, 0).setDepth(D + 2).setInteractive());
      zona.on('pointerover', () => this.mostrarFicha(this.fichaDeReceta(r))); zona.on('pointerout', () => this.mostrarFicha(null));
      this.icono(it, 72, y + 36, 36);
      this.txt(104, y + 7, r.texto, 16, bloq ? COL.apagado : COL.texto, { fontStyle: 'bold' });
      this.txt(104, y + 29, fichaReceta(r).tier + ' · Normal', 12, COL.suave);
      if (bloq) this.txt(104, y + 49, 'Requiere afinidad ' + r.lvl + '   (tienes ' + lvl + ')', 12, COL.apagado);
      else this.chips(104, y + 49, r.entra, 1, r.oro);
      this.btn(496, y + 22, 100, 28, 'Fabricar', ok, () => this.fabricar(r));
      if (lvl >= FINA_AFIN && !bloq) this.btn(496, y + 54, 100, 22, 'Pieza fina…', true, () => { this.fina = r; return ''; });
      else if (!bloq && !this.hayEspacio()) this.txt(496, y + 50, 'Mochila llena', 11, COL.rojo).setOrigin(0.5, 0);
    });
  }
  fabricar(r, elegida) {
    const c = this.char;
    if (!this.hayEspacio()) return 'Tu mochila está llena.';
    if (!r.entra.every(([m, n]) => countItem(c, m) >= n) || c.oro < r.oro) return 'Te falta algo para fabricarlo.';
    r.entra.forEach(([m, n]) => takeItem(c, m, n)); c.oro -= r.oro;
    const idObj = crearObjeto(c, r.sale, r.fina ? 'raro' : 'normal', r.L, elegida);
    giveItem(c, idObj);
    const o = ITEMS[idObj], pr = (o.props || []).map(textoProp).join(', ');
    return 'Listo: ' + o.nombre + (r.fina ? ' (Raro: ' + pr + ')' : '') + '. Gastaste ' + r.entra.map(([m, n]) => n + ' ' + nom(m)).join(', ') + ' y ' + r.oro + ' oro.';
  }
  // Pieza fina: eliges la propiedad
  vistaFina() {
    const c = this.char, base = this.fina, r = recetaFina(base);
    this.tit(50, 188, 'PIEZA FINA · ' + base.texto.toUpperCase());
    this.txt(50, 210, 'Raro garantizado. Elige la propiedad que quieres (su valor sale al azar dentro del rango de este tier).', 13, COL.suave, { wordWrap: { width: 500 } });
    const hay = r.entra.every(([m, n]) => countItem(c, m) >= n) && c.oro >= r.oro, ok = hay && this.hayEspacio();
    this.chips(50, 246, r.entra, 1, r.oro);
    opcionesFina(r).forEach((o, i) => {
      const y = 276 + i * 40;
      this.filaFondo(44, y, 516, 34, { resalta: ok });
      this.txt(60, y + 8, '+' + o.min + (o.min !== o.max ? ' a ' + o.max : '') + (o.pct ? ' %' : '') + ' ' + o.nombre, 14, COL.texto);
      this.btn(496, y + 17, 100, 26, 'Elegir', ok, () => { const m = this.fabricar(r, o.k); this.fina = null; return m; });
    });
    this.btn(496, 500, 100, 26, 'Volver', true, () => { this.fina = null; return undefined; });
    this.mostrarFicha(this.fichaDeReceta(r));
  }

  // ---- Refinar (Nico) con selector de cantidad ----
  tabRefinar() {
    const c = this.char;
    recetasDe('refinador', c).forEach((r, i) => {
      const y = 188 + i * 80, [[crudo, n]] = r.entra, tiene = countItem(c, crudo);
      const max = Math.min(99, Math.floor(tiene / n), Math.floor(c.oro / r.oro)), key = 'r_' + r.id, q = this.qty(key, max);
      this.filaFondo(44, y, 516, 72, { resalta: max > 0 });
      this.icono(ITEMS[r.sale], 72, y + 36, 36);
      this.txt(104, y + 7, nom(r.sale), 16, COL.texto, { fontStyle: 'bold' });
      this.txt(104, y + 29, n + ' × ' + nom(crudo) + ' + ' + r.oro + ' oro  →  1 × ' + nom(r.sale), 12, COL.suave);
      this.chips(104, y + 49, [[crudo, n]], max > 0 ? q : 1, r.oro);
      this.selector(300, y + 56, key, max, true);
      this.btn(496, y + 22, 100, 28, max > 0 ? 'Refinar ×' + q : 'No alcanza', max > 0, () => {
        const tope = Math.min(99, Math.floor(countItem(c, crudo) / n), Math.floor(c.oro / r.oro)); if (tope < 1) return 'Te falta material u oro.';
        const m = this.qty(key, tope);
        takeItem(c, crudo, n * m); c.oro -= r.oro * m; giveItem(c, r.sale, m); this.cant[key] = 1;
        return 'Refinaste ' + m + ' ' + nom(r.sale) + ' (−' + n * m + ' ' + nom(crudo) + ', −' + r.oro * m + ' oro).';
      });
    });
  }
  // ---- Preparar pociones (Elena) con selector ----
  tabPreparar(lvl) {
    const c = this.char, oro = 8;
    const L = [
      { k: 'vida', mat: 'hueso_antiguo', ico: 'ico_pocion_hp', tit: 'Poción de vida', det: 'Cura ' + curaPocion(c) + ' de vida. Tienes ' + c.pociones + '.', run: n => { c.pociones += n; } },
      { k: 'mana', mat: 'tela_rustica', ico: 'ico_pocion_mp', tit: 'Poción de maná', det: 'Devuelve ' + manaPocion(c) + ' de maná. Tienes ' + c.pocionesMana + '.', run: n => { c.pocionesMana += n; } }
    ];
    L.forEach((p, i) => {
      const y = 188 + i * 80, max = Math.min(99, countItem(c, p.mat), Math.floor(c.oro / oro)), key = 'p_' + p.k, q = this.qty(key, max);
      this.filaFondo(44, y, 516, 72, { resalta: max > 0 });
      this.icono({ icon: { tex: p.ico } }, 72, y + 36, 36);
      this.txt(104, y + 7, p.tit, 16, COL.texto, { fontStyle: 'bold' });
      this.txt(104, y + 29, p.det, 12, COL.suave);
      this.chips(104, y + 49, [[p.mat, 1]], max > 0 ? q : 1, oro);
      this.selector(300, y + 56, key, max, true);
      this.btn(496, y + 22, 100, 28, max > 0 ? 'Preparar ×' + q : 'No alcanza', max > 0, () => {
        const tope = Math.min(99, countItem(c, p.mat), Math.floor(c.oro / oro)); if (tope < 1) return 'Te falta material u oro.';
        const m = this.qty(key, tope); takeItem(c, p.mat, m); c.oro -= oro * m; p.run(m); this.cant[key] = 1;
        return 'Elena preparó ' + m + (p.k === 'vida' ? ' poción de vida' : ' poción de maná') + (m > 1 ? ' (varias)' : '') + '.';
      });
    });
    const mej = [3, 5].map(n => 'afinidad ' + n + (lvl >= n ? ' ✓' : '')).join(' y ');
    this.txt(50, 360, 'Sus pociones curan 15 % más con ' + mej + '. Con afinidad 2 a 5 prepara elixires (pestaña Elixires).', 12, COL.apagado, { wordWrap: { width: 500 } });
  }
  // ---- Elixires (Elena): una estadística mejorada por 10 minutos; solo uno activo a la vez ----
  tabElixires(lvl) {
    const c = this.char, act = elixirDe(c);
    ELIXIRES.forEach((e, i) => {
      const y = 172 + i * 70, lock = lvl < e.afin, falta = e.pide.filter(([it, n]) => countItem(c, it) < n), ok = !lock && !falta.length && c.oro >= e.oro;
      this.filaFondo(44, y, 516, 64, { tenue: lock, resalta: ok });
      this.txt(60, y + 6, e.nombre + '  ·  ' + e.efecto, 14, lock ? COL.apagado : COL.texto, { fontStyle: 'bold' });
      if (lock) this.txt(60, y + 32, 'Afinidad ' + e.afin + ' para prepararlo   (tienes ' + lvl + ')', 12, COL.apagado);
      else this.chips(60, y + 30, e.pide, 1, e.oro);
      this.btn(496, y + 32, 100, 28, 'Preparar', ok, () => {
        e.pide.forEach(([it, n]) => takeItem(c, it, n)); c.oro -= e.oro;
        c.elixir = { id: e.id, hasta: Date.now() + ELIXIR_MS };
        return 'Elena preparó el ' + e.nombre.toLowerCase() + ': ' + e.efecto + ' durante 10 minutos.' + (act && act.id !== e.id ? ' Reemplaza al elixir anterior.' : '');
      });
    });
    const resta = act ? Math.ceil(act.resta / 60000) : 0;
    this.txt(50, 456, act ? 'Elixir activo: ' + nombreElixir(act.id).toLowerCase() + ' (quedan ' + resta + ' min). Solo hay uno a la vez: preparar otro reemplaza al actual.' : 'Ningún elixir activo. Dura 10 minutos y solo hay uno a la vez.', 12, act ? '#d9b96a' : COL.apagado, { wordWrap: { width: 500 } });
  }
  // ---- Reforzar (Lyra) con vista previa: mejora la pieza que llevas puesta ----
  tabEncantar(lvl) {
    const c = this.char;
    SLOTS_TODOS.forEach((sl, i) => {
      const y = 170 + i * 56, id = c.equipo[sl], eq = id && ITEMS[id], n = (eq && eq.ref) || 0;
      if (ACCES.includes(sl) && !c.accesorios) return;
      this.filaFondo(44, y, 516, 50, { tenue: !eq });
      if (!eq) { this.txt(60, y + 16, SLOT_NOMBRE[sl] + ': sin equipo.', 13, COL.apagado); return; }
      const zona = this.add(this.scene.add.zone(44, y, 516, 50).setOrigin(0, 0).setDepth(D + 2).setInteractive());
      this.icono(eq, 70, y + 25, 30);
      const rar = RAREZA_EQ[eq.rareza || 'normal'];
      this.txt(94, y + 5, SLOT_NOMBRE[sl] + ' · ' + eq.nombre, 14, rar.color, { fontStyle: 'bold' });
      if (n >= REF_MAX) { this.txt(94, y + 28, 'Refuerzo al máximo (+' + n + ').', 12, COL.apagado); zona.on('pointerover', () => this.mostrarFicha(null)); return; }
      const cost = refuerzoCosto(n, eq), lock = (n + 1) > lvl + 1;
      const ok = !lock && countItem(c, 'esencia_rift') >= cost.esencia && c.oro >= cost.oro;
      if (lock) this.txt(94, y + 28, 'Afinidad ' + (n + 1) + ' para reforzar a +' + (n + 1) + '   (tienes ' + lvl + ')', 12, COL.apagado);
      else { this.txt(94, y + 28, '◆'.repeat(n) + '◇'.repeat(REF_MAX - n), 12, COL.azul); this.chips(150, y + 26, [['esencia_rift', cost.esencia]], 1, cost.oro); }
      zona.on('pointerover', () => this.mostrarFicha(this.fichaDeRefuerzo(sl, n))); zona.on('pointerout', () => this.mostrarFicha(null));
      this.btn(496, y + 25, 100, 26, 'Reforzar +' + (n + 1) + (cost.prob < 1 ? ' (' + Math.round(cost.prob * 100) + ' %)' : ''), ok, () => {
        c.oro -= cost.oro;
        if (cost.prob < 1 && Math.random() >= cost.prob) {
          takeItem(c, 'esencia_rift', cost.falla);
          return 'El refuerzo falló. Perdiste ' + cost.oro + ' oro y ' + cost.falla + ' esencias; tu ' + SLOT_NOMBRE[sl].toLowerCase() + ' sigue igual.';
        }
        takeItem(c, 'esencia_rift', cost.esencia);
        reforzarItem(c, sl, n + 1);
        return 'Lyra reforzó tu ' + SLOT_NOMBRE[sl].toLowerCase() + ' a +' + (n + 1) + '. Gastaste ' + cost.esencia + ' esencias y ' + cost.oro + ' oro.';
      });
    });
  }
  // ---- Encargos de afinidad ----
  tabEncargos(id) {
    const c = this.char, enc = encargoActual(c, id), lista = encargosDe(c, id), k = (c.encargos && c.encargos[id]) || 0;
    this.tit(50, 188, 'ENCARGO ACTUAL');
    if (!enc) { this.txt(50, 214, 'Por ahora no tiene encargos para ti.', 13, COL.suave); return; }
    const falta = enc.pide.filter(([it, n]) => countItem(c, it) < n), ok = !falta.length, y = 212;
    this.filaFondo(44, y, 516, 128, { resalta: ok });
    this.txt(58, y + 10, enc.texto, 15, COL.texto, { wordWrap: { width: 390 } });
    this.chips(58, y + 62, enc.pide, 1);
    // recompensa con números
    const need = xpToNext(c.nivel), pctXp = Math.round(1000 * enc.xp / need) / 10;
    const a = afinidad(c, id), nuevo = nivelAfin({ afinidad: { [id]: a + 1 } }, id);
    this.txt(58, y + 86, 'Recompensa: ' + enc.oro + ' oro · ' + enc.xp + ' XP (' + pctXp + ' % de tu nivel) · +1 afinidad', 12, '#d9b96a');
    this.btn(496, y + 40, 100, 30, 'Entregar', ok, () => {
      enc.pide.forEach(([it, n]) => takeItem(c, it, n));
      c.oro += enc.oro; addXp(c, enc.xp); sumaAfin(c, id, 1);
      c.encargos = Object.assign({}, c.encargos); c.encargos[id] = (c.encargos[id] || 0) + 1;
      return 'Encargo entregado: +' + enc.oro + ' oro, +' + enc.xp + ' XP, +1 afinidad.';
    });
    if (nuevo > nivelAfin(c, id)) {   // este encargo sube de nivel: se dice qué abre
      const ab = abreAfin(c, id, nuevo);
      this.txt(58, y + 106, 'Con este encargo llegas a afinidad ' + nuevo + (ab.length ? ': ' + ab.join('; ') + '.' : '.'), 13, COL.azul, { wordWrap: { width: 500 } });
    }
    this.tit(50, 356, 'PRÓXIMOS ENCARGOS');
    for (let i = 1; i <= 3; i++) {
      const e = lista[(k + i) % lista.length]; if (!e) break;
      const y2 = 380 + (i - 1) * 40; this.filaFondo(44, y2, 516, 34, { tenue: true });
      this.txt(58, y2 + 9, e.texto.split('. ')[0].slice(0, 70), 13, COL.suave);
    }
  }

  // ================= Mercader: Comprar / Vender / Encargos =================
  renderMercader() {
    const c = this.char, s = this.scene, id = 'mercader';
    this.frame('Tobías, mercader');
    const lvl = nivelAfin(c, id), a = afinidad(c, id), next = AFINIDAD_NIVELES[lvl];
    this.put(rombos(s, 50, 78, lvl, 5, D + 3));
    this.txt(50 + 5 * 14 + 10, 70, 'Afinidad con Tobías: ' + lvl + (next != null ? '  ·  ' + a + ' / ' + next : '  ·  máxima'), 12, COL.azul);
    this.txt(330, 62, 'La afinidad sube al entregarle encargos.\n' + TEXTO_AFIN_MERCADER, 10, COL.apagado);
    this.pestanas([['comprar', 'Comprar'], ['vender', 'Vender'], ['mejoras', 'Mejoras'], ['encargos', 'Encargos']], 98, 50);
    this.put(filete(s, 44, 756, 128, D + 2));
    if (this.tab === 'comprar') this.mercaderComprar(c, lvl);
    else if (this.tab === 'vender') this.mercaderVender(c);
    else if (this.tab === 'mejoras') this.mercaderMejoras(c, lvl);
    else this.mercaderEncargos(c);
    if (this.msg) this.txt(50, 546, this.msg, 13, COL.verde, { wordWrap: { width: 560 } });
  }
  fila(y, h) { this.filaFondo(44, y, 712, h); }
  // ---- Selector de cantidad:  [−] [ n ] [+] [Máx] ----
  // Clic en − / + cambia de a 1 (mantener apretado repite); clic en el número abre un campo para tipearlo.
  qty(key, max) { return Math.max(1, Math.min(this.cant[key] || 1, Math.max(1, max))); }
  selector(x, y, key, max, conMax) {
    const s = this.scene, n = this.qty(key, max), on = max > 0;
    const poner = v => {
      const tope = Math.max(1, max);
      if (v > tope && on) this.msg = key.startsWith('c_') ? 'Te alcanza para ' + max + '.' : 'Tienes ' + max + '.';
      this.cant[key] = Math.max(1, Math.min(v, tope)); this.render();
    };
    const cuadro = (bx, w, activo) => {
      const g = this.add(s.add.graphics().setDepth(D + 2));
      g.fillStyle(activo ? 0x2a2419 : 0x181a1f, 1).fillRect(bx - w / 2, y - 14, w, 28);
      g.lineStyle(1, activo ? COL.oro : 0x3a3d46, 1).strokeRect(bx - w / 2 + 0.5, y - 13.5, w - 1, 27);
    };
    const boton = (bx, w, label, paso, activo) => {
      cuadro(bx, w, activo);
      this.txt(bx, y, label, label.length > 1 ? 11 : 16, activo ? '#f1e3bf' : COL.apagado).setOrigin(0.5);
      if (!activo) return;
      const z = this.add(s.add.zone(bx, y, w, 28).setDepth(D + 4).setInteractive({ useHandCursor: true }));
      z.on('pointerdown', () => {
        cerrarNumero(true);
        if (paso === 'max') return poner(max);
        poner(this.qty(key, max) + paso);
        this.pararRepetir();   // mantener apretado: después de un momento sigue sumando solo
        this.rep = s.time.delayedCall(420, () => {
          this.rep = s.time.addEvent({ delay: 70, loop: true, callback: () => {
            const v = this.qty(key, max) + paso;
            if (v < 1 || v > Math.max(1, max)) return this.pararRepetir();
            this.cant[key] = v; this.render();
          } });
        });
      });
    };
    boton(x, 28, '−', -1, on && n > 1);
    cuadro(x + 42, 50, on);
    this.txt(x + 42, y, String(on ? n : 0), 14, on ? '#ffffff' : COL.apagado).setOrigin(0.5);
    if (on) {
      const z = this.add(s.add.zone(x + 42, y, 50, 28).setDepth(D + 4).setInteractive({ useHandCursor: true }));
      z.on('pointerdown', () => {
        this.pararRepetir();
        editarNumero(s.game, x + 17, y - 14, 50, 28, n,
          v => { if (!this.open) return; if (v != null) poner(v); else { this.cant[key] = n; this.render(); } },   // Esc: vuelve al número que había
          v => { if (this.open) poner(v); });   // en vivo: cada tecla actualiza cantidad y precio
      });
    }
    boton(x + 84, 28, '+', 1, on && n < max);
    if (conMax) boton(x + 126, 40, 'Máx', 'max', on && n < max);
    return on ? n : 0;
  }
  pararRepetir() { if (this.rep) { this.rep.remove(false); this.rep = null; } }

  mercaderComprar(c, lvl) {
    // Las pociones no ocupan la mochila (van a su propio contador), así que el tope lo pone el oro (y 99 por compra).
    const items = [{ k: 'vida', ico: 'ico_pocion_hp', nom: 'Poción de vida', desc: 'Cura ' + curaPocion(c) + ' de vida. Tienes ' + c.pociones + '.', precio: precioPocion(c, 'vida'), run: n => { c.pociones += n; return n === 1 ? 'Compraste una poción de vida.' : 'Compraste ' + n + ' pociones de vida.'; } }];
    if (c.clase !== 'guerrero') items.push({ k: 'mana', ico: 'ico_pocion_mp', nom: 'Poción de maná', desc: 'Devuelve ' + manaPocion(c) + ' de maná. Tienes ' + c.pocionesMana + '.', precio: precioPocion(c, 'mana'), run: n => { c.pocionesMana += n; return n === 1 ? 'Compraste una poción de maná.' : 'Compraste ' + n + ' pociones de maná.'; } });
    ventasMercader(c).forEach(v => items.push({ k: v.id, ico: ITEMS[v.id].icon.tex, nom: ITEMS[v.id].nombre, desc: 'Tienes ' + countItem(c, v.id) + '. Sin descuentos: Tobías cobra caro lo que ya viene listo.', precio: v.precio,
      run: n => giveItem(c, v.id, n) ? 'Compraste ' + n + ' × ' + ITEMS[v.id].nombre + '.' : (c.oro += n * v.precio, 'Tu mochila está llena.') }));
    items.forEach((it, i) => {
      const y = 148 + i * 64; this.fila(y, 56);
      this.icono({ icon: { tex: it.ico } }, 72, y + 28, 36);
      this.txt(104, y + 8, it.nom, 15, '#ffffff');
      this.txt(250, y + 10, it.precio + ' oro c/u', 12, '#ffd23a');
      this.txt(104, y + 30, it.desc, 12, '#a8a8c0', { wordWrap: { width: 290 } });
      const max = Math.min(99, Math.floor(c.oro / it.precio));
      const n = this.selector(430, y + 28, 'c_' + it.k, max, true);
      const total = Math.max(1, n) * it.precio;
      this.btn(678, y + 28, 136, 32, max > 0 ? 'Comprar  ·  ' + total + ' oro' : 'No te alcanza', max > 0, () => {
        const tope = Math.min(99, Math.floor(c.oro / it.precio)); if (tope < 1) return 'No te alcanza el oro.';
        const m = this.qty('c_' + it.k, tope);   // siempre la cantidad actual, no la del último dibujo
        c.oro -= m * it.precio; this.cant['c_' + it.k] = 1; return it.run(m);
      });
    });
    this.txt(50, 148 + items.length * 64 + 6, 'Usa − y + (o toca el número para escribirlo) para elegir cuántas comprar.\nEl mercader no vende equipo: eso lo fabrican los artesanos' + ((c.rescatados || {}).ayudante ? ' del pueblo.' : ', y los del pueblo están atrapados en la cripta.'), 12, '#666677', { lineSpacing: 4 });
  }
  // ---- Mejoras de Tobías: ampliar mochila y bodega, y el elixir de reserva (afinidad 5) ----
  mercaderMejoras(c, lvl) {
    if (!c.mejoras) c.mejoras = {};
    const filas = MEJORAS_TOBIAS.map(m => ({ t: m.nombre, d: m.det, afin: m.afin, precio: m.precio, hecho: !!c.mejoras[m.id], run: () => { c.mejoras[m.id] = true; return 'Tobías amplió tu ' + m.id + '. ' + m.det; } }))
      .concat(ELIXIRES_TOBIAS.map(e => ({ t: e.nombre, d: e.efecto + '. Solo hay un elixir activo; reemplaza al actual.', afin: e.afin, precio: e.precio, run: () => { c.elixir = { id: e.id, hasta: Date.now() + ELIXIR_MS }; return 'Bebes el ' + e.nombre.toLowerCase() + ': ' + e.efecto + '.'; } })));
    filas.forEach((f, i) => {
      const y = 148 + i * 64, lock = lvl < f.afin, ok = !lock && !f.hecho && c.oro >= f.precio;
      this.fila(y, 56);
      this.txt(60, y + 8, f.t, 15, lock ? COL.apagado : '#ffffff');
      this.txt(60, y + 30, lock ? 'Afinidad ' + f.afin + ' para desbloquear   (tienes ' + lvl + ')' : f.d, 12, '#a8a8c0', { wordWrap: { width: 480 } });
      if (!lock) this.txt(560, y + 10, f.precio + ' oro', 12, '#ffd23a');
      this.btn(678, y + 28, 136, 32, f.hecho ? 'Ya la tienes' : 'Comprar', ok, () => { c.oro -= f.precio; return f.run(); });
    });
  }
  mercaderVender(c) {
    const vend = c.inventario.filter(e => ITEMS[e.id].precio);
    const val = e => precioVenta(c, e.id) * e.n;
    const basura = vend.filter(e => ITEMS[e.id].basura), mats = vend.filter(e => !ITEMS[e.id].basura);
    const tB = basura.reduce((n, e) => n + val(e), 0), tM = mats.reduce((n, e) => n + val(e), 0);
    const vender = lista => () => { let t = 0; lista.slice().forEach(e => { t += val(e); takeItem(c, e.id, e.n); }); c.oro += t; return 'Vendiste por ' + t + ' oro.'; };
    this.btn(220, 152, 320, 30, 'Vender toda la basura  (+' + tB + ' oro)', tB > 0, vender(basura));
    this.btn(560, 152, 320, 30, 'Vender todos los materiales  (+' + tM + ' oro)', tM > 0, vender(mats));
    if (!vend.length) { this.txt(50, 210, 'No tienes nada que el mercader compre.\nÉl paga por restos de criaturas y por materiales.', 13, '#777788'); return; }
    const PER = 6, pages = Math.ceil(vend.length / PER), pg = Math.min(this.page, pages - 1);
    vend.slice(pg * PER, pg * PER + PER).forEach((e, i) => {
      const it = ITEMS[e.id], y = 178 + i * 52; this.fila(y, 46);
      this.icono(it, 72, y + 23, 30);
      this.txt(100, y + 6, it.nom || it.nombre, 14, '#ffffff');
      this.txt(100, y + 26, (it.basura ? 'Resto' : 'Material') + '  ·  ' + precioVenta(c, e.id) + ' oro c/u', 12, '#a8a8c0');
      this.txt(330, y + 13, '×' + e.n, 15, '#e8e8f0');
      const key = 'v_' + e.id, n = this.selector(396, y + 23, key, e.n, false), pu = precioVenta(c, e.id);
      this.btn(580, y + 23, 112, 30, 'Vender ' + n + '  (+' + n * pu + ')', true, () => {
        const tiene = countItem(c, e.id); if (tiene < 1) return ''; const m = this.qty(key, tiene); c.oro += m * pu; takeItem(c, e.id, m); delete this.cant[key];
        return 'Vendiste ' + m + ' ' + nom(e.id) + ' por ' + m * pu + ' oro.';
      });
      this.btn(702, y + 23, 108, 30, 'Todo (+' + val(e) + ')', true, () => { const t = val(e); c.oro += t; takeItem(c, e.id, e.n); delete this.cant[key]; return 'Vendiste ' + nom(e.id) + ' por ' + t + ' oro.'; });
    });
    if (pages > 1) {
      this.btn(600, 506, 36, 24, '<', pg > 0, () => { this.page = pg - 1; return undefined; });
      this.txt(660, 506, (pg + 1) + ' / ' + pages, 12, '#c8c8d8').setOrigin(0.5);
      this.btn(720, 506, 36, 24, '>', pg < pages - 1, () => { this.page = pg + 1; return undefined; });
    }
  }
  mercaderEncargos(c) {
    const id = 'mercader', enc = encargoActual(c, id), lista = encargosDe(c, id), k = (c.encargos && c.encargos[id]) || 0;
    this.tit(50, 142, 'ENCARGO ACTUAL');
    if (enc) {
      const falta = enc.pide.filter(([it, n]) => countItem(c, it) < n), y = 168;
      this.filaFondo(44, y, 712, 100, { resalta: !falta.length });
      this.txt(58, y + 8, enc.texto, 14, '#ffffff', { wordWrap: { width: 500 } });
      this.chips(58, y + 52, enc.pide, 1);
      this.txt(58, y + 86, 'Recompensa: ' + enc.oro + ' oro, ' + enc.xp + ' XP y +1 afinidad', 12, '#ffd23a');
      this.btn(680, y + 50, 100, 36, 'Entregar', !falta.length, () => {
        enc.pide.forEach(([it, n]) => takeItem(c, it, n));
        c.oro += enc.oro; addXp(c, enc.xp); sumaAfin(c, id, 1);
        c.encargos = Object.assign({}, c.encargos); c.encargos[id] = (c.encargos[id] || 0) + 1;
        return 'Encargo entregado: +' + enc.oro + ' oro, +' + enc.xp + ' XP, +1 afinidad.';
      });
    }
    this.tit(50, 284, 'PRÓXIMOS ENCARGOS');
    for (let i = 1; i <= 4; i++) {
      const e = lista[(k + i) % lista.length], y = 308 + (i - 1) * 46;
      this.fila(y, 40);
      this.txt(62, y + 5, e.texto.split('. ')[0].slice(0, 90), 12, '#a8a8c0', { wordWrap: { width: 520 } });
      this.txt(62, y + 22, e.pide.map(([it, n]) => n + '× ' + nom(it)).join(', '), 11, '#777788');
      this.txt(746, y + 12, e.oro + ' oro', 13, '#ffd23a').setOrigin(1, 0);
    }
  }

  // ================= Bodega =================
  renderBodega() {
    const s = this.scene, c = this.char;
    this.frame('Bodega del pueblo');
    this.txt(50, 70, 'Clic en un objeto para pasarlo. MOCHILA (' + c.inventario.length + '/' + invSize(c) + ')', 13, '#c8b070');
    const grid = (arr, cols, x0, y0, step, size, max, dest) => {
      for (let i = 0; i < max; i++) {
        const x = x0 + (i % cols) * step, y = y0 + Math.floor(i / cols) * step, e = arr[i], it = e && ITEMS[e.id];
        const g = this.add(s.add.graphics().setDepth(D + 2));
        g.fillStyle(COL.fondo2, 1).fillRect(x - size / 2, y - size / 2, size, size);
        g.lineStyle(1, it ? COL.oroOsc : 0x34312a, 1).strokeRect(x - size / 2 + 0.5, y - size / 2 + 0.5, size - 1, size - 1);
        if (!it) continue;
        const img = it.icon.dng ? s.add.image(x, y, 'dng', it.icon.dng) : s.add.image(x, y, it.icon.tex);
        if (it.icon.tint) img.setTint(it.icon.tint);
        this.add(img).setDepth(D + 3).setScale(Math.min((size - 8) / img.width, (size - 8) / img.height));
        if (e.n > 1) this.txt(x + size / 2 - 3, y + size / 2 - 14, String(e.n), 11, '#fff', { stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0);
        const z = this.add(s.add.zone(x, y, size, size).setDepth(D + 4).setInteractive({ useHandCursor: true }));
        z.on('pointerover', () => this.info(it.nombre + ' — ' + it.desc));
        z.on('pointerdown', () => this.mover(i, dest));
      }
    };
    grid(c.inventario, 5, 80, 148, 46, 42, invSize(c), 'bodega');
    this.txt(340, 96, 'BODEGA (' + c.bodega.length + '/' + bodegaSize(c) + ')', 13, '#c8b070');
    grid(c.bodega, 8, 372, 148, 46, 42, bodegaSize(c), 'mochila');
    this.infoT = this.txt(50, 505, this.msg || 'Pasa el ratón sobre un objeto.', 13, '#a8c8e8', { wordWrap: { width: 600 } });
  }
  info(t) { if (this.infoT) this.infoT.setText(t); }
  mover(i, dest) {
    const c = this.char, from = dest === 'bodega' ? c.inventario : c.bodega, to = dest === 'bodega' ? c.bodega : c.inventario, max = dest === 'bodega' ? bodegaSize(c) : invSize(c);
    const e = from[i]; if (!e) return;
    const it = ITEMS[e.id], ya = !it.slot && to.find(x => x.id === e.id);
    if (ya) ya.n += e.n;
    else if (to.length >= max) return this.changed('No hay espacio.');
    else to.push({ id: e.id, n: e.n });
    from.splice(i, 1);
    this.changed('');
  }
}
