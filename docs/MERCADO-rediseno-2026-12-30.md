# Mercado de Olocuilta: rediseño del nivel (30 dic 2026)

Pedido: convertir el nivel 1 en un lugar real para un shooter de un jugador con cámara al hombro. Libertad total de diseño. Con mapas de normales y rugosidad, instancing, ruido procedural en superficies, cielo HDRI, recursos gratis (Poly Haven, CC0) y luces de noche bien diseñadas.

## El lugar

Son casi las nueve de la noche y llovizna. La gente cenaba y los puestos cerraban cuando cayó la invasión. Media red eléctrica murió. El mercado sigue vivo con su planta de emergencia, así que **la luz cuenta dónde hubo gente**: lo encendido es refugio o ruta, lo apagado es peligro o secreto.

Lenguaje de arquitectura (de los conceptos del usuario): repello crema con zócalo azul marino, lámina azul curva, louvres verde limón, columnas estriadas, estructura de acero verde con cerchas amarillas, cortinas metálicas, toldos a rayas.

## Zonas y ritmo

| Zona | Qué es | Ritmo | Hito | Asimetría y altura |
|---|---|---|---|---|
| Z0 Plaza | Parque frente al mercado | Calma, anticipación | Pórtico de seis columnas y fachada azul | Oeste: portales de dos pisos con balcón. Este: calle abierta con parada, vehículos y vista al incendio |
| Z1 Vestíbulo | Control y puestos de lotería y flores | Compresión, techo bajo | Cortina a medio bajar | Caseta de un solo lado |
| Z2 Nave | Venta de fruta, verdura y ropa | Primer combate grande | Bahía del techo caída, por donde entra la luna | Este: galería de dos pisos con locales y rampa. Oeste: nave alta con louvres a la calle |
| Z2b Comedores | Pupuserías con las mesas servidas | Alivio, opcional | Rótulo turquesa y radio | Patio más bajo de techo, salida trasera |
| Z3 Rotonda | Cruce antiguo del mercado | Encuentro con el papá | La lámpara enorme | Puesto a un lado, segundo nivel solo al norte |
| Z3b Bodega | Almacén | Tensión, solo golpes | La linterna de la niña | Pasillos de anaqueles, altura al noreste |
| Z4 Pasaje | Calle techada de puestos | Emboscada en un pasillo | Toldos en zigzag | Quiebre de ancho a la mitad y un patio lateral |
| Z5 Derrumbe | Salida vieja del mercado | Espectáculo | Fuego tras la losa | Todo roto hacia el este |
| Z6 Patio de carga | Basura, contenedores, andén | Trepar, vista | Compactadora | Ruta alta y ruta baja |
| Z7 Parqueo | Defensa final | Clímax | Ciudad en llamas y nave | Se conserva casi todo (lo aprobó el usuario) |

## Lo que no se toca

- La misión, sus escenas, el conteo de civiles y los encuentros. Se mueven puntos solo si la zona nueva lo exige.
- El código de enemigos.
- Sin enemigos afuera, antes de entrar (regla del usuario).
- El centro de la plaza queda libre; la basura va contra las paredes; mesas a los lados del camino (regla del usuario).
- El parqueo, el círculo y la ciudad que arde.

## Reglas de medida

- Pasillos de 4 m o más, puertas de 2.5 × 3 m o más, peleas de horda en 11 m o más de ancho.
- Techo de 4 m o más donde se pelea.
- Escalones de 0.27 m o menos. Las rampas son una losa visible sobre escalones bajos ocultos (el motor no tiene pendientes). No hay pisos bajo 0.
- Cobertura baja de 0.95 a 1.2 m, alta de 2 m o más, separadas de 4 a 7 m, y que frene balas de verdad (caja en `bx`, no solo en `boxes`).
- Nada atravesado a la altura de la cámara (1.2 a 2.2 m) a menos de 1.5 m del camino central.
- Los enemigos caminan en línea recta: cada pelea en un espacio abierto y visible entre sí, sin formas de U.

## Plan de luces

Tres capas, siempre con una fuente física visible:

1. **Luna** (fría, casi vertical): da la forma, las sombras y el borde de los techos. Es la única que proyecta sombra dinámica.
2. **Luces de trabajo** (pocas y fuertes): faroles altos de sodio, tubos fluorescentes fríos de la planta de emergencia, bombillos cálidos bajo cada toldo habitado. Caen en conos hacia abajo, no en esferas.
3. **Acentos**: rótulos, fuego lejano al este, una luz roja de emergencia donde hay peligro.

| Uso | Color | Dónde |
|---|---|---|
| Camino correcto | cálido 2700 K | La puerta principal, cada umbral siguiente |
| Refugio, gente | cálido suave | Bajo toldos con civiles |
| Peligro | blanco frío, a veces parpadea | Nave, bodega |
| Secreto | turquesa | Comedores |
| Final | naranja de fuego | Del derrumbe en adelante |

Regla de contraste: el fondo del camino siempre más claro que los lados. Entre dos charcos de luz hay sombra legible, nunca negro. El piso mojado refleja las lámparas y así marca la ruta.

## Qué es aproximación

- **Iluminación global**: no hay GI en tiempo real. Se imita con la luz de ambiente sacada del HDRI, el mapa de techos que ya existe (qué está bajo techo) y rebotes de color por zona.
- **Reflejos del piso mojado**: brillo de las lámparas y del cielo HDRI según la rugosidad. No son reflejos exactos de los objetos.
- **Luz volumétrica**: halos calculados por lámpara, sin sombras dentro del haz.
- **Sombras de contacto**: manchas suaves bajo muebles y muros, además de la sombra de la luna.

## Orden

Z0 y Z1 primero, a calidad final. El usuario la prueba. Después Z2, y así zona por zona.

## Estado de la zona 1 (30 dic, después de verla en capturas)

- Construida: plaza, fachada, pórtico, vestíbulo, portales, farmacia, calle en llamas, avenida e iglesia. Las zonas 2 en adelante siguen como estaban, salvo la luz y los materiales nuevos.
- Caída de la gráfica: `paintTex` pintaba las texturas 2048 de los personajes en un solo dibujo (más de 2 s en la Intel Iris Plus) y Windows reiniciaba la GPU. Ahora va en baldosas de 256 px.
- Carga: `renderer.compile` preparaba los shaders para la pantalla y el composer los compilaba otra vez. Ahora se compilan contra el composer y sin congelar la página.
- Los mapas normales se suben a 512 px. Costo estimado de texturas del nivel: 392 MB antes, 423 MB ahora.
- Aproximaciones: las sombras de las lámparas salen de una vista desde arriba (muros y columnas sí, muebles y personas no); los reflejos solo muestran lo que está en pantalla; el rebote de luz es fingido.
- Desde la calle no se dibuja lo que la puerta no deja ver (`cutHidden`): entre 30 y 252 mallas menos por cuadro, comprobado con 7 vistas idénticas píxel a píxel.

## Zona 2, la nave: hecha (30 dic)
Código: `buildNave()` en `index.html` (piezas compartidas con la plaza en `marketParts()`). Copia anterior: `outputs/index-antes-de-la-nave-2026-12-30.html`.
- **Asimetría**: cumbrera corrida a x = −7 (14,2 m), alero oeste 10,4 m, este 8,8 m. Oeste a un solo nivel; este con tiendas y galería a 4,32 m. Un quiosco en (−0,8, 29,2) tapa el fondo y dobla el camino.
- **Hito**: hueco en el techo (`HOLE`, x 4..17, z −4,5..9,5): caen luna y lluvia, cercha y escombro debajo. `ROOFS` lleva la nave en 4 rectángulos por eso; si cambia el hueco, cambian los dos.
- **Barrios**: fruta (noroeste), entrega con carro, flores, panadería que se atraviesa, carnes y mariscos (este), refugio del grupo A tras mesas volcadas, ropa tendida (suroeste), arco a la rotonda y puerta de servicio.
- **Rutas**: escalera (13..16,2; z 17..24), cajas amarillas (z 45) y el extremo caído de la galería (z −3,6..−14) forman un circuito.
- **Pelea E03**: puntos nuevos; dos brutos caen cerca del hueco, artilleros en la galería (y 4,4, `drop: 4`).
- **Civiles**: llegan a un punto a 0,7 m (antes 0,4): tres se bloqueaban entre sí.
- **Quitado**: clavijas de escalada, puentes y galerías altas de la nave vieja.
- `urban_mercado.glb`: frutas de las javas simplificadas (~70 % menos triángulos).

### Nave, segunda versión (30 dic; el usuario: "way smaller and emptier")
Copia de la primera: `outputs/index-nave-v1-2026-12-30.html`. Estas medidas reemplazan las de arriba.
- **Altura**: cumbrera 20 m, alero oeste 14,4 m, este 12,6 m (`naveRoof`).
- **Nivel oeste** a 4,32 m (x −24..−17,5; z 24..40) con su escalera, y **puente** de acero hasta la galería este (z 25..27,2).
- **Puestos**: de 11 a 39, espalda con espalda; tipos nuevos en `stall()`: `ropa`, `ollas`, `zapatos`, `dulces`. Mantas con mercancía en el piso, sin colisión, para llenar sin cerrar la pelea.
- **Pelea E03**: un artillero en el puente y otro en el nivel oeste. La entrega y el carro pasaron a la esquina noroeste (z 43).

## Luz de la nave: neón en vez de bombillas (30 dic)

El usuario dijo que tantas bombillas cálidas no daban ambiente. Quedan 4 bombillas de puesto; mandan los rótulos de neón (`neon()` en `marketParts`): naranja en comedor y platos típicos, turquesa en pupusas, mariscos y refrescos. `rimLights()` toma los dos bordes de luz del héroe de las lámparas reales cercanas: naranja de las cálidas, turquesa de las frías.

## Zona 3: la rotonda (30 dic)

`buildRotonda()`, llamada después de `buildNave()`. Antes: caja de 21 × 21 m. Ahora:

- Sala redonda de 32 m de ancho (centro −8.5, −38; `ROT`), 16 columnas, cúpula de hierro y vidrio de unos 22 m con el lado este roto: por ahí entran la lluvia y la luna.
- Al este, una calle sigue desde el arco de la nave hasta el Pasaje El Carmen. La pared redonda se acaba, el techo se acaba, las casas se cierran y los toldos se juntan; el mismo piso sigue dentro del pasaje.
- Reja en z −55.3 (antes cortina en −42.3): se ve el pasaje antes de que se abra.
- Oeste: Pupusería La Ceiba bajo la galería; ahí se esconde el grupo B. La galería (4.3 m) sube por la escalera junto al arco y baja por las cajas amarillas.
- Luces: la lámpara enorme entre dos postes, neón naranja (pupusería), neón turquesa (HOTEL), luna.
- Movidos con el mapa: ruta de civiles (`SAFE`), grupo B, encuentro E04, zona del pasaje (empieza en z −57), sonidos y cámara de la escena del pasaje.
- El pasaje pierde sus primeros 14 m (z −42 a −56): ahora son parte de la rotonda.

## Zona 3b: la bodega (30 dic)

El usuario: "super small and poorly designed". `buildBodega()`, después de `buildRotonda()`. Antes 19 × 28 m y 8 m de alto; ahora 35 × 40 m bajo un techo de dientes de sierra de 11 a 14 m (`BOD`).

- Se entra bajo, debajo de la plataforma de la oficina, y la nave se abre.
- Norte: piso libre para la pelea a puños, con tarimas de cobertura, montacargas y una grúa amarilla con carga colgando.
- Sur: estantes de 7 m; el del medio está caído sobre el siguiente y se camina por debajo.
- Este: muelle de carga con un camión; una puerta a medio abrir deja ver el incendio.
- Sureste: el cuarto frío, donde se esconde la niña (41, −58.6), con su linterna.
- Arriba: escalera, plataforma y pasarela hasta los contenedores (power-up); se baja por las cajas amarillas.
- Luces: luna por los vidrios del techo, cuatro lámparas cálidas, neón naranja CARGA Y DESCARGA y neón turquesa CUARTO FRÍO.
- Movidos: E04b, zona de puños, ruta de regreso de la niña, sonidos. En la escena del rescate la niña ahora se vuelve hacia el héroe.
- La fila de edificios del este se corrió detrás de la bodega.

## Zona 4: la colonia (30 dic)

El usuario: no es un callejón, es la colonia detrás del mercado: "a street with houses", con los puestos de la gente frente a sus casas, puentes altos con bicicletas; "a lot broader and bigger". Y luego: "the houses are stacked up super high... you see up and you still see someone's balcony... little condominiums". `buildColonia()`, después de `buildBodega()`. El pasillo medía 11 m de ancho; ahora hay unos 24 m de fachada a fachada, más la calle lateral y la cancha (60 m de punta a punta).

- Calle principal (z −56 a −102) con edificios de 5 a 7 pisos. `casa()` es la planta baja; `pisos()` apila los demás: cada piso con su color, su saliente, balcones, ropa, aires.
- Oeste: calle lateral hacia un cerro de casas con una capilla arriba (solo se ve). Este: la cancha.
- Ruta alta (y 5): gradas, pasarela azul y amarilla, galería por las casas del oeste, puente viejo, terraza con botiquín; se baja por las cajas amarillas. Dos puentes más arriba, solo para ver.
- Un bus parado en medio de la calle es la cobertura. La viga caída está en la puerta de la Casa Comunal.
- Luces: tres faroles de sodio, neón naranja y turquesa, reflector frío en la cancha, puertas abiertas.
- La calle ya no tiene techo: llueve y se ve el cielo. Se bajó la fila de edificios de atrás para dejar ver el cerro.
- E05, la escena de los heridos y los sonidos se movieron. Los civiles siguen en x = 0: dejar libre ese carril.

## Zonas 5 a 7: el final (30 dic)

El usuario: "lets just finish that final section". `buildFinal()`, después de `buildColonia()`, que le presta sus piezas (`pisos`, `bus`, `bici`, `cable`). La jugabilidad no cambió: mismos botones, carriles, encuentros y círculo; las cajas viejas quedan como colisión invisible.

- **Casa Comunal (Z5):** la gente dormía ahí: colchones, velas, agua, papel picado. Medio techo se cayó. El mezanine es `STORY.balcony`; al caer aparece `STORY.rubble` (la losa como rampa). La grieta (`STORY.crack`) ya deja ver el fuego.
- **Patio de carga (Z6):** edificio a medio construir (12 m), bodega fría azul, contenedores (14 m), camión. Se sube por las agarraderas amarillas o por el andamio nuevo del lado sur (dos tramos y una pasarela). Los contenedores de basura y el escombro van pegados a su colisión y se van con ella.
- **Parqueo y terminal (Z7):** gasolinera encendida al este (la seña que se ve desde el patio), terminal de buses al oeste, carpa de primeros auxilios, carros, torres de luz, edificios de colores alrededor.
- **La ciudad de atrás:** `cityLights()` enciende ventanas en los edificios del paquete; la pared larga del norte se cortó en edificios de distinta altura. Tres edificios nuevos también se queman.
- `STORY.streetFires` se enciende por zona: la calle de la plaza, o detrás de la Casa Comunal.
- Dejar libre: el centro del círculo (la cápsula), las tres entradas del anillo y la franja norte x 56–70 (trepadores).
- Sin rehacer: el cuarto lateral de Comedores, junto a la nave.
