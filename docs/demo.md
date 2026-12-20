# Probar HomePanel sin Home Assistant

La demo utiliza las tarjetas fijas del panel clásico. Permite probar LVGL, el controlador RGB, el GT911 y el reposo. Las luces, los sensores, el reloj y las tareas se simulan dentro del ESP32. Funciona sin red, secretos ni Home Assistant. Para explorar luces y climatización por habitaciones abre las [simulaciones del configurador](configurador.md#en-la-pantalla).

## Prueba inmediata desde el ordenador

Abre [preview/index.html](../preview/index.html) con doble clic. Es una maqueta HTML independiente que funciona sin servidor. Puedes cambiar luces, crear y completar tareas, recorrer páginas y probar las dianas a distintas escalas. Restablecer recarga los datos de muestra.

El navegador dibuja con HTML y CSS, con teclado adaptado al español. El firmware usa el teclado estándar de LVGL. Para evaluar brillo, colores reales, fluidez, memoria, reposo y precisión del GT911 necesitas la placa.

## Instalar la demo física

La primera compilación necesita Internet en el ordenador para descargar ESP-IDF, herramientas y LVGL. Una vez instalada, la demo funciona incluso con el router apagado. Desde la raíz de la carpeta, si todavía no has instalado ESPHome, ejecuta `bash scripts/setup.sh`.

```bash
bash scripts/demo.sh check
bash scripts/demo.sh build
```

El primer comando valida y genera C++. El segundo construye el firmware. Ninguno escribe en la placa. Si aparece `Failed to resolve github.com`, comprueba el acceso del ordenador a GitHub y repite el paso de compilación. Que ESPHome esté instalado no implica que ESP-IDF esté disponible.

Conecta el cable de datos al puerto UART1 del puente CH343 si coincide con tu revisión. Identifica el puerto según [la guía USB](../README.md). La instalación sustituye el programa de fábrica o el que tuvieras instalado. Sustituye el puerto de ejemplo por el de tu equipo.

```bash
bash scripts/demo.sh flash /dev/ttyACM0 2>&1 | tee demo-7b.log
```

En Windows, desde el entorno virtual correspondiente, usa `esphome run firmware/demo.yaml --device COM5` con el puerto correcto. Tras la carga espera a que aparezca **DEMO 7B · Local**. Ctrl+C cierra los registros y el programa sigue funcionando.

## Comprobar el panel en cinco minutos

1. **Color y uniformidad.** En Ajustes toca Probar pantalla. Debe ocupar los 1024 × 600 píxeles. Con cada toque pasarás de rojo a verde, azul, blanco, negro y finalmente a las dianas. Mira si hay píxeles fijos, bandas, parpadeos o bordes recortados. El quinto campo es negro a propósito.
2. **Táctil.** Toca los círculos de las cuatro esquinas y el centro. Cada acierto se pinta de verde una vez. Los centros previstos son (48,48), (976,48), (512,300), (48,552) y (976,552). El radio de acierto es 40 píxeles. Comprueba las coordenadas también fuera de los círculos. Pulsa Volver. Si el táctil no responde, pulsa RESET y usa [el ejemplo de coordenadas](../examples/03-touch-test.yaml).
3. **Controles.** Cambia Salón en Inicio y confirma el estado en Dispositivos. Comprueba las tres tarjetas, la hora simulada que arranca a las 18:35 y los sensores que varían cada cinco segundos.
4. **Tareas.** Empieza con siete pendientes y una hecha. Completa la única de la segunda página. Deberías regresar a la primera. Completa solo una de las dos llamadas «Comprar café». Añade una nueva con el teclado y comprueba el contador. Hay 32 posiciones en RAM, contando también las completadas.
5. **Reposo y reinicio.** Deja de tocar durante 60 segundos. La retroiluminación debe apagarse. Despierta y comprueba que la primera pulsación no ha conmutado una luz. Reiniciar en Ajustes pide confirmación y restaura la demostración inicial.

Anota la revisión de placa, el resultado y las coordenadas que difieran del objetivo. Acertar cinco dianas no garantiza precisión en todos los puntos ni sustituye una calibración.

## Qué comparte la demo con los paneles conectados

- [common.yaml](../firmware/common.yaml) reúne navegación, estado de tareas y [prueba de pantalla](../firmware/features/display_test.yaml) para las tres variantes. [shared.yaml](../firmware/shared.yaml) añade la interfaz de tarjetas fijas que comparten el clásico y la demo.
- [demo.yaml](../firmware/demo.yaml) incluye [mock.yaml](../firmware/demo/mock.yaml) y su [almacén en memoria](../firmware/demo/mock_store.h). Ofrece a la interfaz los mismos identificadores de sensores y scripts que la integración real. La marca interna `ha_online` habilita los botones simulados.
- [homepanel.yaml](../firmware/homepanel.yaml) añade la red, API, OTA y entidades reales del clásico. Para pasar al panel por habitaciones genera `firmware/panel.yaml` con el [configurador](configurador.md). En ambos casos instala **por USB** siguiendo el [README](../README.md#4-grabar-por-usb). La demo carece de OTA.

## Confirmar la variante 7B

La cabecera muestra **DEMO 7B · Local**. Busca en el registro CH32V003, el estado del LCD, los límites del GT911 y la resolución 1024 × 600 de LVGL. El reposo comienza al minuto. Si aparece CH422G, comprueba que has grabado el binario nuevo con [el perfil 7B](../firmware/hardware/waveshare-7b/board.yaml).
