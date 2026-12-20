# HomePanel · Waveshare 7B

Panel táctil de 1024 × 600 para **Home Assistant** con ESPHome, ESP-IDF y LVGL. Elige los dispositivos desde el ordenador y organízalos por habitaciones. Una vez instalado, el panel se comunica directamente con Home Assistant. Puedes cerrar el configurador y dejar Home Assistant en marcha.

- **Inicio y Habitaciones** muestran favoritos, interruptores, sensores y varias entidades del mismo tipo. Cada página admite cuatro tarjetas.
- **Luces** ofrece rueda de color, canales RGB, brillo, blancos y efectos según la bombilla.
- **Climatización** muestra la temperatura ambiente y permite ajustar una consigna, el modo y el ventilador según el equipo.
- **Tareas** utiliza una lista editable. Puedes añadir elementos con el teclado táctil y completarlos desde la pantalla.

## Por dónde empezar

Para instalar el **panel por habitaciones**, sigue los pasos 1 a 5. Si ya tienes HomePanel con OTA y conservas las claves, revisa el diseño en el [configurador](docs/configurador.md) y ve al [paso 6](#6-actualizar-por-wifi). Si solo quieres probar la pantalla, empieza por la [demo](docs/demo.md).

| Uso | Entrada de ESPHome | Cómo se configura |
| --- | --- | --- |
| Panel por habitaciones | `firmware/panel.yaml` | [Configurador web](docs/configurador.md). Guarda un borrador para generar el archivo local |
| Panel clásico de tarjetas fijas | [`firmware/homepanel.yaml`](firmware/homepanel.yaml) | [Ajustes manuales](home-assistant/examples/entities.md) en `firmware/settings.yaml` |
| Demo autónoma | [`firmware/demo.yaml`](firmware/demo.yaml) | [Datos ficticios y USB](docs/demo.md), sin WiFi ni OTA |

## Probar sin Home Assistant

- **Desde el ordenador** abre [la maqueta del panel clásico](preview/index.html) directamente en el navegador. Para probar los controles del panel por habitaciones con datos ficticios usa las [simulaciones del configurador](docs/configurador.md#en-la-pantalla).
- **En la Waveshare** ejecuta `bash scripts/demo.sh build` para compilar la demo autónoma. Sigue [la guía de instalación de la demo](docs/demo.md) para grabarla por USB.
- En **Ajustes → Probar pantalla** hay cinco colores a pantalla completa y cinco dianas para comprobar el táctil. El firmware simulado no incluye WiFi ni OTA y reinicia sus datos al apagar.

Las instrucciones siguientes instalan el panel por habitaciones. Para el clásico, usa `firmware/homepanel.yaml` en los pasos de ESPHome y sigue la variante manual del paso 2.

[Curso paso a paso](docs/README.md) · [Configurar Home Assistant](home-assistant/README.md) · [Diagnóstico](docs/12-troubleshooting.md) · [Pruebas físicas](tests/manual-test-plan.md)

## Antes de conectar

- Placa objetivo [Waveshare ESP32-S3-Touch-LCD-7B](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B), táctil de 1024 × 600, 16 MB de flash y 8 MB de PSRAM. Verifica la letra B en la serigrafía. Consulta [el perfil de pines](docs/02-hardware.md).
- Necesitas un cable USB-C de datos, WiFi de 2,4 GHz, Python 3.12 o posterior (CI usa 3.12), conexión a Internet para las herramientas y Home Assistant con ESPHome y una lista editable. Se recomienda probar primero con la integración local de tareas.
- La primera instalación sustituye el programa de fábrica. Si quieres conservarlo, guarda una copia antes. Las pruebas 00–05 también reemplazan el firmware.
- Instala Node.js 22.18 o posterior para el configurador. La integración continua usa Node.js 24. Abre una terminal en la raíz del proyecto.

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

## 2. Configurar red y entidades

El asistente de instalación crea los archivos que faltan. En `firmware/secrets.yaml` completa `wifi_ssid` y `wifi_password`. Conserva las claves de API y OTA. En `firmware/settings.yaml` revisa el nombre del panel, la zona horaria y el tiempo de reposo. Guarda una copia privada de ambos archivos.

### Panel por habitaciones

Desde la raíz del proyecto ejecuta lo siguiente. En los arranques posteriores basta con `npm run dev` desde `configurator/`.

```bash
cd configurator
npm ci
npm run dev
```

1. Abre [el configurador local](http://127.0.0.1:4173). Introduce la URL y un token de larga duración de tu perfil de Home Assistant. Si prefieres guardarlos en el ordenador, copia [la plantilla](configurator/.env.example) en `configurator/.env`, completa los valores y reinicia el servidor.
2. Pulsa **Descubrir**. Revisa las entidades importadas de los ajustes clásicos y desmarca los ejemplos ausentes. Selecciona dispositivos, ordénalos y elige una lista de tareas editable.
3. Prueba los controles en la vista previa. También hay simulaciones de [luces](http://127.0.0.1:4173/#luces) y [climatización](http://127.0.0.1:4173/#clima).
4. Pulsa **Guardar borrador**. Se genera `firmware/panel.yaml`. Para la primera instalación continúa desde la raíz en otra terminal con el entorno activado. Si la placa ya tiene ESPHome y OTA con las mismas claves, puedes pasar al paso 6.

La [guía del configurador](docs/configurador.md) explica los filtros, el historial y la actualización. Si cambias los ajustes generales en `firmware/settings.yaml`, vuelve a guardar el borrador antes de compilar.

### Panel clásico

Copia los identificadores de **Herramientas para desarrolladores → Estados** a `firmware/settings.yaml` siguiendo el [mapa de entidades](home-assistant/examples/entities.md). Esta variante utiliza dos luces, un enchufe, temperatura, humedad y una lista de tareas. Consulta el [boceto de las tarjetas fijas](docs/images/dashboard.svg).

## 3. Validar y compilar

```bash
esphome config firmware/panel.yaml
esphome compile firmware/panel.yaml
```

Ambos comandos deben terminar sin errores. La primera compilación descarga ESP-IDF y el compilador. Si la red falla, repite el paso cuando haya conexión. Para aprender desde cero puedes [probar primero los ejemplos](docs/README.md).

## 4. Grabar por USB

1. Usa el conector **UART1** del puente CH343 si coincide con la serigrafía de tu placa. Selecciona UART1 con el conmutador de la revisión que lo incorpore. El registro del proyecto sale por UART0 del ESP32, conectado a ese puente. El otro conector USB puede compartir señales con CAN. Consulta la [FAQ del fabricante](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B/FAQ).
2. Compara los puertos antes y después de conectar. En Linux usa `ls /dev/ttyUSB* /dev/ttyACM*`, en macOS `ls /dev/cu.*` y en Windows el Administrador de dispositivos, sección **Puertos (COM y LPT)**.
3. Sustituye el puerto del ejemplo por el que haya aparecido. Cierra otros monitores serie.

```bash
esphome run firmware/panel.yaml --device /dev/ttyUSB0
```

En Windows, por ejemplo, usa `.\.venv\Scripts\esphome.exe run firmware/panel.yaml --device COM5`.

4. Si queda en *Connecting*, mantén BOOT, pulsa y suelta RESET y suelta BOOT al iniciar la descarga. Si utilizas USB nativo y no aparece el puerto, sigue la secuencia de reconexión de la [guía de recuperación](docs/12-troubleshooting.md).
5. Al terminar, pulsa RESET si sigue en modo de descarga. Busca la IP en los registros o en Ajustes del panel. Sal del monitor con Ctrl+C. El programa seguirá funcionando.

## 5. Vincular con Home Assistant

En **Ajustes → Dispositivos y servicios** configura el dispositivo detectado o añade ESPHome con la IP del panel y el puerto 6053. Introduce `api_encryption_key`. En las opciones del dispositivo ESPHome habilita **Permitir que el dispositivo realice acciones de Home Assistant**. Esto concede al panel capacidad para ejecutar acciones. Hazlo solo para tu placa de confianza.

Comprueba que se muestra la hora, enciende una luz desde el móvil y observa el cambio en Inicio. En Tareas pulsa **+ Añadir**, escribe un título y guarda. Comprueba que aparece en Home Assistant y toca la fila para completarla. Si falla, revisa [permisos y entidades](home-assistant/README.md).

## 6. Actualizar por WiFi

Para el panel por habitaciones pulsa **Guardar y actualizar por OTA** en el configurador. La ventana de progreso registra la validación, la compilación, la transferencia y la espera hasta que el puerto 6053 vuelva a responder. Después comprueba **HA OK** y el estado de las tarjetas. Puedes cerrar el configurador al terminar.

Para mantener el **panel clásico**, sigue los [comandos de actualización del clásico](docs/13-maintenance.md#panel-clásico). La opción OTA del configurador instala el panel por habitaciones.

Si ya has guardado el borrador del panel por habitaciones, también puedes instalarlo desde la terminal.

```bash
esphome run firmware/panel.yaml --device homepanel.local
```

Si cambiaste `device_name` usa el nuevo nombre con `.local` o la IP actual. Mantén la alimentación durante la actualización. Para observar los registros usa `esphome logs firmware/panel.yaml --device homepanel.local`.

## Alternativa con ESPHome Device Builder

Utiliza una versión compatible con la fijada en [requirements.txt](requirements.txt). Copia **el contenido** de `firmware/` a la carpeta de configuraciones de Device Builder, normalmente `/config/esphome/`, conservando las subcarpetas. En una instalación compartida revisa antes las colisiones de nombres. Integra las cuatro claves en el `secrets.yaml` existente sin sobrescribir otras entradas. Incluye el archivo generado `panel.yaml` para el panel por habitaciones o conserva `settings.yaml` junto a `homepanel.yaml` para el clásico. Abre el panel de Device Builder, valida y elige **Install**. Conecta el USB al equipo correspondiente a la opción de instalación elegida. Después podrás usar instalación inalámbrica.

## Mapa del repositorio

| Ruta | Uso |
| --- | --- |
| [configurator](configurator) | React, servidor Node, modelos de dominio y pruebas |
| [Generador](configurator/backend/firmware/generate.ts) | Genera el archivo local `firmware/panel.yaml` a partir de la selección |
| [Interfaz por habitaciones](firmware/ui/panel.yaml) | Páginas LVGL que utiliza el firmware generado |
| [firmware/homepanel.yaml](firmware/homepanel.yaml) | Entrada del panel clásico |
| [firmware/demo.yaml](firmware/demo.yaml) | Entrada de la demo autónoma |
| [core](firmware/core) y [hardware](firmware/hardware) | Red, API, OTA, diagnóstico y controladores |
| [integrations](firmware/integrations) y [features](firmware/features) | Estados de Home Assistant, navegación, reposo y tareas |
| [ui](firmware/ui) y [assets](firmware/assets) | Vistas, widgets, estilos y tipografía |
| [examples](examples) y [docs](docs/README.md) | Una prueba de LCD, cinco prácticas y trece capítulos |
| [scripts](scripts) y [tests](tests) | Instalación, validación y pruebas |

Consulta [Contribuciones](CONTRIBUTING.md), [Guía para agentes](AGENTS.md), [Cambios](CHANGELOG.md) y [Hoja de ruta](ROADMAP.md). La licencia del código propio queda pendiente de elección por el autor antes de publicar. La fuente Liberation Sans conserva su [licencia SIL OFL](firmware/assets/fonts/OFL.txt).
