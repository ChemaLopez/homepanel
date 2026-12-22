# Tutorial · Crear una tarjeta de potencia

Este ejercicio añade un componente de lectura en vatios. Usa una entidad ficticia `sensor.potencia` con valor `0` y unidad `W`. El valor cero debe seguir visible. No hace falta conectar una placa.

## 1. Declarar el contrato

En [components.ts](../packages/schema/src/components.ts) añade una entrada al final de `definitions`. La primera cadena será la etiqueta del catálogo. La segunda limita el enlace al dominio de Home Assistant.

```ts
power: ['Potencia', 'sensor'],
```

El tipo `Kind` y la enumeración de Zod se derivan de las claves. El esquema común ya valida título, color, geometría y versión. Para exigir vatios, añade esta regla en el bucle de [document.ts](../packages/schema/src/document.ts) después de resolver `entity`.

```ts
if (c.type === 'power' && entity?.unit !== 'W')
  error('Selecciona un sensor de potencia en W')
```

Al añadir una propiedad nueva dale un valor predeterminado para conservar los documentos actuales. Si cambia el significado de una propiedad existente, migra la versión antigua antes de analizar la nueva.

## 2. Integrar inventario e inspector

En [main.tsx](../apps/editor/src/main.tsx) agrega `'W'` al final de `symbols`. [editor.ts](../apps/editor/src/store/editor.ts) filtra la elección inicial del dispositivo y [Inspector.tsx](../apps/editor/src/inspector/Inspector.tsx) aplica el mismo filtro a las opciones. Añade la siguiente condición después de comprobar el dominio en `compatible` de [components.ts](../packages/schema/src/components.ts).

```ts
if (kind === 'power') return entity.unit === 'W'
```

El esquema de documento también llama a `compatible`. Si el usuario aún no ha elegido un sensor, el editor le indica que abra Inventario.

## 3. Compartir la representación

Define cada cambio visual de Inicio en [appearance.ts](../packages/schema/src/appearance.ts). La función `appearance` resuelve los límites de la tarjeta y las posiciones locales del icono, título y valor. React usa esta información directamente y el generador escribe las mismas medidas y colores en las tablas de LVGL. Los tamaños de letra se comparten mediante `panelFonts`. Las imágenes proceden de [los mismos SVG](../firmware/assets/icons/studio) y el firmware incluye solo las necesarias.

Los [ejemplos interactivos](studio.md#comparar-las-dos-demos) usan `demoDocument('minimal')` y `demoDocument('control')`. Para compilar la navegación experimental de Minimal en la copia temporal usa `generate(demoDocument('minimal'), settings, true)`, igual que en CI. El tercer argumento activa [la vista LVGL de la demo](../firmware/ui/minimal.h). Las publicaciones normales usan el generador con dos argumentos. Compila ambos diseños al cambiar estilos o lecturas. Compara los estados disponibles, la desconexión y los textos largos con la placa antes de dar por verificada la presentación física.

[Canvas.tsx](../apps/editor/src/canvas/Canvas.tsx) obtiene el valor de `displayed` y coloca la tarjeta mediante `pixels`. La rama de sensores ya concatena el estado y la unidad. En el [generador](../apps/api/src/modules/generator/generate.ts) cada entidad tiene un índice. La tabla de [studio.h](../firmware/ui/studio.h) utiliza el índice de la entidad y la posición cero de sus valores. [Reading::value](../firmware/ui/card_state.h) ya distingue ausencia de conexión, indisponibilidad y cero. Para esta tarjeta se reutiliza el recorrido completo. Toca el componente en la simulación para abrir el detalle.

Si cambias el formato, modifica las dos representaciones y compara el mismo ejemplo en ambas. Para una lectura procedente de un atributo, amplía el esquema de `binding`, asigna una posición en [adapters.ts](../packages/schema/src/domain/adapters.ts) y revisa el tamaño de `Item::values`. El generador debe suscribirse una sola vez por entidad y atributo, aunque varias páginas usen la lectura. Los nombres pasan por `literal` al entrar en C++.

## 4. Probar sin dispositivos

Ejecuta `npm run build` y usa la [copia temporal](../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal). Para generar una tarjeta con el nuevo tipo, importa también `component` y `discover` de `@homepanel/schema`. Sustituye la creación de `doc` por este fragmento.

```ts
const devices = discover([{
  entity_id: 'sensor.potencia', state: '0',
  attributes: { unit_of_measurement: 'W', device_class: 'power' }
}], [], [], [])
const doc = migrateDocument({ version: 2, todo: 'todo.home', devices })
doc.pages[0].components = [0, 1].map(row => component.parse({
  id: 'power-' + row, version: 1, type: 'power',
  layout: { column: 0, row, columns: 2, rows: 1 },
  bindings: { entity: { entityId: 'sensor.potencia' } },
  properties: { title: 'Potencia' }
}))
```

Comprueba que el YAML contiene una sola suscripción para las dos tarjetas y que el generador rechaza una unidad incompatible como `kWh`. Revisa el contraste, el recorte de nombres y el toque en placa cuando tengas autorización.
