# Colaborar en HomePanel

Usa una rama por cambio. Escribe las guías y comentarios educativos en español y los nombres técnicos en inglés. Consulta el [mapa de arquitectura](docs/05-architecture.md) y las instrucciones para agentes de [raíz](AGENTS.md), [configurador](configurator/AGENTS.md) y [firmware](firmware/AGENTS.md).

## Comprobaciones locales

Desde la raíz, usa Python 3.12 o posterior, un entorno virtual y g++. Si ya tienes el entorno del [README](README.md#1-preparar-el-entorno), actívalo y continúa con la instalación de dependencias.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt Jinja2 PyYAML
python tests/check.py
```

La prueba comprueba YAML, inclusiones, perfil 7B, enlaces locales, lógica C++ y paginación Jinja. ESPHome valida su propio esquema en el paso de firmware.

Para el [configurador](docs/configurador.md) usa Node.js 22.18 o posterior. CI usa Node.js 24. Desde la raíz ejecuta los comandos en una subshell para conservar el directorio de trabajo.

```bash
(cd configurator && npm ci && npm test && npm run build)
```

Si añades una capacidad, prueba su recorrido desde el descubrimiento y la validación hasta la vista previa y el firmware generado. Incluye datos ficticios en las pruebas y actualiza las plantillas y la documentación afectadas.

## Validar el firmware en una copia temporal

Este bloque de Bash requiere Git, tar, el entorno Python activado y las dependencias del configurador instaladas. Incluye las fuentes nuevas que Git no ignora. Prepara los datos de prueba en un directorio temporal para conservar los ajustes y el panel local. La generación falla si ya existe un `panel.yaml` en el destino.

```bash
(
  set -euo pipefail
  work=$(mktemp -d)
  echo "Copia temporal en $work"
  git ls-files -co --exclude-standard -z -- firmware examples tests/fixtures |
    tar -cf - --null -T - | tar -xf - -C "$work"
  node configurator/tests/fixture.js "$work/firmware"
  cd "$work"
  esphome compile firmware/demo.yaml
  cp firmware/settings.example.yaml firmware/settings.yaml
  cp tests/fixtures/secrets.yaml.example firmware/secrets.yaml
  cp firmware/secrets.yaml examples/secrets.yaml
  for config in firmware/homepanel.yaml firmware/panel.yaml examples/[0-9][0-9]-*.yaml; do
    esphome config "$config" >/dev/null
    esphome compile "$config"
  done
)
```

La [integración continua](.github/workflows/validate.yml) compila estas nueve entradas y publica el binario USB de la demo. Para comprobar solo la generación de la demo desde la raíz usa `bash scripts/demo.sh check`. Elimina la copia temporal después de revisar los resultados.

## Maqueta independiente

Si cambias [la maqueta HTML](preview/index.html), comprueba su interacción con Node.js 24 o posterior y jsdom en un directorio temporal.

```bash
deps=$(mktemp -d)
npm install --prefix "$deps" jsdom@29
NODE_PATH="$deps/node_modules" node tests/preview.cjs
```

## Antes de abrir la PR

- Revisa `git diff --check`, `git diff --cached --check` y `git status --short --ignored`. Incluye los archivos fuente, recursos, plantillas y el lockfile necesarios para un clon limpio.
- Excluye credenciales, configuraciones domésticas, registros, binarios y copias privadas. En una incidencia incluye versión, revisión de placa, pasos y primer error anonimizado.
- Indica qué variantes has probado. Anota los resultados y las comprobaciones físicas pendientes en el [plan de pruebas](tests/manual-test-plan.md). Actualiza el [registro de cambios](CHANGELOG.md) si cambia el uso del proyecto.
