# Sistema de diseño de HomePanel

Las [cabeceras C++ compartidas](../../firmware/ui/design-system) son la única implementación de las tarjetas de Inicio y Habitaciones, sus controles y sus detalles. ESPHome incluye estas cabeceras en el proyecto del panel. El [visor](web/renderer.cpp) las compila para WebAssembly con LVGL 9.6.0 y convierte la salida RGB565 en píxeles de un canvas de 1024 × 456. Los toques usan el controlador de entrada de LVGL y las acciones solo actualizan la memoria del visor.

## Compilar

Ejecuta `npm ci` y `npm run build` desde la raíz. [build.sh](build.sh) utiliza Bash, Git, curl, tar, sha256sum, Python 3.12 o posterior con venv, FreeType y Emscripten. Si faltan ESPHome o Emscripten, prepara entornos locales en `.cache/ds`. La primera ejecución necesita conexión y espacio para el SDK. [assets.py](web/assets.py) usa las herramientas de ESPHome para obtener los glifos y los SVG del firmware. Vite copia los artefactos generados de `dist` al directorio público de Studio.

## Crear o modificar componentes

1. Empieza por el contrato y un [ejemplo reproducible](../schema/src/examples.ts) de cada variante en el catálogo.
2. Implementa la vista y los controles en las cabeceras compartidas. [panelModel](../schema/src/render.ts) define el orden de los datos. Mantén los tipos y los índices de C++ en ambas plataformas.
3. Comprueba tamaños, ausencia de datos y comportamiento táctil. Ejecuta `npm test` y `npm run build`. Para repetir solo las pruebas del visor ya compilado usa `node --test --test-isolation=none packages/design-system/renderer.test.mjs`.
4. Compila el ejemplo en una [copia temporal](../../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal). Integra la opción en Studio usando [NativePanel](../../apps/editor/src/preview/NativePanel.tsx). Contrasta **Borrador** con **Simular**. Registra las [pruebas pendientes en placa](../../docs/verification.md).
