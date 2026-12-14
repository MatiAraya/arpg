// ===== Caja de diálogo con los NPC (rework de ventanas, etapa 2, estilo B "Piedra y oro tenue") =====
// Abajo de la pantalla: retrato del NPC a la izquierda (busto recortado de su sprite LPC), nombre y oficio,
// texto que aparece letra por letra (E, Enter, Espacio o clic lo completa) y, si el NPC tiene menú,
// las opciones DENTRO de la misma caja. Todo sale de src/ui/Tema.js.

import { COL, EST, marco, filete, recuadro } from './Tema.js';
import { LPC } from '../data/lpc.js';

// Opciones de presentación (decisiones provisorias, fáciles de cambiar aquí mismo):
//  retrato: muestra el busto del NPC. false = caja sin retrato, el texto usa todo el ancho.
//  letraPorLetra: el texto aparece de a poco. false = aparece completo de una vez (decisión de Matías, 14-dic).
export const DIALOGO_OPC = { retrato: true, letraPorLetra: false, letrasPorSeg: 90 };

const DEP = 40;                       // profundidad base (sobre el HUD, bajo el panel del personaje)
const X0 = 24, W = 752, ABAJO = 574;  // la caja va de X0 a X0+W y su borde inferior queda fijo en ABAJO
const RET = { w: 112, h: 140 };       // recuadro del retrato (sobresale un poco por arriba de la caja chica)
const CROP = { x: 14, y: 6, w: 36, h: 45 };   // busto dentro de un cuadro LPC de 64 px (mirando hacia abajo)
const H_MIN = 126, RH = 27, VIS = 5;

export default class Dialogo {
  constructor(scene) {
    this.scene = scene;
    this.fijos = [];      // marco, retrato, filete: se rehacen cuando cambia el alto
    this.filas = [];      // opciones del menú
    this.h = 0;
    const s = scene, fix = o => o.setScrollFactor(0).setVisible(false);
    this.tNombre = fix(s.add.text(0, 0, '', EST.nombre)).setDepth(DEP + 3);
    this.tRol = fix(s.add.text(0, 0, '', EST.rotulo)).setDepth(DEP + 3);
    this.tTexto = fix(s.add.text(0, 0, '', EST.texto)).setDepth(DEP + 3);
    this.tPista = fix(s.add.text(X0 + W - 22, ABAJO - 16, '', EST.pequeno).setOrigin(1, 0.5)).setDepth(DEP + 3);
    // clic en la caja = igual que E (avanza o completa el texto); las opciones del menú tienen su propia zona encima
    this.zona = s.add.zone(0, 0, 10, 10).setOrigin(0, 0).setScrollFactor(0).setDepth(DEP + 2).setInteractive();
    this.zona.on('pointerdown', () => { if (this.abierta && !this.enMenu && this.onClic) this.onClic(); });
    this.zona.disableInteractive();
    this.abierta = false;
  }

  get tx() { return DIALOGO_OPC.retrato && this.retratoOk ? X0 + 16 + RET.w + 20 : X0 + 26; }
  get ancho() { return X0 + W - 24 - this.tx; }

  // ---- Abrir con un NPC: npc = { nombre, sprite }, rol = texto del oficio (opcional) ----
  abrir(npc, rol, onClic) {
    this.abierta = true; this.enMenu = false; this.onClic = onClic;
    this.sprite = npc.sprite; this.retratoOk = !!LPC[npc.sprite];
    this.tNombre.setText(npc.nombre);
    this.tRol.setText(rol ? rol.toUpperCase() : '');
    this.tTexto.setStyle({ wordWrap: { width: this.ancho, useAdvancedWrap: false } });
    [this.tNombre, this.tRol, this.tTexto, this.tPista].forEach(o => o.setVisible(true));
    this.zona.setInteractive();
  }

  // ---- Una línea de texto; ultima = la caja se cierra al avanzar ----
  linea(texto, ultima) {
    this.limpiarMenu();
    this.enMenu = false;
    this.tTexto.setText(texto);
    const envuelto = this.tTexto.getWrappedText(texto).join('\n');   // se corta en líneas ANTES de escribir, así las palabras no saltan de renglón
    this.alto(Math.max(H_MIN, 58 + this.tTexto.height + 30));
    this.tPista.setText(ultima ? 'E   cerrar' : 'E   continuar');
    this.escribir(envuelto);
  }

  escribiendo() { return !!this.timer; }
  completar() { if (this.timer) { this.timer.remove(); this.timer = null; this.tTexto.setText(this.completo); this.tPista.setVisible(true); } }

  escribir(txt) {
    if (this.timer) { this.timer.remove(); this.timer = null; }
    this.completo = txt;
    if (!DIALOGO_OPC.letraPorLetra) { this.tTexto.setText(txt); return; }
    let n = 0;
    this.tTexto.setText('');
    this.tPista.setVisible(false);   // la pista aparece cuando termina de escribir
    this.timer = this.scene.time.addEvent({ delay: 1000 / DIALOGO_OPC.letrasPorSeg, loop: true, callback: () => {
      n++;
      while (n < txt.length && /\s/.test(txt[n - 1])) n++;   // los espacios no cuentan como letra
      this.tTexto.setText(txt.slice(0, n));
      if (n >= txt.length) this.completar();
    } });
  }

  // ---- Menú de opciones dentro de la caja ----
  // m = { pregunta, opciones:[{texto, nuevo, salir}] }; sel = elegida; top = primera visible
  // onElegir(i) al hacer clic; onSobre(i) al pasar el mouse
  menu(m, sel, top, onElegir, onSobre, pista) {
    this.completar();
    this.enMenu = true;
    const n = m.opciones.length, filas = Math.min(VIS, n);
    this.tTexto.setText(m.pregunta || '');
    const hq = m.pregunta ? this.tTexto.height + 10 : 0;
    const hayFlechas = n > VIS;
    const hLista = filas * RH + (hayFlechas ? 24 : 0);
    this.alto(58 + hq + hLista + 32, true);
    const top0 = ABAJO - this.h;
    this.tPista.setText(pista || '').setVisible(true);

    this.limpiarMenu();
    const s = this.scene, add = o => { o.setScrollFactor(0); this.filas.push(o); return o; };
    let y = top0 + 58 + hq + (hayFlechas ? 12 : 0);
    const x1 = this.tx - 10, x2 = X0 + W - 22;
    const flecha = (yy, txt, ok, paso) => {
      const t = add(s.add.text((x1 + x2) / 2, yy, txt, Object.assign({}, EST.pequeno, { color: ok ? COL.suave : '#3a3d46' })).setOrigin(0.5).setDepth(DEP + 4));
      if (ok) t.setInteractive({ useHandCursor: true }).on('pointerdown', () => onSobre(paso > 0 ? Math.min(n - 1, top + VIS) : Math.max(0, top - 1)));
    };
    if (hayFlechas) flecha(y - 6, '▲', top > 0, -1);
    for (let k = 0; k < filas; k++) {
      const i = top + k, o = m.opciones[i], on = i === sel, yc = y + k * RH + RH / 2;
      if (on) {   // franja dorada que se desvanece hacia la derecha
        const g = add(s.add.graphics().setDepth(DEP + 3));
        g.fillGradientStyle(COL.oro, COL.oro, COL.oro, COL.oro, 0.2, 0, 0.2, 0).fillRect(x1, yc - RH / 2 + 1, x2 - x1, RH - 2);
        g.fillStyle(COL.oro, 1).fillRect(x1, yc - RH / 2 + 1, 2, RH - 2);
      }
      const color = on ? '#ffffff' : o.nuevo ? COL.oroHex : o.salir ? COL.suave : COL.texto;
      add(s.add.text(x1 + 14, yc, (o.nuevo ? '◆ ' : '') + o.texto, Object.assign({}, EST.opcion, { color })).setOrigin(0, 0.5).setDepth(DEP + 4));
      const z = add(s.add.zone(x1, yc - RH / 2, x2 - x1, RH).setOrigin(0, 0).setDepth(DEP + 5).setInteractive({ useHandCursor: true }));
      z.on('pointerover', () => { if (i !== sel) onSobre(i); });
      z.on('pointerdown', () => onElegir(i));
    }
    if (hayFlechas) flecha(y + filas * RH + 6, '▼', top + VIS < n, 1);
  }

  limpiarMenu() { this.filas.forEach(o => o.destroy()); this.filas = []; }

  cerrar() {
    this.abierta = false; this.enMenu = false;
    if (this.timer) { this.timer.remove(); this.timer = null; }
    this.limpiarMenu();
    this.fijos.forEach(o => o.destroy()); this.fijos = []; this.h = 0;
    [this.tNombre, this.tRol, this.tTexto, this.tPista].forEach(o => o.setVisible(false));
    this.zona.disableInteractive();
  }

  // ---- Dibuja el marco con el alto pedido (solo si cambió) y ubica los textos ----
  alto(h, forzar) {
    h = Math.round(h);
    if (h === this.h && !forzar && this.fijos.length) return;
    this.h = h;
    this.fijos.forEach(o => o.destroy()); this.fijos = [];
    const s = this.scene, top = ABAJO - h, f = o => { this.fijos.push(o); return o; };
    f(marco(s, X0 + W / 2, top + h / 2, W, h, { depth: DEP }));
    if (DIALOGO_OPC.retrato && this.retratoOk) this.retrato(top, f);
    const tx = this.tx;
    this.tNombre.setPosition(tx, top + 13);
    this.tRol.setPosition(tx + this.tNombre.width + 12, top + 22);
    f(filete(s, tx, X0 + W - 22, top + 46, DEP + 2));
    this.tTexto.setPosition(tx, top + 56);
    this.zona.setPosition(X0, top).setSize(W, h);
  }

  // Busto del sprite LPC: cuadro quieto mirando hacia abajo, recortado y ampliado sin suavizar
  retrato(top, f) {
    const s = this.scene, m = LPC[this.sprite].walk, off = (m.cell - 64) / 2;
    const rx = X0 + 16, ry = ABAJO - 14 - RET.h;   // pegado abajo: en la caja chica asoma por arriba
    f(recuadro(s, rx, ry, RET.w, RET.h, DEP + 1));
    const esc = Math.min((RET.w - 4) / CROP.w, (RET.h - 4) / CROP.h);
    const img = f(s.add.image(0, 0, `lpc_${this.sprite}_walk`, 2 * m.frames).setOrigin(0, 0).setScale(esc).setScrollFactor(0).setDepth(DEP + 2));
    const cx = CROP.x + off, cy = CROP.y + off;
    img.setCrop(cx, cy, CROP.w, CROP.h);
    img.setPosition(Math.round(rx + (RET.w - CROP.w * esc) / 2 - cx * esc), Math.round(ry + RET.h - 2 - CROP.h * esc - cy * esc));
  }
}
