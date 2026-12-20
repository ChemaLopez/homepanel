# 11 · Personalización y ampliaciones

En el [configurador web](configurador.md) puedes asignar alias y favoritos, ordenar tarjetas y subir estancias. Para cambiar un dispositivo de estancia, modifica su área en Home Assistant y vuelve a descubrirlo. Para incluir un sensor de CO₂ existente, selecciónalo y guarda el panel. Las ediciones manuales de `firmware/panel.yaml` se pierden al volver a guardar.

## Ejercicio con el panel clásico

Para cambiar de habitación basta con modificar la etiqueta y el ID de entidad en `firmware/settings.yaml`. Para cambiar el color de las tarjetas modifica `tile_color` en [colors.yaml](../firmware/ui/theme/colors.yaml). Recompila después de cada cambio.

Para añadir un sensor de CO₂ sigue el recorrido completo.

1. Añade `co2_sensor` en las dos configuraciones de ajustes, real y de ejemplo.
2. Duplica una entrada de [sensors.yaml](../firmware/integrations/homeassistant/sensors.yaml) con ID `co2_room` y referencia `${co2_sensor}`.
3. Coloca una etiqueta `co2_value` en la vista Ajustes en x=22, y=275.
4. En el bloque de actualización de [legacy.yaml](../firmware/ui/legacy.yaml) añade `label(id(co2_value), value(id(co2_room).state, "%.0f ppm"));`.
5. La demo también ejecuta `legacy.yaml`. Añade el sensor simulado `co2_room` en [mock.yaml](../firmware/demo/mock.yaml) y publica un valor de ejemplo al arrancar.
6. Valida el clásico y la demo. Comprueba el sensor disponible y desconectado. La página Ajustes también aparece en el panel por habitaciones, así que deja la etiqueta vacía por defecto para esa variante.

Para otra placa crea otro perfil bajo hardware y conserva los IDs de display, táctil y luz que consume la interfaz.

## Práctica y resultado esperado

Cambia temporalmente el tiempo de reposo a 15s. Tras actualizar, comprueba que se apaga y que el primer toque solo despierta el panel.

**Si algo falla.** Una sustitución ausente en la plantilla puede compilar en tu ordenador y fallar en CI. Actualiza también los ejemplos.

[Referencia oficial](https://esphome.io/components/substitutions/) · [Volver al índice](README.md)
