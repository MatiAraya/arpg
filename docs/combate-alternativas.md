# Alternativas para el sistema de daño

Pedido de Matías (10-dic): alternativas para calcular **daño, crítico, resistencias físicas y mágicas y tipos de daño (fuego, hielo, etc.)**, inspiradas en World of Warcraft, League of Legends, Tibia y Guild Wars 2, para elegir la mejor. Documento de opciones: **todavía no cambia el juego**.

Premisas que ya dio Matías:
- **Los muros son buenos.** Quiere jefes que obliguen a subir de nivel o a conseguir equipo. Los monstruos normales pueden ser "relleno" para grindear, como un respawn de Tibia.
- **Todo igual para las 3 clases** (guerrero, arquero, mago).
- A los jefes les faltan **debuffs** (ralentizar, golpes que sí o sí pegan, acelerones): el sistema debe tener espacio para eso.

Para comparar, todas las alternativas usan el mismo caso: **un golpe de 100** contra un objetivo con **poca defensa (50)** y otro con **mucha defensa (150)**.

---

## 1. Cómo lo hace cada juego (resumen)

| | World of Warcraft | League of Legends | Tibia | Guild Wars 2 |
|---|---|---|---|---|
| Defensa física | Armadura → % de reducción. La constante sube con el **nivel del atacante** (clásico: `armadura / (armadura + 400 + 85 × nivel)`, tope 75 %) | Armadura → `100 / (100 + armadura)` | Armadura **resta** puntos al azar (entre la mitad y el total) | El daño se **divide** por la armadura: `daño = arma × poder × coeficiente / armadura` |
| Defensa mágica | Resistencias por escuela (fuego, escarcha, naturaleza, sombra, arcano); la magia ignora la armadura | Resistencia mágica, misma fórmula que la armadura | La magia ignora la armadura; las criaturas tienen % por elemento | Igual que lo físico; además hay "condiciones" (sangrado, quemadura, veneno) que **ignoran la armadura** |
| Crítico | 5 % base, ×2 | Solo desde objetos, ×1,75 | No existe como estadística | Precisión → probabilidad (5 % base); Ferocidad → daño crítico (×1,5 base) |
| Penetración | Existió "penetración de armadura" | Plana y en %; la armadura negativa aumenta el daño | No | Vulnerabilidad: +1 % de daño recibido por acumulación (máx. 25) |
| Escala de números | Grande | Mediana | Chica a mediana, con mucho azar | Grande |
| Sensación | El nivel manda: un enemigo de nivel superior es un muro real | Claro y justo; cada punto siempre ayuda | Clásico, lento, los golpes chicos rebotan | Muchas estadísticas y efectos que se combinan |

---

## 2. Las alternativas

### Alternativa 1: estilo League of Legends

```
daño físico recibido  = daño × 100 / (100 + armadura)
daño mágico recibido  = daño × 100 / (100 + resistencia mágica)
penetración           = la armadura del objetivo se reduce antes de calcular (ej. "ignora 20 %")
crítico               = probabilidad desde objetos; golpe ×1,75
elementos             = fuego, hielo, rayo, etc. son "mágicos"; la criatura puede tener resistencia o debilidad en %
```

**Ejemplo:** el golpe de 100 queda en **67** contra armadura 50 y en **40** contra armadura 150.

- **Clases:** muy justo. El mago pega mágico y el guerrero y el arquero pegan físico, así que un jefe acorazado complica al arquero pero no al mago, y uno "brujo" al revés. Los golpes chicos no se pierden.
- **Muros:** hay que crearlos dando mucha armadura, resistencia o vida al jefe. El nivel no influye por sí solo.
- **Debuffs:** naturales: "reduce tu armadura 30 % por 4 s", "penetra 25 %".
- **Ventajas:** simple de entender ("100 de armadura = la mitad de daño") y muy documentado.
- **Desventajas:** sin muros automáticos por nivel.

### Alternativa 2: estilo World of Warcraft

```
reducción física      = armadura / (armadura + K),   K = 40 + 10 × nivel del atacante,   tope 75 %
magia                 = ignora la armadura; cada criatura tiene resistencia por elemento (fuego, hielo, rayo, sombra...)
crítico               = 5 % base para todos (más con equipo); golpe ×2
diferencia de nivel   = cada nivel que el enemigo te supera reduce tu daño y tu probabilidad de pegar
```

**Ejemplo** (atacante nivel 10, K = 140): el golpe de 100 queda en **74** contra armadura 50 y en **48** contra armadura 150. Si el atacante es nivel 20 (K = 240), la misma armadura 150 solo reduce 38 % → **62**.

- **Clases:** justo, igual que la 1.
- **Muros:** **automáticos.** Un jefe 5 niveles sobre usted tiene más vida y además su armadura rinde más contra usted, y usted rinde menos contra él. La forma de pasarlo: subir de nivel (grindear) o mejor equipo. Es el sistema que mejor calza con "quiero muros".
- **Debuffs:** igual de naturales que en la 1.
- **Ventajas:** el nivel pesa mucho, el grindeo se siente, y la armadura vieja pierde valor al bajar más hondo (hay que renovar equipo).
- **Desventajas:** si se exagera la diferencia de nivel, un jefe puede ser imposible en vez de difícil. Hay que poner topes.

### Alternativa 3: estilo Tibia

```
daño del golpe        = al azar entre 0 y máximo;  máximo ≈ skill × ataque del arma × factor + nivel / 5
armadura              = resta al azar entre armadura/2 y armadura
escudo                = puede bloquear el golpe entero
magia                 = ignora la armadura; depende de nivel y magic level; criaturas con % por elemento
skills                = suben con el uso (espada, distancia, magia)
```

**Ejemplo:** contra armadura 50 el golpe de 100 queda en **51 a 75**; contra armadura 150 queda en **0 a 25**. Un golpe de 20 contra armadura 50 queda en **0**.

- **Clases:** castiga a quien pega muchos golpes chicos (flecha básica, misil del mago). Habría que rehacer el arquero y el mago.
- **Muros:** fuertes y bruscos. Con poca arma, un jefe acorazado "no le entra".
- **Debuffs:** existen en Tibia (paralizar, veneno), pero el sistema no tiene penetración.
- **Ventajas:** sabor clásico, mucho azar emocionante, y el skill por uso refuerza el grindeo.
- **Desventajas:** difícil de balancear y desigual entre clases. Es el más trabajoso de implementar.

### Alternativa 4: estilo Guild Wars 2

```
daño directo          = daño base × poder / armadura del objetivo
crítico               = Precisión → probabilidad (5 % base);  Ferocidad → daño crítico (×1,5 base)
condiciones           = sangrado, quemadura, veneno: daño por segundo que IGNORA la armadura y escala con "daño de condición"
efectos               = Vulnerabilidad (+1 % de daño recibido por acumulación, máx. 25), Protección (−33 %), Lentitud, Debilidad
```

**Ejemplo:** el golpe de 100 contra armadura normalizada 1000 hace **100**; contra 2000 hace **50** (el doble de armadura, la mitad de daño).

- **Clases:** da mucha identidad: un mago que quema, un arquero que hace sangrar, un guerrero que aplica vulnerabilidad.
- **Muros:** se crean con armadura alta, pero las condiciones la saltan: siempre hay "otra forma" de ganar.
- **Debuffs:** es el sistema más rico en eso, justo lo que pidió para los jefes.
- **Ventajas:** muy profundo y con mucha variedad de equipo (poder, precisión, ferocidad, condición).
- **Desventajas:** muchas estadísticas. Es más difícil de leer en pantalla y de balancear al principio.

### Alternativa 5 (recomendada): híbrida

Tomar lo mejor de cada uno:

| Pieza | De dónde | Cómo |
|---|---|---|
| Reducción física y mágica | WoW + LoL | `defensa / (defensa + K)`, con K que sube con el nivel del atacante; tope 75 %. Armadura para lo físico, resistencia mágica para lo mágico |
| Muros | WoW | Jefes con nivel propio (por ejemplo +3 a +6 sobre su piso) y diferencia de nivel con tope |
| Elementos | Tibia + WoW | Físico, fuego, hielo, rayo, veneno y sagrado. Cada criatura tiene un % por elemento (ej. no-muerto: fuego −25 % de resistencia, veneno +100 %) |
| Crítico | GW2 | 5 % base igual para todos, ×1,5. El equipo puede subir la probabilidad (precisión) o el daño crítico (ferocidad) |
| Debuffs y estados | GW2 | Lentitud, quemadura, sangrado, vulnerabilidad, debilidad, "golpe certero" que no se puede esquivar. Los usan las criaturas **y** el jugador |
| Penetración | LoL | Pocas fuentes y raras (ej. un arma de jefe que "ignora 15 % de armadura") |
| Azar | Tibia | Cada golpe varía ±10 % para que no sea monótono |

```
1. daño base       = daño de la habilidad × (1 + 0,045 × poder extra)     (ataque o inteligencia, como hoy)
2. crítico         = con probabilidad p: × (1,5 + daño crítico del equipo)
3. azar            = × 0,9 a 1,1
4. elemento        = × (1 − resistencia del objetivo a ese elemento)       (puede ser negativa = debilidad)
5. defensa         = × (1 − min(75 %, defensa / (defensa + 40 + 10 × nivel del atacante)))
                     defensa = armadura si es físico, resistencia mágica si es elemental
6. diferencia de nivel = +2 % por nivel sobre el objetivo (máx. +10 %), −5 % por nivel bajo él (máx. −50 %)
7. estados         = vulnerabilidad (+), debilidad (−), protección (−)
```

**Ejemplo en el juego**, arquero nivel 12 contra el supremo del piso 10 (nivel 18, armadura 150):
flecha potente 75 × 2,0 de poder = 150 → sin crítico → defensa: 150 / (150 + 40 + 10 × 12) = 48 % → **78** → 6 niveles por debajo, −30 % → **55**. Si sube a nivel 16 (y sin cambiar de arco): defensa 43 % → 86 → −10 % → **77**. Además, con un arco de jefe que penetra 15 %: **≈82**. El muro se pasa grindeando o con equipo, justo lo que Matías busca.

- **Clases:** justo para las 3. Cada una puede tener su elemento y sus estados sin que la fórmula las favorezca.
- **Muros:** deliberados, controlados por el nivel del jefe y con topes para que nunca sean imposibles.
- **Debuffs:** la base para jefes más entretenidos (ralentizar y luego área, acelerón del jefe guerrero, golpe certero del jefe arquero).
- **Desventajas:** más piezas que la 1. Se puede implementar por etapas: primero 1 + 5 + 6 (defensa y nivel), luego elementos y crítico, al final estados.

---

## 3. Comparación para elegir

| | 1. LoL | 2. WoW | 3. Tibia | 4. GW2 | **5. Híbrida** |
|---|---|---|---|---|---|
| Golpe 100 vs armadura 50 / 150 | 67 / 40 | 74 / 48 | 51-75 / 0-25 | 100 / 50 (escala propia) | 74 / 48 (±10 %) |
| Muros por nivel | no | **sí** | por equipo | no | **sí, con tope** |
| Justo con las 3 clases | sí | sí | no | sí | sí |
| Daño físico y mágico separados | sí | sí | sí | parcial | sí |
| Elementos (fuego, hielo...) | básico | sí | sí | por condiciones | sí |
| Crítico | por objetos | 5 % ×2 | no | rico | 5 % ×1,5 + equipo |
| Debuffs y estados | algunos | algunos | algunos | **muchos** | muchos |
| Fácil de entender | **muy** | sí | sí | no | sí |
| Esfuerzo | bajo | medio | alto | alto | medio, por etapas |

**Recomendación: 5 (híbrida),** implementada por etapas. Si se prefiere lo más simple posible, la **2 (WoW)** es la mejor de las "puras" para un juego con grindeo y muros.

---

## 4. Lo que Matías elige

1. **Alternativa:** 1, 2, 3, 4 o 5.
2. Si es 5 o 2: **¿qué tan duro es un muro?** Por ejemplo, ¿un jefe 6 niveles arriba debe ser "muy difícil" o "casi imposible"?
3. **Elementos:** ¿le sirve la lista físico, fuego, hielo, rayo, veneno y sagrado, o prefiere otra?
4. **Crítico:** ¿lo quiere visible desde el inicio o solo desde el equipo?

Después de elegir, adapto el simulador (`tools/simular-combate.mjs`) a la alternativa y propongo los números concretos.

## Fuentes

- WoW: [Damage reduction (Wowpedia, copia)](https://npc6388.github.io/wow-classic-warrior-tank-guide/Sources/wowpedia_damage_reduction.html), [Armor penetration (warcraft.wiki.gg)](https://warcraft.wiki.gg/wiki/Armor_penetration)
- League of Legends: [Armor](https://wiki.leagueoflegends.com/en-us/Armor?oldid=4073057), [Armor penetration](https://wiki.leagueoflegends.com/en-us/Armor_penetration), [Critical strike](https://wiki.leagueoflegends.com/en-us/Critical_damage)
- Tibia: [Melee (TibiaWiki)](https://tibia.fandom.com/es/wiki/Melee), [Fórmula de defensa y armadura (TibiaQA)](https://www.tibiaqa.com/18043/what-is-the-current-defense-and-armor-formula)
- Guild Wars 2: [Damage](https://wiki.guildwars2.com/wiki/Damage), [Damage calculation](https://wiki.guildwars2.com/wiki/Damage_calculation), [Precision](https://wiki.guildwars2.com/wiki/Precision), [Ferocity](https://wiki.guildwars2.com/wiki/Ferocity)
