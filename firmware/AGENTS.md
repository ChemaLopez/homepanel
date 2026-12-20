# Firmware ESPHome y LVGL

Aplica la [guía raíz](../AGENTS.md). Usa el ESPHome fijado en [requirements.txt](../requirements.txt). Las rutas de esta tabla son relativas a `firmware/`.

| Variante | Composición |
| --- | --- |
| Por habitaciones | El [generador](../configurator/backend/firmware/generate.ts) crea `panel.yaml` localmente. Incluye `common.yaml`, `ui/panel.yaml` y `ui/panel.h` |
| Clásico | `homepanel.yaml` usa `settings.yaml`, las integraciones reales y `shared.yaml` |
| Demo | `demo.yaml` usa `demo/base.yaml`, datos simulados y `shared.yaml`. Debe compilar sin WiFi, secretos ni OTA |

`shared.yaml` incluye `common.yaml`, `ui/lvgl.yaml` y `ui/legacy.yaml`. Si añades un ID que consume la interfaz clásica, proporciona también su equivalente en [mock.yaml](demo/mock.yaml). Las páginas de tareas, ajustes y diagnóstico son comunes.

## Restricciones de la pantalla

- Revisa el [perfil 7B](../docs/02-hardware.md) antes de cambiar pines o temporizaciones. Mantén la resolución de 1024 × 600, la PSRAM octal, el CH32V003 y el GT911. Registra las pruebas de imagen y táctil por separado.
- En la zona de contenido, entre y=62 e y=517, respeta la cabecera y la navegación. Reutiliza los objetos LVGL y evita repintar valores sin cambios. Prueba la paginación con más de cuatro tarjetas y con una habitación vacía.
- En la interfaz dinámica, contrasta los campos de `hp::items` y las máscaras con el [generador](../configurator/backend/firmware/generate.ts). Los SVG de `assets/icons/` también se importan en React.
- Distingue ausencia de conexión, entidad no disponible y valor cero. En tareas conserva la paginación por seis elementos y completa por UID. Consulta el [flujo de tareas](../docs/10-todo-list.md).

## Comprobaciones

Desde la raíz ejecuta `python tests/check.py`. Para generar el C++ de la demo usa `bash scripts/demo.sh check`. Valida y compila las variantes afectadas en una [copia temporal](../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal). Los cambios de placa requieren revisar también los ejemplos 00–05. La compilación no verifica el táctil, la imagen ni las acciones reales.
