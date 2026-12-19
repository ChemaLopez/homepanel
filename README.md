# HomePanel · Waveshare 7B

Panel táctil en español para **Home Assistant** con ESPHome, ESP-IDF y LVGL. Desde Inicio puedes consultar los sensores y controlar dos luces y un enchufe. En Tareas puedes consultar pendientes y completadas, añadir con teclado táctil y marcar como hecha una tarea tocando su fila.

![Boceto del panel con medidas de ejemplo](docs/images/dashboard.svg)

*Boceto de Inicio, con datos ficticios. Versión 0.1.0 en desarrollo. Demo 7B y diagnóstico LCD compilados con ESPHome 2026.12.0. La demo arrancó en la placa y registró las cinco dianas táctiles. Queda pendiente la compilación completa del panel conectado.*

## Probar sin Home Assistant

- **Desde el ordenador** abre [la maqueta interactiva](preview/index.html) directamente en el navegador.
- **En la Waveshare** ejecuta `bash scripts/demo.sh build` para compilar la demo autónoma. Sigue [la guía de instalación de la demo](docs/demo.md) para grabarla por USB.
- En **Ajustes → Probar pantalla** hay cinco colores a pantalla completa y cinco dianas para comprobar el táctil. El firmware simulado no incluye WiFi ni OTA y reinicia sus datos al apagar.

Las instrucciones siguientes corresponden al panel conectado.

[Curso paso a paso](docs/README.md) · [Configurar Home Assistant](home-assistant/README.md) · [Diagnóstico](docs/12-troubleshooting.md) · [Pruebas físicas](tests/manual-test-plan.md)

## Antes de conectar

- Placa objetivo [Waveshare ESP32-S3-Touch-LCD-7B](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B), táctil de 1024 × 600, 16 MB de flash y 8 MB de PSRAM. Verifica la letra B en la serigrafía. Consulta [el perfil de pines](docs/02-hardware.md).
- Necesitas un cable USB-C de datos, WiFi de 2,4 GHz, Python 3.12 o posterior (CI usa 3.12), conexión a Internet para las herramientas y Home Assistant con ESPHome y una lista editable. Se recomienda probar primero con la integración local de tareas.
- La primera instalación sustituye el programa de fábrica. Si quieres conservarlo, guarda una copia antes. Las pruebas 00–05 también reemplazan el firmware.
- Si ya tienes esta carpeta, abre una terminal aquí. En una copia publicada, descarga el ZIP y descomprímelo o ejecuta `git clone URL_DEL_REPOSITORIO homepanel` y `cd homepanel`.

## 1. Preparar el entorno

En Linux o macOS, desde la raíz del proyecto, ejecuta

```bash
bash scripts/setup.sh
source .venv/bin/activate
```

En Windows con PowerShell puedes hacerlo sin activar el entorno.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe scripts/setup.py
```

En Windows sustituye `esphome` por `.\.venv\Scripts\esphome.exe` en los comandos siguientes. Para preparar el entorno manualmente consulta [Entorno](docs/03-development-environment.md).

## 2. Personalizar los dos archivos locales

El asistente conserva los archivos existentes y genera claves únicas cuando crea el archivo de secretos.

1. Abre `firmware/secrets.yaml`. Cambia `wifi_ssid` y `wifi_password` y conserva las claves de API y OTA. No uses las credenciales de pruebas.
2. En Home Assistant abre **Ajustes → Dispositivos y servicios → Añadir integración → Lista de tareas local**. Crea una lista si aún no tienes una.
3. En **Herramientas para desarrolladores → Estados** copia los identificadores reales a `firmware/settings.yaml`. Ajusta las habitaciones, la zona horaria y el tiempo de reposo. El sensor de temperatura debe publicar °C y el de humedad %. [Ver el mapa de entidades](home-assistant/examples/entities.md).
4. Comprueba que Git ignora ambos archivos con `git check-ignore firmware/settings.yaml firmware/secrets.yaml`. Guarda una copia privada para futuras actualizaciones.

## 3. Validar y compilar

```bash
esphome config firmware/homepanel.yaml
esphome compile firmware/homepanel.yaml
```

Ambos comandos deben terminar sin errores. La primera compilación descarga ESP-IDF y el compilador. Si la red falla, repite el paso cuando haya conexión. Para aprender desde cero puedes [probar primero los ejemplos](docs/README.md).

## 4. Grabar por USB

1. Usa el conector **UART1** del puente CH343 si coincide con la serigrafía de tu placa. Selecciona UART1 con el conmutador de la revisión que lo incorpore. El registro del proyecto sale por UART0 del ESP32, conectado a ese puente. El otro conector USB puede compartir señales con CAN. Consulta la [FAQ del fabricante](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B/FAQ).
2. Compara los puertos antes y después de conectar. En Linux usa `ls /dev/ttyUSB* /dev/ttyACM*`, en macOS `ls /dev/cu.*` y en Windows el Administrador de dispositivos, sección **Puertos (COM y LPT)**.
3. Sustituye el puerto del ejemplo por el que haya aparecido. Cierra otros monitores serie.

```bash
esphome run firmware/homepanel.yaml --device /dev/ttyUSB0
```

En Windows, por ejemplo, usa `.\.venv\Scripts\esphome.exe run firmware/homepanel.yaml --device COM5`.

4. Si queda en *Connecting*, mantén BOOT, pulsa y suelta RESET y suelta BOOT al iniciar la descarga. Si utilizas USB nativo y no aparece el puerto, sigue la secuencia de reconexión de la [guía de recuperación](docs/12-troubleshooting.md).
5. Al terminar, pulsa RESET si sigue en modo de descarga. Busca la IP en los registros o en Ajustes del panel. Sal del monitor con Ctrl+C. El programa seguirá funcionando.

## 5. Vincular con Home Assistant

En **Ajustes → Dispositivos y servicios** configura el dispositivo detectado o añade ESPHome con la IP del panel y el puerto 6053. Introduce `api_encryption_key`. En las opciones del dispositivo ESPHome habilita **Permitir que el dispositivo realice acciones de Home Assistant**. Esto concede al panel capacidad para ejecutar acciones. Hazlo solo para tu placa de confianza.

Comprueba que se muestra la hora, enciende una luz desde el móvil y observa el cambio en Inicio. En Tareas pulsa **+ Añadir**, escribe un título y guarda. Comprueba que aparece en Home Assistant y toca la fila para completarla. Si falla, revisa [permisos y entidades](home-assistant/README.md).

## 6. Actualizar por WiFi

```bash
esphome run firmware/homepanel.yaml --device homepanel.local
```

Si cambiaste `device_name` usa el nuevo nombre con `.local` o la IP actual. Mantén la alimentación durante la actualización. Para observar los registros usa `esphome logs firmware/homepanel.yaml --device homepanel.local`.

## Alternativa con ESPHome Device Builder

Utiliza una versión compatible con la fijada en [requirements.txt](requirements.txt). Copia **el contenido** de `firmware/` a la carpeta de configuraciones de Device Builder, normalmente `/config/esphome/`, conservando las subcarpetas. En una instalación compartida revisa antes las colisiones de nombres. Integra las cuatro claves en el `secrets.yaml` existente sin sobrescribir otras entradas. Mantén `settings.yaml` junto a `homepanel.yaml`. Abre el panel de Device Builder, valida y elige **Install**. Conecta el USB al equipo correspondiente a la opción de instalación elegida. Después podrás usar instalación inalámbrica.

## Mapa del repositorio

| Ruta | Uso |
| --- | --- |
| [firmware/homepanel.yaml](firmware/homepanel.yaml) | Punto de entrada y lista de paquetes |
| [core](firmware/core) y [hardware](firmware/hardware) | Red, API, OTA, diagnóstico y controladores |
| [integrations](firmware/integrations) y [features](firmware/features) | Estados de Home Assistant, navegación, reposo y tareas |
| [ui](firmware/ui) y [assets](firmware/assets) | Vistas, widgets, estilos y tipografía |
| [examples](examples) y [docs](docs/README.md) | Una prueba de LCD, cinco prácticas y trece capítulos |
| [scripts](scripts) y [tests](tests) | Instalación, validación y pruebas |

Consulta [Contribuciones](CONTRIBUTING.md), [Cambios](CHANGELOG.md) y [Hoja de ruta](ROADMAP.md). La licencia del código propio queda pendiente de elección por el autor antes de publicar. La fuente Liberation Sans conserva su [licencia SIL OFL](firmware/assets/fonts/OFL.txt).
