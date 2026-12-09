// Seguimiento de misiones plegable: abajo de la vida, a la izquierda.
// Plegado muestra una sola línea; [J] o un clic lo despliega.
let abierto = false;   // se recuerda mientras dure la sesión (también entre pueblo y cripta)

export default class MisionHud {
  constructor(scene, x, y, texto, depth = 20) {
    this.scene = scene; this.texto = texto || '';
    this.fondo = scene.add.rectangle(x - 6, y - 4, 10, 10, 0x08080c, 0.72).setOrigin(0).setScrollFactor(0).setDepth(depth - 1).setStrokeStyle(1, 0x444458);
    this.t = scene.add.text(x, y, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '12px', color: '#e8d8a0', stroke: '#000', strokeThickness: 2, wordWrap: { width: 250 }, lineSpacing: 2 })
      .setScrollFactor(0).setDepth(depth).setInteractive({ useHandCursor: true });
    this.t.on('pointerdown', () => this.alternar());
    this.fondo.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.alternar());
    this.visible = true;
    this.tecla = scene.input.keyboard.addKey('J');
    this.tecla.on('down', () => { if (this.visible && !scene.over && !(scene.dialog || (scene.svc && scene.svc.open) || (scene.panel && scene.panel.open))) this.alternar(); });
    this.render();
  }
  alternar() { abierto = !abierto; this.render(); }
  setText(t) { this.texto = t || ''; this.render(); }
  setVisible(v) { this.visible = v; this.render(); return this; }
  render() {
    const sigue = this.texto.trim();
    if (!this.visible || !sigue) { this.t.setVisible(false); this.fondo.setVisible(false); return; }
    const lineas = sigue.split('\n');
    const nMis = lineas.filter(l => /^Misi[oó]n/.test(l)).length || 1;
    let s;
    if (abierto) s = '▾ Misiones  [J] plegar\n' + sigue;
    else {
      const primera = lineas[0].replace(/^Misi[oó]n:\s*/, '');
      s = '▸ ' + (primera.length > 30 ? primera.slice(0, 29) + '…' : primera) + (nMis > 1 ? '  (+' + (nMis - 1) + ')' : '') + '  [J]';
    }
    this.t.setText(s).setVisible(true);
    this.fondo.setVisible(true).setSize(Math.min(262, this.t.width + 12), this.t.height + 8);
  }
}
