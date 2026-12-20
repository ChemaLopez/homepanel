# 05 · Responsabilidades y flujo de datos

El configurador interviene cuando cambia la selección. Después de instalar el firmware, los estados y las acciones viajan entre Home Assistant y la Waveshare.

```mermaid
flowchart LR
  Web[React] --> Node[Servidor local]
  Node -->|REST y WebSocket| HA[Home Assistant]
  Node -->|Guardar| YAML[firmware/panel.yaml]
  YAML --> ESPHome
  ESPHome -->|USB u OTA| P[Waveshare]
  P <-->|API nativa| HA
```

## En el ordenador

1. El [cliente de Home Assistant](../configurator/backend/home-assistant/client.ts) lee los estados y los registros de áreas, dispositivos y entidades. El [catálogo](../configurator/backend/home-assistant/catalog.ts) identifica las capacidades de cada entidad.
2. La [vista previa](../configurator/web/panel/PanelPreview.tsx) y el [generador](../configurator/backend/firmware/generate.ts) comparten el [orden de las habitaciones](../configurator/domain/room.ts). La simulación se queda en el navegador.
3. Al guardar, el servidor valida la selección y genera las suscripciones y acciones del firmware. El [almacén local](../configurator/backend/configuration/store.ts) conserva el diseño en JSON y escribe la entrada de ESPHome. Los estados temporales se descartan.
4. El [instalador](../configurator/backend/firmware/deploy.ts) solo se ejecuta al elegir la opción OTA. El [flujo de progreso](configurador.md#api-local) distingue el guardado del borrador de la confirmación de la instalación.

## En la pantalla

[common.yaml](../firmware/common.yaml) reúne servicios, navegación y tareas para las tres variantes. El panel por habitaciones usa [ui/panel.yaml](../firmware/ui/panel.yaml) para definir las páginas. Cada 250 ms, [panel.h](../firmware/ui/panel.h) actualiza las cuatro tarjetas visibles o la pantalla de detalle. Las notificaciones de Home Assistant actualizan el estado local de cada entidad.

El panel clásico y la demo añaden [shared.yaml](../firmware/shared.yaml) con las tarjetas fijas y [legacy.yaml](../firmware/ui/legacy.yaml). El renderizado común actualiza la navegación y la lista de tareas cada 500 ms. El sondeo remoto de tareas se realiza cada 30 segundos si la lista está abierta.

## Práctica y resultado esperado

Selecciona dos luces de la misma estancia, cambia su orden y guarda un borrador. Compara el orden de la vista previa con las suscripciones de `firmware/panel.yaml`. Una luz favorita utiliza las mismas suscripciones en Inicio y en Habitaciones.

[Guía del configurador](configurador.md) · [Volver al índice](README.md)
