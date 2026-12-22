# 12 · Diagnóstico y recuperación

Empieza por la primera fase que falla. Guarda el primer error completo sin credenciales.

| Síntoma | Comprobación inicial |
| --- | --- |
| No aparece puerto | Cable de datos, conector UART1 y selector del CH343 |
| Permiso denegado en Linux | `ls -l /dev/ttyUSB0` y `id`. Solicita acceso al grupo propietario y vuelve a iniciar sesión |
| Monitor vacío | UART0 del ESP32 mediante UART1, velocidad 115200, pulsa RESET |
| Arranques continuos | Alimentación estable y registro de reinicio |
| Pantalla negra | Inicialización de PSRAM, EXIO2 y EXIO6 |
| Luz sin imagen | Resolución, reset y perfil RGB de la placa |
| Sin respuesta táctil | Bus I²C, IRQ GPIO4 y reset EXIO1 |
| Sin WiFi | SSID de 2,4 GHz y contraseña local |
| Sin HA | IP, puerto 6053, clave API, estado de la integración y permisos |
| Falla OTA | Usa la IP en lugar de mDNS. Comprueba la contraseña anterior del firmware |

### Configurador local

| Síntoma | Qué revisar |
| --- | --- |
| La web no abre | Desde la raíz ejecuta `npm ci`, `npm run build` y `npm start`. Abre `http://127.0.0.1:4173` en ese ordenador |
| Descubrir devuelve 401 o 403 | Comprueba el token y su URL. Reinicia Node al editar `.env`. Con un proxy inverso, comprueba también el acceso a `/api/websocket` |
| Faltan dispositivos o controles | Revisa las áreas, las entidades ocultas o deshabilitadas y los atributos en Home Assistant. Pulsa **Descubrir** |
| No aparece la selección tras guardar | **Guardar** crea una revisión. Para instalarla abre **Publicar** y usa USB u OTA |
| La transferencia llega al 100 % y sigue esperando | La placa se reinicia. Comprueba la red, la resolución de `<device_name>.local` y el puerto 6053 antes de repetir la instalación |
| Las tarjetas aparecen pero los controles fallan | Revisa **HA OK**, el permiso de ejecución de acciones en ESPHome y el estado de la entidad |

### Recuperación USB

Con el puente UART1 conectado, inicia la grabación. Si se detiene al conectar, mantén BOOT, pulsa RESET brevemente y libera BOOT al comenzar la transferencia. En USB nativo compartido con CAN, el fabricante indica desconectar la alimentación, mantener BOOT, conectar el cable Type-C al USB nativo y soltar BOOT tras encender. Vuelve a detectar el puerto. Instala una imagen de fábrica compilada desde una revisión conocida. Pulsa RESET al terminar. No cambies EXIO5 sin comprobar la revisión.

## Diagnóstico del panel

Comprueba en el registro serie el arranque de la PSRAM, el expansor CH32V003 en 0x24 y el GT911 en 0x5D. El perfil de la 7B espera 1024 × 600. Una orden de encendido de la luz en los registros no confirma la imagen. Si el panel responde, abre **Ajustes → Probar pantalla** para comprobar el color y el táctil por separado. Consulta las [temporizaciones](06-display.md) y las [observaciones de estabilidad](verification.md#estabilidad-del-lcd).

Si el worker falla, revisa que ambos procesos comparten `WORKER_TOKEN`, que ESPHome está en el entorno activo y que el proyecto tiene acceso a los archivos de configuración. Antes de repetir una transferencia interrumpida comprueba la placa y la revisión instalada.

[Referencia oficial](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7B/FAQ) · [Volver al índice](README.md)
