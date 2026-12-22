# Firmware ESPHome y LVGL

Aplica la [guía raíz](../AGENTS.md). Usa el ESPHome fijado en [requirements.txt](../requirements.txt). El [generador](../apps/api/src/modules/generator/generate.ts) crea el proyecto del worker a partir de las fuentes de esta carpeta y del diseño de Studio. La entrada incluye `common.yaml`, `ui/panel.yaml` y `ui/panel.h`. [studio.h](ui/studio.h) representa Inicio y las páginas personalizadas.

## Restricciones de la pantalla

- Revisa el [perfil 7B](../docs/02-hardware.md) antes de cambiar pines o temporizaciones. Mantén la resolución de 1024 × 600, la PSRAM octal, el CH32V003 y el GT911. Registra las pruebas de imagen y táctil por separado.
- En la zona de contenido, entre y=62 e y=517, respeta la cabecera y la navegación. Reutiliza los objetos LVGL y evita repintar valores sin cambios. Prueba la paginación con más de cuatro tarjetas y con una habitación vacía.
- En la interfaz dinámica, contrasta los campos de `hp::items`, las referencias de `hp::cards` en [card_state.h](ui/card_state.h) y las máscaras con el [generador](../apps/api/src/modules/generator/generate.ts). Los SVG de `assets/icons/` también se importan en React.
- Distingue ausencia de conexión, entidad no disponible y valor cero. En tareas conserva la paginación por seis elementos y completa por UID. Consulta el [flujo de tareas](../docs/10-todo-list.md).

Mantén la confirmación de movimientos sensibles y la parada inmediata en la lógica de estado. Prueba los cambios de destino, desconexiones y cancelaciones con datos ficticios. El [detalle](ui/card_detail.h) reutiliza cinco filas. Comprueba que cada control opera solo sobre la entidad elegida.

## Comprobaciones

Ejecuta `npm run build` y compila el panel en una [copia temporal](../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal). La compilación no verifica el táctil, la imagen ni las acciones reales. Registra estas comprobaciones en la [guía de verificación](../docs/verification.md).
