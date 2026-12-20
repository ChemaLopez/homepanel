# 03 · Entorno y compilación

El entorno virtual separa las dependencias de este proyecto del Python del sistema. [setup.sh](../scripts/setup.sh) ejecuta estos pasos desde la raíz en Linux y macOS.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/setup.py
esphome version
```

El asistente de Python solo crea los archivos que faltan. La clave API contiene 32 bytes aleatorios codificados en Base64 y la contraseña OTA es independiente. No copies el directorio .venv a otro ordenador.

`esphome config` valida el esquema y los identificadores. `compile` genera C++ y construye el binario. `run` compila, instala y abre el registro. En [el README](../README.md) tienes los equivalentes para Windows.

Para el [configurador local](configurador.md) instala también Node.js 22.18 o posterior. Desde `configurator/`, ejecuta `npm ci` y luego `npm run dev`. Este comando comprueba TypeScript, construye la interfaz con Vite y arranca el servidor Node en el puerto 4173. Vuelve a ejecutarlo al editar el código o el archivo `.env`.

## Práctica y resultado esperado

Ejecuta `esphome config examples/01-first-boot.yaml` y después `esphome compile examples/01-first-boot.yaml`. Espera un código de salida cero en ambos casos.

**Si algo falla.** Si pip o ESPHome indican un fallo de DNS al descargar dependencias, comprueba la conexión antes de editar el YAML.

[Referencia oficial](https://esphome.io/guides/installing_esphome/) · [Volver al índice](README.md)
