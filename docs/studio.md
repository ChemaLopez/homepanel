# HomePanel Studio en la Waveshare 7B

La rama `feat/full-node` incluye el [plan de arquitectura](plan-full-node.md) y un editor para un panel físico.

## Arranque local

Usa Node.js 24.14 o posterior, Python y ESPHome según el [entorno del proyecto](03-development-environment.md). Desde la raíz prepara primero las plantillas. El script conserva los archivos privados existentes.

```bash
npm run setup:local
npm ci
npm run build
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copia [.env.example](../.env.example) en `.env` si todavía no lo tienes. Guarda el valor aleatorio en `WORKER_TOKEN` y limita el acceso a tu cuenta. Es la clave entre los dos procesos. Revisa en privado la WiFi y las claves de `firmware/secrets.yaml`, además del nombre y la zona horaria en `firmware/settings.yaml`. Reinicia ambos procesos al cambiar estos ajustes. Si usas una IP fija para OTA, indica la dirección de la Waveshare en `PANEL_IP`.

En una terminal ejecuta `source .venv/bin/activate` y `npm run worker`. En otra ejecuta `npm start`. Abre [Studio en el ordenador](http://127.0.0.1:4173). Para desarrollar puedes ejecutar `npm run dev` en lugar de `npm start`. Vuelve a lanzar el comando cuando cambie el editor Vite. El servidor de desarrollo también carga el archivo `.env` de la raíz.

## Del inventario al panel

1. Abre **Inventario**. Introduce la URL y un token de larga duración o configura `HOME_ASSISTANT_URL` y `HOME_ASSISTANT_API_KEY` en `.env`. El token del servidor queda vinculado a su URL. **Descubrir** lee los registros, escucha los cambios y reconcilia la selección. Los controles del editor funcionan localmente.
2. Elige la lista editable de tareas de tu casa en lugar del ejemplo `todo.home`. Selecciona dispositivos, entidades y lecturas. El orden, los alias y los favoritos se conservan en Habitaciones. Al retirar una entidad también se quitan sus componentes. Puedes deshacerlo.
3. Pulsa un componente de la columna izquierda para colocarlo en el primer hueco. Arrástralo y ajusta tamaño, color, título y enlace en el inspector. Una posición ocupada conserva el diseño anterior. Usa **＋** junto a Inicio para crear una página. Añade un botón de navegación en Inicio y selecciona la página de destino. El botón inferior Inicio vuelve a la página principal.
4. **Simular** permite abrir detalles y probar controles locales. Tareas y Ajustes muestran un resumen en la simulación. El reloj usa la hora del navegador. La placa utiliza la hora de Home Assistant y su zona configurada.
5. Pulsa **Guardar**. **Historial** recupera una revisión para editarla. Volver a guardar genera otra revisión. Al primer arranque, si existe `.studio/legacy/private/panel.config.json` o el borrador original en `configurator/private/panel.config.json`, Studio importa ese borrador sin escribir en él. Puedes indicar otra ruta con `LEGACY_DRAFT`. Los favoritos pasan a Inicio y a páginas enlazadas si hace falta. Los dispositivos no favoritos quedan en Habitaciones.
6. **Publicar → Validar** genera el proyecto y comprueba su configuración. **Compilar para USB** prepara la imagen de fábrica. Tras terminar, abre **Instalar por USB** en un navegador con Web Serial. Usa el puerto UART1 y un cable de datos. Elegir el puerto y confirmar reemplaza el programa de la placa. Sigue la [vinculación con Home Assistant](home-assistant.md).
7. Para actualizar una placa ya vinculada conserva las claves de OTA y de API. Comprueba el destino antes de confirmar **Instalar por OTA**. Mantén la alimentación. La confirmación del worker verifica que vuelve a responder el puerto 6053. Verifica también en la pantalla la conexión de Home Assistant y las lecturas.

## Servidor con Docker Compose

Para preparar únicamente las plantillas con Node.js usa `npm run setup`. Con las plantillas y el archivo `.env` preparados, ejecuta `docker compose up --build -d` en la raíz. El servicio `homepanel` escucha en el puerto local 4173. Solo el worker lee las claves de firmware y su puerto 8081 queda interno. Usa la IP de Home Assistant y configura `PANEL_IP` cuando el contenedor carezca de resolución mDNS. Para importar un borrador en Docker, móntalo en modo de solo lectura en `/data/legacy/private/panel.config.json` antes del primer arranque.

Desde otro ordenador abre `ssh -N -L 4173:127.0.0.1:4173 usuario@servidor` y entra en la misma URL local. Mantén el servicio privado. La interfaz confía en el acceso local de ese usuario y los binarios contienen credenciales. Cierra el túnel al terminar. `docker compose down` conserva los volúmenes de diseños, artefactos, compilación y caché. Guarda copias privadas de los volúmenes y de los archivos de configuración con los servicios detenidos.

## Flujo de llamadas

El [editor](../apps/editor/src/main.tsx) recibe el catálogo compartido y consulta la [sesión WebSocket](../apps/api/src/modules/home-assistant/session.ts) cada cinco segundos. Los cambios en memoria pertenecen a Zustand. Al guardar, la [ruta Astro](../apps/api/src/pages/api/[...path].ts) comprueba el identificador, migra el documento y elimina estados transitorios. El [repositorio](../apps/api/src/database/repository.ts) registra la revisión en SQLite.

Cada trabajo de validación, compilación o publicación obtiene su revisión antes de entrar en la [cola](../apps/api/src/modules/publishing/queue.ts). El [generador](../apps/api/src/modules/generator/generate.ts) convierte los índices en tablas C++ dentro del YAML. El [worker](../apps/worker/src/jobs/execute.ts) conserva el proyecto y la caché en `.studio/project`. Astro lee los artefactos por identificador y reenvía eventos persistidos por SSE. Si Astro se interrumpe, el trabajo en curso queda marcado como fallido al arrancar. Comprueba la placa antes de repetir una transferencia.

Consulta [OpenAPI](http://127.0.0.1:4173/api/openapi.json) y el [catálogo](http://127.0.0.1:4173/api/components). Las escrituras requieren JSON y el origen local. Para diagnosticar un trabajo usa `GET /api/jobs/{id}` y `GET /api/jobs/{id}/events`. Una transferencia al 100 % sigue pendiente hasta recibir `complete`.

[Crear componentes](studio-components.md) · [Pruebas físicas](verification.md)
