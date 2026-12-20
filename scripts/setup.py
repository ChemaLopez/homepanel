"""Prepara los ficheros locales sin reemplazar los del usuario."""
import base64
import os
from pathlib import Path
import secrets
import shutil

ROOT = Path(__file__).resolve().parents[1]
firmware = ROOT / "firmware"
private = firmware / "secrets.yaml"
if not private.exists():
    content = (firmware / "secrets.example.yaml").read_text(encoding="utf-8")
    content = content.replace("GENERAR_CLAVE_BASE64", base64.b64encode(secrets.token_bytes(32)).decode())
    content = content.replace("GENERAR_CLAVE_OTA", secrets.token_hex(24))
    with os.fdopen(os.open(private, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600),
                   "w", encoding="utf-8") as file:
        file.write(content)

settings = firmware / "settings.yaml"
if not settings.exists():
    shutil.copyfile(firmware / "settings.example.yaml", settings)
print("Se han preparado firmware/secrets.yaml y firmware/settings.yaml.")
print("Configura la WiFi en secrets.yaml y revisa el nombre del panel en settings.yaml.")
print("Para elegir dispositivos, sigue docs/configurador.md. El panel clásico usa settings.yaml.")
