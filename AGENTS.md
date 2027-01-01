# Trabajar en HomePanel

Antes de editar revisa `git status --short` y conserva los cambios locales. Consulta el [README](README.md), el [flujo de datos](docs/05-architecture.md) y el [plan de arquitectura de la rama](docs/plan-full-node.md). Sigue [.editorconfig](.editorconfig). Escribe documentación y comentarios didácticos en español y nombres técnicos en inglés.

## Dónde intervenir

- En la [capa de dominio](packages/schema/src) mantén separadas las entidades, los dispositivos, las tarjetas y la distribución. Revisa [card.ts](packages/schema/src/domain/card.ts) y [card_state.h](firmware/ui/design-system/card_state.h). Conserva alias, lecturas, orden y favoritos al migrar diseños v1 y v2 a v3.
- Todo componente genérico nuevo nace en el [Catálogo de componentes](docs/configurator.md#catálogo-de-componentes). Antes de integrarlo en el configurador, define el contrato portable, añade un caso reproducible a [examples.ts](packages/schema/src/examples.ts) y valida tamaños, estados y acciones.
- Los módulos de entidades del catálogo van en [apps/api/src/entities](apps/api/src/entities). Cada carpeta exporta sus metadatos, esquema, tile y detalle desde `index.ts`. Usa el nombre de la carpeta como prefijo en los archivos internos, por ejemplo `light.contract.ts`. Declara `Detail` como `null` para lecturas sin detalle. Cada módulo depende de sus propios archivos, React y `shared/`. Cada ficha del [catálogo](apps/api/src/catalog) carga su [entrada por entidad](apps/api/src/catalog/entries) y utiliza datos ficticios. El configurador usa [api-client](apps/api/src/api-client) para HTTP y SSE. El catálogo y el configurador comparten la [vista previa del panel](apps/api/src/panel-preview), que compone las tarjetas de entidad a partir del documento del panel. Reúne las lecturas y los controles React reutilizados por varias tarjetas en [entities/shared](apps/api/src/entities/shared).
- Conserva el aspecto aprobado. React y LVGL consumen el mismo contrato desde [render.ts](packages/schema/src/render.ts) y la [paleta](packages/schema/src/colors.ts). Encapsula los estilos de cada entidad con CSS Modules y recibe el estado normalizado y las acciones por props. El navegador usa React y el contrato portable.
- Exige compatibilidad con el panel 7B antes de aceptar cambios. Comprueba catálogo, editor y simulador con las mismas fixtures; amplía las [pruebas del contrato](tests/react-cards.test.mjs) y compila el firmware de ejemplo. Una función exclusiva del navegador no puede formar parte del contrato de pantalla.
- En el [configurador](apps/api/src/configurator) conserva la geometría compartida y la simulación local. La vista previa nunca debe accionar dispositivos. El [layout del configurador](apps/api/src/layouts/BaseLayout.astro) sirve la cabecera estática del configurador y el catálogo.
- En [api](apps/api/src) separa las rutas de la lógica de negocio. Mantén la escucha local, la comprobación de origen y las credenciales en el servidor. Distingue revisión guardada, trabajo en curso y publicación confirmada.
- El [worker](apps/worker/src) ejecuta ESPHome. Para cambios de generación o de placa sigue también la [guía de firmware](firmware/AGENTS.md).

## Datos y verificación

Usa las plantillas y datos ficticios. Mantén fuera de Git las credenciales, el inventario real, los registros, el historial privado y los binarios. Evita imprimirlos o copiarlos en informes. No modifiques los borradores locales ni el YAML generado por el worker.

Ejecuta `npm test` y `npm run build` sin Emscripten, comprueba los enlaces y revisa `git diff --check` y los archivos nuevos. Valida el firmware en una [copia temporal](CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal) cuando corresponda. Indica qué queda pendiente en [placa](docs/verification.md). Solicita autorización explícita antes de instalar por USB u OTA, borrar la flash o enviar acciones a dispositivos reales. `esphome run` también instala.

Para el catálogo, ejecuta `npm run test:visual:catalog:interaction`. Compara las capturas con `npm run test:visual:catalog` en el [entorno Linux amd64 de CI](.github/workflows/validate.yml). Para limitar la comparación a Luz, ejecuta `npm run test:visual:catalog -- --grep 'tile luz |detalle luz '`. La comparación conserva las baselines de [tests/visual/catalog/baselines](tests/visual/catalog/baselines).

## Actualizaciones OTA

Cuando el usuario pida actualizar la pantalla, utiliza siempre el configurador y la API del configurador. Comprueba Inicio en el editor, guarda los cambios y valida la revisión. Comprueba la revisión y el destino antes de confirmar la publicación autorizada. El worker debe generar el proyecto desde esa revisión, compilar, instalar y comprobar la reconexión. Sigue los eventos hasta el resultado final. Si falla el circuito, corrígelo en el configurador. Evita las instalaciones directas con ESPHome y los proyectos alternativos.
