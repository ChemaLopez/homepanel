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

## Comparar las dos demos

Con Studio en marcha, pulsa **Demos** o abre directamente una de las vistas siguientes. Puedes probarlas sin configurar Home Assistant ni arrancar el worker. Ambas usan el mismo inventario ficticio en memoria. Al cambiar de diseño o pulsar **Restablecer**, se recuperan los valores iniciales. La pestaña del editor conserva tu borrador.

| [Minimal](http://127.0.0.1:4173/?demo=minimal) | [Control](http://127.0.0.1:4173/?demo=control) |
| --- | --- |
| [![Inicio con temperatura y humedad destacadas](images/minimal.png)](images/minimal.png) | [![Inicio con estancias a la izquierda y controles a la derecha](images/control.png)](images/control.png) |
| Consulta el ambiente de un vistazo y entra en una habitación. | Accede directamente a la iluminación, el clima, la persiana y el ventilador. |

**Minimal es la demo de referencia para iterar el producto.** Abre [Salón](images/minimal-salon.png) para ver cómo se distribuyen las tarjetas según los dispositivos de la estancia. Las pestañas superiores cambian de habitación. Cada página admite hasta cuatro dispositivos. Los detalles se abren en el lateral derecho sobre la pantalla de origen, sin animación. Pulsa la flecha, toca fuera del detalle o usa Escape en el navegador para volver.

Los sensores muestran el estado directamente. Un sensor ambiental con temperatura y humedad ocupa una sola plaza y muestra dos lecturas con los iconos de Inicio. La ventana indica si está abierta o cerrada. Para cambiar el estado de un enchufe sencillo, pulsa su interruptor en Inicio o en la habitación. El resto de la tarjeta es informativo. Las regletas conservan el detalle para elegir cada toma.

| [Clima](images/minimal-clima.png) | [Luces](images/minimal-luces.png) |
| --- | --- |
| ![Termostato sobre Inicio](images/minimal-clima.png) | ![Ajuste de brillo sobre Salón](images/minimal-luces.png) |

Estas dos vistas son las referencias aprobadas de Minimal. La distribución por estancias y el panel lateral se activan solo en la demo Minimal. Control y los proyectos guardados mantienen su navegación habitual.

En Minimal prueba el enchufe desde **Inicio** y comprueba el estado en **Cocina**. En **Dormitorio** puedes abrir y cerrar la persiana. En Control puedes probar la persiana directamente desde **Inicio**. Añade una tarea y comprueba el contador. Pulsa **Simular desconexión** para revisar los avisos. **Escala 1:1** muestra los 1024 × 600 píxeles de la pantalla. Los controles de comparación quedan fuera del panel.

Para usar estos estilos en tu propio diseño, selecciona una tarjeta de al menos dos columnas y cambia **Estilo** en el inspector. Minimal destaca temperatura y humedad a partir de 4 × 2 celdas. Las tarjetas de una columna, los iconos independientes y los diseños sin estilo explícito usan la presentación clásica.

## Del inventario al panel

1. Abre **Inventario**. Introduce la URL y un token de larga duración o configura `HOME_ASSISTANT_URL` y `HOME_ASSISTANT_API_KEY` en `.env`. El token del servidor queda vinculado a su URL. **Descubrir** lee los registros, escucha los cambios y reconcilia la selección. Los controles del editor funcionan localmente.
2. Elige la lista editable de tareas de tu casa en lugar del ejemplo `todo.home`. Selecciona dispositivos, entidades y lecturas. El orden, los alias y los favoritos se conservan en Habitaciones. Al retirar una entidad también se quitan sus componentes. Puedes deshacerlo.
3. Pulsa un componente de la columna izquierda para colocarlo en el primer hueco. Arrástralo y ajusta tamaño, color, título y enlace en el inspector. Una posición ocupada conserva el diseño anterior. Usa **＋** junto a Inicio para crear una página. Añade un botón de navegación en Inicio y selecciona la página de destino. El botón inferior Inicio vuelve a la página principal.
4. **Simular** permite abrir detalles y probar controles locales. Las tareas, el diagnóstico, el reinicio y la prueba de pantalla son simulados. Las tareas locales se descartan al salir de la simulación. El reloj usa la hora del navegador. La placa utiliza la hora de Home Assistant y su zona configurada.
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
