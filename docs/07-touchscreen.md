# 07 · De la coordenada al evento

El GT911 avisa mediante GPIO4. El ESP32 consulta por I²C las coordenadas del toque. [touchscreen.yaml](../firmware/hardware/waveshare-7b/touchscreen.yaml) asocia el controlador con `lcd_panel` y configura el reset mediante EXIO1.

El origen de coordenadas está en la esquina superior izquierda. El [temporizador de reposo](../firmware/features/screensaver.yaml) pausa LVGL y apaga la retroiluminación. Al soltar el dedo, el evento `on_release` de [navegación](../firmware/features/navigation.yaml) reanuda LVGL, redibuja la pantalla y enciende la luz.

## Práctica y resultado esperado

En Ajustes abre **Probar pantalla** y toca las dianas de las cuatro esquinas y el centro. El centro debería dar aproximadamente (512, 300) y las coordenadas deben crecer hacia la derecha y hacia abajo.

**Si algo falla.** Si están invertidas comprueba primero la orientación del display y después las opciones de transformación del táctil. Cambia un solo eje por prueba.

[Referencia oficial](https://esphome.io/components/touchscreen/gt911/) · [Volver al índice](README.md)
