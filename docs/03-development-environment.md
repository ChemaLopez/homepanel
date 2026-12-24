# 03 · Entorno y compilación

El entorno virtual separa las dependencias de este proyecto del Python del sistema. En Linux y macOS ejecuta `npm run setup:local` desde la raíz. Para preparar el entorno manualmente, sigue estos pasos.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm run setup
esphome version
```

El comando `npm run setup` ejecuta el [asistente del worker](../apps/worker/src/setup.ts) y solo crea los archivos que faltan. La clave API contiene 32 bytes aleatorios codificados en Base64 y la contraseña OTA es independiente. No copies el directorio .venv a otro ordenador.

`esphome config` valida el esquema y los identificadores. `compile` genera C++ y construye el binario. `run` compila, instala y abre el registro. En PowerShell crea el entorno con `py -3.12 -m venv .venv` y actívalo con `.venv\Scripts\Activate.ps1`.

Para [Studio](studio.md) usa Node.js 24.14 o posterior. Ejecuta `npm ci` y `npm run build` desde la raíz. El worker usa ESPHome desde el entorno virtual. El servidor Astro sirve el editor y la API en el puerto local 4173.

## Comprobar la instalación

Sigue el [procedimiento de compilación](../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal) para generar un panel sin utilizar datos domésticos.

**Si algo falla.** Si pip o ESPHome indican un fallo de DNS al descargar dependencias, comprueba la conexión antes de editar el YAML.

[Referencia oficial](https://esphome.io/guides/installing_esphome/) · [Volver al índice](README.md)
