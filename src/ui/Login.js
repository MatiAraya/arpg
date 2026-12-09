// ===== Pantalla de cuenta (entrar / crear cuenta / jugar sin cuenta) =====
// Es un formulario HTML encima del juego: así el teclado del celular funciona sin trucos.
import { entrar, crearCuenta, recuperarClave, cambiarClave, tokenDeRecuperacion } from '../nube.js';

const CSS = `
#login { position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; background: rgba(8,8,12,0.94); font-family: monospace; overflow: auto; }
#login .caja { width: min(360px, 88vw); padding: 22px 24px; background: #15151d; border: 2px solid #44445a; color: #d8d8e0; }
#login h1 { margin: 0 0 4px; font-size: 26px; text-align: center; letter-spacing: 2px; }
#login p { margin: 6px 0 14px; font-size: 12px; color: #8a8aa0; text-align: center; line-height: 1.4; }
#login input { width: 100%; box-sizing: border-box; margin: 4px 0 10px; padding: 10px; font: 16px system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif; background: #0d0d13; color: #fff; border: 1px solid #555570; -webkit-user-select: text; user-select: text; }
#login button { width: 100%; padding: 10px; margin-top: 6px; font: 15px system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif; color: #e8e8f0; background: #23232f; border: 2px solid #8a8aa8; cursor: pointer; }
#login button.prim { border-color: #c8b070; }
#login button:disabled { opacity: 0.5; }
#login .fila { display: flex; gap: 8px; } #login .fila button { flex: 1; }
#login .msg { min-height: 18px; font-size: 12px; color: #e0b060; text-align: center; margin-top: 10px; line-height: 1.4; }
#login a { color: #8a8aa8; font-size: 12px; cursor: pointer; text-decoration: underline; }
#login .clave { position: relative; } #login .clave input { padding-right: 70px; }
#login .clave a { position: absolute; right: 10px; top: 15px; }
#login .pie { display: flex; justify-content: space-between; margin-top: 14px; }
`;

let estiloPuesto = false;
function armar(html) {
  if (!estiloPuesto) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); estiloPuesto = true; }
  const d = document.createElement('div'); d.id = 'login'; d.innerHTML = '<div class="caja">' + html + '</div>';
  document.body.appendChild(d);
  return d;
}

// Resuelve 'cuenta' (sesión iniciada) o 'local' (jugar sin cuenta, solo en este equipo)
export function pedirCuenta() {
  const tokRec = tokenDeRecuperacion();
  if (tokRec) return nuevaClave(tokRec);
  return new Promise(resolve => {
    const d = armar(`
      <h1>ARPG</h1>
      <p>Entra con tu cuenta para que tus personajes se guarden en la nube y sigan contigo en el celular o en otro computador.</p>
      <input id="lg-correo" type="email" placeholder="Correo" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="email">
      <div class="clave"><input id="lg-clave" type="password" placeholder="Contraseña (mínimo 6)" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false"><a id="lg-ver">ver</a></div>
      <div class="fila"><button class="prim" id="lg-entrar">Entrar</button><button id="lg-crear">Crear cuenta</button></div>
      <div class="msg" id="lg-msg"></div>
      <div class="pie"><a id="lg-olvide">Olvidé mi contraseña</a><a id="lg-local">Jugar sin cuenta</a></div>`);
    const $ = id => d.querySelector('#' + id), msg = t => { $('lg-msg').textContent = t; };
    const datos = () => ({ correo: $('lg-correo').value.trim().toLowerCase(), clave: $('lg-clave').value });   // el celular suele poner mayúscula inicial en el correo
    const ocupado = b => d.querySelectorAll('button').forEach(x => x.disabled = b);
    const listo = r => { d.remove(); resolve(r); };
    const accion = async fn => {
      const { correo, clave } = datos();
      if (!correo || !clave) return msg('Escribe tu correo y una contraseña.');
      ocupado(true); msg('Conectando…');
      try { await fn(correo, clave); } catch (e) { msg(e.message); } finally { ocupado(false); }
    };
    $('lg-entrar').onclick = () => accion(async (c, k) => { await entrar(c, k); listo('cuenta'); });
    $('lg-crear').onclick = () => accion(async (c, k) => {
      if (k.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
      const u = await crearCuenta(c, k);
      if (u) listo('cuenta');
      else msg('Cuenta creada. Te llegó un correo para confirmarla: ábrelo y luego vuelve aquí y pulsa "Entrar".');
    });
    $('lg-clave').addEventListener('keydown', e => { if (e.key === 'Enter') $('lg-entrar').click(); });
    $('lg-olvide').onclick = async () => {
      const { correo } = datos();
      if (!correo) return msg('Escribe tu correo arriba y vuelve a pulsar aquí.');
      try { await recuperarClave(correo); msg('Te enviamos un correo con un enlace para poner una contraseña nueva.'); } catch (e) { msg(e.message); }
    };
    $('lg-local').onclick = () => listo('local');
    $('lg-ver').onclick = () => { const c = $('lg-clave'), ver = c.type === 'password'; c.type = ver ? 'text' : 'password'; $('lg-ver').textContent = ver ? 'ocultar' : 'ver'; };
    setTimeout(() => $('lg-correo').focus(), 50);
  });
}

function nuevaClave(token) {
  return new Promise(resolve => {
    const d = armar(`
      <h1>Nueva contraseña</h1>
      <p>Escribe la contraseña nueva para tu cuenta.</p>
      <input id="lg-clave" type="password" placeholder="Contraseña nueva (mínimo 6)" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false">
      <button class="prim" id="lg-ok">Guardar</button>
      <div class="msg" id="lg-msg"></div>`);
    const $ = id => d.querySelector('#' + id);
    $('lg-ok').onclick = async () => {
      const k = $('lg-clave').value;
      if (k.length < 6) { $('lg-msg').textContent = 'Mínimo 6 caracteres.'; return; }
      try {
        await cambiarClave(token, k);
        history.replaceState(null, '', location.pathname + location.search);
        d.remove();
        resolve(pedirCuenta());   // ahora entra con la clave nueva
      } catch (e) { $('lg-msg').textContent = e.message; }
    };
  });
}
