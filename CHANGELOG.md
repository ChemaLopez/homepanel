# Cambios

## Sin publicar

### Panel por habitaciones

- Configurador local con React, TypeScript y Node.js. Importa la selección clásica cuando falta el borrador y permite descubrir entidades, ordenarlas por habitación y asignar alias y favoritos.
- Vista previa interactiva y firmware generado con controles de iluminación, climatización de una consigna, interruptores, sensores y una lista de tareas.
- Guardado de borradores y actualización OTA con registro de progreso, comprobación del puerto de la API e historial local.

### Panel clásico, demo y hardware

- Perfil Waveshare ESP32-S3-Touch-LCD-7B de 1024 × 600 con CH32V003, PWM y táctil GT911.
- Panel clásico con dos luces, enchufe, temperatura, humedad, tareas y diagnóstico.
- Demo sin red, prueba de colores y coordenadas, maqueta interactiva en el navegador y ejemplos progresivos.

### Desarrollo y verificación

- Integración continua para el configurador, las tres variantes de firmware y los seis ejemplos. El artefacto USB corresponde a la demo.
- Curso actualizado, [guías para agentes](AGENTS.md) y validación local con datos ficticios.
- [Pruebas en placa](tests/manual-test-plan.md) documentadas para el arranque y el táctil de la demo, el diagnóstico LCD y una instalación OTA del panel por habitaciones. La comprobación de luces y climatización reales sigue pendiente.
