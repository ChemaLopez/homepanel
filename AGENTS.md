# Trabajar en HomePanel

HomePanel es un panel táctil de 1024 × 600 para la Waveshare ESP32-S3-Touch-LCD-7B. El configurador se usa en el ordenador para descubrir entidades y preparar el firmware. Una vez instalado, el ESP32 se comunica directamente con Home Assistant por la API nativa de ESPHome.

## Antes de cambiar código

1. Revisa `git status --short` y conserva los cambios locales. Identifica la variante que afecta al cambio en el [README](README.md).
2. Consulta el [flujo de datos](docs/05-architecture.md) y la guía de [configurator](configurator/AGENTS.md) o [firmware](firmware/AGENTS.md). Para cambios que crucen la generación de YAML, lee ambas.
3. Escribe documentación y comentarios didácticos en español y nombres técnicos en inglés. Sigue [.editorconfig](.editorconfig) y el estilo del módulo.

## Dónde intervenir

| Cambio | Punto de partida |
| --- | --- |
| Entidades, habitaciones, controles o vista previa | `configurator/domain/`, catálogo, React, generador y vistas LVGL |
| Dispositivo, pantalla o táctil | `firmware/hardware/waveshare-7b/` y [prácticas USB](docs/README.md#laboratorio-por-usb) |
| Navegación, reposo y tareas | `firmware/features/` y `firmware/ui/`. Comprueba las tres variantes |
| Preparación local y diagnóstico | `scripts/` y [guía de recuperación](docs/12-troubleshooting.md) |

## Datos y dispositivos

- Trabaja con las plantillas y datos ficticios. Mantén fuera de Git las credenciales, el inventario real, los registros, el historial privado y los binarios. Evita imprimirlos o copiarlos en informes.
- El configurador regenera `firmware/panel.yaml`. Modifica las fuentes y deja intactos los borradores locales. Para probar la generación usa la [copia temporal](CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal).
- Para validar usa `esphome config` o `esphome compile`. Solicita autorización explícita antes de instalar por USB u OTA, borrar la flash o enviar acciones a dispositivos reales. `esphome run` también instala.

## Antes de entregar

Desde la raíz, con el entorno virtual activado, ejecuta `python tests/check.py`. Añade las pruebas del componente afectado según [CONTRIBUTING](CONTRIBUTING.md) y [CI](.github/workflows/validate.yml). Actualiza las guías, ejemplos y plantillas que cambien. Revisa `git diff --check` y los archivos nuevos. Indica qué has verificado y qué queda pendiente en [placa](tests/manual-test-plan.md).
