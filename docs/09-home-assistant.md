# 09 · Entidades y acciones

## Descubrir y organizar dispositivos

En el [configurador local](configurator.md), **Descubrir** consulta los estados y los registros por WebSocket. El área asignada a la entidad tiene prioridad sobre la del dispositivo. Si ambas faltan, se utiliza «Sin estancia». Las entidades ocultas o deshabilitadas se omiten del catálogo.

Al cambiar un área en Home Assistant, pulsa **Descubrir** y revisa la vista previa. El nuevo orden llegará a la pantalla al instalar el firmware generado. Los cambios de estado de los dispositivos ya seleccionados se reciben directamente por la API de ESPHome.

| Dominio | Información y acciones del panel |
| --- | --- |
| `light` | Encendido, brillo, RGB, temperatura de color y efectos según capacidades |
| `climate` | Temperatura ambiente y objetivo, modos y ventilador. Admite una consigna |
| `switch` | Estado y conmutación |
| `sensor`, `binary_sensor` | Lectura, unidades e indicación de disponibilidad |
| `fan`, `cover`, `valve` | Ventilación, posición y movimiento según las capacidades del equipo |
| `todo` | Una lista con lectura, creación y finalización de tareas |

El [generador](../apps/api/src/modules/generator/generate.ts) incluye solo las suscripciones necesarias para la selección. Por ejemplo, al soltar la rueda RGB se envía `light.turn_on` con `rgb_color`. Los controles de climatización utilizan `climate.set_temperature`, `climate.set_hvac_mode` y `climate.set_fan_mode` cuando están disponibles.

## Conectar el panel

Sigue [la guía de alta](home-assistant.md). Los estados se importan como texto para distinguir `on`, `off`, `unknown` y `unavailable`. Una tarjeta sin estado fiable queda deshabilitada.

La API cifra el canal con la clave local. Al terminar el envío inicial de estados, el disparador `on_client_synced` del programa identifica al cliente de Home Assistant por su nombre para distinguirlo del monitor de registros. Al desconectar se bloquean las operaciones. El reloj obtiene la hora y aplica la zona configurada.

La confirmación visible llega por la suscripción al estado. Para una válvula o un acceso sensible, la pantalla solicita confirmación antes del movimiento y permite parar de inmediato.

**Si algo falla.** Si se ve el estado pero el toque no produce cambios, revisa el permiso de acciones y la entidad seleccionada.

[Referencia oficial](https://esphome.io/components/api/) · [Volver al índice](README.md)
