# ARPG — Reglas del proyecto

RPG de acción para un jugador (Phaser 3). El dueño del proyecto no programa: Claude escribe todo el código y explica lo hecho en lenguaje simple (español chileno formal).

## Concepto
- **No es un "run": es un RPG persistente.** Se crea un personaje (nombre y clase) y su progreso se guarda siempre; nunca se empieza de cero salvo que el jugador cree uno nuevo.
- Pueblo inicial (zona segura) con NPCs: comercio, misiones, artesanos. Se podrá reconstruir/mejorar el pueblo para desbloquear más NPCs y comercio.
- Las mazmorras se alcanzan desde el pueblo. Hoy existe una: la Cripta.
- Se parte solo con el ataque básico. **Las habilidades se aprenden con el maestro de la clase:** misiones aleatorias dan afinidad, luego una misión de "matar un jefe y traer un ítem", y recién ahí se aprende la habilidad. Las habilidades deben existir antes que el botín.
- Subir de nivel es **lento** (al jugador le gusta el grindeo). Los monstruos sueltan poco oro; los ítems básicos son comunes y los buenos tienen baja probabilidad.
- Estilo: sobrio y "pro", mezcla de Tibia y Guild Wars con ideas propias. **Sin destellos rojos de pantalla** ni efectos estridentes.

## Primera misión (hecha)
- El alcalde Edgar tenía un arma preparada para el recién llegado, pero una criatura (el jefe) salió de la cripta y se la robó, junto con la llave del arsenal. Al vencerla se abre su cofre con la primera arma de la clase (espada, arco o bastón); es el arma que le debían al jugador. Sin arma el daño es x0.7. Al volver, el alcalde da la recompensa (60 oro, 80 XP). Estado en `char.misiones.cripta` (nueva → activa → lista → entregada) y `char.arma`. Textos en `src/data/misiones.js`.

## Visión a futuro: varios pueblos
- Pueblos medievales de distintos estilos; el jugador desarrolla el que prefiera y puede teletransportarse entre pueblos para cazar o hacer cosas. Cada pueblo con su especialización, beneficios y recursos.

## Diseño de combate
- **El combate manda:** respuesta inmediata a los controles, impacto al golpear y enemigos que avisan antes de atacar.
- **Juego difícil:** cada avance se gana y morir tiene castigo.
- Controles: WASD mover, clic izquierdo ataque básico, Espacio esquiva, teclas 1 y 2 habilidades (cuando estén aprendidas), E interactuar.
- Pocos enemigos por encuentro; los enemigos esperan en su zona y solo atacan al entrar en su radio de aggro.
- Clases: Guerrero (espadazo, cuerpo a cuerpo), Arquero (flecha dirigida, solo quieto), Mago (misil dirigido, puede disparar caminando). Los básicos de arquero y mago se disparan con clic al objetivo marcado/más cercano.
- Ideas futuras: habilidades con maná.

## Técnica
- Phaser 3.80.1 incluido en `lib/phaser.min.js` (sin CDN). Módulos ES en `src/`, sin herramientas de compilación.
- Se juega con **`Jugar.command`** (doble clic en Mac): levanta `server.py` en `http://127.0.0.1:8765` y abre el navegador. Abrir `index.html` con doble clic NO funciona (muestra un aviso).
- **Partida guardada** en `saves/personaje.json` (la escribe `server.py`; `saves/` está en `.gitignore`). Respaldo en el navegador (localStorage). Al crear un personaje nuevo, el anterior queda en `saves/personaje.bak.json`. La pantalla de título permite exportar/importar la partida.
- Arte: mazmorra y objetos con 0x72 DungeonTileset II (CC0), pueblo con Kenney (CC0). **Personajes con LPC** (Matías 7-dic: más altos, escala x1,5): hojas en `assets/lpc/` (4 direcciones: caminar, ataque `slash`/`shoot`/`spellcast` y caída `hurt`), índice en `src/data/lpc.js`, helpers en `src/art.js` (`charSprite`, `setMoving`, `setFacing`, `playAttack`, `playDeath`). El campo `sprite` de enemigos/NPC es el nombre LPC. Licencia LPC (CC-BY-SA/GPL/OGA-BY): **mantener `assets/lpc/CREDITOS-LPC.txt`**. Para crear o retocar personajes: `assets/lpc/_generador/chars.py` (descarga capas desde raw.githubusercontent.com y las combina; requiere Python + Pillow).

### En línea y celular (Matías 8-dic)
- **Publicación:** repo `MatiAraya/arpg`, juego en https://matiaraya.github.io/arpg/ ; GitHub Pages con `.github/workflows/publicar.yml` (cada push a `main` publica; solo sube `index.html`, `manifest.webmanifest`, `lib/`, `src/`, `assets/`).
- **Guardado en la nube:** Supabase (no Firebase: Matías lo usa en su ERP). Datos del proyecto en `src/nube-config.js` (URL + clave anon, públicas; nunca la service_role). `src/nube.js` habla directo con la API (sin librerías); tabla `partidas` (user_id, slot, data) con RLS, SQL en `supabase/tabla-partidas.sql`. Login con correo y contraseña en `src/ui/Login.js` (formulario HTML). Gana la copia con `char.guardado` más reciente; lo que solo está en el equipo se sube. Con la config vacía, el juego funciona como antes. Jugar.command sigue guardando en archivo además de la nube.
- **Celular:** `src/ui/Touch.js` se activa en pantallas táctiles (o `?touch=1`). Joystick abajo izq. (manda W/A/S/D), ataque grande abajo der. con habilidades en arco, esquiva, Usar (E), pociones encima, menú de iconos en columna a la izquierda, sobre el joystick (I, J, M, Esc, pantalla completa). Los botones simulan las mismas teclas, así que todo es igual para las 3 clases. En la Cripta se apunta al objetivo marcado (tocarlo), al más cercano o hacia donde se camina (`touchPointer()` en DungeonScene). La pantalla se ajusta con Phaser Scale FIT solo en táctil.

### Estructura
- `index.html`, `server.py`, `Jugar.command`, `lib/phaser.min.js`
- `src/main.js` (arranque), `src/config.js` (constantes, clases, enemigos, progresión), `src/save.js` (guardado), `src/sprites.js`
- `src/data/pueblo.js`, `src/data/cripta.js` (mapas, NPCs, enemigos, pociones)
- `src/scenes/`: `BootScene`, `TitleScene`, `CreateScene`, `TownScene`, `DungeonScene` (todo el combate)

## Progresión y balance: ver `docs/balance.md`
- Todos los números del juego (stats por clase y nivel, habilidades, equipo, monstruos, pisos, jefes, tabla de botín, misiones) están en **`docs/balance.md`**, generado desde el código con `node tools/generar-balance.mjs`.
- Morir en la Cripta devuelve al pueblo; hoy no hay penalización por muerte (`MUERTE_PROGRESIVA = false`).

## Forma de trabajo
- Se trabaja por fases. **No agregar sistemas que no correspondan a la fase actual.**
- Al terminar cada fase: explicar en simple qué se hizo, cómo probarlo y hacer un commit.
- **Balance:** ante cualquier cambio de números (stats, habilidades, monstruos, jefes, equipo, botín, misiones, precios) correr `node tools/generar-balance.mjs` y commitear `docs/balance.md` junto con el cambio. No editar ese archivo a mano.

## Hoja de ruta
- **Fase A (lista):** base persistente: varios archivos, servidor local, creación de personaje, guardado, pueblo con NPCs de relleno, Cripta con XP lento, oro bajo, solo ataque básico.
- **Fase B:** maestro de clase, sistema de misiones, afinidad y habilidades por misión (partir con la primera habilidad de cada clase y pocos tipos de misión: matar X, traer un material).
- **Fase C:** botín con rarezas, inventario/equipo, mercader que compra y vende.
- **Fase D:** NPCs artesanos (fabricación).
- **Fase E:** reconstrucción del pueblo.
- **Fase F:** más mazmorras, pulido visual y sonido.
- Habilidades ya diseñadas y reutilizables: Guerrero Guardia y Torbellino; Arquero Lluvia de flechas y Trampa; Mago Escudo arcano y Escarcha.

## Lore del mundo: los Rifts (Matías, 5-dic)
- Cada ciudad nació alrededor de un Rift: una instancia/grieta que produce monstruos sin parar, usada como fuente de recursos. Inspiración: los rifts de The Path of Ascension.
- Cada ciudad tiene el suyo y distinto (cripta, torre, mazmorra, castillo con monstruos...). También hay Rifts en zonas sin ciudad.
- Hay que limpiarlos (matar lo de adentro) para mantenerlos a raya; si se descuidan, los monstruos salen al mundo abierto y atacan la ciudad.
- Esto habilita raids, monstruos de mazmorra poblando el exterior y desarrollo de la ciudad (ejército o entidad que contenga los Rifts).
- La Cripta es el Rift del primer pueblo; el alcalde lo cuenta al entregar la misión del arma. A futuro: contador de "presión" del Rift que sube si no se limpia.

## Cripta de 15 pisos y maestro de clase (Matías, 5-dic) — ver ../docs/concepto-rifts-y-cripta.md
- Rift break: la esencia del Rift se corrompe (por eso la cripta tiene no-muertos); hay que exterminarlo. El pueblo está semidestruido por raids.
- 15 pisos, desbloqueo de 5 en 5. Se baja completando el piso; se entra directo al piso más profundo completado. Piso 4: 3 jefes, cada uno suelta una pieza de la llave que abre el piso 5.
- Tras el arma del alcalde, el maestro de clase da 4 misiones para equipo (arma/casco/armadura/perneras) y abrir el piso 5.
- Carga del Rift (débil / normal / sobrecargado) afecta botín y reaparición; después.
- Progresión y crafteo centrados en cazar (madera, minerales por monstruo).

## Recursos por zona (estilo Albion Online, Matías 5-dic) — ver ../docs/concepto-rifts-y-cripta.md, sección 7
- Cada zona produce más de unos recursos que de otros y con tiers distintos (madera/mineral/cuero); la zona de inicio tiene todo en tier medio. Crea centros de grindeo.
- Se viaja a otras ciudades para procesar mejor los materiales y para craftear; cada ciudad se especializa.
- Implementación inicial: tabla de recursos por zona/piso; procesado y crafteo después.

## Materiales y tiers del primer pueblo (Matías 5-dic) — ver ../docs/concepto-rifts-y-cripta.md, sección 8
- Tope tier 2 en este pueblo. Materiales por clase: Hierro (guerrero), Cuero (arquero), Tela (mago) para armaduras.
- Pisos 1-5 sin materiales; desde el 6 tier 1 (jefe del 5 con baja probabilidad); desde el 11 mejoras de objetos (tier 1); jefe del 15 suelta 1 recurso tier 2.
- Armas: solo botín al inicio; crafteables después. Propuesta pendiente de confirmar: Madera como material común (arco = madera + cuero, bastón = madera + tela, espada = hierro).
- Armero (weaponsmith, Matías 5-dic): NPC que fabrica las armas por defecto a cambio de materiales; más adelante el jugador desbloquea craftear armas por sí mismo.
- Recetas mixtas (Matías 5-dic): equipo y armas ~90 % del material de la clase + ~5 % de cada uno de los otros dos. Los jefes sueltan al azar uno de los tres materiales. Cambista NPC para intercambiar materiales con comisión. La Madera como material común queda descartada. Ver doc sección 8.2.
- Recetas caso a caso (Matías 6-dic): con sentido lógico; la espada al inicio solo con hierro; las mezclas solo donde tengan sentido, ya que todo se puede intercambiar con penalización. Ver doc 8.3.
- El mercader puede vender materiales básicos (p. ej. madera); precios por equilibrar con la economía del oro (Matías 6-dic).

## NPC atrapados en la mazmorra (Matías 6-dic) — ver ../docs/concepto-rifts-y-cripta.md, sección 9
- En la mazmorra inicial hay NPC atrapados (herrero/armero, alquimista...). Al rescatarlos suben su reputación y se mudan al pueblo; dan pociones, crafteo, etc.

## Sprint largo (6-dic) — estado
- Stats: ataque, defensa, vida, inteligencia (+ maná). Base y subida por nivel por clase en `STATS` (config.js). Daño = +3 % por punto sobre la base (ataque; inteligencia en el mago). Defensa reduce daño `def/(def+60)`. Equipo y runas suman stats.
- Maná: habilidades cuestan maná (`skills[].mana`); regen por clase; pociones de maná con R, de vida con Q. Barra `ui/HotBar.js` visible en pueblo y cripta (pociones a la izquierda del 1).
- Balance: jugador 160 de velocidad, enemigos -12 %, guerrero más vida/daño/defensa, ranged -12 % de daño.
- Cripta: pisos 1-15 (mapa compartido). Piso 5 = Corazón del Rift: al vencerlo `cripta.limpia` y los pisos 1-5 vuelven a la normalidad (sin tinte ni no-muertos). Botín de materiales en `BOTIN` (pisos.js).
- Artesanos atrapados (oficios.js): pisos 6/8/10 ayudante, alquimista, refinador; 11/13/15 encantadora, herrero, armera. Se rescatan con E y trabajan en el pueblo (ServicePanel). Afinidad por NPC con encargos; mercader compra materiales y vende pociones; bodega de 60 espacios.
