# 04 · Leer YAML y ESPHome

Abre [common.yaml](../firmware/common.yaml). La sección `packages` combina documentos. Una etiqueta `!include` inserta un fragmento en la posición indicada. `!secret` lee valores locales y `!extend` añade opciones a un componente que ya tiene ID.

```yaml
sensor:
  - platform: homeassistant
    id: room_temp
    entity_id: sensor.temperatura
    internal: true
```

La sustitución ocurre al compilar. El ID `room_temp` identifica el objeto en el ESP32 y `entity_id` identifica la entidad remota. `internal` evita publicar el sensor de vuelta. En una lambda, `id(room_temp).state` consulta su valor actual.

El [generador](../apps/api/src/modules/generator/generate.ts) crea las suscripciones al validar o compilar una revisión. En una instalación local puedes seguir una entidad en `.studio/project/panel.yaml`. Edita el diseño en Studio para conservar los cambios entre compilaciones.

**Si algo falla.** Usa espacios en lugar de tabuladores. Si una clave aparece dos veces al mismo nivel, agrupa las entradas bajo una sola lista.

[Referencia oficial](https://esphome.io/components/packages/) · [Volver al índice](README.md)
