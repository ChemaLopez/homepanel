# 04 · Leer YAML y ESPHome

Abre [homepanel.yaml](../firmware/homepanel.yaml), la entrada del panel clásico. La sección `packages` combina documentos. Una etiqueta `!include` inserta un fragmento en la posición indicada. `!secret` lee valores locales y `!extend` añade opciones a un componente que ya tiene ID.

```yaml
sensor:
  - platform: homeassistant
    id: room_temp
    entity_id: ${temperature_sensor}
    internal: true
```

La sustitución ocurre al compilar. El ID `room_temp` identifica el objeto en el ESP32 y `entity_id` identifica la entidad remota. `internal` evita publicar el sensor de vuelta. En una lambda, `id(room_temp).state` consulta su valor actual.

En el panel por habitaciones, el [generador](../configurator/backend/firmware/generate.ts) crea las suscripciones de la selección al guardar el borrador. Puedes inspeccionar `firmware/panel.yaml` para seguir una entidad. Cambia la selección en el configurador, porque el siguiente guardado reemplazará ese archivo.

En [el ejemplo 04](../examples/04-first-button.yaml), `static unsigned n` conserva el contador entre pulsaciones. `++n` incrementa antes de mostrarlo. Al reiniciar vuelve a cero.

## Práctica y resultado esperado

Cambia el intervalo del ejemplo 01 a 2s y comprueba la cadencia con los registros.

**Si algo falla.** Usa espacios en lugar de tabuladores. Si una clave aparece dos veces al mismo nivel, agrupa las entradas bajo una sola lista.

[Referencia oficial](https://esphome.io/components/packages/) · [Volver al índice](README.md)
