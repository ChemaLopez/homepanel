# Colaborar en HomePanel

Usa una rama por cambio. Conserva los comentarios educativos en español y los nombres técnicos en inglés. Documenta el recorrido de cualquier entidad nueva y actualiza la plantilla de ajustes y la práctica correspondiente.

Con Python 3.12+, PyYAML, Jinja2 y g++ ejecuta `python tests/check.py` desde la raíz. Puedes instalar las bibliotecas mediante `python -m pip install PyYAML Jinja2` en tu entorno. La prueba revisa sintaxis e inclusiones, enlaces, C++ y la plantilla Jinja.

Después valida y compila el panel y los ejemplos como indica [la integración continua](.github/workflows/validate.yml). Para 05 prepara los secretos según la [guía del laboratorio](docs/README.md). Completa las [pruebas manuales](tests/manual-test-plan.md) afectadas.

Antes de publicar comprueba `git status --ignored`. Excluye credenciales, binarios, registros con datos personales y copias privadas. En una incidencia incluye versión, revisión de placa, pasos y primer error anonimizado.

La demo se prueba con `bash scripts/demo.sh check` y `bash scripts/demo.sh build`. Las pruebas C++ del almacén simulado forman parte de `python tests/check.py`. Para la prueba opcional del navegador instala jsdom en un directorio temporal con Node.js 24 o superior.

```bash
deps=$(mktemp -d)
npm install --prefix "$deps" jsdom@29
NODE_PATH="$deps/node_modules" node tests/preview.cjs
```
