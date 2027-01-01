# 05 · Responsabilidades y flujo de datos

El configurador prepara el diseño. Una vez instalado, el ESP32 funciona de forma autónoma mientras Home Assistant siga disponible.

Astro sirve el configurador y el Catálogo de componentes desde rutas propias. React hidrata el editor, el catálogo y el simulador general con el mismo contrato portable de geometría, aspecto, estados y acciones. El navegador no compila ni carga LVGL.

```mermaid
flowchart LR
  Editor[React] <-->|HTTP y SSE| API[Astro]
  API <-->|WebSocket| HA[Home Assistant]
  API --> DB[(SQLite)]
  API -->|YAML y tablas LVGL| Worker[Worker ESPHome]
  Worker -->|OTA| P[Waveshare]
  Worker -->|Imagen de fábrica| Editor
  Editor -->|USB| P
  P <-->|API nativa| HA
```

1. El [cliente WebSocket](../apps/api/src/server/home-assistant/session.ts) mantiene los estados y registros. El [catálogo](../packages/schema/src/catalog.ts) identifica las capacidades de cada entidad.
2. El [lienzo](../apps/api/src/configurator/canvas/Canvas.tsx) y el [generador](../apps/api/src/server/generator/generate.ts) comparten la [geometría](../packages/schema/src/layout.ts). La [simulación](../apps/api/src/configurator/preview/Screen.tsx) conserva los cambios en el navegador.
3. Al guardar, el [repositorio](../apps/api/src/server/database/repository.ts) registra una revisión sin estados transitorios. Al publicar, la [cola](../apps/api/src/server/publishing/queue.ts) elige la revisión solicitada y encarga el trabajo al [worker](../apps/worker/src/jobs/execute.ts). La [guía del configurador](configurator.md#flujo-de-llamadas) detalla el progreso y la recuperación.

## Identidad, presentación y distribución

- Una [entidad](../packages/schema/src/domain/device.ts) contiene los datos de Home Assistant. El registro aporta su clave estable, el identificador de dispositivo, el nombre personalizado o registrado y la estancia. El área explícita de la entidad tiene prioridad.
- [PhysicalDevice](../packages/schema/src/domain/card.ts) agrupa por dispositivo y estancia. La clave de registro o el identificador de la entidad sirven de alternativa cuando falta el dispositivo. El nombre y la posición pueden cambiar sin unir equipos homónimos. Para la HP, el descubrimiento resuelve los registros que comparten serie antes de entregar el catálogo. Conserva los identificadores de entidad y descarta la serie. Las lecturas equivalentes comparten fila y mantienen ambas suscripciones.
- `DeviceCard` resuelve el tipo, los controles y la lectura destacada a partir de las entidades seleccionadas y de `CardPreferences`. Un sensor de temperatura o humedad independiente sustituye el atributo equivalente del climatizador. La [reconciliación](../packages/schema/src/domain/panel.ts) remapea las referencias tras un cambio de nombre de entidad y migra los diseños anteriores. El historial conserva la selección y las capacidades, sin guardar estados instantáneos.
- La [distribución](../packages/schema/src/domain/room.ts) trabaja con tarjetas ya resueltas. La primera aparición del dispositivo determina el orden. Al importar un borrador v1 o v2, los favoritos se colocan en Inicio. Los dos recorridos comparten el estado de cada entidad.
- Los [adaptadores](../packages/schema/src/domain/adapters.ts) relacionan los [bits de capacidad](../packages/schema/src/domain/actuator.ts) con los atributos y las acciones. El generador escribe una sola suscripción por entidad y atributo seleccionado. Una posición publicada sin permiso de ajuste se muestra en modo de lectura.

## Catálogo de componentes

La API consulta la última publicación completada del panel activo mediante `GET /api/designs/{id}/screen`. Si utiliza una referencia local, devuelve `published: false`. La revisión del editor se carga por separado. [previewSelection](../packages/schema/src/document.ts) incorpora únicamente campos transitorios de las entidades correspondientes.

[panelModel](../packages/schema/src/render.ts) produce las tablas de entidades, tarjetas, posiciones y suscripciones. ESPHome las inicializa en C++ para LVGL. React renderiza el catálogo y el simulador general desde las definiciones compartidas; sus controles solo alteran valores locales. El borrador activo se conserva al navegar entre el configurador y el catálogo.

La [estructura del catálogo](../apps/api/src/catalog/README.md) describe sus entradas, vistas y datos de muestra. Astro sirve [fichas propias](../apps/api/src/pages/catalogo) para Luz, Clima, Ventana, Temperatura, Humedad, Router X50 e Impresora. Renderiza la navegación y la muestra solicitada en cada petición. Cada ficha hidrata una isla React que reutiliza el tile, la normalización y las muestras de su módulo de entidad. El selector de estado y el control de escala actúan en el navegador.

En las fichas de [Luz](../apps/api/src/pages/catalogo/luz.astro) y [Clima](../apps/api/src/pages/catalogo/clima.astro), una misma isla comparte el estado de ejemplo entre el tile y el detalle. Astro incluye el detalle en la respuesta cuando la URL indica `vista=detalle`. Cada [módulo de entidad](../apps/api/src/entities) reúne su tile, su detalle y la normalización del estado. Los controles del detalle y las lecturas comunes viven en [entities/shared](../apps/api/src/entities/shared). La [vista previa](../apps/api/src/panel-preview/PanelFaces.tsx) compone Inicio a partir de las lecturas vinculadas al documento y Habitaciones a partir de las tarjetas de dispositivo. El lienzo del editor y el simulador utilizan esa misma composición.

El contrato portable alimenta la geometría, iconos, tipografía, colores, estados y acciones que el generador entrega a LVGL. Los detalles React y el firmware comparten la [geometría de controles](../packages/schema/src/detail-layout.ts). El catálogo se puede ejecutar [en un servidor Astro aislado](../tests/visual/catalog/README.md) para comprobar las mismas vistas con fixtures. La compilación de Astro usa React y los recursos web del panel.

El catálogo del X50 usa fixtures y no consulta Home Assistant. La API `GET /api/ha/router` y su [cliente HTTP](../apps/api/src/api-client/router.ts) permanecen disponibles para otras vistas que necesiten lecturas UPnP; las credenciales y los identificadores del dispositivo permanecen en el servidor.

## En la pantalla

[common.yaml](../firmware/common.yaml) reúne servicios, navegación y tareas del panel. El panel por habitaciones usa [ui/panel.yaml](../firmware/ui/panel.yaml) para definir las páginas. El [estado](../firmware/ui/design-system/card_state.h) separa las entidades de las tarjetas. Cada lectura apunta a una entidad y a una posición de su tabla de valores. La posición cero contiene el estado. Los avisos de Home Assistant marcan los cambios cuando el valor es distinto. Al recibir cambios, [minimal.h](../firmware/ui/design-system/minimal.h) comprueba si debe actualizar la cuadrícula o el [detalle](../firmware/ui/design-system/card_detail.h). El [paginador](../firmware/ui/design-system/navigation.h) desplaza las tarjetas de Inicio y Habitaciones dentro de la zona de contenido. La [geometría](../packages/schema/src/layout.ts) reserva 32 píxeles por cada lado con página vecina. El modelo entrega las coordenadas y el paso al firmware y al visor. Solo se crean objetos para las tarjetas que intersectan la pantalla y se reutilizan al avanzar. El detalle conserva cinco filas. [editable_pages.h](../firmware/ui/design-system/editable_pages.h) gestiona hasta 32 componentes visibles por página editable. La [vista compartida](../firmware/ui/design-system/appliance.h) de impresora, router y aspirador adapta textos, indicadores e ilustraciones a cada tamaño. Los editores de luz y clima conservan sus actualizaciones mientras se usan.

En [Minimal](../firmware/ui/design-system/minimal.h), el generador reserva 16 KiB de pila para la tarea principal. Cada 20 ms se comprueba si hay cambios pendientes. En reposo se conserva el intervalo de 250 ms. El detalle se abre directamente a la derecha y el fondo recupera los últimos estados al cerrar. La latencia táctil también depende del tiempo de dibujo. La capa exterior transparente recoge los toques y permite repintar solo el área del detalle. Al arrancar, se preparan los controles y las opciones del primer termostato. Si quedan al menos 96 KiB de RAM interna libres tras reservar 32 KiB, LVGL dibuja en franjas de 16 líneas en esa memoria. En caso contrario, conserva el búfer inicial de ESPHome.

Minimal agrupa las lecturas de temperatura y humedad del mismo sensor. El modelo calcula las posiciones y tamaños de ambas lecturas en [appearance.ts](../packages/schema/src/appearance.ts). Los sensores son de solo lectura y los enchufes de una toma se accionan desde el interruptor. Los equipos con varias tomas mantienen el detalle.

Cada orden lleva un único destino. Al confirmar una maniobra se vuelve a comprobar la disponibilidad de esa entidad. Cambiar de vista, cancelar o parar descarta la orden pendiente. La simulación React conserva sus cambios localmente y nunca envía órdenes a Home Assistant.

El renderizado común actualiza la navegación y la lista de tareas cada 500 ms. El sondeo remoto de tareas se realiza cada 30 segundos si la lista está abierta.

[Guía del configurador](configurator.md) · [Volver al índice](README.md)
