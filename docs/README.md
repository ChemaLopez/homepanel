# Aprende a construir HomePanel

Desde la raíz del proyecto y con el entorno preparado, lee en orden o salta al componente que quieras modificar.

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

## [Demo autónoma y pruebas de pantalla](demo.md)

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
