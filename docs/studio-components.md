# Tutorial · Crear una tarjeta de potencia

Este ejercicio añade un componente de lectura en vatios. Usa una entidad ficticia `sensor.potencia` con valor `0` y unidad `W`. El valor cero debe seguir visible. No hace falta conectar una placa.

## 1. Empezar en el catálogo de componentes

Añade primero el caso de potencia a [los ejemplos](../packages/schema/src/examples.ts) para que el catálogo incluya `sample('power', 'sensor.potencia')`. Comprueba los estados normal, cero, no disponible y sin conexión. Declara el contrato portable y el componente React puro. Integra la opción en el editor cuando la muestra React y la salida LVGL consuman la misma geometría, los mismos estados y las mismas acciones.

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

## 2. Compartir la representación

El contrato portable compartido define tarjetas, estados y acciones. React lo renderiza en el catálogo y el simulador; [studio.h](../firmware/ui/design-system/studio.h) y [minimal.h](../firmware/ui/design-system/minimal.h) lo representan con LVGL en Inicio y Habitaciones. La lectura de potencia reutiliza [Reading::value](../firmware/ui/design-system/card_state.h). Mantén fuera del componente React toda dependencia de LVGL.

[appearance.ts](../packages/schema/src/appearance.ts) calcula la geometría y los colores a partir de la [paleta](../packages/schema/src/colors.ts). [panelModel](../packages/schema/src/render.ts) genera las tablas que consumen React y ESPHome. Para leer un atributo nuevo, amplía `binding`, asigna una posición en [adapters.ts](../packages/schema/src/domain/adapters.ts) y comprueba la capacidad de `Item::values`. Cada par de entidad y atributo requiere una única suscripción.

Valida tamaños y estados con las [pruebas del contrato React y LVGL](../tests/react-cards.test.mjs). Ejecuta `npm test`, `npm run build` y compila el firmware de ejemplo en una copia temporal. El simulador React usa los mismos datos, pero no compila ni carga LVGL.

## 3. Integrar inventario e inspector

En [main.tsx](../apps/api/src/features/landing/components/main.tsx) agrega `'W'` al final de `symbols`. [editor.ts](../apps/api/src/features/landing/components/store/editor.ts) filtra la elección inicial del dispositivo y [Inspector.tsx](../apps/api/src/features/landing/components/inspector/Inspector.tsx) aplica el mismo filtro a las opciones. Añade la siguiente condición después de comprobar el dominio en `compatible` de [components.ts](../packages/schema/src/components.ts).

```ts
if (kind === 'power') return entity.unit === 'W'
```

El esquema de documento también llama a `compatible`. Si el usuario aún no ha elegido un sensor, el editor le indica que abra Inventario.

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
