# 13 · Actualizar y mantener

Antes de cambiar de versión revisa [requirements.txt](../requirements.txt), guarda una copia privada de los dos YAML locales y registra la versión instalada. El firmware contiene credenciales. Mantén los binarios fuera del repositorio.

```bash
bash scripts/validate.sh
bash scripts/build.sh
bash scripts/flash.sh --device homepanel.local
```

Estos scripts utilizan el entorno local y actúan sobre el firmware principal. La contraseña OTA debe coincidir con la que se encuentra en la placa. Si perdiste esa contraseña instala de nuevo por USB. En caso de regresión recupera una versión comprobada del código, restaura su entorno y compila con tus archivos locales.

[GitHub Actions](../.github/workflows/validate.yml) usa datos ficticios. Las pruebas manuales requieren hardware. Registra el resultado junto al modelo, revisión y versiones utilizadas.

## Práctica y resultado esperado

Ejecuta `git status --ignored --short`. Deben aparecer los secretos y los ajustes locales como ignorados. La página de Ajustes sí debe formar parte del código compartido.

**Si algo falla.** Una actualización de ESPHome puede cambiar la API de LVGL. Revisa las notas de versión y compila los ocho programas antes de fijar otra versión.

[Referencia oficial](https://esphome.io/components/ota/esphome/) · [Volver al índice](README.md)
