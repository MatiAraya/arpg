// ===== Botín en el suelo =====
// Lo que sueltan los monstruos cae al suelo con su icono y su nombre (color según rareza) y se recoge solo al pasar encima.
// Cada objeto recogido aparece en el registro de botín (abajo a la derecha) unos segundos.
// Si sales del piso sin recoger algo: el equipo y lo poco común o mejor se manda a la mochila (o a la bodega si está llena); lo común se pierde.
import { ITEMS, RAREZAS, rarezaDe, invSize } from './data/items.js';
import { giveItem, giveAndEquip } from './inventory.js';

const PICK_R = 24, MAGNET_R = 52, FONT = 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif';
// Pociones: no son objetos de la mochila, van directo al cinturón
const POCIONES = {
  pocion_vida: { nombre: 'Poción de vida', icon: { tex: 'ico_pocion_hp' }, campo: 'pociones' },
  pocion_mana: { nombre: 'Poción de maná', icon: { tex: 'ico_pocion_mp' }, campo: 'pocionesMana' }
};
const infoDe = id => POCIONES[id] || ITEMS[id];
const rarDe = id => POCIONES[id] ? RAREZAS.poco : rarezaDe(id);

export default class Loot {
  constructor(scene, char, onChange) {
    this.s = scene; this.char = char; this.onChange = onChange;
    this.items = []; this.feed = []; this.fullWarnAt = -1e9;
  }

  icono(it, x, y, alto) {
    const img = it.icon.dng ? this.s.add.image(x, y, 'dng', it.icon.dng) : this.s.add.image(x, y, it.icon.tex);
    if (it.icon.tint) img.setTint(it.icon.tint);
    return img.setScale(alto / Math.max(img.width, img.height));
  }

  // Suelta un objeto (o una pila) junto al monstruo. opts.equipar: se viste solo si la ranura está vacía
  soltar(id, n, x0, y0, opts = {}) {
    const it = infoDe(id); if (!it) return;
    const s = this.s, rar = rarDe(id);
    // lugar libre alrededor del monstruo, separado de lo que ya está en el suelo
    let x = x0, y = y0;
    for (let k = 0; k < 24; k++) {
      const ang = Math.random() * Math.PI * 2, d = 22 + Math.random() * 30 + k * 3;
      const cx = x0 + Math.cos(ang) * d * 1.3, cy = y0 + Math.sin(ang) * d * 0.8;   // se reparten más a lo ancho, para que los nombres quepan
      if (!s.isFree(cx, cy, 8)) continue;
      x = cx; y = cy;
      if (!this.items.some(o => Math.abs(o.x - cx) < 34 && Math.abs(o.y - cy) < 30)) break;
    }
    const sombra = s.add.ellipse(x, y + 9, 22, 7, 0x000000, 0.35).setDepth(0.6);
    const brillo = rar.n >= 1 ? s.add.ellipse(x, y + 8, rar.n >= 2 ? 40 : 30, rar.n >= 2 ? 14 : 10, rar.hex, rar.n >= 2 ? 0.28 : 0.18).setDepth(0.55) : null;
    if (brillo) s.tweens.add({ targets: brillo, alpha: brillo.alpha * 0.45, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const haz = rar.n >= 3 ? s.add.rectangle(x, y - 22, 3, 60, rar.hex, 0.16).setDepth(0.7) : null;   // los únicos dejan una columna tenue de luz
    const img = this.icono(it, x0, y0, 30).setDepth(1.2);
    const nom = it.nombre + (n > 1 ? ' x' + n : '');
    const label = s.add.text(x, y - 24, nom, { fontFamily: FONT, fontSize: '11px', color: rar.color, stroke: '#000', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(7).setAlpha(0);
    const placa = s.add.rectangle(x, y - 30, label.width + 8, 16, 0x0c0c12, 0.62).setStrokeStyle(1, rar.hex, 0.35).setDepth(6.9).setAlpha(0);   // placa oscura bajo el nombre
    // cae con un pequeño salto
    s.tweens.add({ targets: img, x, duration: 380, ease: 'Linear' });
    s.tweens.add({ targets: img, y: y0 - 26, duration: 170, ease: 'Quad.easeOut', onComplete: () => s.tweens.add({ targets: img, y, duration: 210, ease: 'Bounce.easeOut' }) });
    s.tweens.add({ targets: [label, placa], alpha: 1, delay: 300, duration: 250 });
    this.items.push({ id, n, x, y, img, label, placa, sombra, brillo, haz, equipar: !!opts.equipar, listoEn: s.clock + 450, rar });
  }

  update(dt) {
    const s = this.s, p = s.player;
    this.items = this.items.filter(o => {
      if (s.clock < o.listoEn) return true;
      const dx = p.x - o.img.x, dy = p.y - o.img.y, d = Math.hypot(dx, dy);
      if (d > MAGNET_R) return true;
      if (!this.cabe(o)) {   // mochila llena: se queda en el suelo
        if (d < PICK_R && s.clock - this.fullWarnAt > 2500) { this.fullWarnAt = s.clock; s.floatText(p.x, p.y - 40, 'Mochila llena', '#d89878'); }
        return true;
      }
      if (d > PICK_R) { o.img.x += dx / d * 260 * dt; o.img.y += dy / d * 260 * dt; return true; }   // se acerca un poco
      this.recoger(o);
      return false;
    });
    this.ordenarNombres();
    this.updateFeed();
  }

  // Que los nombres no se monten: cada uno parte sobre su objeto y sube lo justo para no tapar a otro
  ordenarNombres() {
    const puestos = [];
    [...this.items].sort((a, b) => b.y - a.y).forEach(o => {
      const w = o.label.width / 2 + 3;
      let ly = o.y - 22;
      for (let k = 0; k < 8; k++) {
        const choca = puestos.find(q => Math.abs(q.x - o.x) < q.w + w && Math.abs(q.y - ly) < 18);
        if (!choca) break;
        ly = choca.y - 18;
      }
      puestos.push({ x: o.x, y: ly, w });
      o.label.setPosition(o.x, ly); o.placa.setPosition(o.x, ly - 6.5);
    });
  }

  cabe(o) {
    if (POCIONES[o.id]) return true;
    const c = this.char, it = ITEMS[o.id];
    if (!it.slot && c.inventario.some(e => e.id === o.id)) return true;
    if (o.equipar && it.slot && !c.equipo[it.slot]) return true;
    return c.inventario.length < invSize(c);
  }

  entregar(o) {
    const c = this.char;
    if (POCIONES[o.id]) { c[POCIONES[o.id].campo] = (c[POCIONES[o.id].campo] || 0) + o.n; return true; }
    return o.equipar ? giveAndEquip(c, o.id) : giveItem(c, o.id, o.n);
  }

  recoger(o) {
    if (!this.entregar(o)) return;
    this.borrar(o, true);
    this.anotar(o.id, o.n);
    this.onChange(o);
  }

  borrar(o, animado) {
    [o.label, o.placa, o.sombra, o.brillo, o.haz].forEach(x => x && x.destroy());
    if (animado) this.s.tweens.add({ targets: o.img, scale: 0, alpha: 0, x: this.s.player.x, y: this.s.player.y - 10, duration: 140, onComplete: () => o.img.destroy() });
    else o.img.destroy();
  }

  // Al salir del piso: lo valioso no se pierde
  rescatar() {
    const c = this.char;
    this.items.forEach(o => {
      if (POCIONES[o.id] || o.rar.n >= 1 || ITEMS[o.id].slot) {
        if (!this.entregar(o)) c.bodega.push({ id: o.id, n: o.n });
      }
      this.borrar(o, false);
    });
    this.items = [];
  }

  // ---- Registro de botín (abajo a la derecha, encima del nombre de la zona) ----
  anotar(id, n, oro) {
    const s = this.s;
    let f = this.feed.find(r => r.id === id && s.clock - r.t < 4000);
    if (f) { f.n += n; f.t = s.clock; this.pintarFila(f); return; }
    const it = oro ? { nombre: 'Oro', icon: { dng: 'coin_anim_f0' } } : infoDe(id);
    const rar = oro ? { color: '#e0b84a', hex: 0xe0b84a } : rarDe(id);
    const hud = o => o.setScrollFactor(0).setDepth(26);
    f = { id, n, t: s.clock, oro };
    f.bg = hud(s.add.rectangle(0, 0, 10, 22, 0x0c0c12, 0.7).setOrigin(1, 0.5).setStrokeStyle(1, rar.hex, 0.4));
    f.img = hud(this.icono(it, 0, 0, 16));
    f.txt = hud(s.add.text(0, 0, '', { fontFamily: FONT, fontSize: '12px', color: rar.color }).setOrigin(1, 0.5));
    f.nombre = it.nombre;
    this.feed.unshift(f);
    this.feed.slice(6).forEach(r => this.quitarFila(r));
    this.feed = this.feed.slice(0, 6);
    this.pintarFila(f);
  }
  pintarFila(f) {
    f.txt.setText(f.oro ? '+' + f.n + ' oro' : f.nombre + (f.n > 1 ? '  x' + f.n : ''));
    f.bg.setSize(f.txt.width + 34, 22);
    f.alpha = 1;
  }
  quitarFila(f) { [f.bg, f.img, f.txt].forEach(o => o.destroy()); }
  updateFeed() {
    const s = this.s;
    this.feed = this.feed.filter((f, i) => {
      const edad = s.clock - f.t;
      if (edad > 5500) { this.quitarFila(f); return false; }
      const a = edad > 4500 ? 1 - (edad - 4500) / 1000 : 1, y = 504 - i * 25, xr = 786;
      f.bg.setPosition(xr, y).setAlpha(a);
      f.txt.setPosition(xr - 8, y).setAlpha(a);
      f.img.setPosition(xr - 18 - f.txt.width, y).setAlpha(a);
      return true;
    });
  }
}
