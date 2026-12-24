# 01 · Del toque al dispositivo

El ESP32 ejecuta un programa autónomo. LVGL dibuja la interfaz localmente y Home Assistant conserva los estados y las tareas. Puedes apagar el ordenador que compiló el programa después de grabarlo si Home Assistant sigue en marcha en otro equipo.

En el panel por habitaciones, el [configurador](studio.md) prepara la selección de dispositivos. Una vez instalada, cada tarjeta recibe los estados de su entidad directamente en la placa. El [capítulo 05](05-architecture.md) sigue ese recorrido.

Al tocar el interruptor de una luz en Habitaciones, el GT911 comunica las coordenadas y LVGL identifica el botón. El [estado de las tarjetas](../firmware/ui/design-system/card_state.h) verifica la conexión y dirige la petición a la entidad elegida. El firmware recibe el nuevo estado de Home Assistant y actualiza la pantalla.

```mermaid
sequenceDiagram
    participant P as Panel
    participant H as Home Assistant
    participant L as Luz
    P->>H: homeassistant.toggle
    H->>L: Cambiar estado
    L-->>H: on
    H-->>P: Estado de light.salon
```

## Práctica y resultado esperado

Observa el estado de una luz desde el panel y el móvil. Una actualización de Home Assistant debe aparecer en ambos sitios.

**Si algo falla.** Si no ves nada, distingue un cable de carga de uno de datos y revisa UART1 y 115200 baudios.

[Referencia oficial](https://esphome.io/) · [Volver al índice](README.md)
