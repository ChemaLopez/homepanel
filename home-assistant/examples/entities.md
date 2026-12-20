# Mapa de entidades del panel clásico

El panel por habitaciones toma estos valores como punto de partida cuando falta el borrador. Una vez guardado el diseño, cambia su selección en el [configurador](../../docs/configurador.md#pasar-del-panel-clásico-al-panel-por-habitaciones).

Edita los valores de [la plantilla](../../firmware/settings.example.yaml) en tu copia local `firmware/settings.yaml`. El identificador se copia de Estados, aunque el nombre visible de la entidad esté traducido.

| Clave | Ejemplo | Uso |
| --- | --- | --- |
| light_living_room | light.salon | Tarjeta 1, con etiqueta living_name |
| light_kitchen | light.cocina | Tarjeta 2, con etiqueta kitchen_name |
| switch_office | switch.despacho | Tarjeta 3, con etiqueta office_name |
| temperature_sensor | sensor.temperatura_salon | °C, un decimal |
| humidity_sensor | sensor.humedad_salon | %, entero |
| todo_entity | todo.tareas_casa | Lista con permisos de lectura y escritura |

Elige etiquetas cortas para que entren en las tarjetas de Inicio. Tras cambiar los valores recompila y actualiza el ESP32.
