import { CLASSES } from '../config.js';
import { getChar, getSlots, getSlot, elegirSlot, borrarSlot, N_SLOTS, exportSave, importSave, hasServer, ranurasEnServidor, enNube, cuenta, iniciarSesion, cerrarSesion } from '../save.js';
import { nubeConfigurada } from '../nube.js';
import { CLASS_SPRITE, charSprite } from '../art.js';

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif';

export default class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.cameras.main.setBackgroundColor('#0b0b0f');
    this.confirmDel = -1;
    this.add.text(400, 70, 'ARPG', { fontFamily: FONT, fontSize: '56px', color: '#d8d8e0', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    this.add.text(400, 120, 'Un pueblo, una cripta y todo por reconstruir', { fontFamily: FONT, fontSize: '14px', color: '#777788' }).setOrigin(0.5);
    this.add.text(400, 160, 'Elige una ranura de personaje', { fontFamily: FONT, fontSize: '13px', color: '#9a9ab0' }).setOrigin(0.5);

    const slots = getSlots();
    for (let n = 0; n < N_SLOTS; n++) {
      const ch = slots[n], x = 140 + n * 260, y = 330;
      const box = this.add.rectangle(x, y, 230, 260, 0x1c1c26).setStrokeStyle(3, n === getSlot() && ch ? 0x8888cc : 0x444458).setInteractive({ useHandCursor: true });
      this.add.text(x, y - 112, 'Ranura ' + (n + 1), { fontFamily: FONT, fontSize: '12px', color: '#777788' }).setOrigin(0.5);
      if (ch) {
        const C = CLASSES[ch.clase] || { nombre: ch.clase.toUpperCase(), color: 0xffffff };
        charSprite(this, x, y - 55, CLASS_SPRITE[ch.clase] || 'guerrero', 2.4);
        this.add.text(x, y - 5, ch.nombre, { fontFamily: FONT, fontSize: '20px', color: '#fff' }).setOrigin(0.5);
        this.add.text(x, y + 22, C.nombre + ' · Nivel ' + ch.nivel, { fontFamily: FONT, fontSize: '13px', color: '#bbb' }).setOrigin(0.5);
        this.add.text(x, y + 44, 'Oro ' + ch.oro + ' · Piso ' + Math.max(1, (ch.cripta && ch.cripta.completado) || 0), { fontFamily: FONT, fontSize: '12px', color: '#9a9ab0' }).setOrigin(0.5);
        this.add.text(x, y + 78, 'Jugar', { fontFamily: FONT, fontSize: '22px', color: '#e8e8f0' }).setOrigin(0.5);
        box.on('pointerdown', () => { elegirSlot(n); this.scene.start('Town', {}); });
        const del = this.add.text(x, y + 112, 'Borrar', { fontFamily: FONT, fontSize: '12px', color: '#775555' }).setOrigin(0.5)
          .setInteractive({ useHandCursor: true });
        del.on('pointerdown', () => {
          if (this.confirmDel !== n) { this.confirmDel = n; del.setText('¿Seguro? Pulsa otra vez').setColor('#ffcc66'); this.time.delayedCall(3000, () => { if (this.confirmDel === n) this.confirmDel = -1; if (del.active) del.setText('Borrar').setColor('#775555'); }); return; }
          borrarSlot(n).then(() => this.scene.restart());
        });
      } else {
        this.add.text(x, y - 20, '+', { fontFamily: FONT, fontSize: '56px', color: '#555570' }).setOrigin(0.5);
        this.add.text(x, y + 40, 'Nuevo personaje', { fontFamily: FONT, fontSize: '18px', color: '#c8c8d8' }).setOrigin(0.5);
        this.add.text(x, y + 66, 'Ranura vacía', { fontFamily: FONT, fontSize: '12px', color: '#667' }).setOrigin(0.5);
        box.on('pointerdown', () => this.scene.start('Create', { slot: n }));
      }
      box.on('pointerover', () => box.setStrokeStyle(3, 0xaaaadd));
      box.on('pointerout', () => box.setStrokeStyle(3, n === getSlot() && ch ? 0x8888cc : 0x444458));
    }

    this.info = this.add.text(400, 505, '', { fontFamily: FONT, fontSize: '13px', color: '#e0b060', align: 'center', wordWrap: { width: 740 } }).setOrigin(0.5);
    if (hasServer() && !ranurasEnServidor()) {
      this.info.setText('El servidor del juego es de una versión anterior: cierra la ventana negra de Jugar.command y ábrelo de nuevo\npara que cada personaje se guarde en su propio archivo. Mientras tanto, solo la ranura 1 se guarda en archivo.');
    } else if (!hasServer() && !enNube()) {
      this.info.setText(nubeConfigurada() ? 'Sin cuenta: las partidas se guardan solo en este navegador.\nInicia sesión para guardarlas en la nube y jugar desde cualquier equipo.'
        : /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? 'Aviso: no se encontró el servidor del juego. Las partidas se guardan solo en este navegador.\nAbre el juego con Jugar.command para guardarlas en archivos.'
        : 'Las partidas se guardan solo en este navegador.');
    }

    // Cuenta (guardado en la nube)
    if (nubeConfigurada()) {
      const linea = (x, y, txt, color, fn) => { const t = this.add.text(x, y, txt, { fontFamily: FONT, fontSize: '12px', color }).setOrigin(0.5); if (fn) t.setInteractive({ useHandCursor: true }).on('pointerdown', fn); return t; };
      if (enNube()) {
        linea(400, 540, 'Cuenta: ' + (cuenta() ? cuenta().email : '') + ' · tus personajes se guardan en la nube', '#7fa88a');
        linea(740, 572, 'Cerrar sesión', '#667', () => { cerrarSesion(); this.scene.restart(); });
      } else {
        linea(400, 540, 'Iniciar sesión (guardar en la nube)', '#c8b070', async () => { await iniciarSesion(); this.scene.restart(); });
      }
    }

    // Respaldo manual del personaje elegido
    const small = (x, label, fn) => this.add.text(x, 572, label, { fontFamily: FONT, fontSize: '12px', color: '#667' }).setOrigin(0.5)
      .setInteractive({ useHandCursor: true }).on('pointerover', function () { this.setColor('#aab'); }).on('pointerout', function () { this.setColor('#667'); }).on('pointerdown', fn);
    if (getChar()) small(210, 'Exportar partida', () => exportSave());
    small(getChar() ? 530 : 400, 'Importar partida (a una ranura vacía)', async () => {
      const libre = getSlots().findIndex(c => !c);
      if (libre < 0) return this.info.setText('No hay ranuras libres: borra un personaje primero');
      elegirSlot(libre);
      if (await importSave()) this.scene.restart(); else this.info.setText('Archivo de partida no válido');
    });
  }
}
