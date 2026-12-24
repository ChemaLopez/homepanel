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

Para compilar el visor necesitas Bash, Git, curl, tar, sha256sum y FreeType. La primera compilación descarga LVGL 9.6.0 y prepara Emscripten 4.0.23 en `.cache/ds` si falta `emcc`. Las siguientes reutilizan la biblioteca. Consulta el [proceso de compilación](../packages/design-system/README.md).

## Sistema de diseño

Abre **Sistema de diseño → Tarjetas** y busca por nombre, tipo o identificador de entidad. El selector de origen distingue tres fuentes.

- **Pantalla · OTA** usa la última instalación confirmada por Studio en el panel activo. Si aún no hay ninguna, **Referencia local** identifica la revisión Minimal recuperada que indica `PANEL_REFERENCE_REVISION` (por defecto 2, con 0 se desactiva). Studio no lee el diseño del ESP32. Una referencia local no acredita una instalación.
- **Borrador** utiliza el diseño abierto, incluidos los cambios sin guardar. Es la opción para comparar directamente el catálogo con **Simular** durante una edición.
- **Ejemplos** contiene todos los tipos, incluidas una luz regulable y otra con color, blancos y efectos. Si faltan la referencia y el borrador, Studio abre estos ejemplos.

Cada origen conserva los dispositivos, sus vínculos, las capacidades y la agrupación de las tarjetas. Al abrir el catálogo se toma una copia de las lecturas disponibles. Sin inventario conectado se indican los valores de ejemplo. Una entidad ausente del inventario conectado aparece como no disponible. Las pruebas de interacción son locales y se descartan al cerrar.

- **Inicio** compara los formatos de 2 × 1, 2 × 2 y 4 × 2 celdas. Pulsa **Ver los 32 tamaños** para revisar cualquier combinación de la cuadrícula de 8 × 4.
- **Habitaciones** muestra los formatos compacto, vertical y completo. El número de equipos de la estancia determina el espacio que ocupa cada tarjeta.
- **Ver detalle** abre los controles del dispositivo seleccionado. La lista señala estas fichas con la etiqueta **Detalle**. Un enchufe sencillo se controla directamente desde la tarjeta y un sensor solo muestra lecturas.

**Navegación** permite empezar en una página única, en la primera, en una intermedia o en la última. Si faltan páginas para la prueba, el catálogo indica que usa datos ficticios. Desliza desde el interruptor de Inicio y vuelve para comprobar que conserva su estado. **Pantallas** permite recorrer el panel completo. **Colores** muestra las variables CSS de la [paleta compartida](../packages/schema/src/colors.ts). Los ejemplos usan datos ficticios. Al cerrar el catálogo se descartan sus cambios.

| [Inicio](images/minimal.png) | [Salón](images/minimal-salon.png) |
| --- | --- |
| ![Inicio con temperatura y humedad destacadas](images/minimal.png) | ![Habitación con cuatro tarjetas](images/minimal-salon.png) |

Las pestañas superiores cambian de habitación. La distribución automática reparte hasta cuatro dispositivos por página. Para cambiar el tamaño, despliega el equipo en **Inventario** y elige **Tamaño en habitación**. En una estancia personalizada, las tarjetas sin tamaño explícito ocupan 4 × 2. Al recuperar **Automático** en todas las tarjetas, vuelven a crecer según el espacio disponible.

En Inicio y en cada habitación, las tarjetas del borde pertenecen a la página contigua. Desliza a la izquierda para avanzar o a la derecha para volver. Pulsa **Inicio** para ir a la primera página. El desplazamiento se bloquea mientras hay un detalle abierto. Los detalles se abren en el lateral derecho sobre la pantalla de origen, sin animación. Pulsa la flecha, toca fuera del detalle o usa Escape en el navegador para volver.

Los sensores muestran el estado directamente. Un sensor ambiental con temperatura y humedad ocupa una sola plaza y muestra dos lecturas con los iconos de Inicio. La ventana indica si está abierta o cerrada. Para cambiar el estado de un enchufe sencillo, pulsa su interruptor en Inicio o en la habitación. El resto de la tarjeta es informativo. Las regletas conservan el detalle para elegir cada toma.

| [Clima](images/minimal-clima.png) | [Luces](images/minimal-luces.png) |
| --- | --- |
| ![Termostato sobre Inicio](images/minimal-clima.png) | ![Ajuste de brillo sobre Salón](images/minimal-luces.png) |

Estas dos vistas son las referencias aprobadas de Minimal. En **Pantallas** prueba el enchufe desde Inicio y comprueba su estado en Cocina. Añade una tarea y comprueba el contador. **Escala 1:1** muestra los 1024 × 600 píxeles de la pantalla.

### Impresora, router y aspirador

En **Ejemplos**, prueba **Aviso** para ver el aviso de papel de la HP, la caída de la WAN del X50 y el error del Roborock S7. **Sin conexión** simula la pérdida de comunicación con Home Assistant en todo el panel.

- La impresora agrupa los dos registros por número de serie. Las fuentes permanecen disponibles en Inventario. Si la primera deja de informar, la lectura equivalente toma su valor de la segunda. Abre el detalle para consultar las páginas impresas.
- El router distingue subida y bajada y adapta las unidades de velocidad. La IP externa se excluye del descubrimiento.
- El robot muestra batería y superficie. El detalle incluye duración, carga, errores y vida restante de filtros y cepillos según las entidades seleccionadas. **Potencia** recorre los modos que anuncia el equipo. El ejemplo ofrece seis. Solo se muestran las acciones compatibles y disponibles.

## Inicio editable

Al abrir la última revisión anterior a Minimal, Studio reconstruye Inicio en memoria con la selección guardada. Conserva los vínculos y colores de los componentes que encajan en la plantilla. **Deshacer** recupera la distribución original y **Guardar** crea una revisión nueva. Al volver a abrirla se respetan las ediciones. **Historial** abre cada revisión con su distribución original y señala la última OTA confirmada por Studio. Las instalaciones externas no figuran en este registro.

En un diseño nuevo, selecciona equipos en **Inventario** y pulsa **Listo**. Inicio incluye temperatura y humedad en tarjetas de 4 × 2, hasta cuatro estancias en el orden elegido y accesos a luces, clima, enchufe y tareas. Los favoritos que aún no tienen tarjeta ocupan los huecos libres y se crean páginas adicionales cuando hace falta. **Regenerar Inicio** vuelve a componer esa página con la selección actual tras confirmar el reemplazo. Se puede deshacer.

## Del inventario al panel

1. Abre **Inventario**. Introduce la URL y un token de larga duración o configura `HOME_ASSISTANT_URL` y `HOME_ASSISTANT_API_KEY` en `.env`. El token del servidor queda vinculado a su URL. **Descubrir** lee los registros, escucha los cambios y reconcilia la selección. Los controles del editor funcionan localmente.
2. Despliega el resumen para distinguir equipos físicos, entidades y exclusiones. Las entidades de diagnóstico se seleccionan individualmente. Elige la lista editable de tareas de tu casa en lugar del ejemplo `todo.home`. Selecciona dispositivos, entidades y lecturas. El orden, los alias y los favoritos se conservan en Habitaciones. Al retirar una entidad también se quitan sus componentes. Puedes deshacerlo.
3. Pulsa un componente de la columna izquierda para colocarlo en el primer hueco. Arrástralo y ajusta tamaño, color, título y enlace en el inspector. Si al ampliar la tarjeta no cabe, puedes aceptar que Studio busque otro hueco. Usa **Mover a página** para llevarla a otra página con su tamaño y sus vínculos. Usa **＋** junto a Inicio para crear una página vacía. Los botones de navegación siguen disponibles para saltar a un destino concreto. El botón inferior Inicio vuelve a la página principal.
4. **Simular** permite abrir detalles y probar controles locales. Las tareas, el diagnóstico, el reinicio y la prueba de pantalla son simulados. Las tareas locales se descartan al salir de la simulación. El reloj usa la hora del navegador. La placa utiliza la hora de Home Assistant y su zona configurada.
5. Pulsa **Guardar**. **Historial** recupera una revisión para editarla. Volver a guardar genera otra revisión. Al primer arranque, si existe `.studio/legacy/private/panel.config.json` o el borrador original en `configurator/private/panel.config.json`, Studio importa ese borrador sin escribir en él. Puedes indicar otra ruta con `LEGACY_DRAFT`. Los favoritos pasan a Inicio y a las páginas siguientes si hace falta. Los dispositivos no favoritos quedan en Habitaciones.
6. **Publicar → Validar** genera el proyecto y comprueba su configuración. **Compilar para USB** prepara la imagen de fábrica. Tras terminar, abre **Instalar por USB** en un navegador con Web Serial. Usa el puerto UART1 y un cable de datos. Elegir el puerto y confirmar reemplaza el programa de la placa. Sigue la [vinculación con Home Assistant](home-assistant.md).
7. Para actualizar una placa ya vinculada conserva las claves de OTA y de API. Usa siempre **Publicar** en Studio. Valida la revisión, comprueba el número y el destino antes de confirmar **Instalar por OTA**. Si editas el diseño se guardará otra revisión. El worker valida y compila la misma revisión que instala. Mantén la alimentación. La confirmación del worker verifica que vuelve a responder el puerto 6053. Verifica también en la pantalla la conexión de Home Assistant y las lecturas.

## Servidor con Docker Compose

Para preparar únicamente las plantillas con Node.js usa `npm run setup`. Con las plantillas y el archivo `.env` preparados, ejecuta `docker compose up --build -d` en la raíz. El servicio `homepanel` escucha en el puerto local 4173. Solo el worker lee las claves de firmware y su puerto 8081 queda interno. Usa la IP de Home Assistant y configura `PANEL_IP` cuando el contenedor carezca de resolución mDNS. Para importar un borrador en Docker, móntalo en modo de solo lectura en `/data/legacy/private/panel.config.json` antes del primer arranque.

Desde otro ordenador abre `ssh -N -L 4173:127.0.0.1:4173 usuario@servidor` y entra en la misma URL local. Mantén el servicio privado. La interfaz confía en el acceso local de ese usuario y los binarios contienen credenciales. Cierra el túnel al terminar. `docker compose down` conserva los volúmenes de diseños, artefactos, compilación y caché. Guarda copias privadas de los volúmenes y de los archivos de configuración con los servicios detenidos.

## Flujo de llamadas

El [editor](../apps/editor/src/main.tsx) recibe el catálogo compartido y consulta la [sesión WebSocket](../apps/api/src/modules/home-assistant/session.ts) cada cinco segundos. Los cambios en memoria pertenecen a Zustand. Al guardar, la [ruta Astro](../apps/api/src/pages/api/[...path].ts) comprueba el identificador, migra el documento y elimina estados transitorios. El [repositorio](../apps/api/src/database/repository.ts) registra la revisión en SQLite.

Cada trabajo de validación, compilación o publicación obtiene su revisión antes de entrar en la [cola](../apps/api/src/modules/publishing/queue.ts). El [generador](../apps/api/src/modules/generator/generate.ts) convierte los índices en tablas C++ dentro del YAML. El [worker](../apps/worker/src/jobs/execute.ts) conserva el proyecto y la caché en `.studio/project`. Astro lee los artefactos por identificador y reenvía eventos persistidos por SSE. Si Astro se interrumpe, el trabajo en curso queda marcado como fallido al arrancar. Comprueba la placa antes de repetir una transferencia.

Consulta [OpenAPI](http://127.0.0.1:4173/api/openapi.json) y el [catálogo](http://127.0.0.1:4173/api/components). Las escrituras requieren JSON y el origen local. Para diagnosticar un trabajo usa `GET /api/jobs/{id}` y `GET /api/jobs/{id}/events`. Una transferencia al 100 % sigue pendiente hasta recibir `complete`.

[Crear componentes](studio-components.md) · [Pruebas físicas](verification.md)
