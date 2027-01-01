# HomePanel · Waveshare 7B

Diseña en el navegador un panel táctil de 1024 × 600 para Home Assistant. El configurador organiza las entidades por dispositivo y estancia, permite crear páginas sobre una cuadrícula de 8 × 4 y genera el firmware ESPHome con LVGL. Una vez instalado, el ESP32 se comunica directamente con Home Assistant. Puedes apagar el ordenador que ejecuta el configurador.

## Empezar

Necesitas una Waveshare ESP32-S3-Touch-LCD-7B, un cable USB-C de datos para la primera instalación, una red WiFi de 2,4 GHz y Home Assistant. Para ejecutar el configurador en local usa Node.js 24.14 o posterior y Python 3.12 o posterior para ESPHome.

1. Sigue la [guía de instalación local o con Docker](docs/configurator.md). Prepara los archivos privados y arranca Astro y el worker.
2. Abre [Configurador](http://127.0.0.1:4173). En **Inventario** conecta Home Assistant y selecciona dispositivos y una lista de tareas editable.
3. Al cerrar Inventario revisa el Inicio Minimal editable. Abre el [Catálogo de componentes](docs/configurator.md#catálogo-de-componentes) para consultar Luz, Clima, Ventana, Temperatura, Humedad, Router e Impresora. Usa **Simular** para comprobar los controles locales. **Guardar** crea una revisión recuperable.
4. En **Publicar** valida el diseño y compila para USB. Para la primera instalación selecciona el puerto UART1 en un navegador con Web Serial. La instalación reemplaza el firmware de la placa.
5. [Vincula la pantalla con Home Assistant](docs/home-assistant.md). Para actualizar por OTA utiliza siempre **Publicar** en el configurador, conserva las claves de API y OTA y comprueba el destino antes de confirmar.

## Estructura

| Directorio | Responsabilidad |
| --- | --- |
| [apps/api](apps/api) | Astro SSR, editor React, conexión WebSocket, SQLite, generador y cola |
| [apps/worker](apps/worker) | Validación, compilación y publicación con ESPHome |
| [packages/schema](packages/schema) | Contratos, componentes, geometría y migraciones de diseños |
| [firmware/ui/design-system](firmware/ui/design-system) | Tarjetas y detalles C++ con LVGL para la placa |
| [apps/api/src/entities](apps/api/src/entities) | Tarjetas y detalles React por entidad, con controles y lecturas comunes en [shared](apps/api/src/entities/shared) |
| [firmware](firmware) | Perfil 7B, controladores, funciones del panel e interfaz LVGL |

[Documentación](docs/README.md) · [Arquitectura](docs/05-architecture.md) · [Diagnóstico](docs/12-troubleshooting.md) · [Contribuciones](CONTRIBUTING.md) · [Cambios](CHANGELOG.md) · [Hoja de ruta](ROADMAP.md)

La licencia del código propio queda pendiente de elección por el autor. Liberation Sans conserva su [licencia SIL OFL](firmware/assets/fonts/OFL.txt).
