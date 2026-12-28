# Regresión visual del catálogo

El servidor Astro aislado monta `/catalogo` y `/catalogo/ventana` con las vistas React de Studio y las fixtures de `packages/schema/src/examples.ts`. Playwright limita las peticiones a esas rutas y sus recursos. La ficha de Ventana también se comprueba con JavaScript desactivado.

## Revisión inicial

```bash
npm ci
npx playwright install chromium
npm run test:visual:catalog:interaction
npm run test:visual:catalog:review
```

La revisión genera PNG en `tests/visual/catalog/results/`. Contrástalos con [`docs/images/`](../../../docs/images/) y aprueba el aspecto de las tarjetas y sus detalles antes de crear las referencias de comparación. `results/` se renueva en cada ejecución.

La matriz agrupa ocho anchos por número de filas para las 32 medidas de Inicio y las 32 de Habitaciones. Añade Compacta, Vertical y Completa en modo automático. Ventana cubre Habitaciones. Un caso compuesto verifica Temperatura y Humedad en la misma plaza. Los detalles de Luz y Clima se abren directamente en una escena de 1024 × 600. Las pruebas de interacción verifican aparte el clic, los controles y el cierre.

## Baselines aprobadas

Ejecuta estos comandos con Node 24.14.0, en Linux `amd64` y con la imagen exacta que usa el trabajo `catalog` de [CI](../../../.github/workflows/validate.yml). Usa una instalación npm para Linux en ese entorno. La fuente del panel, el Chromium, el tamaño lógico, la escala, la zona horaria, el idioma y los datos están fijados.

```bash
npm run test:visual:catalog:baseline
npm run test:visual:catalog
npm run test:visual:catalog -- --repeat-each=3
```

Los PNG aprobados se versionan en `tests/visual/catalog/baselines/`. El primer comando regenera la matriz completa y se reserva para una revisión visual aprobada. CI ejecuta `npm run test:visual:catalog` en el trabajo aislado del catálogo y falla ante una diferencia visual o una baseline ausente.

Para un cambio de aspecto revisado, limita la actualización al caso correspondiente y comprueba el diff de los PNG antes de versionarlos.

```bash
npm run test:visual:catalog:update -- --grep 'detalle luz blancos'
```
