# 11 · Personalización y ampliaciones

Desde [Inventario](configurator.md) puedes asignar alias y favoritos, ordenar tarjetas y subir estancias. Para cambiar un dispositivo de estancia modifica su área en Home Assistant y vuelve a descubrirlo.

## Añadir un sensor de CO₂

1. Selecciona la entidad en Inventario. Comprueba que muestra la unidad correcta.
2. En Inicio añade un componente **Sensor**. Elige la entidad en el inspector y configura el título, las dimensiones y el color.
3. Abre **Simular** y compara el valor de Inicio con el detalle en Habitaciones. Guarda el diseño y valídalo en **Publicar**.

Si necesitas una representación nueva, sigue el [mapa del catálogo](../apps/api/src/catalog/README.md). Para cambiar el tiempo de reposo edita `screen_timeout` en `firmware/settings.yaml`, reinicia el configurador y vuelve a compilar.

[Volver al índice](README.md)
