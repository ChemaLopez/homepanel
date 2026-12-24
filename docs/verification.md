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

## Comparación de Inicio con las demos

- [x] Probar en LVGL local con datos ficticios 120 aperturas y cierres, y 180 intentos de abrir tarjetas informativas o interruptores sencillos. Comprobar que solo los controles previstos abren el detalle, que el toque exterior lo cierra y que el fondo de la tarjeta del enchufe no envía órdenes.
- [x] Verificar en Chromium las lecturas ambientales, el icono de ventana, los detalles de luz y clima y la sincronización del interruptor simulado entre Inicio y Cocina.
- [x] Instalar Minimal sin animaciones por OTA en la Waveshare 7B. Tras una reversión del primer intento, verificar la identidad y la compilación durante 90 segundos, la confirmación de arranque de ESPHome y la recepción de estados de Home Assistant con el detalle abierto. La causa de la primera reversión quedó sin determinar.
- [ ] Medir en la placa el tiempo entre el toque y el primer dibujo de cada detalle. Repetir aperturas rápidas, alternar entre tarjetas y comprobar el comportamiento tras el reposo.
- [ ] Comparar en la Waveshare las [capturas de Minimal y Control](studio.md#comparar-las-dos-demos) con los mismos valores de entrada. Revisar recorte, tipografía, iconos, separación y respuesta táctil.
- [ ] Alternar páginas clásicas y nuevas. Comprobar que se ocultan imágenes y valores anteriores y que se mantiene la fluidez al cambiar el brillo y la posición de la persiana.
