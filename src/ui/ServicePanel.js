// ===== Panel de servicios del pueblo: mercader, artesanos y bodega =====
import { CLASSES, addXp } from '../config.js';
import { ITEMS, INV_SIZE, BODEGA_SIZE, SLOTS, SLOT_NOMBRE } from '../data/items.js';
import { giveItem, takeItem, countItem } from '../inventory.js';
import { persist } from '../save.js';
import {
  ARTESANOS, AFINIDAD_NIVELES, afinidad, nivelAfin, sumaAfin, recetasDe, encargoActual, ENCARGOS,
  precioPocion, precioVenta, curaPocion, manaPocion, RUNA_MAX, runaCosto
} from '../data/oficios.js';

const FONT = 'monospace', D = 60;
const nom = id => ITEMS[id] ? ITEMS[id].nombre : id;

export default class ServicePanel {
  constructor(scene, char, onChange) {
    this.scene = scene; this.char = char; this.onChange = onChange || (() => {});
    this.open = false; this.items = []; this.npc = null; this.msg = '';
    scene.input.keyboard.on('keydown-ESC', () => { if (this.open) this.close(); });
  }
  close() { this.open = false; this.clear(); this.onChange(); }
  clear() { this.items.forEach(o => o.destroy()); this.items = []; }
  add(o) { o.setScrollFactor(0); this.items.push(o); return o; }
  txt(x, y, s, size, color, extra) { return this.add(this.scene.add.text(x, y, s, Object.assign({ fontFamily: FONT, fontSize: size + 'px', color }, extra)).setDepth(D + 2)); }

  show(npcId) { this.open = true; this.npc = npcId; this.msg = ''; this.render(); }
  changed(msg) { if (msg !== undefined) this.msg = msg; persist(); this.onChange(); this.render(); }

  frame(titulo) {
    const s = this.scene;
    this.add(s.add.rectangle(400, 300, 800, 600, 0x000000, 0.65).setDepth(D).setInteractive());
    this.add(s.add.rectangle(400, 300, 740, 548, 0x14141c, 0.97).setStrokeStyle(2, 0x77779a).setDepth(D + 1));
    this.txt(50, 40, titulo, 18, '#ffd23a');
    this.txt(750, 44, '[Esc] cerrar', 11, '#888899').setOrigin(1, 0);
    this.add(s.add.image(690, 555, 'dng', 'coin_anim_f0').setScale(2).setDepth(D + 3));
    this.txt(712, 546, String(this.char.oro), 15, '#ffd23a');
  }

  render() {
    this.clear();
    if (this.npc === 'bodega') return this.renderBodega();
    const c = this.char, id = this.npc;
    const nombre = id === 'mercader' ? 'Tobías, mercader' : ARTESANOS[id].nombre;
    this.frame(nombre);
    const lvl = nivelAfin(c, id), a = afinidad(c, id), next = AFINIDAD_NIVELES[lvl];
    this.txt(50, 70, 'Afinidad: nivel ' + lvl + (next != null ? '  (' + a + ' / ' + next + ')' : '  (máximo)'), 12, '#88c8ff');
    const barW = 200;
    this.add(this.scene.add.rectangle(50, 94, barW, 6, 0x222233).setOrigin(0, 0.5).setStrokeStyle(1, 0x555566).setDepth(D + 2));
    const prev = AFINIDAD_NIVELES[lvl - 1], frac = next != null ? (a - prev) / (next - prev) : 1;
    this.add(this.scene.add.rectangle(50, 94, Math.max(1, barW * frac), 6, 0x5a8fd0).setOrigin(0, 0.5).setDepth(D + 3));
    this.txt(50, 106, 'La afinidad sube al entregarle encargos. Con más afinidad: mejores precios, recetas y pociones.', 10, '#666677');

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

  // Ofertas según el NPC. Cada una: { tit, det, ok, bloq, run → mensaje }
  ofertas(c, id, lvl) {
    const out = [];
    const cuesta = (n, o) => c.oro >= o && n;
    if (id === 'mercader') {
      const pv = precioPocion(c, 'vida'), pm = precioPocion(c, 'mana');
      out.push({ tit: 'Comprar poción de vida  (' + pv + ' oro)', det: 'Cura ' + curaPocion(c) + ' de vida. Tienes ' + c.pociones + '.', ok: c.oro >= pv, run: () => { c.oro -= pv; c.pociones++; return 'Compraste una poción de vida.'; } });
      out.push({ tit: 'Comprar poción de maná  (' + pm + ' oro)', det: 'Devuelve ' + manaPocion(c) + ' de maná. Tienes ' + c.pocionesMana + '.', ok: c.oro >= pm, run: () => { c.oro -= pm; c.pocionesMana++; return 'Compraste una poción de maná.'; } });
      const vend = c.inventario.filter(e => ITEMS[e.id].precio);
      const total = vend.reduce((n, e) => n + precioVenta(c, e.id) * e.n, 0);
      out.push({
        tit: 'Vender todos los materiales  (+' + total + ' oro)',
        det: vend.length ? vend.map(e => e.n + '× ' + nom(e.id)).join(', ') + '. El mercader paga más con más afinidad.' : 'No tienes materiales para vender.',
        ok: total > 0,
        run: () => { vend.slice().forEach(e => { c.oro += precioVenta(c, e.id) * e.n; takeItem(c, e.id, e.n); }); return 'Vendiste todo por ' + total + ' oro.'; }
      });
      return out;
    }
    if (id === 'alquimista') {
      const k = 1 - 0.1 * (lvl - 1), oro = Math.max(4, Math.round(14 * k));
      out.push({ tit: 'Preparar 3 pociones de vida', det: '1 × Hueso antiguo + ' + oro + ' oro  ·  cada una cura ' + curaPocion(c), ok: countItem(c, 'hueso_antiguo') >= 1 && c.oro >= oro, run: () => { takeItem(c, 'hueso_antiguo', 1); c.oro -= oro; c.pociones += 3; return 'Elena te preparó 3 pociones de vida.'; } });
      out.push({ tit: 'Preparar 3 pociones de maná', det: '1 × Tela rústica + ' + oro + ' oro  ·  cada una devuelve ' + manaPocion(c), ok: countItem(c, 'tela_rustica') >= 1 && c.oro >= oro, run: () => { takeItem(c, 'tela_rustica', 1); c.oro -= oro; c.pocionesMana += 3; return 'Elena te preparó 3 pociones de maná.'; } });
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
    grid(c.inventario, 5, 80, 130, 46, 42, INV_SIZE, 'bodega');
    this.txt(340, 70, '', 12, '#fff');
    this.txt(340, 100, 'BODEGA (' + c.bodega.length + '/' + BODEGA_SIZE + ')', 12, '#c8b070');
    grid(c.bodega, 8, 372, 130, 46, 42, BODEGA_SIZE, 'mochila');
    this.infoT = this.txt(50, 500, this.msg || 'Pasa el ratón sobre un objeto.', 12, '#a8c8e8', { wordWrap: { width: 600 } });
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
