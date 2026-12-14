// ===== Panel de servicios del pueblo: mercader, artesanos y bodega =====
import { CLASSES, addXp } from '../config.js';
import { ITEMS, INV_SIZE, BODEGA_SIZE, SLOTS, SLOT_NOMBRE } from '../data/items.js';
import { giveItem, takeItem, countItem } from '../inventory.js';
import { persist } from '../save.js';
import { editarNumero, cerrarNumero } from './Numero.js';
import {
  ARTESANOS, AFINIDAD_NIVELES, afinidad, nivelAfin, sumaAfin, recetasDe, encargoActual, encargosDe, ENCARGOS,
  precioPocion, precioVenta, curaPocion, manaPocion, RUNA_MAX, runaCosto
} from '../data/oficios.js';

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', D = 60;
const nom = id => ITEMS[id] ? ITEMS[id].nombre : id;

export default class ServicePanel {
  constructor(scene, char, onChange) {
    this.scene = scene; this.char = char; this.onChange = onChange || (() => {});
    this.open = false; this.items = []; this.npc = null; this.msg = ''; this.cant = {};
    scene.input.on('pointerup', () => this.pararRepetir());
    scene.input.keyboard.on('keydown-ESC', () => { if (this.open) { this.close(); scene.escGate = scene.time.now + 250; } });
  }
  close() { cerrarNumero(false); this.pararRepetir(); this.open = false; this.clear(); this.onChange(); }
  clear() { this.items.forEach(o => o.destroy()); this.items = []; }
  add(o) { o.setScrollFactor(0); this.items.push(o); return o; }
  txt(x, y, s, size, color, extra) { return this.add(this.scene.add.text(x, y, s, Object.assign({ fontFamily: FONT, fontSize: size + 'px', color }, extra)).setDepth(D + 2)); }

  show(npcId) { this.open = true; this.npc = npcId; this.msg = ''; this.tab = 'comprar'; this.page = 0; this.cant = {}; this.render(); }
  changed(msg) { if (msg !== undefined) this.msg = msg; persist(); this.onChange(); this.render(); }

  frame(titulo) {
    const s = this.scene;
    this.add(s.add.rectangle(400, 300, 800, 600, 0x000000, 0.65).setDepth(D).setInteractive());
    this.add(s.add.rectangle(400, 300, 740, 548, 0x14141c, 0.97).setStrokeStyle(2, 0x77779a).setDepth(D + 1));
    this.txt(50, 40, titulo, 18, '#ffd23a');
    this.txt(706, 44, '[Esc] cerrar', 11, '#888899').setOrigin(1, 0);
    const xb = this.add(s.add.rectangle(740, 52, 28, 24, 0x3a2a2a).setStrokeStyle(2, 0xaa6666).setDepth(D + 3).setInteractive({ useHandCursor: true }));
    this.txt(740, 52, 'X', 14, '#ffbbbb').setOrigin(0.5).setDepth(D + 4);
    xb.on('pointerdown', () => this.close());
    this.add(s.add.image(690, 555, 'dng', 'coin_anim_f0').setScale(2).setDepth(D + 3));
    this.txt(712, 546, String(this.char.oro), 15, '#ffd23a');
  }

  render() {
    this.clear();
    if (this.npc === 'bodega') return this.renderBodega();
    if (this.npc === 'mercader') return this.renderMercader();
    const c = this.char, id = this.npc;
    const nombre = id === 'mercader' ? 'Tobías, mercader' : ARTESANOS[id].nombre;
    this.frame(nombre);
    const lvl = nivelAfin(c, id), a = afinidad(c, id), next = AFINIDAD_NIVELES[lvl];
    this.txt(50, 70, 'Afinidad: nivel ' + lvl + (next != null ? '  (' + a + ' / ' + next + ')' : '  (máximo)'), 12, '#88c8ff');
    const barW = 200;
    this.add(this.scene.add.rectangle(50, 94, barW, 6, 0x222233).setOrigin(0, 0.5).setStrokeStyle(1, 0x555566).setDepth(D + 2));
    const prev = AFINIDAD_NIVELES[lvl - 1], frac = next != null ? (a - prev) / (next - prev) : 1;
    this.add(this.scene.add.rectangle(50, 94, Math.max(1, barW * frac), 6, 0x5a8fd0).setOrigin(0, 0.5).setDepth(D + 3));
    this.txt(50, 106, 'La afinidad sube al entregarle encargos. Con más afinidad: acceso a mejores recetas, pociones y servicios.', 10, '#666677');
    const dicho = this.dicho(c, id);
    if (dicho) this.txt(50, 119, dicho, 11, '#c8b070', { wordWrap: { width: 700 } });

    const rows = [];
    // Encargo de afinidad
    const enc = encargoActual(c, id);
    if (enc) {
      const falta = enc.pide.filter(([it, n]) => countItem(c, it) < n);
      rows.push({
        tit: 'ENCARGO: ' + enc.texto, det: 'Recompensa: ' + enc.oro + ' oro, ' + enc.xp + ' XP, +1 afinidad  ·  ' + enc.pide.map(([it, n]) => Math.min(countItem(c, it), n) + '/' + n + ' ' + nom(it)).join(', '),
        ok: !falta.length, enc: true,
        run: () => {
          enc.pide.forEach(([it, n]) => takeItem(c, it, n));
          c.oro += enc.oro; addXp(c, enc.xp); sumaAfin(c, id, 1);
          c.encargos = Object.assign({}, c.encargos); c.encargos[id] = (c.encargos[id] || 0) + 1;
          return 'Encargo entregado: +' + enc.oro + ' oro, +' + enc.xp + ' XP, +1 afinidad.';
        }
      });
    }
    rows.push(...this.ofertas(c, id, lvl));

    rows.forEach((r, i) => {
      const y = 140 + i * 52 + (r.enc ? 0 : 6), bloq = r.bloq;
      const col = bloq ? 0x2a2a34 : r.ok ? (r.enc ? 0x2a4a3a : 0x2a3a55) : 0x24242c;
      const box = this.add(this.scene.add.rectangle(400, y + 18, 700, 46, col).setStrokeStyle(2, r.ok ? 0x88aacc : 0x44445a).setDepth(D + 2));
      this.txt(60, y, r.tit, 13, bloq ? '#666677' : r.ok ? '#ffffff' : '#9a9ab0', { wordWrap: { width: 680 } });
      this.txt(60, y + 22, r.det || '', 11, bloq ? '#555566' : '#a8a8c0', { wordWrap: { width: 680 } });
      if (r.ok && !bloq) {
        box.setInteractive({ useHandCursor: true });
        box.on('pointerdown', () => { const m = r.run(); this.changed(m); });
      }
    });
    if (this.msg) this.txt(50, 540, this.msg, 13, '#a8e8a8', { wordWrap: { width: 600 } });
  }

  // Comentario corto del artesano (solo texto): Bruno cambia lo que dice según quién más llegó al pueblo
  dicho(c, id) {
    const r = c.rescatados || {};
    if (id !== 'ayudante') return '';
    if (r.herrero) return '«El maestro Gorm se encarga de las armaduras ahora; yo tengo otra idea.»';
    return r.refinador ? '«Trabajo con material refinado: llévale lo crudo a Nico, el refinador, y tráeme lo que te entregue.»'
      : '«Trabajo con material refinado, y Nico, el refinador, sigue atrapado en el piso 10. Sin él no hay lingotes.»';
  }
  // Ofertas según el NPC. Cada una: { tit, det, ok, bloq, run → mensaje }
  ofertas(c, id, lvl) {
    const out = [];
    const cuesta = (n, o) => c.oro >= o && n;
    if (id === 'alquimista') {
      const oro = 8;   // una poción por vez; la afinidad la hace más potente, no más barata
      out.push({ tit: 'Preparar 1 poción de vida', det: '1 × Hueso antiguo + ' + oro + ' oro  ·  cura ' + curaPocion(c), ok: countItem(c, 'hueso_antiguo') >= 1 && c.oro >= oro, run: () => { takeItem(c, 'hueso_antiguo', 1); c.oro -= oro; c.pociones += 1; return 'Elena te preparó una poción de vida.'; } });
      out.push({ tit: 'Preparar 1 poción de maná', det: '1 × Tela rústica + ' + oro + ' oro  ·  devuelve ' + manaPocion(c), ok: countItem(c, 'tela_rustica') >= 1 && c.oro >= oro, run: () => { takeItem(c, 'tela_rustica', 1); c.oro -= oro; c.pocionesMana += 1; return 'Elena te preparó una poción de maná.'; } });
      out.push({ tit: 'Tus pociones se vuelven más potentes con la afinidad', det: 'Nivel ' + lvl + ': vida +' + (curaPocion(c)) + ', maná +' + manaPocion(c) + '. Cada nivel de afinidad suma +12.', ok: false });
      return out;
    }
    if (id === 'encantador') {
      SLOTS.forEach(sl => {
        const eq = c.equipo[sl], n = (c.runas && c.runas[sl]) || 0;
        if (!eq) { out.push({ tit: SLOT_NOMBRE[sl] + ': sin equipo', det: 'Equípate algo para poder encantarlo.', ok: false, bloq: true }); return; }
        if (n >= RUNA_MAX) { out.push({ tit: SLOT_NOMBRE[sl] + ' (' + nom(eq) + '): runa al máximo (+' + n + ')', det: '', ok: false }); return; }
        const cost = runaCosto(n);
        const lock = (n + 1) > lvl + 1;
        out.push({
          tit: SLOT_NOMBRE[sl] + ' (' + nom(eq) + '): grabar runa +' + (n + 1), det: cost.esencia + ' × Esencia del Rift + ' + cost.oro + ' oro' + (lock ? '  ·  requiere afinidad nivel ' + (n) : '') + '   (la runa queda en la ranura)',
          ok: !lock && countItem(c, 'esencia_rift') >= cost.esencia && c.oro >= cost.oro, bloq: lock,
          run: () => { takeItem(c, 'esencia_rift', cost.esencia); c.oro -= cost.oro; c.runas = Object.assign({}, c.runas); c.runas[sl] = n + 1; return 'Lyra grabó una runa +' + (n + 1) + ' en tu ' + SLOT_NOMBRE[sl].toLowerCase() + '.'; }
        });
      });
      return out;
    }
    // Recetas (refinador, ayudante, herrero, armera)
    recetasDe(id, c).forEach(r => {
      const it = ITEMS[r.sale], bloq = lvl < r.lvl;
      const has = r.entra.every(([i, n]) => countItem(c, i) >= n) && c.oro >= r.oro;
      const b = it.bonus || {}, ps = [];
      if (b.atk) ps.push('+' + b.atk + ' ataque'); if (b.int) ps.push('+' + b.int + ' int.'); if (b.def) ps.push('+' + b.def + ' defensa'); if (b.hp) ps.push('+' + b.hp + ' vida'); if (b.mana) ps.push('+' + b.mana + ' maná');
      out.push({
        tit: r.texto.startsWith('Refinar') ? r.texto : 'Fabricar: ' + r.texto,
        det: r.entra.map(([i, n]) => n + '× ' + nom(i)).join(' + ') + ' + ' + r.oro + ' oro' + (r.sale && !r.texto.startsWith('Refinar') ? '   →   ' + ps.join(', ') : '') + (bloq ? '   · requiere afinidad nivel ' + r.lvl : ''),
        ok: has && !bloq, bloq,
        run: () => {
          r.entra.forEach(([i, n]) => takeItem(c, i, n)); c.oro -= r.oro;
          if (!giveItem(c, r.sale)) { c.oro += r.oro; r.entra.forEach(([i, n]) => giveItem(c, i, n)); return 'Tu mochila está llena.'; }
          return 'Listo: ' + nom(r.sale) + '.';
        }
      });
    });
    return out;
  }

  // ================= Mercader: Comprar / Vender / Encargos =================
  btn(x, y, w, h, label, on, fn, color) {
    const box = this.add(this.scene.add.rectangle(x, y, w, h, on ? (color || 0x2a3a55) : 0x22222a).setStrokeStyle(2, on ? 0x88aacc : 0x3a3a4a).setDepth(D + 2));
    const t = this.txt(x, y, label, 12, on ? '#ffffff' : '#666677').setOrigin(0.5);
    // cerrarNumero(true): si había un número a medio tipear, se aplica ANTES de la compra/venta (así nunca queda la cantidad anterior)
    if (on) { box.setInteractive({ useHandCursor: true }); box.on('pointerdown', () => { cerrarNumero(true); const m = fn(); this.changed(m); }); }
    return t;
  }
  icono(it, x, y, size) {
    const s = this.scene;
    const img = it.icon.dng ? s.add.image(x, y, 'dng', it.icon.dng) : s.add.image(x, y, it.icon.tex);
    if (it.icon.tint) img.setTint(it.icon.tint);
    this.add(img).setDepth(D + 3).setScale(Math.min(size / img.width, size / img.height));
  }
  renderMercader() {
    const c = this.char, s = this.scene, id = 'mercader';
    this.frame('Tobías, mercader');
    const lvl = nivelAfin(c, id), a = afinidad(c, id), next = AFINIDAD_NIVELES[lvl];
    this.txt(50, 68, 'Afinidad con Tobías: nivel ' + lvl + (next != null ? '  (' + a + ' / ' + next + ')' : '  (máximo)'), 12, '#88c8ff');
    const prev = AFINIDAD_NIVELES[lvl - 1], frac = next != null ? (a - prev) / (next - prev) : 1;
    this.add(s.add.rectangle(50, 92, 220, 6, 0x222233).setOrigin(0, 0.5).setStrokeStyle(1, 0x555566).setDepth(D + 2));
    this.add(s.add.rectangle(50, 92, Math.max(1, 220 * frac), 6, 0x5a8fd0).setOrigin(0, 0.5).setDepth(D + 3));
    this.txt(290, 86, 'Con más afinidad te ofrece más cosas.', 11, '#777788');
    // pestañas
    [['comprar', 'COMPRAR'], ['vender', 'VENDER'], ['encargos', 'ENCARGOS']].forEach(([k, nombre], i) => {
      const x = 120 + i * 136, on = this.tab === k;
      const box = this.add(s.add.rectangle(x, 126, 128, 28, on ? 0x3a4a6a : 0x20202c).setStrokeStyle(2, on ? 0xb0c8e8 : 0x44445a).setDepth(D + 2));
      this.txt(x, 126, nombre, 13, on ? '#ffffff' : '#9a9ab0').setOrigin(0.5);
      box.setInteractive({ useHandCursor: true }); box.on('pointerdown', () => { cerrarNumero(false); this.tab = k; this.page = 0; this.msg = ''; this.cant = {}; this.render(); });
    });
    this.add(s.add.rectangle(400, 146, 700, 2, 0x44445a).setDepth(D + 2));
    if (this.tab === 'comprar') this.mercaderComprar(c, lvl);
    else if (this.tab === 'vender') this.mercaderVender(c);
    else this.mercaderEncargos(c);
    if (this.msg) this.txt(50, 548, this.msg, 12, '#a8e8a8', { wordWrap: { width: 560 } });
  }
  fila(y, h) { this.add(this.scene.add.rectangle(400, y + h / 2, 700, h, 0x1e1e2a).setStrokeStyle(1, 0x3a3a4e).setDepth(D + 2)); }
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
    const boton = (bx, w, label, paso, activo) => {
      const b = this.add(s.add.rectangle(bx, y, w, 28, activo ? 0x2a3a55 : 0x22222a).setStrokeStyle(2, activo ? 0x88aacc : 0x3a3a4a).setDepth(D + 2));
      this.txt(bx, y, label, label.length > 1 ? 11 : 16, activo ? '#ffffff' : '#666677').setOrigin(0.5);
      if (!activo) return;
      b.setInteractive({ useHandCursor: true });
      b.on('pointerdown', () => {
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
    const caja = this.add(s.add.rectangle(x + 42, y, 50, 28, 0x0d0d13).setStrokeStyle(2, on ? 0x6a7a9a : 0x3a3a4a).setDepth(D + 2));
    this.txt(x + 42, y, String(on ? n : 0), 14, on ? '#ffffff' : '#666677').setOrigin(0.5);
    if (on) {
      caja.setInteractive({ useHandCursor: true });
      caja.on('pointerdown', () => {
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
    items.forEach((it, i) => {
      const y = 160 + i * 64; this.fila(y, 56);
      this.icono({ icon: { tex: it.ico } }, 80, y + 28, 36);
      this.txt(112, y + 8, it.nom, 14, '#ffffff');
      this.txt(250, y + 10, it.precio + ' oro c/u', 12, '#ffd23a');
      this.txt(112, y + 30, it.desc, 11, '#a8a8c0', { wordWrap: { width: 290 } });
      const max = Math.min(99, Math.floor(c.oro / it.precio));
      const n = this.selector(420, y + 28, 'c_' + it.k, max, true);
      const total = Math.max(1, n) * it.precio;
      this.btn(668, y + 28, 136, 32, max > 0 ? 'Comprar  ·  ' + total + ' oro' : 'No te alcanza', max > 0, () => {
        const tope = Math.min(99, Math.floor(c.oro / it.precio)); if (tope < 1) return 'No te alcanza el oro.';
        const m = this.qty('c_' + it.k, tope);   // siempre la cantidad actual, no la del último dibujo
        c.oro -= m * it.precio; this.cant['c_' + it.k] = 1; return it.run(m);
      });
    });
    this.txt(50, 300, 'Usa − y + (o toca el número para escribirlo) para elegir cuántas comprar.\nEl mercader no vende equipo: eso lo fabrican los artesanos' + ((c.rescatados || {}).ayudante ? ' del pueblo.' : ', y los del pueblo están atrapados en la cripta.'), 11, '#666677', { lineSpacing: 4 });
  }
  mercaderVender(c) {
    const vend = c.inventario.filter(e => ITEMS[e.id].precio);
    const val = e => precioVenta(c, e.id) * e.n;
    const basura = vend.filter(e => ITEMS[e.id].basura), mats = vend.filter(e => !ITEMS[e.id].basura);
    const tB = basura.reduce((n, e) => n + val(e), 0), tM = mats.reduce((n, e) => n + val(e), 0);
    const vender = lista => () => { let t = 0; lista.slice().forEach(e => { t += val(e); takeItem(c, e.id, e.n); }); c.oro += t; return 'Vendiste por ' + t + ' oro.'; };
    this.btn(215, 172, 320, 30, 'Vender toda la basura  (+' + tB + ' oro)', tB > 0, vender(basura), 0x3a4a3a);
    this.btn(555, 172, 320, 30, 'Vender todos los materiales  (+' + tM + ' oro)', tM > 0, vender(mats), 0x4a3a3a);
    if (!vend.length) { this.txt(50, 220, 'No tienes nada que el mercader compre.\nÉl paga por restos de criaturas y por materiales.', 12, '#777788'); return; }
    const PER = 6, pages = Math.ceil(vend.length / PER), pg = Math.min(this.page, pages - 1);
    vend.slice(pg * PER, pg * PER + PER).forEach((e, i) => {
      const it = ITEMS[e.id], y = 200 + i * 52; this.fila(y, 46);
      this.icono(it, 76, y + 23, 30);
      this.txt(104, y + 6, it.nom || it.nombre, 13, '#ffffff'); 
      this.txt(104, y + 26, (it.basura ? 'Resto' : 'Material') + '  ·  ' + precioVenta(c, e.id) + ' oro c/u', 11, '#a8a8c0');
      this.txt(330, y + 14, '×' + e.n, 14, '#e8e8f0');
      const key = 'v_' + e.id, n = this.selector(386, y + 23, key, e.n, false), pu = precioVenta(c, e.id);
      this.btn(573, y + 23, 112, 30, 'Vender ' + n + '  (+' + n * pu + ')', true, () => {
        const tiene = countItem(c, e.id); if (tiene < 1) return ''; const m = this.qty(key, tiene); c.oro += m * pu; takeItem(c, e.id, m); delete this.cant[key];
        return 'Vendiste ' + m + ' ' + nom(e.id) + ' por ' + m * pu + ' oro.';
      });
      this.btn(690, y + 23, 108, 30, 'Todo (+' + val(e) + ')', true, () => { const t = val(e); c.oro += t; takeItem(c, e.id, e.n); delete this.cant[key]; return 'Vendiste ' + nom(e.id) + ' por ' + t + ' oro.'; });
    });
    if (pages > 1) {
      this.btn(600, 524, 36, 24, '<', pg > 0, () => { this.page = pg - 1; return undefined; });
      this.txt(660, 524, (pg + 1) + ' / ' + pages, 12, '#c8c8d8').setOrigin(0.5);
      this.btn(720, 524, 36, 24, '>', pg < pages - 1, () => { this.page = pg + 1; return undefined; });
    }
  }
  mercaderEncargos(c) {
    const id = 'mercader', enc = encargoActual(c, id), lista = encargosDe(c, id), k = (c.encargos && c.encargos[id]) || 0;
    this.txt(50, 156, 'ENCARGO ACTUAL', 12, '#c8b070');
    if (enc) {
      const falta = enc.pide.filter(([it, n]) => countItem(c, it) < n), y = 176;
      this.add(this.scene.add.rectangle(400, y + 50, 700, 100, falta.length ? 0x1e1e2a : 0x23402f).setStrokeStyle(2, falta.length ? 0x44445a : 0x88cc99).setDepth(D + 2));
      this.txt(62, y + 8, enc.texto, 13, '#ffffff', { wordWrap: { width: 500 } });
      this.txt(62, y + 52, enc.pide.map(([it, n]) => Math.min(countItem(c, it), n) + '/' + n + ' ' + nom(it)).join('   '), 12, falta.length ? '#c8a878' : '#a8e8a8', { wordWrap: { width: 500 } });
      this.txt(62, y + 76, 'Recompensa: ' + enc.oro + ' oro, ' + enc.xp + ' XP y +1 afinidad', 11, '#ffd23a');
      this.btn(668, y + 50, 100, 36, 'Entregar', !falta.length, () => {
        enc.pide.forEach(([it, n]) => takeItem(c, it, n));
        c.oro += enc.oro; addXp(c, enc.xp); sumaAfin(c, id, 1);
        c.encargos = Object.assign({}, c.encargos); c.encargos[id] = (c.encargos[id] || 0) + 1;
        return 'Encargo entregado: +' + enc.oro + ' oro, +' + enc.xp + ' XP, +1 afinidad.';
      }, 0x2a4a3a);
    }
    this.txt(50, 296, 'PRÓXIMOS ENCARGOS', 12, '#c8b070');
    for (let i = 1; i <= 4; i++) {
      const e = lista[(k + i) % lista.length], y = 316 + (i - 1) * 46;
      this.fila(y, 40);
      this.txt(62, y + 5, e.texto.split('. ')[0].slice(0, 90), 11, '#a8a8c0', { wordWrap: { width: 520 } });
      this.txt(62, y + 22, e.pide.map(([it, n]) => n + '× ' + nom(it)).join(', '), 10, '#777788');
      this.txt(740, y + 12, e.oro + ' oro', 12, '#ffd23a').setOrigin(1, 0);
    }
  }

  // ================= Bodega =================
  renderBodega() {
    const s = this.scene, c = this.char;
    this.frame('Bodega del pueblo');
    this.txt(50, 70, 'Clic en un objeto para pasarlo. MOCHILA (' + c.inventario.length + '/' + INV_SIZE + ')', 12, '#c8b070');
    const grid = (arr, cols, x0, y0, step, size, max, dest) => {
      for (let i = 0; i < max; i++) {
        const x = x0 + (i % cols) * step, y = y0 + Math.floor(i / cols) * step, e = arr[i], it = e && ITEMS[e.id];
        const box = this.add(s.add.rectangle(x, y, size, size, 0x20202c).setStrokeStyle(2, it ? 0x7a7a98 : 0x34344a).setDepth(D + 2));
        if (!it) continue;
        const img = it.icon.dng ? s.add.image(x, y, 'dng', it.icon.dng) : s.add.image(x, y, it.icon.tex);
        if (it.icon.tint) img.setTint(it.icon.tint);
        this.add(img).setDepth(D + 3).setScale(Math.min((size - 8) / img.width, (size - 8) / img.height));
        if (e.n > 1) this.txt(x + size / 2 - 3, y + size / 2 - 14, String(e.n), 11, '#fff', { stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0);
        box.setInteractive({ useHandCursor: true });
        box.on('pointerover', () => this.info(it.nombre + ' — ' + it.desc));
        box.on('pointerdown', () => this.mover(i, dest));
      }
    };
    grid(c.inventario, 5, 80, 148, 46, 42, INV_SIZE, 'bodega');
    this.txt(340, 96, 'BODEGA (' + c.bodega.length + '/' + BODEGA_SIZE + ')', 12, '#c8b070');
    grid(c.bodega, 8, 372, 148, 46, 42, BODEGA_SIZE, 'mochila');
    this.infoT = this.txt(50, 512, this.msg || 'Pasa el ratón sobre un objeto.', 12, '#a8c8e8', { wordWrap: { width: 600 } });
  }
  info(t) { if (this.infoT) this.infoT.setText(t); }
  mover(i, dest) {
    const c = this.char, from = dest === 'bodega' ? c.inventario : c.bodega, to = dest === 'bodega' ? c.bodega : c.inventario, max = dest === 'bodega' ? BODEGA_SIZE : INV_SIZE;
    const e = from[i]; if (!e) return;
    const it = ITEMS[e.id], ya = !it.slot && to.find(x => x.id === e.id);
    if (ya) ya.n += e.n;
    else if (to.length >= max) return this.changed('No hay espacio.');
    else to.push({ id: e.id, n: e.n });
    from.splice(i, 1);
    this.changed('');
  }
}
