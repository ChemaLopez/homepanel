# Firmware ESPHome y LVGL

Aplica la [guía raíz](../AGENTS.md). Usa el ESPHome fijado en [requirements.txt](../requirements.txt). El [generador](../apps/api/src/server/generator/generate.ts) crea el proyecto del worker a partir de las fuentes de esta carpeta y del diseño del configurador. La entrada incluye `common.yaml`, `ui/panel.yaml` y `ui/design-system/minimal.h`. [editable_pages.h](ui/design-system/editable_pages.h) representa Inicio y las páginas personalizadas.

## Componentes compartidos

Las tarjetas de Inicio y Habitaciones de Luz, Temperatura, Humedad y Clima usan definiciones compartidas con React en el [contrato portable](../packages/schema/src/appearance.ts). Las [entidades React](../apps/api/src/entities) lo usan para dibujar las tarjetas en el navegador. El generador traduce sus posiciones, colores e imágenes a la tabla que consume [editable_pages.h](ui/design-system/editable_pages.h). Los detalles de [Luz](ui/design-system/light_detail.h) y [Clima](ui/design-system/climate_detail.h) toman las posiciones generadas para los controles. Conserva las vistas aprobadas y comprueba las variantes con las mismas capacidades y vínculos. El navegador usa el simulador React; ESPHome compila la representación LVGL del firmware sin depender del visor WebAssembly.

## Restricciones de la pantalla

- Revisa el [perfil 7B](../docs/02-hardware.md) antes de cambiar pines o temporizaciones. Mantén la resolución de 1024 × 600, la PSRAM octal, el CH32V003 y el GT911. Registra las pruebas de imagen y táctil por separado.
- En la zona de contenido, entre y=62 e y=517, respeta la cabecera y la navegación. Reutiliza los objetos LVGL y evita repintar valores sin cambios. Prueba la paginación con más de cuatro tarjetas y con una habitación vacía.
- En la interfaz dinámica, contrasta los campos de `hp::items`, las referencias de `hp::cards` en [card_state.h](ui/design-system/card_state.h) y las máscaras con el [generador](../apps/api/src/server/generator/generate.ts). El visor empaqueta los mismos SVG de `assets/icons/` y las mismas fuentes.
- Distingue ausencia de conexión, entidad no disponible y valor cero. En tareas conserva la paginación por seis elementos y completa por UID. Consulta el [flujo de tareas](../docs/10-todo-list.md).

Mantén la confirmación de movimientos sensibles y la parada inmediata en la lógica de estado. Prueba los cambios de destino, desconexiones y cancelaciones con datos ficticios. El [detalle](ui/design-system/card_detail.h) reutiliza cinco filas. Comprueba que cada control opera solo sobre la entidad elegida.

## Comprobaciones

Para OTA sigue siempre el [flujo del configurador](../AGENTS.md#actualizaciones-ota). Ejecuta `npm run build` y compila el panel en una [copia temporal](../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal). La compilación no verifica el táctil, la imagen ni las acciones reales. Registra estas comprobaciones en la [guía de verificación](../docs/verification.md).
