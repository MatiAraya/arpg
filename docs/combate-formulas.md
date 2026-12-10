# Sistema de fórmulas de combate

Propuesta del 10-dic para el pedido de Matías: *"nos falta crear un sistema matemático con fórmulas para el combate"*.
Esta primera etapa **no cambia el juego**: documenta las fórmulas que existen hoy, mide sus problemas con un simulador y propone tres sistemas. Se implementa solo lo que Matías elija.

- Simulador: `node tools/simular-combate.mjs` (detalle al final).
- Números de referencia: `docs/balance.md` (se genera desde el código).
- Supuesto importante: el simulador no juega de verdad. Usa una fracción fija de tiempo atacando (*uptime*) y una fracción fija de golpes enemigos que te llegan (*acierto*). Sirve para **comparar** pisos, clases y modelos, no para predecir un combate al segundo.

---

## 1. Resumen en 30 segundos

**Hoy** el combate tiene tres fórmulas reales (poder → daño, defensa → reducción, piso → multiplicador de las criaturas), pero el resto son números puestos a mano: vida de cada jefe, equipo de cada piso, multiplicadores de cada piso. Eso produce una curva dentada:

- Pisos 1 a 5: el jugador casi no crece (sube lento de nivel y el equipo cae poco) mientras las criaturas duplican su vida. Se pone cada vez más difícil.
- Piso 6 en adelante: el equipo fabricado (tier I) da un salto tan grande que las criaturas normales mueren en 1 a 3 segundos.
- Los supremos de los pisos 10 y 15 vuelven a ser un muro (tienen 3 veces la vida de los otros jefes de su piso, encima del multiplicador del piso).
- La defensa rinde igual en el piso 1 que en el 15, así que no hay presión para mejorar la armadura.

**Propuesta recomendada (B): "el piso tiene nivel y todo sale de ahí".** Cada piso tiene un nivel de criatura; el equipo tiene un nivel de objeto con un presupuesto de estadísticas por fórmula; y la vida y el golpe de las criaturas se calculan a partir del jugador esperado de ese nivel y de unos **objetivos de diseño** que Matías fija (por ejemplo: "un monstruo normal muere en 8 s" y "un jefe te mata en 6 golpes"). Si cambia un objetivo, se rebalancea todo el juego de una vez.

**Lo que Matías debe decidir** está en la sección 6.

---

## 2. Cómo funciona hoy (auditoría del código)

Fuentes: `src/config.js` (`STATS`, `statsOf`, `levelDmgFor`, `defReduction`, `ENEMY_TYPES`, habilidades), `src/data/pisos.js` (`PISOS`), `src/data/items.js` (bonos de equipo), `src/scenes/DungeonScene.js` (`hitEnemy`, `hurtPlayer`, `spawnEnemy`).

### 2.1 Estadísticas del personaje

```
nivel efectivo  Leff = min(L-1, 19) + 0,5 × max(0, L-20)        (desde el nivel 20 cada nivel rinde la mitad: SOFT_NIVEL)
estadística     = floor(base + sube × Leff) + bonos del equipo (+ runas)
```

| Clase | Ataque | Inteligencia | Defensa | Vida | Maná | Regen. maná |
|---|---|---|---|---|---|---|
| Guerrero | 10 + 2,6/nv | 2 + 0,3/nv | 6 + 1,6/nv | 120 + 9/nv | furia 0-100 | – |
| Arquero | 10 + 2,8/nv | 3 + 0,6/nv | 3 + 0,7/nv | 70 + 6/nv | 60 + 10/nv | 1,0/s |
| Mago | 3 + 0,5/nv | 10 + 2,9/nv | 2 + 0,5/nv | 60 + 5/nv | 100 + 10/nv + 1,5 × int extra | 1,4/s |

Ejemplo sin equipo: guerrero nivel 10 → ataque 33, defensa 20, vida 201. Mago nivel 20 → inteligencia 65, vida 155, maná 373.

### 2.2 Daño que haces

```
multiplicador = max(0,3 ; 1 + 0,045 × (poder − poder base de la clase)) × (0,7 si no tienes arma) × (1 + bono "dmg" del equipo)
golpe         = max(1, redondear(daño base de la habilidad × poder de la habilidad × multiplicador))
```

- *poder* = ataque (guerrero, arquero) o inteligencia (mago). Cada punto suma +4,5 %.
- El poder de la habilidad (`skillPower`) es 0,5 para la primera habilidad leída del libro y 1 tras el tomo de maestría; el antiguo refuerzo daba ×1,3; el tomo de técnica (nivel 2) da ×1,25 y espera ×0,85.
- No hay crítico, ni variación aleatoria, ni defensa de las criaturas, ni efecto de la diferencia de nivel.

Ejemplo: guerrero nivel 10 con la Espada de la guardia (+5 ataque) → poder 38 → multiplicador 1 + 0,045 × 28 = 2,26 → espadazo 24 × 2,26 = **54**.

Daños base del kit (antes del multiplicador):

| Clase | Básico | Daño por segundo del básico | Habilidades |
|---|---|---|---|
| Guerrero | Espadazo 24 cada 1,2 s | 20 | Golpes furiosos 3 × 32 (40 furia, 6 s). Furia = 30 % del daño que haces |
| Arquero | Flecha 14 cada 0,8 s | 17,5 | Potente: siguiente flecha 75 (15 maná, 8 s). Lastrante 50 + lentitud (25 maná, 7 s) |
| Mago | Misil 10 cada 1,35 s | 7,4 | Bola 52 + 35 alrededor (20 maná, 6 s). Meteorito 110 en área (30 maná, 8 s) |

### 2.3 Daño que recibes

```
golpe recibido = max(1, redondear(golpe de la criatura × multiplicador "dmg" del piso × (1 − def / (def + 60))))
```

La constante 60 es fija: 20 de defensa reducen 25 % en el piso 1 y también en el piso 15.

| Defensa | 5 | 10 | 20 | 36 | 60 |
|---|---|---|---|---|---|
| Reducción | 8 % | 14 % | 25 % | 38 % | 50 % |

Sin equipo, a nivel 20 el guerrero reduce 38 %, el arquero 21 % y el mago 15 %.

### 2.4 Criaturas y jefes

```
vida de la criatura  = vida de su tipo × "hp" del piso
golpe de la criatura = golpe de su tipo × "dmg" del piso (se aplica al recibirlo)
experiencia          = xp de su tipo × "xp" del piso
```

| Piso | 1 | 2 | 3 | 4 | 5 | 6 | 10 | 15 |
|---|---|---|---|---|---|---|---|---|
| Vida × | 1 | 1,3 | 1,6 | 1,8 | 2,1 | 2,38 | 3,5 | 4,9 |
| Golpe × | 1 | 1,2 | 1,4 | 1,6 | 1,8 | 1,92 | 2,4 | 3,0 |

Desde el piso 6 la fórmula es `vida = 2,1 + 0,28 × (piso − 5)` y `golpe = 1,8 + 0,12 × (piso − 5)`. Del 1 al 5 los valores están puestos a mano.

Los jefes tienen su vida **escrita a mano** y además se multiplica por el piso, así que escalan dos veces:

| Jefe principal | Vida escrita | × piso | Vida real |
|---|---|---|---|
| Jefe de la cripta (p1) | 700 | 1 | 700 |
| Coloso putrefacto (p2) | 1300 | 1,3 | 1690 |
| Ogro de la cripta (p3) | 900 | 1,6 | 1440 |
| Jefes de la llave (p4) | 600-720 | 1,8 | 1080-1296 |
| Corazón del Rift (p5) | 1700 | 2,1 | **3570** |
| Jefes p6-p15 | 620-760 (siempre igual) | 2,38-4,9 | 1476-3724 |
| Tirano del abismo (p10) | 2000 | 3,5 | **7000** |
| Soberano del Rift (p15) | 2400 | 4,9 | **11 760** |

### 2.5 Otras reglas que ya existen

- Aturdimiento y lentitud: los jefes reciben la mitad (`stunMult` 0,5); el empuje, 30 % (`kbMult`).
- Espadazo básico a un objetivo; Golpes furiosos en área.
- Regeneración de vida: máximo entre 1,2/s y 2 % de la vida máxima por segundo, solo sin enemigos alertados.
- Constantes que ya no se usan: `HP_PER_LEVEL`, `DMG_PER_LEVEL`, `levelDmg`, `FAN` y `hp` dentro de `CLASSES`. Conviene borrarlas al implementar, para que nadie las tome por reales.

---

## 3. Problemas que muestra el simulador (modelo actual)

Escenarios supuestos de un jugador "normal": piso 1 nivel 2 con equipo de la guardia; piso 3 nivel 4 con el set de la cripta; piso 5 nivel 8 con equipo del piso 3; piso 8 nivel 13 con tier I; piso 10 nivel 16 con tier I; piso 15 nivel 24 con tier II. *Margen* = tiempo que tardas en morir ÷ tiempo que tardas en matar (mayor que 1 = ganas sin pociones ni esquivas extra).

**Criaturas normales: se pasa de difícil a trivial.**

| Piso | Guerrero mata en | Arquero | Mago | Margen del mago |
|---|---|---|---|---|
| 1 (soldado) | 9,7 s | 13,4 s | 27,1 s | 0,5 |
| 3 (orco) | 14,5 s | 21,4 s | 42,5 s | 0,3 |
| 5 (orco) | 6,5 s | 9,4 s | 7 s | 3,6 |
| 10 (duende) | 1,7 s | 2,8 s | 0,6 s | 18,5 |
| 15 (orco) | 3,3 s | 4,1 s | 0,6 s | 24,4 |

1. **Curva dentada.** Entre los pisos 1 y 5 el jugador crece poco y las criaturas duplican su vida: el piso 3 es más lento que el 1. Desde el 6, el equipo fabricado da un salto (el arma tier I da +18 de ataque y la armadura otros +16) y todo muere en 1 a 3 segundos.
2. **Muros de jefes.** El Corazón del Rift (3570 de vida) y los supremos (7000 y 11 760) tardan 55 a 100 s, mientras los jefes normales del piso 8 tardan 20 s. Su dificultad no sale de una regla: sale de la vida escrita a mano por el multiplicador del piso.
3. **La defensa no escala.** Con K fijo en 60, la misma armadura protege igual en todos los pisos. Al fondo, mejorar la armadura no se siente.
4. **El mago antes de nivel 5 es muy débil.** Su básico hace 7,4 de daño por segundo contra 20 del guerrero; sin habilidades tarda 2 a 3 veces más. Desde que aprende habilidades pasa a ser el más rápido contra criaturas normales.
5. **El maná no alcanza en combates largos.** Las dos habilidades del mago gastan unos 7 de maná por segundo y regenera 1,4. El arquero gasta unos 5,4 y regenera 1,0. En un jefe largo vacían el maná en 20 a 40 s y siguen casi solo con el básico. Puede ser intencional (las pociones de maná tendrían sentido), pero hoy no sale de ninguna regla.
6. **El equipo no tiene fórmula.** El equipo de los pisos 2-5 y el fabricado usan dos esquemas distintos (multiplicadores `k` diferentes), por eso el salto al tier I.

---

## 4. Tres opciones

### Opción A: ordenar lo que hay (cambio mínimo)

- Los multiplicadores de piso pasan a una sola fórmula para los 15 pisos: `vida × = 1 + 0,28 × (piso − 1)`, `golpe × = 1 + 0,14 × (piso − 1)`.
- La defensa escala con el piso: `reducción = def / (def + 60 × golpe× del piso)`.
- Vida de jefes por rol: `vida = vida del soldado × rol × piso×` (guardián ×2,2, jefe ×4,5, supremo ×10), en vez de números escritos a mano.
- El equipo sigue escrito a mano.

**Sensación:** casi igual que hoy, pero sin muros raros y con una defensa que importa más al fondo. No arregla el salto del tier I ni la debilidad temprana del mago. **Esfuerzo:** bajo.

### Opción B (recomendada): nivel de piso, presupuesto de equipo y objetivos de diseño

```
nivel de las criaturas   N(piso) = redondear(1 + 1,65 × (piso − 1))      p1 = 1, p5 = 8, p10 = 16, p15 = 24; jefes +2
presupuesto de equipo     por nivel de objeto (IL), igual para las 3 clases (solo cambia si da ataque o inteligencia):
    arma          poder = 2 + 0,6 × IL + 0,07 × IL²      vida = 4 + 1,2 × IL
    armadura      defensa = 2 + 0,9 × IL                  vida = 10 + 2,2 × IL     poder = 0,02 × IL²
    casco/perneras defensa = 1 + 0,55 × IL                vida = 5 + 1,3 × IL      poder = 0,012 × IL²
daño que haces           = base × poder de la habilidad × multiplicador de hoy × diferencia de nivel × crítico
diferencia de nivel      +2 % por nivel sobre la criatura (tope +10 %), −4 % por nivel bajo ella (tope −40 %)
crítico (opcional)       5 % de probabilidad, ×1,5 (igual para todos; más adelante el equipo podría subirlo)
reducción por defensa    = min(70 %, def / (def + 30 + 6 × N del atacante))
vida de la criatura      = DPS del jugador esperado × segundos objetivo del rol × peso del tipo × (1 + 1 % × (N − 1))
golpe de la criatura     = vida del jugador esperado ÷ golpes objetivo del rol ÷ (1 − su reducción esperada) × peso del tipo
```

El **jugador esperado** de un piso es el promedio de las 3 clases con nivel N y equipo IL N. Los **objetivos** propuestos son:

| Rol | Tardas en matarlo | Golpes que aguantas |
|---|---|---|
| Criatura normal | 8 s | 12 |
| Guardián | 40 s | 8 |
| Jefe | 70 s | 6 |
| Supremo | 110 s | 5 |

El *peso del tipo* mantiene las diferencias que ya existen: un chamán sigue teniendo menos vida que un orco (75/180 frente a 230/180 del soldado).

**Sensación:**
- Cada piso se siente igual de exigente **para el jugador esperado**. Si vas sobrenivelado o con mejor equipo, todo se acelera; si bajas antes de tiempo, se pone duro. El grindeo rinde, que es lo que a Matías le gusta.
- **Al principio manda el nivel y al final el equipo.** Como el presupuesto del arma crece con IL², en el piso 3 el 54 % del poder extra viene del nivel y en el piso 15 el 61 % viene del equipo.
- La defensa pierde valor si bajas a pisos más hondos con armadura vieja: hay que renovarla.
- Todo es igual para las 3 clases: misma fórmula y mismo presupuesto. La identidad de cada clase sigue en su kit (vida, defensa, alcance, habilidades).
- Los números no se inflan: un orco del piso 15 tiene unas 2100 de vida (hoy 1127) y el golpe básico del guerrero ahí es unos 176.

Sensibilidad (supremo del piso 10, guerrero):

| Situación | Tardas en matarlo |
|---|---|
| Esperado (nivel 16, equipo IL 16) | 115 s |
| Equipo atrasado (IL 10) | 147 s |
| Mejor equipo (IL 22) | 88 s |
| Sobrenivelado (nivel 22) | 88 s |
| Bajo nivel (nivel 12) | 158 s |

**Esfuerzo:** medio. Hay que reemplazar los multiplicadores de piso y la vida de los jefes por la fórmula, regenerar el equipo de los pisos 2-5 y el fabricado con el presupuesto, y cambiar `hurtPlayer` y `hitEnemy`. Los guardados actuales siguen sirviendo (el equipo se recalcula por su id).

### Opción C: números grandes estilo Tibia (resta plana)

- Todo ×10 (vida 1200, golpes de 200-1500).
- La armadura **resta** puntos fijos a cada golpe: `golpe = max(15 % del golpe, golpe − armadura)`, tanto la del jugador como la de las criaturas.
- Daño con rango aleatorio (mínimo-máximo), como en Tibia.

**Sensación:** más "clásica", combates más lentos y números vistosos. El problema: castiga a quien pega muchos golpes chicos. Con la armadura del piso 1, el misil del mago pierde 42 % del daño, mientras el espadazo del guerrero pierde 18 %. Golpes furiosos (3 golpes) y la flecha básica también pierden. Habría que rehacer el kit del mago y del arquero para no debilitarlos, lo que va contra la regla de no complicar. **Esfuerzo:** alto.

### Comparación rápida

| | A | B | C |
|---|---|---|---|
| Quita la curva dentada | en parte | sí | sí |
| La defensa escala con la profundidad | sí | sí | sí (plana) |
| El equipo sale de una fórmula | no | sí | sí |
| "Primero el nivel, luego el equipo" | no | sí | ajustable |
| El grindeo y el nivel importan contra la criatura | no | sí | ajustable |
| Riesgo para el mago | ninguno | ninguno | alto |
| Esfuerzo | bajo | medio | alto |

---

## 5. Lo que ninguna fórmula arregla sola (problemas de kit)

Estos puntos son de las clases, no del sistema, y conviene decidirlos aparte:

1. **Mago antes de nivel 5:** su básico (7,4 de daño por segundo) es un tercio del del guerrero. Opciones: subir el misil (10 → 14), bajar su espera (1,35 → 1,0 s) o darle la primera habilidad antes.
2. **Jefes por clase:** en el simulador el guerrero mata jefes 1,5 a 2 veces más rápido que arquero y mago. Arquero y mago ganan porque se alejan; si en la práctica reciben más golpes de lo supuesto, quedan en desventaja.
3. **Sostenibilidad del maná:** decidir si en un jefe largo arquero y mago deben quedarse sin maná (y depender de pociones) o poder mantener las habilidades.

---

## 6. Decisiones para Matías

1. **¿Qué opción?** A (ordenar), **B (recomendada)** o C (números grandes).
2. **Objetivos de diseño** (si elige B): ¿le parecen bien 8 s / 40 s / 70 s / 110 s para matar y 12 / 8 / 6 / 5 golpes para morir? Son los números que más cambian la sensación.
3. **Nivel recomendado por piso:** ¿piso 5 ≈ nivel 8, piso 10 ≈ nivel 16, piso 15 ≈ nivel 24 le parece el ritmo de grindeo que quiere?
4. **Diferencia de nivel** (+2 % por nivel arriba, −4 % abajo): ¿sí o no?
5. **Crítico:** ¿ahora (5 %, ×1,5, igual para todos), más adelante desde el equipo, o nunca?
6. **Kit:** ¿subir el básico del mago? ¿Qué hacer con el maná en jefes largos?

---

## 7. Simulador

```
node tools/simular-combate.mjs                               # tablas de jefes y criaturas, modelos actual y B
node tools/simular-combate.mjs guerrero 12 t1 8              # un combate puntual (clase nivel equipo piso [criatura])
node tools/simular-combate.mjs mago 16 22 10 supremo_10 --modelo=B   # en B el equipo es un nivel de objeto (o "esp")
node tools/simular-combate.mjs --modelo=C                    # números grandes con resta plana (solo aproximado: sirve para ver cuánto pierde cada golpe, no está calibrado)
opciones: --uptime=0.7  --acierto=0.5
```

- Lee los datos reales de `src/config.js`, `src/data/pisos.js` y `src/data/items.js`: si cambia el balance, el simulador lo refleja solo.
- Todos los parámetros del modelo B están juntos al principio del archivo (`export const B = {...}`).
- Supuestos por clase: guerrero ataca 75 % del tiempo y le llegan 60 % de los golpes; arquero 60 % y 40 %; mago 70 % y 40 %.
- No simula: esquivas reales, pociones, Sed de sangre, daño en área a varios enemigos ni los ataques especiales de cada jefe (usa su golpe cuerpo a cuerpo o su disparo como referencia).

## 8. Plan si se elige B

1. `src/combate.js` nuevo con las fórmulas (nivel de piso, presupuesto, defensa, diferencia de nivel, crítico), usado por `DungeonScene` y por el simulador, para que no haya dos versiones.
2. `pisos.js`: `nivel` por piso en vez de `hp`/`dmg`; los jefes guardan solo su rol y su tipo.
3. `items.js`: equipo de los pisos 2-5 y fabricado generado con el presupuesto (los ids no cambian, los guardados siguen sirviendo).
4. `hitEnemy` / `hurtPlayer`: nueva reducción por defensa, diferencia de nivel y número de crítico (sobrio, sin destellos).
5. Mostrar el nivel de la criatura junto a su nombre.
6. Regenerar `docs/balance.md`, probar con el simulador y commitear.
