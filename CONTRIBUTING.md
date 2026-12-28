# Colaborar en HomePanel

Trabaja desde la raíz con Node.js 24.14 o posterior. Usa TypeScript estricto, nombres técnicos en inglés y documentación y comentarios didácticos en español. Revisa la [arquitectura](docs/05-architecture.md), la [guía raíz](AGENTS.md) y la [guía de firmware](firmware/AGENTS.md).

## Comprobar la aplicación

```bash
npm ci
npm test
npm run build
git diff --check
git diff --cached --check
```

La compilación comprueba los tipos y construye el configurador con Astro y React. Para cambios de interfaz, revisa el recorrido en [Configurador](docs/configurator.md). La [regresión visual del catálogo](tests/visual/catalog/README.md) usa un servidor estático con componentes React y datos ficticios.

## Validar el firmware en una copia temporal

Activa el entorno de ESPHome y usa una copia de las fuentes públicas. Desde la raíz, el siguiente bloque de Bash genera un proyecto con credenciales ficticias y conserva el panel, el historial y los ajustes locales.

```bash
(
  set -euo pipefail
  source .venv/bin/activate
  work=$(mktemp -d)
  echo "Proyecto temporal en $work"
  cp -r firmware/{assets,common.yaml,core,features,hardware,integrations,ui,settings.example.yaml,secrets.example.yaml} "$work/"
  export HOMEPANEL_CONFIG="$work"
  npm run setup
  node --input-type=module <<'JS'
import { writeFileSync } from 'node:fs'
import { migrateDocument } from '@homepanel/schema'
import { generate } from './apps/api/src/modules/generator/generate.ts'
import { readSettings } from './apps/api/src/modules/generator/settings.ts'
const folder = process.env.HOMEPANEL_CONFIG
const doc = migrateDocument({version: 2, todo: 'todo.home', devices: []})
writeFileSync(folder + '/panel.yaml', generate(doc, readSettings(folder + '/settings.yaml')), { flag: 'wx' })
JS
  esphome config "$work/panel.yaml" >/dev/null
  esphome compile "$work/panel.yaml"
)
```

La [integración continua](.github/workflows/validate.yml) compila el configurador, las imágenes de Docker y el firmware. Para cambios de componentes consulta el [mapa del catálogo](apps/api/src/catalog/README.md). Registra las comprobaciones físicas pendientes en la [guía de verificación](docs/verification.md). No incluyas credenciales, inventario doméstico, registros ni binarios en Git.
