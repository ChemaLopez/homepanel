# Componentes React de HomePanel

Este workspace contiene los componentes React puros de tarjetas y detalles. El catálogo incluye Luz, Clima, Temperatura, Humedad y Ventana. Astro sirve el [Catálogo de componentes](../../docs/configurator.md#catálogo-de-componentes), Inicio, Habitaciones y el simulador general desde sus fuentes TypeScript. No depende de LVGL, Emscripten ni un paso de compilación propio.

## Contrato compartido

El contrato de `@homepanel/schema` describe geometría, aspecto, estados, acciones y vínculos. Importa `@homepanel/design-system/styles` para usar la fuente, los controles de detalle y la composición de Habitaciones en un homePanel web. React presenta las islas del catálogo y la simulación local. `packages/schema/src/render.ts` y `panelModel()` convierten las mismas definiciones para el generador y el firmware LVGL 7B.

## Crear o modificar componentes

1. Añade un ejemplo ficticio y reproducible en [`packages/schema/src/examples.ts`](../schema/src/examples.ts).
2. Define la geometría, los estados y las acciones en `packages/schema/src`. Compón su presentación React en `src/`.
3. Usa el componente desde las islas Astro, el configurador y el simulador. La vista previa nunca envía acciones a Home Assistant.
4. Comprueba los campos que exporta `panelModel()` y amplía `tests/react-cards.test.mjs` para cubrir tamaños, estados y el contrato LVGL.
5. Ejecuta `npm test` y `npm run build`. Compila el ejemplo de ESPHome en una [copia temporal](../../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal). No instales el firmware desde este flujo.
