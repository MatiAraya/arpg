# ARPG prototipo — Reglas del proyecto

Prototipo de un ARPG para un jugador. El dueño del proyecto no programa: Claude escribe todo el código y explica lo hecho en lenguaje simple.

## Diseño
- **El combate manda:** respuesta inmediata a los controles, impacto al golpear (sensación de golpe) y enemigos que avisan antes de atacar.
- **Juego difícil:** cada avance se gana y morir tiene castigo.
- **Controles:** WASD para moverse, hasta 6 habilidades activas y una esquiva con tiempo de recarga.
- **Ritmo táctico:** pocos enemigos por encuentro.
- **Arte provisorio:** sprites sencillos de pixel art dibujados por código (cuadrículas de 16x16 en `index.html`), sin archivos de imagen externos para que siga abriéndose con doble clic. Las formas invisibles (círculo del jugador, cuadrado del enemigo) siguen siendo el área de choque.

## Técnica
- Juego web con Phaser cargado desde CDN, sin herramientas de compilación (sin npm, bundlers ni servidor).
- Debe abrirse con doble clic en `index.html`.

## Forma de trabajo
- Se trabaja por fases. **No agregar sistemas que no correspondan a la fase actual.**
- Al terminar cada fase: explicar en simple qué se hizo, cómo probarlo y hacer un commit.

## Fases
- **Fase 0 (lista):** personaje (círculo) con WASD en una sala, un enemigo (cuadrado rojo) que lo persigue, daño al contacto y vida visible en pantalla.
- **Fase 1 (lista):** ataque cuerpo a cuerpo con clic izquierdo hacia el mouse (tajo en arco, con recarga), sensación de golpe (congelamiento breve, destello, empuje y sacudida de pantalla), esquiva con Espacio (invulnerable, recarga de 1 s visible), enemigo con vida que avisa antes de atacar (se detiene, se pone amarillo y marca la zona de su embestida; sin daño por contacto) y mensaje de sala despejada.
- **Fase 2 (lista, reemplazada por las clases):** primeras habilidades con barra de 6 casillas abajo (por ahora 2 usadas). Tecla 1: onda de choque (daño 15, empuje fuerte, aturde 1 s y cancela el aviso o la embestida, recarga 6 s). Tecla 2: proyectil hacia el mouse (daño 25, recarga 3 s). El enemigo sube a 150 de vida.
- **Fase 3 (lista):** tres clases con selector al inicio (teclas 1/2/3; R reinicia, C cambia de clase). Cada clase tiene ataque básico propio y 2 habilidades (teclas 1 y 2). Las habilidades pegan varias veces más que el básico y tienen recarga.
  - **Guerrero** (vida 120): espadazo con clic izquierdo hacia el mouse (el ataque básico no empuja ni interrumpe al enemigo; ningún golpe empuja, solo la Onda aturde); 1 Abanico (arco amplio, pega a varios enemigos, recarga 3 s), se dirige con el mouse; el espadazo básico sí se orienta solo hacia el enemigo si está al alcance; 2 Onda (aturde 2 s a todo en un radio, sin empuje; el jefe se aturde la mitad; cancela el ataque en curso, aviso o embestida, y los enemigos tardan un poco en volver a atacar).
  - **Arquero** (vida 70): flecha dirigida al enemigo marcado; se dispara con clic (mantenido = sigue disparando), solo si está quieto y dentro del alcance; no ataca sola; 1 Potente (la próxima flecha pega fuerte, te frena 0,25 s al salir, recarga larga); 2 Empuje (flecha que empuja y aturda si entra por la espalda).
  - **Mago** (vida 60): misil dirigido, con clic y mismas reglas que el arquero; 1 Bola de fuego dirigida; 2 Explosión en área en el punto del mouse (la zona aparece solo al lanzar, aviso de 0,7 s).
  - **Enemigo:** ya no embiste. Persigue, y si te alcanza avisa (amarillo) y golpea en un radio. El guerrero puede pelear de frente; arquero y mago deben alejarse.
  - Retroalimentación: números de daño flotantes en cada golpe y texto ¡ATURDIDO! sobre el enemigo mientras dura el stun.
- **Fase 4 (actual):** mini dungeon para explorar (mapa más grande que la pantalla, paredes, cámara que sigue al jugador): entrada, sala 1 (2 soldados), sala 2 (soldado + 2 arqueros enemigos), sala del jefe. Los enemigos esperan quietos en su zona y solo se activan cuando el jugador entra en su radio de aggro (círculo tenue en el suelo); si el jugador se aleja mucho vuelven a su punto y recuperan la vida.
  - **Enemigos:** Soldado (150 vida, golpe 12 con aviso), Arquero enemigo (60 vida, mantiene distancia, flecha lenta con línea de aviso, 10 de daño), Jefe (700 vida, aturdimiento y empuje reducidos, con 2 arqueros de apoyo en su sala). Ataques del jefe, todos con aviso y etiqueta: Golpe en área grande (25), Embestida en línea (25) y Abanico de 3 proyectiles (12 c/u). Con menos de la mitad de vida se enfurece (más rápido, ataca antes) y suma la Nova, un anillo de 10 proyectiles (10 c/u).
  - **Objetivo:** clic sobre un enemigo lo marca (cuadro amarillo); si no hay marcado se usa el más cercano al alcance.
  - **Vida:** no se cura al pasar de sala. Hay 3 pociones (+40) en los pasillos y recuperación lenta (1,5 por segundo) solo cuando no hay enemigos alertados. Morir reinicia la mazmorra.
  - **Ajustes de clase:** el Abanico sí empuja (el básico no). El mago dispara caminando con golpes más lentos y débiles; el arquero solo dispara quieto.
  - **Idea futura:** las habilidades deberían usar maná (no implementado).
  - **Oro:** los enemigos sueltan monedas (soldado 5-9, arquero 8-13, jefe 90-120) que se acercan solas al jugador; contador ORO arriba a la derecha. Por ahora no se gasta (queda para botín y equipo).
  - **Balance del mago (4-dic):** su básico pega 1 menos que el del arquero (7 vs 8) y es más lento (cada 1,0 s vs 0,5 s) porque dispara caminando; Bola de fuego 24 de daño (recarga 6 s) y Área 22 (recarga 8 s).
  - **Vida visible:** barra bajo el texto de vida (verde, amarilla, roja) y mini barra sobre el personaje. Sin destellos rojos en pantalla: el estilo buscado es sobrio (mezcla de Tibia y Guild Wars).
