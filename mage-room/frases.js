'use strict';
/* Lo que dicen los personajes: Pergamino, el búho avaro, y los bosses mientras el mago avanza por su rift.
   Las frases están escritas por Gemini y elegidas por Matías; se sortean sin repetir la última. */
const BUHO_DICE = {
  llega: ["Pague primero. Luego hablamos de su hermano.", "No toque los tomos. Sus manos manchan el papel.", "Cincuenta monedas por vistazo. Ni una pluma menos.", "Otra visita. Espero que traiga oro y no excusas.", "Los libros no se prestan. Solo se alquilan por segundos.", "Acérquese. El conocimiento pesa menos que su bolsa.", "No lanzo hechizos, pero sé cobrarlos muy bien.", "Tiene cara de necesitar un milagro caro.", "Bienvenido. Deje su dignidad y sus monedas aquí.", "Si busca consejos gratis, pregúntele a una piedra.", "Su hermano desapareció. Yo quedé a cargo del negocio.", "Mi tiempo es oro. Literalmente cincuenta piezas.", "Quédese quieto. El polvo de estos libros vale dinero.", "¿Viene a comprar o solo a calentar el aire?"],
  paga: ["Moneda honesta. Qué espectáculo tan conmovedor.", "Trato hecho. Ahora a ver qué le toca.", "Suena bien. El oro siempre tiene mejor voz.", "Recibido. Abro la página que me da la gana.", "Gracias por financiar mi jubilación en esta rama.", "Cincuenta exactas. Se nota que sabe contar.", "Pago aceptado. La suerte no viene incluida.", "Ya es suyo el derecho a mirar. Elija una.", "Qué rápido soltó el dinero. Me agrada usted.", "Pase a mi nido. Aquí tiene su página.", "Excelente inversión. Para mí, sobre todo.", "Negocio cerrado. No se queje del resultado.", "El tintineo me despierta el buen humor.", "Justo a tiempo. Ya casi cerraba los ojos.", "Dinero en garras, libro abierto. Así funciona esto."],
  falta: ["Le falta oro. Me sobra indiferencia.", "Aquí no se fía, ni siquiera a los valientes.", "Sus bolsillos hacen eco. Vuelva cuando pesen.", "Con eso no compra ni la portada.", "No acepto promesas, plumas ni buenas intenciones.", "Cincuenta es el precio. No es una sugerencia.", "Qué lástima. El libro se queda cerrado.", "Regrese cuando haya saqueado algo que valga.", "La pobreza no es un elemento mágico.", "Cuente mejor. O consiga un trabajo decente.", "Sin cincuenta monedas, solo le vendo silencio.", "Me ofende que me muestre tan poco.", "Guarde esas migajas. Me dan sueño.", "No soy una obra de caridad con alas.", "Vaya a golpear monstruos. Luego hablamos de negocios."],
  nueva: ["Vaya. Algo que todavía no sabía hacer.", "Esto parece útil. Casi me arrepiento de venderlo.", "Primera vez que ve esto. Disfrute la novedad.", "Un truco fresco. Su hermano sí sabía complicarse.", "Buena mano. Aunque el mérito es del papel.", "Algo inédito para usted. No se acostumbre.", "Tinta vieja, poder nuevo. Tómelo y váyase.", "Eso no estaba en su repertorio. Ahora sí.", "Qué suerte. Salió algo que realmente sirve.", "Un hechizo distinto. Intente no quemarse las cejas.", "Por fin aprende algo. Ya era hora.", "Mire eso. Hoy sí aprovechó las cincuenta monedas.", "Nueva herramienta. A ver cuánto tarda en desperdiciarla.", "No la conocía, ¿verdad? De nada."],
  repetida: ["Otra vez la misma. El azar tiene sentido del humor.", "Eso ya lo sabe. Qué pena por su oro.", "Repetida. Al menos ahora la recordará mejor.", "El libro insiste en ese truco. Yo solo cobro.", "Doble ración de lo mismo. Mismo precio.", "Qué coincidencia tan cara para usted.", "Ya conoce esa página. Pague otra si quiere variar.", "No cambio páginas por capricho del cliente.", "Repaso obligatorio. Nadie dijo que esto fuera justo.", "Mala suerte. Yo ya guardé las monedas.", "La misma de antes. Me encantan los clientes constantes.", "Eso ya es suyo. Considérelo un recordatorio costoso.", "El destino se burla. Yo simplemente cobro comisión.", "Qué terco es este libro. Y qué rentable.", "Salió duplicada. Si protesta, le cobro por escuchar."],
  dorada: ["La dorada. Qué día tan espantoso para mis finanzas.", "Tómela rápido antes de que me arrepienta.", "Me duele el pico solo de soltar esta hoja.", "No la mire tanto. Ya me cuesta dársela.", "La página dorada. Alguien allá arriba me odia.", "Qué desperdicio de papel fino en sus manos.", "Llévesela ya. Me arruina la vista verla partir.", "Un hallazgo raro. Qué manera de arruinarme la tarde.", "Suelto esto bajo protesta. Disfrute su golpe de suerte.", "La guardé años y se la lleva así sin más."],
  derrota: ["Vaya. Sobrevivió lo justo para volver a pagar.", "Otra derrota. Mi negocio prospera gracias a su torpeza.", "Lo dejaron hecho polvo. Qué bueno para mis ventas.", "No fue su mejor intento. Pero su oro sirve igual.", "Regresa entero, más o menos. A empezar de nuevo.", "Perder sale caro. A mí me conviene muchísimo.", "Qué caída tan elegante. ¿Quiere otra página?", "Ese último golpe se escuchó hasta mi rama.", "Volvió pronto. Señal de que nada salió bien.", "La experiencia no se compra. Las páginas, sí.", "Parece que el hielo o el fuego no bastaron.", "Al menos no perdió la costumbre de venir aquí.", "Qué terquedad tan admirable. Y tan lucrativa.", "Respire hondo. Luego saque otras cincuenta monedas."],
  jefe: ["Lo venció. Admito que aposté en su contra.", "Regresa victorioso. Espero que el botín sea generoso.", "Sobrevivió al jefe. Eso explica el olor a triunfo caro.", "Buen trabajo. Ahora traiga las monedas que dejó caer.", "Creí que no volvería. Me alegra haberme equivocado por negocio.", "Un monstruo menos. Más presupuesto para mis libros.", "Vaya sorpresa. Al final sí aprendió algo útil.", "Viene con los bolsillos llenos. Pase, pase.", "Ganó una batalla. Todavía le faltan páginas mejores.", "Felicidades. El precio sigue siendo cincuenta monedas.", "Vencer a ese bicho merece un gasto responsable.", "No se confíe. Lo que sigue pega más fuerte.", "Qué hazaña. Ahora gaste su recompensa donde corresponde.", "Por fin alguien hace valer mi mercancía.", "Se ve más fuerte. Y más solvente, espero."]
};
// Pergamino al recibir la moneda de un boss por primera vez
const MONEDA_DICE = {
  ogro: "Una moneda con cadenas grabadas. Algo me suena de esto... ¡Démela! Digo... gracias.",
  bosque: "Brilla sin sol. Qué insolencia tan hermosa. Es mía ahora, ¿verdad? Es mía.",
  pantano: "Todavía está húmeda. No importa, el oro no se pudre. Démela, démela.",
  cruce: "Tres marcas en una sola moneda. Imposible. Y, aun así, la voy a morder.",
  mago: "El sello de su hermano. Magnus nunca pagó una página, pero su moneda sí cae aquí.",
  guardia: "Acuñada para el guardia que Magnus puso en su torre. Él no cobra sueldo; yo sí.",
  golems: "Pesa más que mi nido entero. Perfecto. La escondo bajo los libros.",
  fundicion: "¡Ay, quema! Oro recién fundido del horno de Magnus. No importa, mis garras aguantan. ¡Démela ya!",
  camara: "¡Brrr! Se me pega al pico de tan fría. Su hermano congeló hasta el oro. Igual vale; démela.",
  geoda: "¡Oro con cristal incrustado! El único experimento rentable de Magnus. No la mire tanto, ya es mía."
};
// Cada boss vencido por primera vez deja una hoja suelta del cuaderno de experimentos de Magnus; Pergamino la lee en voz alta (pistas de la historia)
const HOJA_DICE = {
  ogro: "Y esta hoja es del cuaderno de su hermano: «Ensayo n.º 1. Encadené a Ogchained a cuatro pilares; los orcos lo entretienen. No despertar.» Es suya. No la pierda.",
  bosque: "Hoja del cuaderno: «Planté una semilla sin sol para probar el Rift. Unsunny no es malo, solo cansado.» Magnus escribía como si le hablara a usted.",
  pantano: "Hoja suelta, húmeda: «Animé el barro del Rift y Humud pidió compañía. Le di un trozo de mi mente por error.» Qué desorden dejó su hermano.",
  cruce: "Hoja suelta, rota en tres: «Los tres primeros no se llevaban. Hice uno solo con sus partes: Trifter. No salió bien.»",
  golems: "Hoja suelta, pesada: «Armé a Goulem con rocas del Rift para cargar piedra. Ahora cree que le robo. Es verdad.»",
  guardia: "Hoja suelta, con sello: «Forjé a Hollowguard para vigilar mi torre. Mi búho figura en la lista; olvidé anotar a mi hermano.»",
  mago: "Última hoja, con la tinta fresca: «Experimento terminado. Resultado: tengo un hermano muy terco. No repetir... hasta el lunes.»",
  fundicion: "Hoja suelta, chamuscada: «Quise hacer una fragua portátil para la pieza. Se comió mis llamas y cobró vida: Fornax. Nota: traer hielo.» Con razón olía a carbón.",
  camara: "Hoja suelta, tiesa de escarcha: «Congelé un brebaje inestable para que no estallara. El frío tomó forma: Crioth. Si se suelta, usar fuego.» Siempre dejaba todo abierto.",
  geoda: "Hoja suelta, llena de polvo brillante: «Prensé tierra del Rift para pagarle al búho. Salió Geodon. Ya me cuesta recordar tu nombre, hermano.» ¿Pagarme? Qué milagro."
};
const MAGNUS_DICE = {"1": ["Oye, tu cara me suena mucho... ¿llevas puesta mi túnica?", "¿Esta puerta da a la pieza? Llevo horas dando vueltas.", "Perdón, ¿te debo dinero? Siento que siempre te debo algo.", "Qué raro... peleas igual que alguien que conozco de casa."], "2": ["Otra vez tú. Me suenas de la pieza... y de un búho avaro.", "Espera... crecimos juntos, ¿verdad? Pega más fuerte, a ver.", "¡Ya sé! Eres mi hermano. Solo me falta recordar por qué peleo.", "¿Traes la llave de la pieza? Juraría que te la dejé a ti."]};
const FRAGMENTOS = ['El maestro del hielo prometió detener el invierno eterno. Todavía sirve de estatua en el patio norte.', 'La hechicera del fuego dijo que dominaba la ceniza. Sus botas quedaron en su lugar, perfectamente tibias.', 'El sabio de la tierra movía montañas por capricho. Una tarde olvidó avisarle a la que tenía encima.', 'Dos magos discutieron si ganaba la lava o la escarcha. Aún sale vapor del cráter donde tenían su biblioteca.', 'El anciano del granizo perfeccionó un hechizo sin techo protector. Recogí su grimorio entre bloques de hielo rojo.', 'La archivista de la piedra juró volverse indestructible. Ahora sostiene el puente viejo y no cobra peaje.', 'El último piromante quiso encender un sol en su sótano. Las paredes brillaron tanto que nadie volvió a ver la puerta.', 'El consejo elemental juró compartir un hechizo definitivo. Al día siguiente solo quedaban siete capas y un silencio cómodo.', 'Un aprendiz de tierra cavó buscando el corazón del mundo. El suelo se cerró solo y me dejó sus libros arriba.', 'La maestra de la ventisca insistió en respirar aire puro de cumbre. Su bufanda seguía enredada en este tomo cuando lo encontré.'];

// Bosses: una voz por rift. entra, oleada, mini (cae su miniboss), puerta, baja (poca vida del mago), vuelve (ya lo venció antes)
const BOSS_DICE = {
  ogro: { nombre: "Ogchained", sprite: "ogro",
    entra: ["Olor a mago. Cuatro pilares crujen.", "Otro con túnica. Hierro tiene hambre.", "¿Tú también? Magos siempre traen cadenas.", "Pasos de mago. Piel fina. Bueno."],
    oleada: ["¡Muerdan al mago! ¡Rompan sus huesos!", "Vayan, perros. Traigan su bastón roto.", "¡Encima de él! ¡Cansarlo! ¡Aplastarlo!", "Más carne para distraer tus chispas."],
    mini: ["Tumbaste al grande. Hierro sigue firme.", "Rompiste mi perro. Ahora vienes tú.", "Bah. Carne blanda cayó. Yo no.", "Qué fuerte el maguito. Pilares tiemblan."],
    puerta: ["Abre. Ayúdame a partir estos pilares.", "Por fin cerca. Cadena alcanza allá.", "Cruza. Te arranco manos de mago.", "Detrás de esa puerta. Hierro espera."],
    baja: ["Sangras bonito. Igual que el otro mago.", "Apenas caminas. Ven, termina de romperte.", "Te tiemblan manos. Magia se apaga.", "Hueles a rojo. Ya casi caes."],
    vuelve: ["¿Otra vez tú? Cadenas volvieron. Rabia también.", "Me ataste de nuevo. Pagarás doble.", "Conozco tu olor. Hoy rompo pilares.", "Volviste, mago. Este cuello aún recuerda."] },
  bosque: { nombre: "Unsunny", sprite: "unsunny",
    entra: ["Baja el ritmo. Aquí no hay sol.", "Bienvenido abajo. La tierra guarda tu cama.", "Qué ruido traes. Ven a mi sombra.", "Nadie sube después. Es tan tranquilo aquí."],
    oleada: ["Deja que te abracen. Te ves cansado.", "Mis brotes te buscan. No corras tanto.", "Escucha las raíces. Quieren acunarte un poco.", "Quédate quieto. El musgo te cubrirá suave."],
    mini: ["Podaste una rama. Crecerán dos más oscuras.", "Qué prisa tienes por llegar al fondo.", "Lo devolviste al barro. Pronto lo seguirás.", "Tanta fuerza gastada. Pronto necesitarás dormir."],
    puerta: ["Ya llegaste. Siéntate bajo mis hojas negras.", "Abre despacio. La sombra ya está tibia.", "Suelta tu magia. Aquí solo toca descansar.", "Entra sin miedo. Mis raíces te sostendrán."],
    baja: ["Pesan tus párpados. Recuéstate en el barro.", "Qué respiración tan corta. Ven a descansar.", "Ya hiciste bastante. Deja caer las rodillas.", "La tierra te llama. Cierra los ojos."],
    vuelve: ["Volviste abajo. Sabía que extrañarías mi sombra.", "Cortaste el tronco. La raíz nunca muere.", "Otra vez aquí. Tu lugar sigue tibio.", "Nadie olvida esta calma. Ven de nuevo."] },
  pantano: { nombre: "Humud", sprite: "humud",
    entra: ["¡Hola, amigo piel! ¿Traes buenos codos?", "Qué lindo sombrero tienes en las rodillas.", "Bienvenido al charco. Yo también respiro piernas.", "¡Oh, otro humano! Agita tu hígado conmigo."],
    oleada: ["¡Mis amigos quieren estrechar tus pulmones!", "Juega con ellos. Usa tus lindos dientes.", "¡Miren, expedición! ¡Corran con las orejas!"],
    mini: ["¡Oye! Rompiste mi muñeco de lodo grande.", "Se le cayeron las uñas del pecho.", "Qué grosero eres. Así no saludan humanos.", "Uy, se derritió. ¿Me prestas tus costillas?"],
    puerta: ["¡Pasa! Tengo té de botas y musgo.", "Qué cerca estás. Hueles a cejas frescas.", "Abre la puerta. Quiero probar tus tobillos."],
    baja: ["Te sale jugo rojo por las costillas.", "¡Cuidado! Se te despegan las rodillas.", "Pareces cansado. ¿Te duele el pelo hoy?", "Qué blandito estás. Listo para la mochila."],
    vuelve: ["El otro mago sabía a tinta y barro. ¡Quiero otro!", "¡Volviste! Me faltan dos dedos tuyos todavía.", "Hola de nuevo, cara de bota rota.", "Antes me secaste. ¡Ahora traje más charco!", "¡Amigo! Regresaste a prestarme tu cuello."] },
  golems: { nombre: "Goulem", sprite: "goulem",
    entra: ["Traes polvo mío en las botas.", "Ladrón. Devuélveme cada guijarro que pisas.", "Esas losas son mías. No las toques.", "Oigo picos. Oigo robo. Ya voy."],
    oleada: ["Quítenle la grava. Toda es mía.", "Piedras, cobren lo que nos arrancaron.", "Aplasten al ladrón. Recuperen la cantera.", "Rueden hacia él. No dejen deuda."],
    mini: ["Rompiste un bloque. Ahora me debes más.", "Hiciste escombro. Tendré que juntarlo todo.", "Cada grieta se paga con tu peso.", "Tumbaste mi granito. Sigo en pie."],
    puerta: ["No cruces. Ese umbral también es mío.", "Por fin te alcanzo. Vacía tus bolsillos.", "Detrás de esta losa reclamo mi deuda.", "Entra, ladrón. Dejarás aquí cada piedra."],
    baja: ["Te agrietaste. La carne cede primero.", "Ya pesas menos. Pronto serás grava.", "Estás roto. La roca nunca cede.", "Un golpe más y saldas la cuenta."],
    vuelve: ["Me desarmaste. Me volví a juntar.", "Otra vez tú. Aún debes piedras.", "Aunque me partas, siempre vuelvo entero.", "Volviste a mi cantera. Pagarás hoy."] },
  guardia: { nombre: "Hollowguard", sprite: "jefe_cripta",
    entra: ["Alto. El búho sí figura en la lista; tú no.", "Alto. Presenta tu salvoconducto de inmediato.", "Zona restringida. No figuras en la lista.", "Acceso denegado. Da media vuelta ahora."],
    oleada: ["¡Escuadrón, contengan al intruso sin demora!", "¡Formación cerrada! Nadie cruza este perímetro.", "Fuerza autorizada. El protocolo exige neutralizarte."],
    mini: ["Sargento caído. Solicito refuerzos al cuartel.", "Has abatido a un oficial. Falta grave.", "Unidad perdida. Mantengo posición por orden expresa."],
    puerta: ["Ni un paso más. Custodio esta puerta.", "Alto ahí. No tienes autorización de paso.", "Sigo de guardia. El relevo llegará pronto."],
    baja: ["Estás herido. Ríndete y acata el arresto.", "Depón el arma. Tu estado es crítico.", "Infractor debilitado. Entrégate según el reglamento.", "Bajas la guardia. Solicito tu rendición formal."],
    vuelve: ["Reincidente detectado. Reanudo protocolo de expulsión.", "La armadura cayó. La consigna permanece intacta.", "Otra infracción tuya. Aún espero el relevo.", "Regresas sin permiso. Sigo cumpliendo mis órdenes."] },
  mago: { nombre: "Magnus", sprite: "magnus_hielo",
    entra: ["¡Hermano! Qué técnica tan torpe. ¿Usaste mis notas?", "Entraste a mi torre... espera, ¿no cerré la pieza?", "Te reconocí por lo terco. Solo dame un minuto más.", "¡No me saques todavía! Ya casi arreglo este experimento."],
    oleada: ["¡Prueben mi teoría sobre... ah, atáquenlo ya!", "Invoco el tercer hechizo de... ¡lo anoté en la pieza!", "Distraigan a mi hermano mientras termino el cálculo.", "Un ejercicio fácil. A ver si aprendiste algo de mí."],
    mini: ["¡Oye! Rompiste mi mejor... ¿qué experimento era ese?", "Nada mal, hermano. Aunque siempre fuiste un bruto.", "Qué grosería. Justo iba a anotar cómo funcionaba.", "Lo tumbaste. Igual ese siempre me salía al revés."],
    puerta: ["Toca antes de entrar. Igual que en la pieza.", "Pasa, hermano. Ven a ver qué hice... o qué rompí.", "Mi puerta. ¿O era la salida a la pieza? Entra ya.", "Por fin llegas. ¿El búho te cobró por venir hasta aquí?"],
    baja: ["¡Eh, cuidado! Si te caes, Pergamino no me lo perdona.", "Tu postura decae. Igual que cuando practicábamos.", "Toma aire, hermano. No era para tanto el experimento.", "Te apagas rápido. ¿Usaste las páginas baratas del búho?"],
    vuelve: ["¿Otra vez aquí, hermano? ¿Todavía no arreglamos esto?", "Me ganaste antes... seguramente hice trampa mal.", "¿Trajiste la llave de la pieza? Esta vez sí me voy.", "Otra revancha. Siempre te gustó tener la última palabra."] },
  cruce: { nombre: "Trifter", sprite: "ogro",
    entra: ["Olor a mago. Hola, codo. Duerme.", "Descansa abajo. ¡HIERRO! Traes lindas rodillas.", "¡Otro con túnica! Sombra tibia... dame orejas.", "Bienvenido, piel. Cuatro pilares... raíces te llaman."],
    oleada: ["¡Muerdan! Duerme suave... ¡dales tus pulmones!", "Mis brotes... ¡APLASTAR! Juega con tus dientes.", "Corran con codos. Raíces rompen tu bastón.", "¡Encima! Quédate quieto... abre bien el hígado."],
    mini: ["¡Perro roto! Podaste ramas... préstame tus costillas.", "Carne blanda cayó. Barro tibio... qué grosero.", "Rompiste mi muñeco. ¡PILARES! Pronto dormirás tú.", "Bah, maguito. Crecerán raíces... se cayeron uñas."],
    puerta: ["¡ABRE! Sombra espera... tengo té de botas.", "Cruza despacio. ¡ARRANCO MANOS! Hueles a cejas.", "Pasa sin miedo. Hierro quiere tus tobillos."],
    baja: ["Sangras bonito. Cierra ojos... gotea jugo rojo.", "Te apagas. Recuéstate... ¡SE DESPEGAN TUS RODILLAS!", "Hueles a rojo. Descansa... cabes en mochila.", "Ven a romperte. Tierra llama... ¿duele pelo?"],
    vuelve: ["¡OTRA VEZ! Raíz vive... faltan tus dedos.", "¡Tu olor! Ven a dormir, amigo bota.", "Volviste, mago. Lugar tibio... préstame tu cuello.", "¡RABIA! Nunca muere... ¡ahora traje más charco!"] },
  fundicion: { nombre: "Fornax", sprite: "goulem",
    entra: ["¡Más leña! ¿Traes fuego? ¡Perfecto, tenía hambre!", "El otro mago me encendió y huyó. Tú sí te quedas.", "¡Hueles crudo! Un poco de brasa te dará carácter.", "Bienvenido al horno. Cierra la puerta, que entra frío."],
    oleada: ["¡Chispas, a trabajar! ¡Doren a este invitado!", "¡Aviven el fuego! ¡Que no se enfríe la cena!", "¡A las brasas todos! Hoy toca templado rápido.", "¡Rodeen al mago! Le falta mucho calor todavía."],
    mini: ["¿Apagaste mi carbón grande? ¡Qué falta de respeto!", "Bah, una ceniza menos. El horno sigue al rojo vivo.", "¡Oye! Ese tardó horas en tomar buen punto.", "Lo enfriaste. Ahora me toca subir la llama."],
    puerta: ["Pasa, pasa. Aquí adentro sí hace buen clima.", "Abre esa puerta. ¡Pero no traigas corriente fría!", "Ya estás a punto. Entra y te doy el toque final.", "Cruza el umbral. El yunque pregunta por tus botas."],
    baja: ["Ya casi estás bien cocido. Aguanta un segundo.", "¡Humeas bonito! Un golpe más y sales crujiente.", "¿Mucho calor? El otro mago se quejó igual.", "Te derrites. No aguantas ni un fuego suave."],
    vuelve: ["¿Otra vez con frío? ¡Qué manía tan desagradable!", "Me apagaste ayer. Hoy traigo el doble de brasa.", "¡Volviste! Dime que al menos trajiste fuego.", "El carbón bueno siempre prende dos veces."] },
  camara: { nombre: "Crioth", sprite: "unsunny",
    entra: ["Cierra al entrar. Estás arruinando la temperatura.", "Qué asco, vienes tibio. Aquí todo se conserva frío.", "Un mago igual a ti me congeló para durar. Y duré.", "¿Traes hielo? Qué detalle, me encanta el regalo."],
    oleada: ["¡Congélenlo! Se va a echar a perder suelto.", "¡Escarcha, en orden! Embolsen a este visitante.", "Bájenle la fiebre. Está sudando sobre mi piso.", "¡A cubrirlo de hielo! Así no ensucia nada."],
    mini: ["Rompiste una pieza de colección. Irreemplazable.", "¡Ese hielo tenía etiqueta! Qué manos tan torpes.", "No importa. Tengo el congelador lleno todavía.", "Qué desorden dejaste. Me toca enfriarte a ti."],
    puerta: ["Entra rápido. Se escapa el frío por tu culpa.", "Detrás de esta puerta te reservo un estante.", "Pasa sin fuego, por favor. Tengo alergia al humo.", "Abre. Te vas a conservar espléndido aquí adentro."],
    baja: ["Tiemblas mucho. Señal de que ya casi cuajas.", "Se te congelan las ideas. Mucho más ordenado así.", "Qué quieto te quedas. Así me gustan las visitas.", "Un poco más de escarcha y quedas para museo."],
    vuelve: ["¿Otra vez con fuego? ¡Qué falta de modales!", "Me derretiste y volví a cuajar. Como buen hielo.", "Volviste a abrir la puerta. ¿Naciste en un horno?", "Otra visita tibia. Esta vez sí te congelo bien."] },
  geoda: { nombre: "Geodon", sprite: "humud",
    entra: ["No toques mi cáscara. Adentro soy una obra de arte.", "¿Me lanzas tierra? Gracias, engordas mi coraza.", "Magnus me prensó buscando brillo. ¡Y mírame ahora!", "Qué envidia te da mi cristal. Se nota desde aquí."],
    oleada: ["¡Piedras, hagan muro! Nadie mira mi interior.", "¡Aplástenlo! Que no raye mi pulido perfecto.", "¡Guijarros, a él! Defiendan esta belleza.", "¡Enciérrenlo en roca! Así aprende a admirarme."],
    mini: ["¡Oye! Ese cristal me costó días de presión.", "Qué envidia tan fea. Rompes lo que no entiendes.", "Polvo de cuarzo por todas partes. Qué tragedia.", "Partiste uno feo. Los mejores los guardo yo."],
    puerta: ["No abras. No estás vestido para ver tanto brillo.", "Pasa, pues. Pero guarda ese frío lejos de mí.", "Entra y mírate en mis facetas. Saldrás perdiendo.", "Detrás de esta veta solo hay piedra dura. Y yo."],
    baja: ["Qué frágil es la carne. Qué bueno ser mineral.", "Te quiebras solo. Y sin siquiera un poco de frío.", "Ya crujes entero. Pronto serás polvo de cueva.", "Un golpe más y te uso de adorno en mi grieta."],
    vuelve: ["¿Volviste con escarcha? ¡Eso debería ser ilegal!", "Me rajaste la cáscara. La pegué con más cristal.", "Otra vez a espiar mi brillo. Qué obsesión.", "Hoy vengo más duro. Intenta tirarme rocas ahora."] },
};


// Textos de cierre de bioma, fogata, final y Pergamino tras el final (Gemini, revisados)
const CIERRE = {"ogro": "Las cadenas callan. Más allá del portal, la luz se apaga: se abre El bosque sin sol.", "bosque": "La sombra retrocede y el suelo se hunde en barro tibio: se abre El pantano.", "pantano": "El lodo se aquieta. Tres caminos se enredan más abajo: se abre El cruce.", "cruce": "El cruce despeja el paso y sube una ráfaga ardiente: se abre La fundición.", "fundicion": "La fragua se apaga con un chasquido. Abajo crujen rocas vivas: se abren Los golems.", "golems": "La cantera vuelve al silencio y el aire se congela: se abre La cámara fría.", "camara": "La escarcha se parte. Detrás, pasos de metal hacen ronda: se abren Los no-muertos.", "guardia": "La guardia cae y deja libre un túnel brillante de cristal: se abre La geoda.", "geoda": "La geoda se abre en dos. Al fondo se alza por fin La torre de Magnus."};
const FOGATA_MAGO = ["Esta fogata huele a los trucos de Magnus. Pasó por aquí hace poco.", "Varios días desaparecido y metido aquí abajo. Típico de Magnus.", "Cuando lo encuentre, primero lo abrazo y luego le escondo los libros.", "Cambiar de hechizos aquí abajo es gratis. Algo bueno tenía el Rift.", "A ver qué páginas convienen ahora. No pienso volver a la pieza con las manos vacías."];
const FOGATA_NOTA = ["Nota de Pergamino: «Descansar es gratis. Por ahora. No se acostumbre.»", "Nota de Pergamino: «Si cambia habilidades aquí, no rompa mis hojas.»", "Nota de Pergamino: «No tarde tanto. El alquiler de la pieza no se paga solo.»"];
const BUHO_FINAL = ["Su hermano ya está en la pieza, pero mis tarifas no bajan.", "Magnus duerme la siesta. Usted y yo seguimos haciendo negocios.", "El modo Eco pega más fuerte. Conviene comprar páginas nuevas."];
const FINAL_TORRE = [["magnus", "¡Ay! Qué golpe... espera. ¡Hermano! ¿En serio viniste hasta aquí?"], ["mago", "Llevas días desaparecido. Pergamino casi no sobrevive y la pieza es un desastre."], ["magnus", "Mi cabeza... quise domar los tres elementos en un solo hechizo y el Rift me partió la mente."], ["mago", "Tus experimentos también se soltaron todos. Un ogro, un horno, una geoda... ya hablaremos."], ["magnus", "Gracias por sacarme, hermano. Volvamos a la pieza antes de que el búho venda mis cosas."]];
const FINAL_PIEZA = [["buho", "¡Magnus! Al fin vuelve. Pensé que tendría que subastar su escritorio."], ["magnus", "Qué alegría verte también, Pergamino. ¿Cómo te portaste con mi hermano?"], ["buho", "Lo traté de maravilla. Cincuenta monedas por página, sin recargo familiar."], ["mago", "¿Sin recargo? ¡Me cobró hasta por respirar junto al libro!"], ["buho", "Usted volvió con su hermano entero; considérelo una ganga. Y ahora... falta un detalle."], ["magnus", "El Rift no cerró del todo. Dejó ecos más fuertes de mis experimentos allá abajo."], ["buho", "Qué tragedia tan rentable. Cuando guste volver al Rift, aquí sigo cobrando."]];
const FINAL_CIERRE = ["Magnus volvió a la pieza con la mente entera. El cuaderno se cierra, aunque el Rift todavía guarda ecos.", "Modo Eco desbloqueado: los experimentos de Magnus resuenan con más fuerza dentro del Rift."];
const AVISO_BIOMA = {"ogro": "Creo que su hermano encadenó aquí a su primer desastre. Si oye hierro arrastrándose, no se confíe.", "bosque": "Si no me falla la memoria, Magnus dejó caer una semilla en esta oscuridad. No se duerma a su sombra.", "pantano": "Me suena que aquí su hermano quiso darle mente al barro. Salió amable, raro y con demasiadas ganas de abrazar.", "cruce": "Algo recuerdo de tres errores cosidos en uno. Dicen que tras esta sala alguien ronda sin rumbo.", "fundicion": "La fragua de su hermano se traga el fuego. Lleve hielo si no quiere volver hecho ceniza.", "golems": "Magnus sacó piedras de aquí sin permiso. Ahora la cantera entera cobra peaje a golpes.", "camara": "Su hermano congeló un experimento allá adentro. El hielo resbala; llévele fuego para despertarlo.", "guardia": "Magnus puso esta armadura de guardia. Yo sí figuro en su lista; usted tendrá que entrar a la fuerza.", "geoda": "Aquí Magnus prensó tierra buscando joyas para pagarme. La piedra rebota; quiébrela con frío.", "mago": "Llegó a su torre. Si trae a su hermano de vuelta, le cobro aparte el rescate. Buena suerte."};

// Sortea una frase sin repetir la última de ese grupo
const _ULTIMA = {};
const frasePara = (clave, lista) => { if (!lista?.length) return ''; let i = Math.floor(Math.random() * lista.length); if (lista.length > 1 && i === _ULTIMA[clave]) i = (i + 1 + Math.floor(Math.random() * (lista.length - 1))) % lista.length; _ULTIMA[clave] = i; return lista[i]; };
// Mientras dura el inicio guiado Pergamino es urgente y seco: sin chistes de cobro (eso cambia al recibir la moneda de Ogchained)
const guiaOn = () => typeof PARTIDA !== 'undefined' && !!PARTIDA && !!PARTIDA.guia && PARTIDA.guia !== 'fin';
const BUHO_GUIA = {
  llega: ["El Rift no espera. Elija una página y baje.", "Rápido, mago. Cada minuto que pasa se hincha más.", "Su hermano sigue allá abajo. Siga limpiando.", "Aquí no hay nada que celebrar todavía."],
  paga: ["Está bien. Elija.", "Tome. Y vuelva al Rift.", "Una página más. Úsela bien."],
  falta: ["Todavía no puedo abrirle otra. Vaya al Rift.", "Más adelante. Primero el Rift."],
  nueva: ["Esa le va a servir. Pruébela abajo.", "Bien. Ya tiene una mano más.", "Úsela. El Rift no perdona."],
  repetida: ["Esa ya la tenía. Se afirma en usted.", "Repetida, pero más firme."],
  dorada: ["Una página rara. Elija con cuidado."],
  derrota: ["Respire. El Rift se hinchó mientras no estaba. Vuelva a bajar.", "Cayó, pero el conteo sigue. Levántese.", "No se detenga. Aún queda trabajo ahí abajo."],
  jefe: ["Lo logró. Pase, quiero ver lo que trae."]
};
const fraseBuho = k => guiaOn() ? frasePara('bg' + k, BUHO_GUIA[k] ?? BUHO_GUIA.llega) : frasePara('b' + k, BUHO_DICE[k]);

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
