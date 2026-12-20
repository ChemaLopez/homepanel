# 12 · Diagnóstico y recuperación

Empieza por la primera fase que falla. Guarda el primer error completo sin credenciales.

| Síntoma | Comprobación inicial |
| --- | --- |
| No aparece puerto | Cable de datos, conector UART1 y selector del CH343 |
| Permiso denegado en Linux | `ls -l /dev/ttyUSB0` y `id`. Solicita acceso al grupo propietario y vuelve a iniciar sesión |
| Monitor vacío | UART0 del ESP32 mediante UART1, velocidad 115200, pulsa RESET |
| Arranques continuos | Alimentación estable y registro de reinicio con el programa 01 |
| Pantalla negra | Prueba 00, inicialización de PSRAM, EXIO2 y EXIO6 |
| Luz sin imagen | Resolución, reset y perfil RGB de la placa |
| Sin respuesta táctil | Programa 03, bus I²C, IRQ GPIO4 y reset EXIO1 |
| Sin WiFi | SSID de 2,4 GHz y contraseña local |
| Sin HA | IP, puerto 6053, clave API, estado de la integración y permisos |
| Falla OTA | Usa la IP en lugar de mDNS. Comprueba la contraseña anterior del firmware |

### Configurador local

| Síntoma | Qué revisar |
| --- | --- |
| La web no abre | Desde `configurator/` ejecuta `npm ci` y `npm run dev`. Abre `http://127.0.0.1:4173` en ese ordenador |
| Descubrir devuelve 401 o 403 | Comprueba el token y su URL. Reinicia Node al editar `.env`. Con un proxy inverso, comprueba también el acceso a `/api/websocket` |
| Faltan dispositivos o controles | Revisa las áreas, las entidades ocultas o deshabilitadas y los atributos en Home Assistant. Pulsa **Redescubrir** |
| No aparece la selección tras guardar | **Guardar borrador** solo genera archivos locales. Instala `firmware/panel.yaml` por USB o usa la opción OTA |
| La transferencia llega al 100 % y sigue esperando | La placa se reinicia. Comprueba la red, la resolución de `<device_name>.local` y el puerto 6053 antes de repetir la instalación |
| Las tarjetas aparecen pero los controles fallan | Revisa **HA OK**, el permiso de ejecución de acciones en ESPHome y el estado de la entidad |

### Recuperación USB

Con el puente UART1 conectado, inicia la grabación. Si se detiene al conectar, mantén BOOT, pulsa RESET brevemente y libera BOOT al comenzar la transferencia. En USB nativo compartido con CAN, el fabricante indica desconectar la alimentación, mantener BOOT, conectar el cable Type-C al USB nativo y soltar BOOT tras encender. Vuelve a detectar el puerto. Graba primero 01 para aislar fallos y luego el firmware principal. Pulsa RESET al terminar. No cambies EXIO5 sin comprobar la revisión.

## El firmware se graba pero la pantalla queda negra

Desde la raíz del proyecto, cierra otros monitores y recoge primero el registro de la demo instalada. Cambia el puerto si ha variado.

```bash
.venv/bin/esphome logs firmware/demo.yaml --device /dev/ttyACM0 2>&1 | tee demo-arranque.log
```

Pulsa RESET una vez, espera al menos 15 segundos y pulsa Ctrl+C. Conserva el registro desde el inicio, incluido cualquier mensaje de PSRAM, error de I²C o reinicio. Guarda el archivo ELF de esa versión si necesitas interpretar una traza después de recompilar. Los archivos .log están excluidos de Git.

Para separar el hardware de la interfaz, el [diagnóstico 00](../examples/00-lcd-diagnostic.yaml) dibuja una sola vez cuatro barras verticales (rojo, verde, azul y blanco) con el controlador RGB, el expansor y el bus I²C a 100 kHz. No inicia LVGL, el GT911 ni el reposo. Esta prueba sustituye el firmware instalado.

```bash
.venv/bin/esphome run examples/00-lcd-diagnostic.yaml --device /dev/ttyACM0 2>&1 | tee lcd-diagnostico.log
```

- Si aparece la carta, quedan comprobados la imagen básica y el encendido de la luz con este perfil. Compara con el ejemplo 02, que añade LVGL, el táctil y el repintado de la interfaz.
- Si no aparece, comprueba los primeros errores del registro y si se repite el mensaje de actividad cada cinco segundos. Un estado LCD=OK indica que el controlador arrancó, pero no confirma que la imagen sea visible.
- Si no hay registros confirma que usas el conector UART1 y el puerto serie correcto. No mantengas BOOT al hacer un reinicio normal.

Para volver a la demo compilada, cierra el monitor con Ctrl+C y usa `.venv/bin/esphome upload firmware/demo.yaml --device /dev/ttyACM0`.

### Comprobar el firmware de la 7B

Un error de CH422G en la 7B indica que se ha cargado el perfil de otra pantalla. En este proyecto la 7B usa el expansor Waveshare CH32V003 en 0x24 y el GT911 en 0x5D. El registro de LVGL debe mostrar 1024 × 600. El mensaje de luz encendida indica la orden enviada por el firmware, no una medición eléctrica. Si hay luz pero la imagen es inestable, comprueba el ejemplo 00 y las [temporizaciones](06-display.md). La prueba 00 mantiene la luz encendida sin reposo.

### Líneas negras o parpadeos

1. En Ajustes → Probar pantalla, mantén el blanco fijo diez segundos. Observa si las líneas están siempre a la misma altura, si se desplazan y si atraviesan todo el ancho. En este modo la cabecera y el menú están ocultos.
2. Si el problema continúa, usa la prueba 00 anterior. Las barras deben cubrir las 600 filas. El ejemplo 00 solo escribe la imagen una vez y el controlador RGB la sigue enviando.
3. Si las líneas aparecen también en 00, investiga la temporización RGB, la alimentación y el panel. Si 00 es estable, compara con 02 para aislar el dibujo con LVGL. Para comparar, utiliza el mismo cable y la misma fuente de alimentación.

Si la franja se mantiene en las mismas coordenadas incluso sin LVGL, fotografía la prueba y apaga por completo la placa durante varias horas. El reposo de la pantalla solo apaga la retroiluminación y no equivale a retirar la alimentación. Al volver a conectar, compara el mismo patrón sin cambiar el programa, con la misma orientación y brillo. Una marca que se atenúa es compatible con [retención temporal de imagen en un TFT](https://orientdisplay.com/analysis-and-common-solutions-to-lcd-image-sticking-issues/). Si persiste, documenta el caso para contrastar con el firmware de fábrica específico de la 7B y consultar a Waveshare. La prueba no permite diagnosticar daño permanente.

### Comparar con el programa de Waveshare

La prueba 00 y HomePanel comparten el controlador RGB de ESPHome. El [ejemplo 06_LCD de Waveshare](https://github.com/waveshareteam/ESP32-S3-Touch-LCD-7B/blob/master/examples/Arduino/examples/06_LCD/06_LCD.ino) permite probar la misma placa sin ese controlador. En el arranque muestra barras verticales de distintos tonos, figuras y texto sobre blanco y después imágenes. Graba un vídeo corto desde el reinicio para poder comparar las primeras pantallas.

Utiliza solo la **ESP32-S3-Touch-LCD-7B de 1024 × 600**. Cierra el monitor con Ctrl+C. El comando requiere curl, el entorno Python del proyecto y acceso a GitHub. Desde la raíz del proyecto ejecuta lo siguiente, ajustando el puerto si ha cambiado.

```bash
bash scripts/waveshare-lcd.sh test /dev/ttyACM0 2>&1 | tee waveshare-7b.log
```

El [script](../scripts/waveshare-lcd.sh) comprueba primero que hay una demo de HomePanel para volver a instalar. El [descargador](../scripts/waveshare_lcd_download.py) busca un único archivo `06_LCD.bin` en el [repositorio oficial de la 7B](https://github.com/waveshareteam/ESP32-S3-Touch-LCD-7B). Si falla la API de GitHub, intenta descargar el ZIP del proyecto. El script comprueba la estructura del binario y escribe la imagen combinada a partir de [0x00, como indica Waveshare](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B/Firmware-Flashing). Esto sustituye el programa instalado y puede sobrescribir ajustes guardados. La opción `download` solo descarga y comprueba el archivo, sin usar el puerto serie.

- Si falla la descarga, la pantalla seguirá mostrando el programa anterior. Comprueba que el registro termina con «Grabación completada». Pulsa RESET una vez si hace falta.
- Si la imagen oficial está limpia, compara el arranque del LCD, la frecuencia de píxel y la retroiluminación con la [configuración de HomePanel](06-display.md).
- Si la franja persiste, documenta su posición en varias imágenes y anota por separado si parpadea. Repite la prueba tras varias horas sin alimentación. Si persiste, conserva el vídeo para soporte técnico.

Para volver a la **demo local de HomePanel** sin descargar de nuevo el ejemplo de Waveshare, ejecuta lo siguiente. Se instala el binario de demo compilado en el proyecto. El script no crea una copia de la memoria de la placa ni recupera ajustes anteriores.

```bash
bash scripts/waveshare-lcd.sh restore /dev/ttyACM0
```

### Grabar otro firmware del fabricante

Si dispones de un paquete específico para la 7B, [default.sh](../scripts/default.sh) admite un archivo local o una URL directa. Sin argumentos busca candidatos en la wiki de Waveshare. Para comparar el LCD con la prueba 06_LCD usa el procedimiento anterior.

```bash
bash scripts/default.sh /ruta/al/firmware-7b.zip /dev/ttyACM0
```

El script prepara esptool, muestra los archivos y sus direcciones de escritura y solicita confirmación. Verifica la procedencia del paquete, la variante, el puerto y las direcciones con las instrucciones del fabricante. Cancela si falta alguno de esos datos. La grabación reemplaza el firmware y el borrado opcional puede eliminar los ajustes. El script no guarda una copia del contenido de la placa.

## Práctica y resultado esperado

Con el panel conectado a Home Assistant desconecta temporalmente la integración. Comprueba que los controles quedan inactivos y que vuelven al reconectar.

**Si algo falla.** Si el dispositivo se reinicia al actualizar, vuelve por USB a la última configuración conocida. Evita borrar la flash completa como primera medida.

[Referencia oficial](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B/FAQ) · [Volver al índice](README.md)
