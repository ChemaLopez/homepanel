# 02 · Placa, memoria y buses

La [placa 7B](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B) combina un LCD RGB de 1024 × 600, un táctil GT911 y un expansor Waveshare CH32V003. El [perfil de placa](../firmware/hardware/waveshare-7b/board.yaml) combina el módulo de pantalla y el táctil.

| Señal | Conexión | Archivo |
| --- | --- | --- |
| Datos y reloj I²C | GPIO8 y GPIO9 | i2c.yaml |
| Interrupción táctil | GPIO4 | touchscreen.yaml |
| Reset del GT911 | CH32V003 EXIO1 | touchscreen.yaml |
| Retroiluminación | CH32V003 EXIO2 | backlight.yaml |
| Alimentación LCD_VDD_EN | CH32V003 EXIO6 | display.yaml |
| Reset de pantalla | CH32V003 EXIO3 | display.yaml |
| Vídeo RGB y sincronismos | RGB565, PCLK 26 MHz | display.yaml |
| UART0 del ESP32 | GPIO43/44, puente CH343 en UART1 | core/logger.yaml |

La flash conserva el firmware al apagar. La PSRAM actúa como memoria de trabajo para los píxeles. El expansor CH32V003 recibe órdenes I²C para manejar salidas adicionales. `number: 2` bajo `waveshare_io_ch32v003: expander` designa EXIO2, distinto de GPIO2. EXIO2 habilita la luz. La salida [PWM invertida](https://esphome.io/components/waveshare_io_ch32v003/) arranca al 75 % y conserva los límites del controlador.

## Práctica y resultado esperado

Al arrancar la placa localiza en el registro la inicialización de la memoria y del bus I²C. Comprueba la presencia de PSRAM.

**Si algo falla.** Si la placa es de otra resolución, detente y cambia el perfil. La documentación general distingue también una variante sin táctil.

[Referencia oficial](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B) · [Volver al índice](README.md)
