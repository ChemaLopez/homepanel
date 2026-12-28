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

En una terminal ejecuta `source .venv/bin/activate` y `npm run worker`. En otra ejecuta `npm start`. Abre [Studio en el ordenador](http://127.0.0.1:4173). Para desarrollar, `npm run dev` arranca Astro con recarga automática. No requiere Emscripten ni compilar el firmware. El servidor de desarrollo también carga el archivo `.env` de la raíz.

La compilación del firmware sigue usando ESPHome según la guía de validación en copia temporal. El navegador muestra el simulador React con el contrato compartido.

## Catálogo de componentes

Abre **Catálogo de componentes** para consultar Luz, Clima, Temperatura, Humedad, Ventana, Router e Impresora con datos ficticios. Elige un estado y prueba las composiciones de Inicio y Habitaciones. Cada cuadrícula permite revisar los 32 tamaños y Habitaciones incluye Compacta, Vertical y Completa en modo automático. Ventana muestra su lectura en Habitaciones. **Escala 1:1** conserva las dimensiones lógicas del panel y habilita el desplazamiento horizontal cuando falta espacio.

Pulsa una tarjeta de Luz o Clima para abrir el detalle lateral. **Ver detalle** abre la misma vista directamente y conserva el modo elegido en la URL. La flecha, el área exterior y Escape vuelven a la ficha. Temperatura, Humedad y Ventana muestran sus lecturas en la propia tarjeta. Los controles de Luz y Clima aplican cambios exclusivamente a la muestra local.

En **Router**, pulsa **Ver lecturas reales** para consultar en solo lectura el estado WAN y las velocidades UPnP del router compatible. Studio reutiliza la sesión de Inventario o abre la conexión del servidor configurada en `.env`. La tarjeta del router empieza en 2 × 2 tanto en el catálogo como en el panel LVGL. El estado WAN, la bajada y la subida se leen en la propia tarjeta. **Ver muestra** recupera los datos ficticios.

**Impresora** muestra el estado de conexión o impresión y los niveles de los cartuchos negro y tricolor dentro de la propia tarjeta. La muestra incluye tinta baja y pérdida de conexión.

**Añadir al diseño** incorpora Luz, Clima, Temperatura o Humedad al borrador y vuelve al configurador para enlazar la entidad. Consulta las [pruebas y el procedimiento de aprobación visual](../tests/visual/catalog/README.md) para revisar cambios en el catálogo.

| [Inicio](images/minimal.png) | [Salón](images/minimal-salon.png) |
| --- | --- |
| ![Inicio con temperatura y humedad destacadas](images/minimal.png) | ![Habitación con cuatro tarjetas](images/minimal-salon.png) |

Las pestañas superiores cambian de habitación. La distribución automática reparte hasta cuatro dispositivos por página. Para cambiar el tamaño, despliega el equipo en **Inventario** y elige **Tamaño en habitación**. En una estancia personalizada, las tarjetas sin tamaño explícito ocupan 4 × 2. Al recuperar **Automático** en todas las tarjetas, vuelven a crecer según el espacio disponible.

En la pantalla 7B, las tarjetas del borde de Inicio y Habitaciones pertenecen a la página contigua. Desliza a la izquierda para avanzar o a la derecha para volver. Pulsa **Inicio** para ir a la primera página. El desplazamiento se bloquea mientras hay un detalle abierto. Los detalles se abren en el lateral derecho sobre la pantalla de origen, sin animación. Pulsa la flecha o toca fuera del detalle para volver.

Los sensores muestran el estado directamente. Un sensor ambiental con temperatura y humedad ocupa una sola plaza y muestra dos lecturas con los iconos de Inicio. La ventana indica si está abierta o cerrada. Para cambiar el estado de un enchufe sencillo, pulsa su interruptor en Inicio o en la habitación. El resto de la tarjeta es informativo. Las regletas conservan el detalle para elegir cada toma.

| [Clima en frío](images/minimal-clima-frio.png) | [Clima en calor](images/minimal-clima-calor.png) | [Luz RGB](images/minimal-luces.png) |
| --- | --- | --- |
| ![Termostato en frío](images/minimal-clima-frio.png) | ![Termostato en calor](images/minimal-clima-calor.png) | ![Rueda de color y brillo](images/minimal-luces.png) |

Las capturas de `docs/images/` son la referencia visual de Minimal. Las [muestras de Luz](images/catalogo-ejemplo-luces.png) y [Ventana](images/minimal-ventanas.png) documentan la composición en varios tamaños y contextos.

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

El [editor](../apps/api/src/configurator/ConfiguratorPage.tsx) recibe el catálogo compartido y consulta el inventario cada cinco segundos mediante el [cliente HTTP](../apps/api/src/api-client/api.ts). La [sesión WebSocket](../apps/api/src/modules/home-assistant/session.ts) mantiene esos datos en el servidor. Los cambios en memoria pertenecen a Zustand. Al guardar, la [ruta Astro](../apps/api/src/pages/api/[...path].ts) comprueba el identificador, migra el documento y elimina estados transitorios. El [repositorio](../apps/api/src/database/repository.ts) registra la revisión en SQLite.

Cada trabajo de validación, compilación o publicación obtiene su revisión antes de entrar en la [cola](../apps/api/src/modules/publishing/queue.ts). El [generador](../apps/api/src/modules/generator/generate.ts) convierte los índices en tablas C++ dentro del YAML. El [worker](../apps/worker/src/jobs/execute.ts) conserva el proyecto y la caché en `.studio/project`. Astro lee los artefactos por identificador y reenvía eventos persistidos por SSE. Si Astro se interrumpe, el trabajo en curso queda marcado como fallido al arrancar. Comprueba la placa antes de repetir una transferencia.

Consulta [OpenAPI](http://127.0.0.1:4173/api/openapi.json) y el [catálogo](http://127.0.0.1:4173/api/components). Las escrituras requieren JSON y el origen local. Para diagnosticar un trabajo usa `GET /api/jobs/{id}` y `GET /api/jobs/{id}/events`. Una transferencia al 100 % sigue pendiente hasta recibir `complete`.

[Crear componentes](studio-components.md) · [Pruebas físicas](verification.md)
