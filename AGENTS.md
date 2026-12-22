# Trabajar en HomePanel Studio

Antes de editar revisa `git status --short` y conserva los cambios locales. Consulta el [README](README.md), el [flujo de datos](docs/05-architecture.md) y el [plan de arquitectura de la rama](docs/plan-full-node.md). Sigue [.editorconfig](.editorconfig). Escribe documentación y comentarios didácticos en español y nombres técnicos en inglés.

## Dónde intervenir

- En la [capa de dominio](packages/schema/src) mantén separadas las entidades, los dispositivos, las tarjetas y la distribución. Revisa [card.ts](packages/schema/src/domain/card.ts) y [card_state.h](firmware/ui/card_state.h). Conserva alias, lecturas, orden y favoritos al migrar diseños v1 y v2 a v3.
- Itera la interfaz en la [demo Minimal](docs/studio.md#comparar-las-dos-demos). Conserva sin cambios las vistas y controles aprobados de Clima y Luces, también cuando edites estilos compartidos o LVGL.
- En [editor](apps/editor/src) conserva la geometría compartida y la simulación local. La vista previa nunca debe accionar dispositivos.
- En [api](apps/api/src) separa las rutas de la lógica de negocio. Mantén la escucha local, la comprobación de origen y las credenciales en el servidor. Distingue revisión guardada, trabajo en curso y publicación confirmada.
- El [worker](apps/worker/src) ejecuta ESPHome. Para cambios de generación o de placa sigue también la [guía de firmware](firmware/AGENTS.md).

## Datos y verificación

Usa las plantillas y datos ficticios. Mantén fuera de Git las credenciales, el inventario real, los registros, el historial privado y los binarios. Evita imprimirlos o copiarlos en informes. No modifiques los borradores locales ni el YAML generado por el worker.

Ejecuta `npm run build`, comprueba los enlaces y revisa `git diff --check` y los archivos nuevos. Valida el firmware en una [copia temporal](CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal) cuando corresponda. Indica qué queda pendiente en [placa](docs/verification.md). Solicita autorización explícita antes de instalar por USB u OTA, borrar la flash o enviar acciones a dispositivos reales. `esphome run` también instala.
