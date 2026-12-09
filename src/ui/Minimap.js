// ===== Minimapa con exploración =====
// Se va descubriendo a medida que caminas. Pequeño arriba a la derecha; la tecla M lo muestra grande.
// El jefe no se marca hasta que Ismael te lo anota (tras explorar el piso entero y preguntarle por él): entonces
// cada guardián y jefe sale con su nombre en el mapa grande (en el pequeño, solo el punto). Lo explorado se guarda por piso (en forma comprimida).
const CELL = 60;   // tamaño (en píxeles del mundo) de cada casilla descubierta
const PX = 4;      // píxeles que ocupa cada casilla en el dibujo
let UID = 0;

export default class Minimap {
  constructor(scene, M, world, piso, guardado) {
    this.scene = scene; this.M = M; this.piso = piso;
    this.gw = Math.ceil(world.w / CELL); this.gh = Math.ceil(world.h / CELL);
    this.cw = this.gw * PX; this.ch = this.gh * PX;
    this.suelo = new Uint8Array(this.gw * this.gh);
    for (let y = 0; y < this.gh; y++) for (let x = 0; x < this.gw; x++) this.suelo[y * this.gw + x] = scene.inFloor(x * CELL + CELL / 2, y * CELL + CELL / 2) ? 1 : 0;
    this.rev = new Uint8Array(this.gw * this.gh);
    this.cargar(guardado);
    this.key = 'minimapa' + (++UID);
    this.tex = scene.textures.createCanvas(this.key, this.cw, this.ch);
    this.ctx = this.tex.getContext();
    this.repintar();

    this.big = false;
    this.fondo = scene.add.rectangle(0, 0, 10, 10, 0x08080c, 0.78).setStrokeStyle(2, 0x555570).setScrollFactor(0).setDepth(30).setOrigin(0);
    this.img = scene.add.image(0, 0, this.key).setScrollFactor(0).setDepth(31).setOrigin(0);
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(32);
    this.titulo = scene.add.text(0, 0, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '12px', color: '#c8c8d8', stroke: '#000', strokeThickness: 3 }).setScrollFactor(0).setDepth(32);
    this.layout();
    scene.events.once('shutdown', () => { if (scene.textures.exists(this.key)) scene.textures.remove(this.key); });
    this.lastRev = -1e9; this.lastDraw = -1e9;
  }

  // Posición y tamaño según sea pequeño o grande
  layout() {
    const maxW = this.big ? 740 : 170, maxH = this.big ? 470 : 106;
    this.esc = Math.min(maxW / this.cw, maxH / this.ch);
    this.w = this.cw * this.esc; this.h = this.ch * this.esc;
    this.x0 = this.big ? Math.round((800 - this.w) / 2) : 784 - this.w;
    this.y0 = this.big ? Math.round((600 - this.h) / 2) + 10 : 14;
    this.fondo.setPosition(this.x0 - 4, this.y0 - (this.big ? 26 : 4)).setSize(this.w + 8, this.h + (this.big ? 30 : 8));
    if (this.big) { this.img.setCrop(); this.img.setPosition(this.x0, this.y0).setDisplaySize(this.w, this.h).setVisible(true); }
    else { this.w = 170; this.h = 106; this.x0 = 784 - 170; this.img.setDisplaySize(this.cw, this.ch); this.fondo.setPosition(this.x0 - 4, this.y0 - 4).setSize(178, 114); }   // pequeño: ventana alrededor del jugador
    this.titulo.setPosition(this.x0, this.y0 - 22).setText(this.big ? 'Piso ' + this.piso + ' · mapa (M para cerrar)' : '').setVisible(this.big);
  }
  toggle() { this.big = !this.big; this.layout(); this.draw(true); }

  repintar() {
    const c = this.ctx;
    c.clearRect(0, 0, this.cw, this.ch);
    c.fillStyle = '#4a5370';
    for (let y = 0; y < this.gh; y++) for (let x = 0; x < this.gw; x++) {
      const i = y * this.gw + x;
      if (this.rev[i] && this.suelo[i]) c.fillRect(x * PX, y * PX, PX, PX);
    }
    this.tex.refresh();
  }

  // Descubre lo que hay alrededor del jugador
  revelar(px, py) {
    const R = 5, cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
    let nuevo = false;
    this.ctx.fillStyle = '#4a5370';
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R + 1) continue;
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= this.gw || y >= this.gh) continue;
      const i = y * this.gw + x;
      if (this.rev[i]) continue;
      this.rev[i] = 1; nuevo = true;
      if (this.suelo[i]) this.ctx.fillRect(x * PX, y * PX, PX, PX);
    }
    if (nuevo) this.tex.refresh();
  }

  // Fracción del suelo del piso ya descubierta (0 a 1)
  porcentaje() {
    if (this.totalSuelo == null) { this.totalSuelo = 0; for (let i = 0; i < this.suelo.length; i++) this.totalSuelo += this.suelo[i]; }
    let n = 0; for (let i = 0; i < this.suelo.length; i++) if (this.suelo[i] && this.rev[i]) n++;
    return this.totalSuelo ? n / this.totalSuelo : 0;
  }

  descubierto(x, y) {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    return cx >= 0 && cy >= 0 && cx < this.gw && cy < this.gh && !!this.rev[cy * this.gw + cx];
  }

  // Marcadores: [{x, y, color, r}] solo se ven si esa zona ya se descubrió
  update(now, player, marcadores) {
    if (now - this.lastRev > 150) { this.lastRev = now; this.revelar(player.x, player.y); }
    if (now - this.lastDraw > 80) { this.lastDraw = now; this.draw(false, player, marcadores); }
  }
  draw(forzar, player, marcadores) {
    if (player) { this.p = player; this.m = marcadores; }
    if (!this.p) return;
    const g = this.gfx, k = PX / CELL * (this.big ? this.esc : 1);
    let vx = 0, vy = 0;
    if (!this.big) {   // ventana de 170 x 106 centrada en el jugador
      vx = this.p.x * k - this.w / 2; vy = this.p.y * k - this.h / 2;
      const ix0 = Math.max(0, vx), iy0 = Math.max(0, vy), ix1 = Math.min(this.cw, vx + this.w), iy1 = Math.min(this.ch, vy + this.h);
      if (ix1 > ix0 && iy1 > iy0) this.img.setVisible(true).setCrop(ix0, iy0, ix1 - ix0, iy1 - iy0).setPosition(this.x0 - vx, this.y0 - vy);   // el recorte conserva el origen de la imagen completa
      else this.img.setVisible(false);
    } else { vx = -this.x0; vy = -this.y0; }
    const sx = o => this.x0 + (this.big ? o.x * k : o.x * k - vx) - (this.big ? 0 : this.x0 - this.x0), sy = o => this.y0 + (this.big ? o.y * k : o.y * k - vy);
    g.clear();
    const etiquetas = [];
    (this.m || []).forEach(o => {
      if (!o.fijo && !this.descubierto(o.x, o.y)) return;
      const X = sx(o), Y = sy(o);
      if (!this.big && (X < this.x0 || X > this.x0 + this.w || Y < this.y0 || Y > this.y0 + this.h)) return;
      g.fillStyle(o.color, 1).fillCircle(X, Y, o.r * (this.big ? 1.6 : 1));
      if (o.etiqueta && this.big) etiquetas.push({ X, Y, o });
    });
    this.dibujarEtiquetas(etiquetas);
    const P = { x: sx(this.p), y: sy(this.p) };
    g.fillStyle(0xffffff, 1).fillCircle(P.x, P.y, this.big ? 5 : 3);
    g.lineStyle(1, 0x000000, 1).strokeCircle(P.x, P.y, this.big ? 5 : 3);
  }

  // Nombres de guardianes y jefes anotados por Ismael (solo en el mapa grande): texto pequeño y sobrio sobre el punto
  dibujarEtiquetas(lista) {
    this.textos = this.textos || [];
    while (this.textos.length < lista.length) this.textos.push(this.scene.add.text(0, 0, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '11px', color: '#d0d0dc', stroke: '#000', strokeThickness: 3 }).setScrollFactor(0).setDepth(33).setOrigin(0.5, 1));
    this.textos.forEach((t, i) => {
      const e = lista[i];
      if (!e) { t.setVisible(false); return; }
      const gris = e.o.color === 0x6a6a7a;
      t.setText(e.o.etiqueta).setColor(gris ? '#8a8a96' : e.o.tuyo ? '#e8c860' : '#d0d0dc').setVisible(true);
      t.setPosition(Phaser.Math.Clamp(e.X, this.x0 + t.width / 2, this.x0 + this.w - t.width / 2), Math.max(this.y0 + t.height, e.Y - 7));
    });
  }

  // Guardado comprimido: largos de rachas alternadas (0, 1, 0, 1...)
  serializar() {
    const out = []; let cur = 0, n = 0;
    for (let i = 0; i < this.rev.length; i++) { if (this.rev[i] === cur) n++; else { out.push(n); cur = this.rev[i]; n = 1; } }
    out.push(n);
    return out.join(',');
  }
  cargar(txt) {
    if (typeof txt !== 'string' || !txt) return;
    let i = 0, v = 0;
    for (const t of txt.split(',')) { const n = parseInt(t, 10) || 0; if (v) this.rev.fill(1, i, Math.min(this.rev.length, i + n)); i += n; v ^= 1; }
  }
}
