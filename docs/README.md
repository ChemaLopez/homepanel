# Aprende a construir HomePanel

En la rama `feat/full-node` sigue el [plan de arquitectura de HomePanel Studio](plan-full-node.md).

Para instalar el panel por habitaciones empieza por el [README](../README.md) y la [guía del configurador](configurador.md). Para aprender cómo funciona, sigue el curso desde la raíz del proyecto.

Los capítulos 01, 04 y 11 usan el panel clásico para seguir ejemplos con identificadores fijos. Los capítulos 05, 08 y 09 explican cómo se genera y se dibuja el panel por habitaciones. La demo comparte las tarjetas clásicas y simula los dispositivos.

1. [Del toque al dispositivo](01-introduction.md)
2. [Placa, memoria y buses](02-hardware.md)
3. [Entorno y compilación](03-development-environment.md)
4. [Leer YAML y ESPHome](04-esphome.md)
5. [Responsabilidades y flujo de datos](05-architecture.md)
6. [Cómo se forma la imagen](06-display.md)
7. [De la coordenada al evento](07-touchscreen.md)
8. [Diseño de páginas y widgets](08-lvgl.md)
9. [Entidades y acciones](09-home-assistant.md)
10. [Lista de tareas y respuestas JSON](10-todo-list.md)
11. [Personalización y ampliaciones](11-customization.md)
12. [Diagnóstico y recuperación](12-troubleshooting.md)
13. [Actualizar y mantener](13-maintenance.md)

## Guías de uso

- [Configurar dispositivos por habitaciones, probar los controles e instalar por OTA](configurador.md)
- [Demo autónoma y pruebas de pantalla](demo.md)
- [Funciones implementadas](../CHANGELOG.md) y [trabajo pendiente](../ROADMAP.md)
- [Contribuciones y pruebas locales](../CONTRIBUTING.md) e [instrucciones para agentes](../AGENTS.md)

## Laboratorio por USB

Ejecuta cada práctica por separado con `esphome run examples/01-first-boot.yaml --device /dev/ttyUSB0`, cambiando nombre y puerto. Las pruebas 00 a 04 no requieren WiFi. Cada una reemplaza el programa anterior y la siguiente se instala por USB.

| Archivo | Qué comprobar |
| --- | --- |
| [00](../examples/00-lcd-diagnostic.yaml) | Carta de colores sin LVGL ni táctil |
| [01](../examples/01-first-boot.yaml) | Mensajes serie cada cinco segundos |
| [02](../examples/02-display-test.yaml) | Franjas de color |
| [03](../examples/03-touch-test.yaml) | Coordenadas y orientación |
| [04](../examples/04-first-button.yaml) | Contador táctil |
| [05](../examples/05-home-assistant.yaml) | Estado y control de una luz |

Antes de 05 copia `firmware/secrets.yaml` en `examples/secrets.yaml` y personaliza `firmware/settings.yaml`. El ejemplo utiliza su propio nombre de dispositivo. Elimina la copia de secretos cuando termines. Vuelve a grabar [el firmware principal](../README.md) por USB.

[Glosario](glossary.md) · [Pruebas manuales](../tests/manual-test-plan.md)
