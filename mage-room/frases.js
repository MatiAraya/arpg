'use strict';
/* Lo que dicen los personajes: Pergamino, el búho avaro, y los bosses mientras el mago avanza por su rift.
   Las frases están escritas por Gemini y elegidas por Matías; se sortean sin repetir la última. */
const BUHO_DICE = {
  llega: ['Pague primero. Luego hablamos de magia antigua.', 'No toque los tomos. Sus manos manchan el papel.', 'Cincuenta monedas por vistazo. Ni una pluma menos.', 'Otra visita. Espero que traiga oro y no excusas.', 'Los libros no se prestan. Solo se alquilan por segundos.', 'Acérquese. El conocimiento pesa menos que su bolsa.', 'No leo esto, pero sé cobrarlo muy bien.', 'Tiene cara de necesitar un milagro caro.', 'Bienvenido. Deje su dignidad y sus monedas aquí.', 'Si busca consejos gratis, pregúntele a una piedra.', 'Los antiguos murieron. Yo heredé el negocio.', 'Mi tiempo es oro. Literalmente cincuenta piezas.', 'Quédese quieto. El polvo de estos libros vale dinero.', '¿Viene a comprar o solo a calentar el aire?'],
  paga: ['Moneda honesta. Qué espectáculo tan conmovedor.', 'Trato hecho. Ahora a ver qué le toca.', 'Suena bien. El oro siempre tiene mejor voz.', 'Recibido. Abro la página que me da la gana.', 'Gracias por financiar mi jubilación en esta rama.', 'Cincuenta exactas. Se nota que sabe contar.', 'Pago aceptado. La suerte no viene incluida.', 'Ya es suyo el derecho a mirar. Elija una.', 'Qué rápido soltó el dinero. Me agrada usted.', 'Pase a mi nido. Aquí tiene su página.', 'Excelente inversión. Para mí, sobre todo.', 'Negocio cerrado. No se queje del resultado.', 'El tintineo me despierta el buen humor.', 'Justo a tiempo. Ya casi cerraba los ojos.', 'Dinero en garras, libro abierto. Así funciona esto.'],
  falta: ['Le falta oro. Me sobra indiferencia.', 'Aquí no se fía, ni siquiera a los valientes.', 'Sus bolsillos hacen eco. Vuelva cuando pesen.', 'Con eso no compra ni la portada.', 'No acepto promesas, plumas ni buenas intenciones.', 'Cincuenta es el precio. No es una sugerencia.', 'Qué lástima. El libro se queda cerrado.', 'Regrese cuando haya saqueado algo que valga.', 'La pobreza no es un elemento mágico.', 'Cuente mejor. O consiga un trabajo decente.', 'Sin cincuenta monedas, solo le vendo silencio.', 'Me ofende que me muestre tan poco.', 'Guarde esas migajas. Me dan sueño.', 'No soy una obra de caridad con alas.', 'Vaya a golpear monstruos. Luego hablamos de negocios.'],
  nueva: ['Vaya. Algo que todavía no sabía hacer.', 'Esto parece útil. Casi me arrepiento de venderlo.', 'Primera vez que ve esto. Disfrute la novedad.', 'Un truco fresco. Los antiguos sí sabían complicarse.', 'Buena mano. Aunque el mérito es del papel.', 'Algo inédito para usted. No se acostumbre.', 'Tinta vieja, poder nuevo. Tómelo y váyase.', 'Eso no estaba en su repertorio. Ahora sí.', 'Qué suerte. Salió algo que realmente sirve.', 'Un hechizo distinto. Intente no quemarse las cejas.', 'Por fin aprende algo. Ya era hora.', 'Mire eso. Hoy sí aprovechó las cincuenta monedas.', 'Nueva herramienta. A ver cuánto tarda en desperdiciarla.', 'No la conocía, ¿verdad? De nada.'],
  repetida: ['Otra vez la misma. El azar tiene sentido del humor.', 'Eso ya lo sabe. Qué pena por su oro.', 'Repetida. Al menos ahora la recordará mejor.', 'El libro insiste en ese truco. Yo solo cobro.', 'Doble ración de lo mismo. Mismo precio.', 'Qué coincidencia tan cara para usted.', 'Ya conoce esa página. Pague otra si quiere variar.', 'No cambio páginas por capricho del cliente.', 'Repaso obligatorio. Nadie dijo que esto fuera justo.', 'Mala suerte. Yo ya guardé las monedas.', 'La misma de antes. Me encantan los clientes constantes.', 'Eso ya es suyo. Considérelo un recordatorio costoso.', 'El destino se burla. Yo simplemente cobro comisión.', 'Qué terco es este libro. Y qué rentable.', 'Salió duplicada. Si protesta, le cobro por escuchar.'],
  dorada: ['La dorada. Qué día tan espantoso para mis finanzas.', 'Tómela rápido antes de que me arrepienta.', 'Me duele el pico solo de soltar esta hoja.', 'No la mire tanto. Ya me cuesta dársela.', 'La página dorada. Alguien allá arriba me odia.', 'Qué desperdicio de papel fino en sus manos.', 'Llévesela ya. Me arruina la vista verla partir.', 'Un hallazgo raro. Qué manera de arruinarme la tarde.', 'Suelto esto bajo protesta. Disfrute su golpe de suerte.', 'La guardé años y se la lleva así sin más.'],
  derrota: ['Vaya. Sobrevivió lo justo para volver a pagar.', 'Otra derrota. Mi negocio prospera gracias a su torpeza.', 'Lo dejaron hecho polvo. Qué bueno para mis ventas.', 'No fue su mejor intento. Pero su oro sirve igual.', 'Regresa entero, más o menos. A empezar de nuevo.', 'Perder sale caro. A mí me conviene muchísimo.', 'Qué caída tan elegante. ¿Quiere otra página?', 'Ese último golpe se escuchó hasta mi rama.', 'Volvió pronto. Señal de que nada salió bien.', 'La experiencia no se compra. Las páginas, sí.', 'Parece que el hielo o el fuego no bastaron.', 'Al menos no perdió la costumbre de venir aquí.', 'Qué terquedad tan admirable. Y tan lucrativa.', 'Respire hondo. Luego saque otras cincuenta monedas.'],
  jefe: ['Lo venció. Admito que aposté en su contra.', 'Regresa victorioso. Espero que el botín sea generoso.', 'Sobrevivió al jefe. Eso explica el olor a triunfo caro.', 'Buen trabajo. Ahora traiga las monedas que dejó caer.', 'Creí que no volvería. Me alegra haberme equivocado por negocio.', 'Un monstruo menos. Más presupuesto para mis libros.', 'Vaya sorpresa. Al final sí aprendió algo útil.', 'Viene con los bolsillos llenos. Pase, pase.', 'Ganó una batalla. Todavía le faltan páginas mejores.', 'Felicidades. El precio sigue siendo cincuenta monedas.', 'Vencer a ese bicho merece un gasto responsable.', 'No se confíe. Lo que sigue pega más fuerte.', 'Qué hazaña. Ahora gaste su recompensa donde corresponde.', 'Por fin alguien hace valer mi mercancía.', 'Se ve más fuerte. Y más solvente, espero.']
};
// Pergamino al recibir la moneda de un boss por primera vez
const MONEDA_DICE = {
  ogro: 'Una moneda con cadenas grabadas. Esto se acuñó antes que los pilares. ¡Démela! Digo... gracias.',
  bosque: 'Brilla sin sol. Qué insolencia tan hermosa. Es mía ahora, ¿verdad? Es mía.',
  pantano: 'Todavía está húmeda. No importa, el oro no se pudre. Démela, démela.',
  cruce: 'Tres marcas en una sola moneda. Imposible. Y, aun así, la voy a morder.',
  mago: 'La marca del viejo Magnus. Él nunca pagó una página, pero su moneda sí cae aquí.',
  guardia: 'Acuñada para pagar a un ejército que ya no existe. Yo sí la cobro.',
  golems: 'Pesa más que mi nido entero. Perfecto. La escondo bajo los libros.'
};
// Cada boss vencido por primera vez deja una hoja suelta del cuaderno de experimentos de Magnus; Pergamino la lee en voz alta (pistas de la historia)
const HOJA_DICE = {
  ogro: 'Y esta hoja suelta es del cuaderno de Magnus: «Cadena n.º 1. Ogchained duerme encadenado; los orcos son su compañía de práctica. No despertar.» Es suya. No la pierda.',
  bosque: 'Hoja suelta del cuaderno: «La semilla creció sin sol. Unsunny no es malo, solo cansado.» Magnus escribía como si hablara con alguien.',
  pantano: 'Hoja suelta, húmeda: «Humud se tragó la entrada del taller. Pidió un amigo. Le di un trozo de mi mente por error.» Ahora entiendo por qué el pantano me escupió.',
  cruce: 'Hoja suelta, rota en tres: «Los tres primeros no se llevaban. Hice uno solo con sus partes: Trifter. No salió bien.»',
  golems: 'Hoja suelta, pesada: «Goulem cuida la cantera. Cree que le robo piedras. Es verdad.»',
  guardia: 'Hoja suelta, con sello: «Hollowguard vigila la torre. Su lista de invitados es corta. Mi búho sí figura en ella.»',
  mago: 'La última hoja del cuaderno: «Si lees esto, no me busques en el espejo. Estoy dentro de lo que hice.» Fin del cuaderno.'
};
const MAGNUS_DICE = { 1: ['Qué amable. ¿Es esta la salida?', 'Un aprendiz. ¿Te debo dinero?', 'Camino, camino... ¿a dónde iba?'], 2: ['Otra vez tú. Me suenas de... un pájaro.', 'Siento algo. Pega más fuerte, a ver si recuerdo.', 'Ya sé quién eres. No sé cómo me llamo yo.'] };
const FRAGMENTOS = ['El maestro del hielo prometió detener el invierno eterno. Todavía sirve de estatua en el patio norte.', 'La hechicera del fuego dijo que dominaba la ceniza. Sus botas quedaron en su lugar, perfectamente tibias.', 'El sabio de la tierra movía montañas por capricho. Una tarde olvidó avisarle a la que tenía encima.', 'Dos magos discutieron si ganaba la lava o la escarcha. Aún sale vapor del cráter donde tenían su biblioteca.', 'El anciano del granizo perfeccionó un hechizo sin techo protector. Recogí su grimorio entre bloques de hielo rojo.', 'La archivista de la piedra juró volverse indestructible. Ahora sostiene el puente viejo y no cobra peaje.', 'El último piromante quiso encender un sol en su sótano. Las paredes brillaron tanto que nadie volvió a ver la puerta.', 'El consejo elemental juró compartir un hechizo definitivo. Al día siguiente solo quedaban siete capas y un silencio cómodo.', 'Un aprendiz de tierra cavó buscando el corazón del mundo. El suelo se cerró solo y me dejó sus libros arriba.', 'La maestra de la ventisca insistió en respirar aire puro de cumbre. Su bufanda seguía enredada en este tomo cuando lo encontré.'];

// Bosses: una voz por rift. entra, oleada, mini (cae su miniboss), puerta, baja (poca vida del mago), vuelve (ya lo venció antes)
const BOSS_DICE = {
  ogro: { nombre: 'Ogchained', sprite: 'ogro',
    entra: ['Olor a mago. Cuatro pilares crujen.', 'Otro con túnica. Hierro tiene hambre.', '¿Tú también? Magos siempre traen cadenas.', 'Pasos de mago. Piel fina. Bueno.'],
    oleada: ['¡Muerdan al mago! ¡Rompan sus huesos!', 'Vayan, perros. Traigan su bastón roto.', '¡Encima de él! ¡Cansarlo! ¡Aplastarlo!', 'Más carne para distraer tus chispas.'],
    mini: ['Tumbaste al grande. Hierro sigue firme.', 'Rompiste mi perro. Ahora vienes tú.', 'Bah. Carne blanda cayó. Yo no.', 'Qué fuerte el maguito. Pilares tiemblan.'],
    puerta: ['Abre. Ayúdame a partir estos pilares.', 'Por fin cerca. Cadena alcanza allá.', 'Cruza. Te arranco manos de mago.', 'Detrás de esa puerta. Hierro espera.'],
    baja: ['Sangras bonito. Igual que los primeros.', 'Apenas caminas. Ven, termina de romperte.', 'Te tiemblan manos. Magia se apaga.', 'Hueles a rojo. Ya casi caes.'],
    vuelve: ['¿Otra vez tú? Cadenas volvieron. Rabia también.', 'Me ataste de nuevo. Pagarás doble.', 'Conozco tu olor. Hoy rompo pilares.', 'Volviste, mago. Este cuello aún recuerda.'] },
  bosque: { nombre: 'Unsunny', sprite: 'unsunny',
    entra: ['Baja el ritmo. Aquí no hay sol.', 'Bienvenido abajo. La tierra guarda tu cama.', 'Qué ruido traes. Ven a mi sombra.', 'Nadie sube después. Es tan tranquilo aquí.'],
    oleada: ['Deja que te abracen. Te ves cansado.', 'Mis brotes te buscan. No corras tanto.', 'Escucha las raíces. Quieren acunarte un poco.', 'Quédate quieto. El musgo te cubrirá suave.'],
    mini: ['Podaste una rama. Crecerán dos más oscuras.', 'Qué prisa tienes por llegar al fondo.', 'Lo devolviste al barro. Pronto lo seguirás.', 'Tanta fuerza gastada. Pronto necesitarás dormir.'],
    puerta: ['Ya llegaste. Siéntate bajo mis hojas negras.', 'Abre despacio. La sombra ya está tibia.', 'Suelta tu magia. Aquí solo toca descansar.', 'Entra sin miedo. Mis raíces te sostendrán.'],
    baja: ['Pesan tus párpados. Recuéstate en el barro.', 'Qué respiración tan corta. Ven a descansar.', 'Ya hiciste bastante. Deja caer las rodillas.', 'La tierra te llama. Cierra los ojos.'],
    vuelve: ['Volviste abajo. Sabía que extrañarías mi sombra.', 'Cortaste el tronco. La raíz nunca muere.', 'Otra vez aquí. Tu lugar sigue tibio.', 'Nadie olvida esta calma. Ven de nuevo.'] },
  pantano: { nombre: 'Humud', sprite: 'humud',
    entra: ['¡Hola, amigo piel! ¿Traes buenos codos?', 'Qué lindo sombrero tienes en las rodillas.', 'Bienvenido al taller. Yo también respiro piernas.', '¡Oh, otro humano! Agita tu hígado conmigo.'],
    oleada: ['¡Mis amigos quieren estrechar tus pulmones!', 'Juega con ellos. Usa tus lindos dientes.', '¡Miren, expedición! ¡Corran con las orejas!'],
    mini: ['¡Oye! Rompiste mi muñeco de lodo grande.', 'Se le cayeron las uñas del pecho.', 'Qué grosero eres. Así no saludan humanos.', 'Uy, se derritió. ¿Me prestas tus costillas?'],
    puerta: ['¡Pasa! Tengo té de botas y musgo.', 'Qué cerca estás. Hueles a cejas frescas.', 'Abre la puerta. Quiero probar tus tobillos.'],
    baja: ['Te sale jugo rojo por las costillas.', '¡Cuidado! Se te despegan las rodillas.', 'Pareces cansado. ¿Te duele el pelo hoy?', 'Qué blandito estás. Listo para la mochila.'],
    vuelve: ['El pajarito que escupí sabía a papel. ¡Quiero otro!', '¡Volviste! Me faltan dos dedos tuyos todavía.', 'Hola de nuevo, cara de bota rota.', 'Antes me secaste. ¡Ahora traje más charco!', '¡Amigo! Regresaste a prestarme tu cuello.'] },
  golems: { nombre: 'Goulem', sprite: 'goulem',
    entra: ['Traes polvo mío en las botas.', 'Ladrón. Devuélveme cada guijarro que pisas.', 'Esas losas son mías. No las toques.', 'Oigo picos. Oigo robo. Ya voy.'],
    oleada: ['Quítenle la grava. Toda es mía.', 'Piedras, cobren lo que nos arrancaron.', 'Aplasten al ladrón. Recuperen la cantera.', 'Rueden hacia él. No dejen deuda.'],
    mini: ['Rompiste un bloque. Ahora me debes más.', 'Hiciste escombro. Tendré que juntarlo todo.', 'Cada grieta se paga con tu peso.', 'Tumbaste mi granito. Sigo en pie.'],
    puerta: ['No cruces. Ese umbral también es mío.', 'Por fin te alcanzo. Vacía tus bolsillos.', 'Detrás de esta losa reclamo mi deuda.', 'Entra, ladrón. Dejarás aquí cada piedra.'],
    baja: ['Te agrietaste. La carne cede primero.', 'Ya pesas menos. Pronto serás grava.', 'Estás roto. La roca nunca cede.', 'Un golpe más y saldas la cuenta.'],
    vuelve: ['Me desarmaste. Me volví a juntar.', 'Otra vez tú. Aún debes piedras.', 'Aunque me partas, siempre vuelvo entero.', 'Volviste a mi cantera. Pagarás hoy.'] },
  guardia: { nombre: 'Hollowguard', sprite: 'jefe_cripta',
    entra: ['Alto. El búho sí figura en la lista; tú no.', 'Alto. Presenta tu salvoconducto de inmediato.', 'Zona restringida. No figuras en la lista.', 'Acceso denegado. Da media vuelta ahora.'],
    oleada: ['¡Escuadrón, contengan al intruso sin demora!', '¡Formación cerrada! Nadie cruza este perímetro.', 'Fuerza autorizada. El protocolo exige neutralizarte.'],
    mini: ['Sargento caído. Solicito refuerzos al cuartel.', 'Has abatido a un oficial. Falta grave.', 'Unidad perdida. Mantengo posición por orden expresa.'],
    puerta: ['Ni un paso más. Custodio esta puerta.', 'Alto ahí. No tienes autorización de paso.', 'Sigo de guardia. El relevo llegará pronto.'],
    baja: ['Estás herido. Ríndete y acata el arresto.', 'Depón el arma. Tu estado es crítico.', 'Infractor debilitado. Entrégate según el reglamento.', 'Bajas la guardia. Solicito tu rendición formal.'],
    vuelve: ['Reincidente detectado. Reanudo protocolo de expulsión.', 'La armadura cayó. La consigna permanece intacta.', 'Otra infracción tuya. Aún espero el relevo.', 'Regresas sin permiso. Sigo cumpliendo mis órdenes.'] },
  mago: { nombre: 'Magnus', sprite: 'magnus_hielo',
    entra: ['Qué técnica tan torpe. ¿Quién eres tú?', 'Yo fundé tu escuela... o la quemé.', 'Ah, un colega. Iba a insultarte... bah.', 'Entraste al Rift. Recuérdame cómo se salía.'],
    oleada: ['Observa mi teoría sobre... atáquenlo ya.', 'Invoco el séptimo círculo de... lo olvidé.', 'Qué ejercicio tan elemental. ¿Cómo se llamaba?', 'Despacha a esos. Estaba citando un axioma.'],
    mini: ['Destruiste mi mejor... ¿qué experimento era ese?', 'Aceptable, aprendiz. Aunque olvidaste la tercera ley.', 'Qué grosería. Justo iba a anotar algo.', 'Lo venciste. Igual no recordaba su nombre.'],
    puerta: ['Toca antes de entrar. ¿Era mi despacho?', 'Llegas tarde a cátedra. Siéntate... no, pelea.', 'Mi puerta. ¿O era la salida? Entra.', 'Por fin alguien culto. ¿O eras vulgar?'],
    baja: ['Tu postura decae. Como mi... ¿qué decía?', 'Qué agonía tan ordinaria. Esperaba más rigor.', 'Sangras sobre mi tesis. ¿Cuál era?', 'Te apagas rápido. Igual que... ah, olvídalo.'],
    vuelve: ['¿Ya nos vimos? Tu mediocridad me suena.', 'Me superaste antes... seguramente fue un sueño.', 'Otra vez aquí. ¿Trajiste la llave, muchacho?', 'Juraría que te reprobé ayer. Qué confusión.'] },
  cruce: { nombre: 'Trifter', sprite: 'ogro',
    entra: ['Olor a mago. Hola, codo. Duerme.', 'Descansa abajo. ¡HIERRO! Traes lindas rodillas.', '¡Otro con túnica! Sombra tibia... dame orejas.', 'Bienvenido, piel. Cuatro pilares... raíces te llaman.'],
    oleada: ['¡Muerdan! Duerme suave... ¡dales tus pulmones!', 'Mis brotes... ¡APLASTAR! Juega con tus dientes.', 'Corran con codos. Raíces rompen tu bastón.', '¡Encima! Quédate quieto... abre bien el hígado.'],
    mini: ['¡Perro roto! Podaste ramas... préstame tus costillas.', 'Carne blanda cayó. Barro tibio... qué grosero.', 'Rompiste mi muñeco. ¡PILARES! Pronto dormirás tú.', 'Bah, maguito. Crecerán raíces... se cayeron uñas.'],
    puerta: ['¡ABRE! Sombra espera... tengo té de botas.', 'Cruza despacio. ¡ARRANCO MANOS! Hueles a cejas.', 'Pasa sin miedo. Hierro quiere tus tobillos.'],
    baja: ['Sangras bonito. Cierra ojos... gotea jugo rojo.', 'Te apagas. Recuéstate... ¡SE DESPEGAN TUS RODILLAS!', 'Hueles a rojo. Descansa... cabes en mochila.', 'Ven a romperte. Tierra llama... ¿duele pelo?'],
    vuelve: ['¡OTRA VEZ! Raíz vive... faltan tus dedos.', '¡Tu olor! Ven a dormir, amigo bota.', 'Volviste, mago. Lugar tibio... préstame tu cuello.', '¡RABIA! Nunca muere... ¡ahora traje más charco!'] }
};

// Sortea una frase sin repetir la última de ese grupo
const _ULTIMA = {};
const frasePara = (clave, lista) => { if (!lista?.length) return ''; let i = Math.floor(Math.random() * lista.length); if (lista.length > 1 && i === _ULTIMA[clave]) i = (i + 1 + Math.floor(Math.random() * (lista.length - 1))) % lista.length; _ULTIMA[clave] = i; return lista[i]; };
const fraseBuho = k => frasePara('b' + k, BUHO_DICE[k]);

// El boss habla mientras el mago avanza: una frase corta con su cara, sin pausar la pelea
let DICHO = null, PAGO_DICE = '';
function bossDice(momento) {
  if (typeof RUN === 'undefined' || !RUN || RUN.cerrada || !BOSS_DICE[RUN.tema]) return;
  if (DICHO && DICHO.t > 0 && momento !== 'puerta' && momento !== 'entra') return;
  const B = BOSS_DICE[RUN.tema], m = momento === 'entra' && PARTIDA.vencidos?.[RUN.tema] ? 'vuelve' : momento;
  DICHO = { b: B, txt: frasePara(RUN.tema + m, B[m]), t: 4.2, t0: 4.2 }; retratoBoss(B);
}
const RETRATOS = {};
function retratoBoss(B) {
  if (RETRATOS[B.sprite]) return RETRATOS[B.sprite];
  const o = { img: new Image(), ok: false, hoja: typeof HOJAS !== 'undefined' && HOJAS[B.sprite] }; RETRATOS[B.sprite] = o;
  o.img.onload = () => { o.ok = true; }; o.img.onerror = () => { if (!o.hoja && !o.otra) { o.otra = true; o.img.src = `sprites/${B.sprite}.png`; } }; o.img.src = o.hoja ? `sprites/${B.sprite}.png` : `sprites/${B.sprite}_walk.png`;
  return o;
}
function tickDicho(dt) { if (DICHO && DICHO.t > 0) DICHO.t -= dt; }
function pintaDichoBoss() {
  const D = DICHO; if (!D || D.t <= 0) return; const a = Math.min(1, D.t / .5, (D.t0 - D.t) / .25), R = retratoBoss(D.b), col = (typeof RUNS !== 'undefined' && RUNS[RUN?.tema]?.color) || '#c8b27a';
  const h = 30, w = Math.min(VW - 40, 720), x = VW / 2 - w / 2, y = 64;
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(14,11,8,.86)'; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, w, h, 8); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.roundRect(x + 3, y + 3, 24, 24, 5); g.clip(); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 3, y + 3, 24, 24);
  if (R.ok) { g.imageSmoothingEnabled = false; let sw, sh, sx = 0, sy = 0; if (R.hoja) { [sw, sh] = R.hoja; } else { sw = R.img.width / 9; sh = R.img.height / 4; sy = sh * 2; } const k = Math.min(24 / sw, 24 / sh); g.drawImage(R.img, sx, sy, sw, sh, x + 15 - sw * k / 2, y + 27 - sh * k, sw * k, sh * k); }
  g.restore(); texto(D.b.nombre, x + 34, y + 19, 12, col, 'left'); const nx = x + 34 + g.measureText(D.b.nombre).width + 10; let tam = 14; texto(D.txt, -9999, -9999, tam, '#000'); while (tam > 10 && g.measureText(D.txt).width > x + w - 8 - nx) { tam--; g.font = g.font.replace(/\d+px/, tam + 'px'); } let tx = D.txt; while (tx.length > 8 && g.measureText(tx).width > x + w - 8 - nx) tx = tx.slice(0, -2).trimEnd() + '…'; texto(tx, nx, y + 20, tam, '#f1e8d0', 'left'); g.restore();
}
