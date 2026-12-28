# 13 · Actualizar y mantener

Antes de cambiar de versión revisa [requirements.txt](../requirements.txt), guarda una copia privada de `firmware/settings.yaml` y `firmware/secrets.yaml` y registra la versión instalada. El firmware conectado contiene credenciales. Mantén los binarios fuera del repositorio.

## Conservar diseños y revisiones

Detén el configurador y guarda una copia privada de `.env` y `.homepanel/`. En Docker conserva los volúmenes según la [guía de despliegue](configurator.md#servidor-con-docker-compose). Tras actualizar el código ejecuta `npm ci` y `npm run build` en la raíz y reinicia ambos procesos.

Para recuperar un diseño abre **Historial**, elige una revisión y revisa sus páginas. Al guardar obtienes una nueva revisión. Para aplicarla en la pantalla usa **Publicar**. Si has perdido la contraseña OTA, prepara una imagen de fábrica y utiliza la [recuperación USB](12-troubleshooting.md#recuperación-usb).

Comprueba con `git status --ignored --short` que los ajustes, los secretos y los datos del configurador siguen ignorados.

[Volver al índice](README.md)
