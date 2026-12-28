# Aceptación en placa

## Antecedentes del hardware Waveshare 7B

Prueba física del 19 de diciembre de 2026 con ESPHome 2026.12.0, ESP-IDF 6.1.1 y LVGL 9.6.0. El registro del firmware de prueba con configuración `0xc03d8eaf` confirma la carga por USB, el arranque de CH32V003 y LCD, los 8192 KiB de PSRAM y los límites del GT911 de 1024 × 600. LVGL informó de una operación inicial de 526 ms.

- [x] Se registraron las cinco dianas distintas de Ajustes → Probar pantalla.

| Diana | Centro previsto | Primer acierto |
| --- | --- | --- |
| Superior izquierda | 48, 48 | 51, 76 |
| Inferior izquierda | 48, 552 | 53, 569 |
| Centro | 512, 300 | 509, 298 |
| Superior derecha | 976, 48 | 982, 59 |
| Inferior derecha | 976, 552 | 988, 560 |

El radio de aceptación es de 40 píxeles. La posición del dedo dentro de cada diana varía. Esta prueba comprueba la orientación y la cobertura, pero no mide el error de calibración.

## Estabilidad del LCD

En la prueba inicial a 30 MHz se comunicaron parpadeos y una franja con líneas negras sobre la navegación que persistía con un color fijo. El registro no identificó la causa.

El arranque de la demo a 26 MHz quedó registrado con el LCD y el expansor inicializados. La operación inicial de LVGL comunicada en el registro duró 190 ms. En la foto de Inicio, la banda se sitúa aproximadamente entre las filas 480 y 517. El tramo más largo acaba cerca de la columna 800 y hay una zona más clara entre las columnas 820 y 864. La interfaz actual coloca el menú en y=518. El perfil anterior de 800 × 480 fue descartado para esta placa. Las coincidencias geométricas orientan la prueba, pero no demuestran una causa.

- [x] Instalar la prueba 00 sin LVGL ni táctil y verificar en UART el arranque en 1024 × 600 a 26 MHz.
- [ ] Con el perfil de 26 MHz, observar diez segundos de blanco fijo y comparar con Inicio.
- [x] Comprobar el ejemplo 00. Se observaron las mismas líneas en el mismo lugar sin LVGL. Durante los primeros 140 segundos el registro indicó LCD=OK y 5829 KiB libres. La prueba descarta el menú como origen de la franja, pero mantiene el mismo bus RGB y la misma electrónica.
- [ ] Comparar el mismo LCD con el programa oficial 06_LCD de Waveshare y comprobar si la franja y el parpadeo se reproducen por separado.
- [ ] Tras varias horas sin alimentación, repetir con el mismo binario y comparar posición e intensidad al arrancar. Registrar el parpadeo por separado.
- [ ] Verificar de nuevo las cinco dianas, la navegación y el despertar desde reposo.

## Panel por habitaciones

Prueba del 20 de diciembre de 2026 con ESPHome 2026.12.0 en una Waveshare 7B. La verificación de la API se realizó desde el ordenador con una conexión cifrada. No se enviaron órdenes a luces ni climatizadores.

- [x] Compilar e instalar por OTA una configuración de seis entidades y una lista de tareas.
- [x] Comprobar el retorno del puerto 6053 y confirmar dos veces por la API la identidad del panel y la nueva fecha de compilación.
- [x] Verificar en el configurador que se conservan las cinco entidades anteriores, la lista y la nueva entidad de climatización.
- [ ] Comparar el orden de las estancias, el paso de página y los favoritos con la vista previa.
- [ ] Probar la rueda RGB, las muestras, el brillo y los blancos. Contrastar el valor al soltar con el estado en Home Assistant.
- [ ] Probar encendido, modo, ventilador y límites de la consigna. Verificar los cambios iniciados desde Home Assistant. Restaurar los ajustes previos.
- [ ] Verificar el retorno a la cuadrícula, la desconexión de una entidad y la recuperación tras el reposo.
- [ ] Cerrar el configurador y apagar el ordenador de preparación manteniendo Home Assistant en marcha. Comprobar cambios de estado en ambos sentidos y la lectura de tareas.
- [ ] Guardar un diseño distinto sin instalar. Verificar que la placa mantiene el anterior y recuperar la revisión desde **Historial**.

## Pruebas pendientes

Anota revisión de placa, versión de Home Assistant, versión de ESPHome y confirmación de Git. Registra el resultado de cada prueba.

- [ ] Instalar desde una copia limpia siguiendo el README. Verificar el puerto y los registros.
- [ ] Comprobar los cinco colores y las cinco dianas de Ajustes.
- [ ] Arrancar el panel sin WiFi. Verificar que se puede navegar y que los controles de red quedan inactivos.
- [ ] Conectar y comprobar fecha, hora local, IP, memoria, señal y tiempo activo.
- [ ] Recorrer Inicio, Habitaciones, Tareas y Ajustes. Descartar un reinicio y confirmar otro.
- [ ] Cambiar cada luz y enchufe desde el panel y el móvil. Comparar sensores y unidades con HA.
- [ ] Desconectar un sensor. Esperar que el valor ausente se distinga de cero.
- [ ] Probar una lista vacía, seis y siete elementos. Verificar que la navegación respeta los límites.
- [ ] Añadir desde el teclado, intentar guardar espacios, probar un título largo y crear desde HA «Café y piñones».
- [ ] Crear dos títulos idénticos y completar solo el segundo. Comprobar UID en HA y consultar las hechas.
- [ ] Completar el último elemento de la segunda página. Debe volver a la primera.
- [ ] Revocar el permiso de acciones y verificar errores sin confirmación falsa. Restaurar el permiso.
- [ ] Cortar WiFi con la lista abierta. Verificar bloqueo, reconexión y refresco sin duplicados.
- [ ] Esperar 120 segundos, despertar tocando una luz y comprobar que el primer toque no la conmuta.
- [ ] Actualizar por OTA y comprobar el arranque, las entidades y la lista persistente en HA.

## Tarjetas por dispositivo · 20 de diciembre de 2026

Pruebas con ESPHome 2026.12.0 en copia temporal. Se validaron y compilaron el panel generado, el clásico, la demo y los ejemplos 00–05. Estos resultados corresponden a una versión anterior. Para medir Studio usa el [procedimiento actual](../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal).

| Entidades | Tarjetas | RAM estática (bytes) | Flash usada (bytes) | Binario de aplicación (bytes) |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 6 | 121472 | 1291132 | 1291248 |
| 50 | 30 | 128672 | 1315476 | 1315600 |
| 100 | 60 | 137664 | 1346312 | 1346432 |

El enlazador informa de la RAM estática sobre 341760 bytes y de la flash sobre 8126464. El consumo dinámico depende de LVGL, las suscripciones y el detalle abierto.

- [x] Probar en Chromium con inventario ficticio la elección y el orden de lecturas, la selección individual de salidas, el ajuste climático y la confirmación de una válvula.
- [x] Cargar por USB una prueba temporal de ocho tarjetas con estados, acciones y tareas locales, WiFi y OTA. El arranque informó de CH32V003 y LCD correctos, luz encendida, límites GT911 de 1024 × 600 y WiFi conectado en dos comprobaciones consecutivas. Esta prueba es independiente del historial OTA.
- [ ] Verificar visualmente ambas páginas, nombres largos, símbolos, zonas de pulsación y retorno desde el reposo. Comprobar la segunda página de la regleta y el sensor ambiental con una lectura ausente.
- [ ] Comparar Inicio y Habitaciones tras cada cambio. Probar posiciones, inclinación, modos de ventilador y mandos individuales. Comprobar que «Cancelar» y «Parar» descartan la confirmación anterior.
- [x] Actualizar por OTA la prueba USB con un panel conectado. Comprobar la identidad de la placa, la nueva compilación y el proyecto por mDNS y la API cifrada. La placa confirmó la sincronización con Home Assistant y la recepción de los estados seleccionados. No se accionaron dispositivos reales.
- [ ] Con autorización, probar las órdenes desde la pantalla y la recuperación tras una interrupción de red. Medir memoria libre y latencia al recorrer 100 entidades y abrir repetidamente los detalles.

## Studio · rama feat/full-node

Con datos ficticios se comprobaron la migración, el movimiento en el lienzo, la persistencia, la simulación, SSE y la generación y compilación del panel 7B. Quedan pendientes estas pruebas físicas con autorización del propietario.

- [ ] Instalar por USB, revisar márgenes de 4 px y comprobar cada esquina, la cabecera y la navegación.
- [ ] Cambiar de página, volver a Inicio y abrir Habitaciones, Tareas y Ajustes. Comprobar lecturas compartidas entre páginas y detalles.
- [ ] Contrastar las entidades elegidas con Home Assistant. Verificar confirmación y parada en una instalación de prueba segura.
- [ ] Publicar por OTA, observar la reconexión al puerto 6053 y confirmar la API nativa con el ordenador apagado.

## Inicio Minimal

- [x] Probar en LVGL local con datos ficticios 120 aperturas y cierres, y 180 intentos de abrir tarjetas informativas o interruptores sencillos. Comprobar que solo los controles previstos abren el detalle, que el toque exterior lo cierra y que el fondo de la tarjeta del enchufe no envía órdenes.
- [x] Verificar en Chromium las lecturas ambientales, el icono de ventana, los detalles de luz y clima y la sincronización del interruptor simulado entre Inicio y Cocina.
- [x] Instalar Minimal sin animaciones por OTA en la Waveshare 7B. Tras una reversión del primer intento, verificar la identidad y la compilación durante 90 segundos, la confirmación de arranque de ESPHome y la recepción de estados de Home Assistant con el detalle abierto. La causa de la primera reversión quedó sin determinar.
- [ ] Medir en la placa el tiempo entre el toque y el primer dibujo de cada detalle. Repetir aperturas rápidas, alternar entre tarjetas y comprobar el comportamiento tras el reposo.
- [ ] Comparar en la Waveshare las [capturas de Inicio y Salón](studio.md#sistema-de-diseño) con los mismos valores de entrada. Revisar recorte, tipografía, iconos, separación y respuesta táctil.
- [ ] Alternar páginas migradas y nuevas. Comprobar que se ocultan imágenes y valores anteriores y que se mantiene la fluidez al cambiar el brillo y la posición de la persiana.

## Minimal integrado en Studio · 23 de diciembre de 2026

- [x] Probar en Chromium con inventario ficticio el catálogo de 12 tarjetas y 18 componentes, los detalles de Clima y Luces, la incorporación de equipos y la composición de Inicio.
- [x] Comprobar las 21 fichas, expandir los 32 tamaños de Inicio, abrir un ejemplo vertical de Habitaciones y recorrer los detalles interactivos en Chromium.
- [x] Abrir una revisión anterior, deshacer la reconstrucción, guardar el nuevo Inicio y recuperar la distribución antigua desde Historial con una base temporal.
- [x] Validar y compilar en una copia temporal con ESPHome 2026.12.0 el diseño de ejemplo mediante el generador normal.
- [ ] Contrastar en privado el recuento de equipos compatibles con Home Assistant y revisar las exclusiones.
- [ ] Con autorización, publicar desde Studio y confirmar la reconexión y los estados. Comprobar imagen, táctil, memoria disponible, latencia y recuperación después del reposo en la placa.

## Compatibilidad del contrato React y LVGL · 24 de diciembre de 2026

- [x] Comparar los píxeles de los detalles de brillo, luz RGB y clima al abrirlos por toque y desde el catálogo con las mismas entidades ficticias.
- [x] Comprobar en Chromium la coincidencia del área de contenido completa para la luz RGB, los 32 tamaños de Inicio y los tres de Habitaciones. Al conmutar la luz en el catálogo, el simulador mantuvo su estado y el navegador no envió acciones.
- [x] Validar y compilar en una copia temporal con ESPHome 2026.12.0 el ejemplo con ambas luces y las cabeceras compartidas.
- [ ] Tras una publicación autorizada desde Studio, comparar en la Waveshare la misma revisión, las mismas capacidades y los mismos valores. Verificar por separado imagen, respuesta del GT911, memoria y reconexión. La comparación entre visores no mide el comportamiento físico del panel.

## Minimal con navegación horizontal

- [x] Probar Inicio y Habitaciones en LVGL con 1, 4, 5, 16, 32 y 100 dispositivos ficticios. Verificar los extremos, el retorno a Inicio y el arrastre sobre el interruptor.
- [x] Comparar píxeles de HP, X50 y Roborock en los 32 tamaños y sus detalles. Verificar las dos fuentes de tinta, el cambio de unidades, la pérdida de WAN y las acciones simuladas del robot.
- [x] Comparar en Chromium el catálogo y el simulador con la misma selección ficticia. Mover el router a una página nueva y comprobar el documento enviado a la API simulada.
- [ ] Tras una OTA autorizada desde Studio, medir en la Waveshare 7B la fluidez y el tiempo de ajuste, la respuesta del GT911 y la memoria libre al recorrer repetidamente las páginas. Verificar el bloqueo de gestos con el detalle abierto y comprobar que el arrastre sobre un interruptor no ejecuta acciones. Usar entidades de prueba.

## Migración del editor a Astro

- [x] Comprobar en Chromium el renderizado inicial, la hidratación y el visor WebAssembly en desarrollo, producción local y Docker Compose. Con datos ficticios, recorrer Inicio, Inventario, arrastre, guardado, recuperación desde Historial, catálogo y simulación de Luces y Clima.
- [x] Validar una revisión desde Studio con el worker de Compose y seguir su resultado por SSE. Comprobar también la página y el manifiesto USB con un artefacto ficticio.
- [x] Tras extraer la interfaz de `/usb`, comprobar en SSR un manifiesto de fábrica ficticio y las redirecciones de trabajos inválidos. Comparar en Chromium el botón y el aviso de incompatibilidad antes y después, sin abrir el puerto ni descargar un binario.
- [x] Compilar el diseño de ejemplo para la Waveshare 7B con ESPHome 2026.12.0 en una copia temporal.
- [ ] Tras una instalación autorizada desde Studio, comparar la misma revisión en el simulador y en la placa, y comprobar imagen, táctil y reconexión.


## Primeras tarjetas React con salida LVGL

- [x] Comprobar en Chromium las muestras de Inicio de Luz RGB, Temperatura, Humedad y Clima, los 32 tamaños y la carga de iconos. Probar el cambio local de brillo y de consigna en los detalles React.
- [x] Comparar los campos de la composición React con las tablas LVGL que genera Studio para las cuatro tarjetas en los 32 tamaños. Compilar el firmware 7B del ejemplo con ESPHome en una copia temporal.
- [ ] Con la misma revisión y selección, comparar en la 7B tipografía, rueda de color, zonas táctiles y respuesta de los controles. Realizar la instalación desde Studio con autorización.

## Catálogo de componentes Astro y simulador React

- [ ] Abrir `/catalogo` directamente y recorrer Luz, Clima, Temperatura y Humedad con estados ficticios, muestras y controles locales.
- [ ] Añadir un componente al borrador, volver al configurador y comprobar que el borrador sin guardar y la selección se conservan hasta vincular una entidad.
- [ ] Comprobar Inicio, Habitaciones y el simulador general con la misma fixture y verificar que no se envían acciones a Home Assistant.
- [ ] Ejecutar `npm run dev`, `npm run build` y Docker Compose sin Emscripten ni `packages/design-system/build.sh`.
- [ ] Comparar el contrato consumido por React con `panelModel()` y compilar el ejemplo de firmware en copia temporal. La validación física en la Waveshare sigue pendiente.

## Catálogo web y regresión visual

- [x] Validar las fixtures y el contrato React con las tablas de `panelModel()` mediante `npm test`.
- [x] Construir Studio con `npm run build` y construir el catálogo estático para las pruebas de Chromium.
- [x] Validar y compilar el ejemplo de la Waveshare 7B con ESPHome 2026.12.0 en una copia temporal con datos ficticios.
- [x] Ejecutar las ocho pruebas de interacción y generar las 204 capturas de revisión en Chromium con el catálogo aislado.
- [x] Aprobar las capturas de revisión, generar las 204 baselines en Playwright 1.63.0 sobre Linux amd64 con Node 24.14.0 y activar la comparación visual en el trabajo `catalog` de CI.
- [x] Repetir tres veces la suite del catálogo en el contenedor fijado con las baselines aprobadas. Pasaron los 636 casos.
- [x] Comprobar que un cambio de color deliberado en una copia temporal produce un diff y hace fallar la comparación visual de Luz.
- [x] Verificar el piloto de Luz en Astro con la misma muestra RGB en el catálogo, el configurador y el simulador. Comprobar la apertura del detalle, los ajustes locales y el retorno al borrador desde el catálogo.
- [x] Ejecutar las 10 pruebas de interacción y las 204 comparaciones visuales con el piloto de Luz en el contenedor Linux de CI. Validar y compilar el ejemplo 7B con ESPHome 2026.12.0 en una copia temporal.
- [x] Verificar los cinco módulos del catálogo con 11 pruebas de interacción y 204 comparaciones visuales en el contenedor Linux de CI. Probar Luz, Clima, Temperatura y Humedad también en el editor y el simulador con los mismos datos ficticios. Validar y compilar el ejemplo 7B en una copia temporal tras la migración.
- [x] Tras reorganizar el catálogo, ejecutar las 17 pruebas de interacción, comprobar en SSR el enlace antiguo de Ventana y recuperar el borrador ficticio al volver al configurador. Usar la misma muestra RGB en catálogo, editor y simulación de Inicio y Habitaciones. Compilar el ejemplo 7B con ESPHome 2026.12.0 en una copia temporal.
- [x] Tras mover y refactorizar el configurador en dos pasos, repetir el build y las pruebas de interacción. Comparar en el SSR la geometría y los estilos de la cabecera, el editor y el simulador, y comprobar la validación con eventos SSE de un trabajo ficticio.
- [ ] Resolver los 36 fallos de Temperatura que ya aparecían antes de reorganizar el catálogo. En Linux amd64 con Playwright 1.63.0 y Node 24.14.0, la ejecución inicial y las dos fases de la reorganización dieron 185 casos correctos y los mismos 36 fallos. Las 12 capturas que discrepaban de las baselines fueron idénticas en las tres ejecuciones.
- [ ] Con una revisión autorizada en la 7B, comprobar imagen, manejo táctil y controles en la pantalla física.
- [ ] Tras una instalación autorizada, comparar en la 7B el aspecto del X50 desde 2 × 2, verificar que tocarlo conserva la página y comprobar el estado WAN, las tasas de tráfico y la recuperación tras una desconexión.
