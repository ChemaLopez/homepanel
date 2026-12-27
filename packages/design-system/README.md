# Componentes React de HomePanel

Este workspace contiene los componentes React puros de Luz, Clima, Temperatura y Humedad. Astro sirve el [Catálogo de componentes](../../docs/studio.md#catálogo-de-componentes), Inicio, Habitaciones y el simulador general desde sus fuentes TypeScript. No depende de LVGL, Emscripten ni un paso de compilación propio.

## Contrato compartido

El contrato portable describe geometría, aspecto, estados, acciones y vínculos. React presenta las islas del catálogo y la simulación local. `packages/schema/src/render.ts` y `panelModel()` convierten las mismas definiciones para el generador y el firmware LVGL 7B.

## Crear o modificar componentes

1. Añade un ejemplo ficticio y reproducible en [`packages/schema/src/examples.ts`](../schema/src/examples.ts).
2. Define geometría, estados y acciones en `src/` y valida unidades, propiedades y bindings en `packages/schema/src`.
3. Usa el componente desde las islas Astro, el configurador y el simulador. La vista previa nunca envía acciones a Home Assistant.
4. Comprueba los campos que exporta `panelModel()` y amplía `tests/react-cards.test.mjs` para cubrir tamaños, estados y el contrato LVGL.
5. Ejecuta `npm test` y `npm run build`. Compila el ejemplo de ESPHome en una [copia temporal](../../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal). No instales el firmware desde este flujo.
