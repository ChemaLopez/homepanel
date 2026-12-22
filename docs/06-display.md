# 06 · Cómo se forma la imagen

El periférico RGB envía al LCD colores y señales de sincronización de forma continua. [display.yaml](../firmware/hardware/waveshare-7b/display.yaml) define el bus RGB de la 7B y sigue el [ejemplo LCD de Waveshare](https://github.com/waveshareteam/ESP32-S3-Touch-LCD-7B/blob/master/examples/Arduino/examples/06_LCD/rgb_lcd_port.cpp). El reloj de píxel se ha reducido de 30 a 26 MHz para probar la estabilidad. Conservamos la polaridad invertida, el pulso horizontal de 162 ciclos y el vertical de 45 líneas.

RGB565 reserva 5 bits para rojo, 6 para verde y 5 para azul. La imagen completa ocupa `1024 × 600 × 2 = 1228800` bytes, equivalentes a 1200 KiB. El búfer de dibujo de LVGL al 25 % equivale a otros 300 KiB antes de contar estructuras internas. Se configura PSRAM octal a 80 MHz.

`auto_clear_enabled: false` conserva lo dibujado entre operaciones de LVGL. `update_interval: never` desactiva el repintado genérico de ESPHome. El controlador RGB continúa enviando la imagen.

## Por qué puede parpadear una imagen fija

Aunque la interfaz no cambie, el controlador LCD necesita un flujo continuo de píxeles desde la memoria. Con los intervalos de sincronización configurados hay 1386 ciclos por línea y 661 líneas por cuadro. A 26 MHz el refresco nominal es de unos 28,4 cuadros por segundo, frente a 32,7 a 30 MHz. El divisor de reloj del chip puede modificar la frecuencia efectiva. Bajar el reloj deja más tiempo para alimentar al LCD, a costa de reducir la frecuencia de refresco.

En [lcd.yaml](../firmware/hardware/waveshare-7b/lcd.yaml) se configura la caché de datos de 64 KiB con líneas de 64 bytes y la ejecución desde PSRAM. La opción `CONFIG_LCD_RGB_RESTART_IN_VSYNC` reinicia la transferencia DMA durante el intervalo vertical para evitar que un desfase persista de cuadro en cuadro. Son medidas de diagnóstico. Un registro de arranque sin errores no garantiza una imagen estable. Consulta la [guía del LCD RGB de Espressif](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/peripherals/lcd/rgb_lcd.html).

## Práctica y resultado esperado

En Ajustes abre **Probar pantalla**. Revisa la uniformidad de los cinco colores y observa si aparecen líneas o parpadeos.

**Si algo falla.** Si los colores se intercambian revisa el modelo y el orden RGB. Si la imagen se desplaza revisa alimentación, reloj y perfil antes de cambiar los estilos.

[Referencia oficial](https://esphome.io/components/display/mipi_rgb/) · [Volver al índice](README.md)
