# 13 · Actualizar y mantener

Antes de cambiar de versión revisa [requirements.txt](../requirements.txt), guarda una copia privada de `firmware/settings.yaml` y `firmware/secrets.yaml` y registra la versión instalada. El firmware conectado contiene credenciales. Mantén los binarios fuera del repositorio.

## Panel por habitaciones

Conserva también `configurator/private/panel.config.json` y, si lo utilizas, `configurator/.env`. El primero guarda el diseño y el segundo puede contener un token. Si quieres preservar el historial de borradores y OTA, guarda en privado todo `configurator/private/`. Tras actualizar el código, ejecuta `npm ci` y `npm run dev` en `configurator/`. Revisa la selección, guarda un borrador para regenerar el YAML y sigue la [guía de actualización](configurador.md#instalar).

Para volver al último diseño instalado desde la web, pulsa **Última OTA**. **Recuperar anterior** carga el borrador anterior, que puede no haber llegado a la placa. Revisa el resultado y vuelve a instalar. Para recuperar también una versión anterior del código, compila desde la revisión correspondiente.

## Panel clásico

```bash
bash scripts/validate.sh
bash scripts/build.sh
bash scripts/flash.sh --device homepanel.local
```

Estos scripts utilizan el entorno local y actúan sobre `firmware/homepanel.yaml`. La contraseña OTA debe coincidir con la que se encuentra en la placa. Si perdiste esa contraseña instala de nuevo por USB. En caso de regresión recupera una versión comprobada del código, restaura su entorno y compila con tus archivos locales.

[GitHub Actions](../.github/workflows/validate.yml) usa datos ficticios. Las pruebas manuales requieren hardware. Registra el resultado junto al modelo, revisión y versiones utilizadas.

## Práctica y resultado esperado

Ejecuta `git status --ignored --short`. Deben aparecer los secretos y los ajustes locales como ignorados. La página de Ajustes sí debe formar parte del código compartido.

**Si algo falla.** Una actualización de ESPHome puede cambiar la API de LVGL. Revisa las notas de versión y compila el panel generado, el clásico, la demo y los seis ejemplos antes de fijar otra versión.

[Referencia oficial](https://esphome.io/components/ota/esphome/) · [Volver al índice](README.md)
