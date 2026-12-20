# 07 · De la coordenada al evento

El GT911 avisa mediante GPIO4. El ESP32 consulta por I²C las coordenadas del toque. [touchscreen.yaml](../firmware/hardware/waveshare-7b/touchscreen.yaml) asocia el controlador con `lcd_panel` y configura el reset mediante EXIO1.

El [ejemplo 03](../examples/03-touch-test.yaml) amplía `touch_panel` con `on_touch`. La línea `lv_label_set_text_fmt` escribe las coordenadas en una etiqueta y `ESP_LOGI` las emite por el puerto serie. La pantalla en horizontal tiene origen en la esquina superior izquierda.

En las tres variantes, el [temporizador de reposo](../firmware/features/screensaver.yaml) pausa LVGL y apaga la retroiluminación. Al soltar el dedo, el evento `on_release` de [navegación](../firmware/features/navigation.yaml) reanuda LVGL, redibuja la pantalla y enciende la luz.

## Práctica y resultado esperado

Toca las cuatro esquinas y el centro. El centro debería dar aproximadamente (512, 300) y las coordenadas deben crecer hacia la derecha y hacia abajo.

**Si algo falla.** Si están invertidas comprueba primero la orientación del display y después las opciones de transformación del táctil. Cambia un solo eje por prueba.

[Referencia oficial](https://esphome.io/components/touchscreen/gt911/) · [Volver al índice](README.md)
