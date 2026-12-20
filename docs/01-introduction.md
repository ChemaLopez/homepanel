# 01 · Del toque al dispositivo

El ESP32 ejecuta un programa autónomo. LVGL dibuja la interfaz localmente y Home Assistant conserva los estados y las tareas. Puedes apagar el ordenador que compiló el programa después de grabarlo si Home Assistant sigue en marcha en otro equipo.

En el panel por habitaciones, el [configurador](configurador.md) prepara la selección de dispositivos. Una vez instalada, cada tarjeta recibe los estados de su entidad directamente en la placa. El [capítulo 05](05-architecture.md) sigue ese recorrido.

En el panel clásico, sigue un toque en la tarjeta Salón. El GT911 indica una coordenada, LVGL identifica el botón y ejecuta `on_click`. La [tarjeta](../firmware/ui/widgets/device_card.yaml) verifica la conexión y ejecuta el script `toggle_living`. En el modo conectado, [controls.yaml](../firmware/integrations/homeassistant/controls.yaml) pide `light.toggle`. Cuando la integración comunica el nuevo estado, [legacy.yaml](../firmware/ui/legacy.yaml) modifica el texto. El móvil sigue el mismo camino de vuelta al cambiar la luz.

```mermaid
sequenceDiagram
    participant P as Panel
    participant H as Home Assistant
    participant L as Luz
    P->>H: light.toggle
    H->>L: Cambiar estado
    L-->>H: on
    H-->>P: Estado de light.salon
```

## Práctica y resultado esperado

Ejecuta el ejemplo 01. Busca el mensaje de arranque y tres mensajes sucesivos a intervalos de cinco segundos.

**Si algo falla.** Si no ves nada, distingue un cable de carga de uno de datos y revisa UART1 y 115200 baudios.

[Referencia oficial](https://esphome.io/) · [Volver al índice](README.md)
