# 09 · Entidades y acciones

Sigue [la guía de alta](../home-assistant/README.md) y abre [lights.yaml](../firmware/integrations/homeassistant/lights.yaml). Las luces y el enchufe se importan como texto para distinguir `on`, `off`, `unknown` y `unavailable`. Una tarjeta sin estado fiable queda deshabilitada.

La API cifra el canal con la clave local. Al terminar el envío inicial de estados, el disparador `on_client_synced` del programa identifica al cliente de Home Assistant por su nombre para distinguirlo del monitor de registros. Al desconectar se bloquean las operaciones. El reloj obtiene la hora y aplica la zona configurada.

```yaml
- homeassistant.action:
    action: light.toggle
    data:
      entity_id: ${light_living_room}
```

Esta petición sale del ESP32. La confirmación visible llega por la suscripción al estado.

## Práctica y resultado esperado

Prueba 05, vincula hp-luz como dispositivo propio y activa el permiso de acciones. Alterna la luz desde ambos extremos.

**Si algo falla.** Si se ve el estado pero el toque no produce cambios, revisa el permiso de acciones y la entidad seleccionada.

[Referencia oficial](https://esphome.io/components/api/) · [Volver al índice](README.md)
