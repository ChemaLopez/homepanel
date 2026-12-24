# Trabajar en HomePanel Studio

Antes de editar revisa `git status --short` y conserva los cambios locales. Consulta el [README](README.md), el [flujo de datos](docs/05-architecture.md) y el [plan de arquitectura de la rama](docs/plan-full-node.md). Sigue [.editorconfig](.editorconfig). Escribe documentación y comentarios didácticos en español y nombres técnicos en inglés.

## Dónde intervenir

- En la [capa de dominio](packages/schema/src) mantén separadas las entidades, los dispositivos, las tarjetas y la distribución. Revisa [card.ts](packages/schema/src/domain/card.ts) y [card_state.h](firmware/ui/design-system/card_state.h). Conserva alias, lecturas, orden y favoritos al migrar diseños v1 y v2 a v3.
- Todo componente nuevo nace en el [Sistema de diseño](docs/studio.md#sistema-de-diseño). Antes de integrarlo en el configurador, define su contrato, añade un caso reproducible al [catálogo](packages/schema/src/examples.ts) y valida los tamaños, estados y detalle que admite la pantalla.
- Modifica la interfaz de tarjetas, controles y detalles exclusivamente en el [sistema de diseño C++ y LVGL](firmware/ui/design-system). Usa la [paleta](packages/schema/src/colors.ts) y el [modelo compartido](packages/schema/src/render.ts). El editor y el catálogo deben consumir el mismo componente y las mismas entidades mediante [NativePanel](apps/editor/src/preview/NativePanel.tsx). Quedan prohibidas las réplicas visuales en React, CSS o el adaptador web. Conserva las vistas y controles aprobados de Clima y Luces.
- Exige compatibilidad con el panel 7B antes de aceptar cambios. Comprueba el catálogo y el simulador con la misma selección, amplía las [pruebas de LVGL](packages/design-system/renderer.test.mjs) y compila el firmware de ejemplo. Una función exclusiva del navegador no puede formar parte de un componente de pantalla.
- En [editor](apps/editor/src) conserva la geometría compartida y la simulación local. La vista previa nunca debe accionar dispositivos.
- En [api](apps/api/src) separa las rutas de la lógica de negocio. Mantén la escucha local, la comprobación de origen y las credenciales en el servidor. Distingue revisión guardada, trabajo en curso y publicación confirmada.
- El [worker](apps/worker/src) ejecuta ESPHome. Para cambios de generación o de placa sigue también la [guía de firmware](firmware/AGENTS.md).

## Datos y verificación

Usa las plantillas y datos ficticios. Mantén fuera de Git las credenciales, el inventario real, los registros, el historial privado y los binarios. Evita imprimirlos o copiarlos en informes. No modifiques los borradores locales ni el YAML generado por el worker.

Ejecuta `npm test` y `npm run build`, comprueba los enlaces y revisa `git diff --check` y los archivos nuevos. Valida el firmware en una [copia temporal](CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal) cuando corresponda. Indica qué queda pendiente en [placa](docs/verification.md). Solicita autorización explícita antes de instalar por USB u OTA, borrar la flash o enviar acciones a dispositivos reales. `esphome run` también instala.

## Actualizaciones OTA

Cuando el usuario pida actualizar la pantalla, utiliza siempre el configurador y la API de Studio. Comprueba Inicio en el editor, guarda los cambios y valida la revisión. Comprueba la revisión y el destino antes de confirmar la publicación autorizada. El worker debe generar el proyecto desde esa revisión, compilar, instalar y comprobar la reconexión. Sigue los eventos hasta el resultado final. Si falla el circuito, corrígelo en Studio. Evita las instalaciones directas con ESPHome y los proyectos alternativos.
