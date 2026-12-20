# Preparar Home Assistant

1. Asigna áreas a las entidades o a sus dispositivos. En el [configurador](../docs/configurador.md) puedes elegir varias luces, climatizadores, interruptores y sensores por área. El panel clásico utiliza el [mapa de entidades fijas](examples/entities.md).
2. Crea una [lista local](https://www.home-assistant.io/integrations/local_todo/) y añade dos elementos desde el móvil. Selecciona esa lista en el configurador o copia su identificador en `todo_entity` para el panel clásico.
3. En Herramientas para desarrolladores → Acciones ejecuta esta lectura sustituyendo el identificador.

```yaml
action: todo.get_items
target:
  entity_id: todo.tareas_casa
data:
  status: needs_action
```

La respuesta debe tener una clave con el ID de la lista y un campo `items`. Cada entrada necesita `summary` y `uid`. Para otros proveedores comprueba que admitan también [añadir y actualizar](https://www.home-assistant.io/integrations/todo/). Un contador correcto por sí solo no garantiza el permiso de lectura de la lista.

4. Tras la instalación, añade ESPHome con la IP y clave de API. En la configuración de esa entrada habilita el permiso de realizar acciones. Un panel que recibe valores pero no controla luces suele tener este permiso desactivado.
5. Con el panel encendido crea una tarea desde el móvil. Si la página está abierta debe actualizarse al cambiar el contador o en el siguiente sondeo a los 30 segundos. Si aparecen dos tareas iguales comprueba que solo cambia la pulsada.

No hace falta instalar MQTT ni copiar automatizaciones en Home Assistant. El panel solo usa la [API de ESPHome](https://esphome.io/components/api/).
