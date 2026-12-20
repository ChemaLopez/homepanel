# Configurador local de HomePanel

Necesitas Node.js 22.18 o posterior, el entorno ESPHome en `.venv` y los archivos privados que crea [la preparación del proyecto](../README.md#1-preparar-el-entorno). Comprueba el WiFi en `firmware/secrets.yaml` y el nombre del dispositivo en `firmware/settings.yaml`. El nombre debe corresponder al panel que quieres actualizar.

Desde la raíz del repositorio ejecuta

```bash
cd configurator
npm ci
npm run dev
```

En los siguientes arranques basta con ejecutar `npm run dev` desde esa carpeta. Abre [HomePanel](http://127.0.0.1:4173) en ese ordenador. Detén el proceso con Ctrl+C al terminar.

## Conexión con Home Assistant

Si quieres reutilizar el token al descubrir dispositivos, edita `configurator/.env`. En una instalación nueva puedes copiar `configurator/.env.example`. Usa un token de acceso de larga duración creado en tu perfil de Home Assistant.

```dotenv
HOME_ASSISTANT_URL=http://homeassistant.local:8123
HOME_ASSISTANT_API_KEY=
```

El servidor Node lee el archivo al arrancar. Reinicia el configurador después de editarlo. Las variables del proceso tienen prioridad sobre el archivo. La clave queda en texto plano en tu archivo local, que Git ignora. Evita compartirlo. La web recibe la URL y un indicador de si hay un token disponible. La clave se mantiene en el backend. No uses el prefijo `VITE_` para ella.

Puedes dejar la clave vacía y escribirla en cada consulta. El token del formulario tiene prioridad para esa petición y se borra del campo al enviarlo. Si cambias la URL en la web, introduce también el token de esa instancia. Los cambios del formulario no se escriben en el archivo.

## Elegir dispositivos

1. La primera apertura importa las entidades de la configuración clásica. Comprueba los campos de conexión y pulsa **Descubrir**. Usa HTTPS cuando esté disponible.
   Si ves los identificadores de ejemplo como ausentes, desmárcalos y selecciona tus propias entidades.
2. El panel agrupa por área de la entidad o, en su defecto, por área del dispositivo. «Sin estancia» reúne las demás. Los elementos marcados como ausentes siguen seleccionados para que puedas revisarlos.
3. Marca las luces, los climatizadores, los interruptores y los sensores. La casilla de la estancia afecta al grupo visible según los filtros. Edita el nombre en la fila seleccionada, arrástrala dentro de su habitación, usa la flecha para subir la estancia y la estrella para destacar en Inicio.
4. Escoge una lista de tareas. En la vista previa navega entre habitaciones y páginas. Los controles de prueba solo cambian la simulación local. Tareas y Ajustes muestran un resumen.
5. Pulsa **Guardar borrador** para generar `firmware/panel.yaml` sin instalar. El borrador y la copia anterior se guardan en `configurator/private/`. Los archivos generados, los binarios y las credenciales se excluyen de Git.

## Pasar del panel clásico al panel por habitaciones

Cuando falta el borrador, el servidor lee de `firmware/settings.yaml` las dos luces, el enchufe, los sensores de temperatura y humedad y la lista de tareas. Las tarjetas importadas aparecen como favoritas en «Sin estancia». **Descubrir** completa sus áreas y controles. Verifica los alias y la lista antes de guardar.

A partir del primer guardado, el borrador determina la selección. Los ajustes generales de nombre, zona horaria y reposo se vuelven a leer en cada guardado. Para conservar el panel clásico en la placa puedes revisar la vista previa y guardar un borrador sin instalar. Para volver al clásico después de una instalación sigue [su procedimiento de actualización](13-maintenance.md#panel-clásico).

## Instalar

Para una primera instalación USB, guarda el borrador y ejecuta desde la raíz con el entorno Python activado, adaptando el puerto a tu ordenador.

```bash
esphome run firmware/panel.yaml --device /dev/ttyUSB0
```

Vincula el dispositivo ESPHome con Home Assistant y habilita el permiso de ejecución de acciones. Después puedes usar **Guardar y actualizar por OTA**. El servidor valida, compila e instala en `<device_name>.local`. Conserva la alimentación durante el proceso. Se comprueba que vuelva a responder el puerto 6053. Verifica los estados y acciones en la pantalla para confirmar la sincronización con Home Assistant.

Al pulsar **Guardar y actualizar por OTA** se abre una ventana que bloquea la edición hasta que termina la operación. Muestra el tiempo transcurrido, la fase actual y el registro de ESPHome. Puedes desplazarte hacia arriba para leerlo y volver al final para seguir los mensajes. **Copiar registro** permite guardar los detalles para diagnóstico. Revisa si aparecen rutas o direcciones locales antes de compartirlos.

El porcentaje corresponde a la transferencia del firmware. Al alcanzar el 100 % todavía falta confirmar la reconexión. Si se corta el registro, comprueba el panel antes de repetir la operación.

**Recuperar anterior** carga la selección previa al último guardado. **Última OTA** carga la última configuración cuya instalación confirmó el servidor. Ambos botones actúan en el editor. Para instalarlas vuelve a pulsar **Guardar y actualizar por OTA**. Si la placa no vuelve a la red, utiliza USB. Los binarios OTA guardados en la carpeta privada no son imágenes de instalación USB.

## En la pantalla

Inicio muestra favoritos, tareas pendientes y accesos a tres estancias. Habitaciones permite recorrerlas todas en grupos de cuatro tarjetas. Toca el nombre de una luz o un climatizador para abrir sus controles. Los cambios desde Home Assistant llegan por la conexión nativa de ESPHome.

**Luces.** Usa ON/OFF para encender y apagar. En Color, arrastra el marcador de la rueda, elige una muestra o ajusta los tres canales RGB. El centro de la rueda corresponde al blanco. El brillo se ajusta por separado. En Blancos, elige un tono o ajusta la temperatura en kelvin. Al soltar el dedo se envía el valor. Si la luz ofrece efectos, toca el efecto para pasar al siguiente.

**Climatización.** El dial muestra la temperatura objetivo y la del ambiente cuando están disponibles. Pulsa + o − para ajustar el objetivo según los límites y el paso del equipo. Los modos y velocidades se obtienen de Home Assistant. El botón ON recupera el último modo utilizado en esta vista o el primero disponible. El ajuste de temperatura requiere una consigna única. Los equipos con dos consignas simultáneas conservan los controles de modo y ventilación que publiquen.

Con el servidor local en marcha puedes probar las [luces](http://127.0.0.1:4173/#luces) y la [climatización](http://127.0.0.1:4173/#clima) con datos ficticios. La simulación funciona sin enviar órdenes a la vivienda.

La versión clásica sigue usando `firmware/homepanel.yaml`. Para el panel dinámico usa siempre `firmware/panel.yaml`, también en las actualizaciones manuales.

## Archivos locales

| Archivo | Contenido |
| --- | --- |
| `firmware/settings.yaml` | Nombre, zona horaria, reposo y selección clásica que se importa cuando falta el borrador |
| `firmware/secrets.yaml` | WiFi, clave de API y contraseña OTA |
| `configurator/private/panel.config.json` | Borrador con selección, alias, orden y capacidades. Los estados temporales se descartan |
| `configurator/private/previous.json` | Borrador anterior |
| `configurator/private/active.json` y `active.bin` | Configuración y binario de la última OTA confirmada desde el configurador |
| `configurator/private/previous-active.json` y `previous-active.bin` | Copia de la OTA confirmada que precedió a la actual |
| `configurator/private/candidate.bin` | Binario preparado para transferir, pendiente de confirmación |
| `firmware/panel.yaml` | Entrada de ESPHome generada al guardar. Edita el diseño desde la web |

Estos archivos son privados. El archivo [firmware/ui/panel.yaml](../firmware/ui/panel.yaml) contiene las páginas LVGL compartidas por los diseños generados y forma parte del código del proyecto.

## API local

La aplicación se sirve en `http://127.0.0.1:4173`. Estas rutas pertenecen al [servidor del configurador](../configurator/backend/http.ts). Las peticiones POST se hacen desde ese mismo origen con `Content-Type: application/json`. Consulta los [tipos HTTP](../configurator/domain/api.ts) y el [modelo de panel](../configurator/domain/panel.ts).

| Método y ruta | Entrada | Resultado |
| --- | --- | --- |
| `GET /api/config` | Sin cuerpo | Diseño actual, borrador anterior, última OTA confirmada y datos de conexión sin el token |
| `POST /api/discover` | URL y token del formulario | Catálogo de dispositivos y listas de tareas. Si el token está vacío se puede usar el configurado para esa URL |
| `POST /api/draft` | `PanelConfig` | Valida y guarda el diseño y genera el YAML local |
| `POST /api/deploy` | `PanelConfig` | Guarda el borrador, valida con ESPHome, compila, instala por OTA y espera la reconexión |

Las dos primeras rutas devuelven JSON. Al guardar o instalar, el servidor transmite un objeto JSON por línea (`application/x-ndjson`). Un segundo guardado simultáneo recibe HTTP 409. Si el fallo ocurre después del primer mensaje, el flujo puede contener un objeto `error` aunque la respuesta HTTP sea 200.

El [cliente](../configurator/web/api.ts) espera el evento `complete` para dar la OTA por confirmada. Si la instalación falla, el borrador puede haber cambiado. La comprobación del puerto 6053 solo acredita que hay un servicio escuchando. Comprueba en la pantalla que se instaló el diseño esperado. Las instalaciones desde la terminal quedan fuera del historial del configurador.

## Organización del frontend

La aplicación usa React, TypeScript estricto y CSS. El estado se mantiene local en React. Desde `configurator/`, ejecuta `npm run typecheck` para comprobar los tipos, `npm test` para las pruebas y `npm run build` para verificar los tipos y empaquetar la web.

- `domain/` contiene las entidades y las reglas de selección, orden y actualización del inventario. El generador ESPHome y la vista previa comparten la agrupación de habitaciones.
- `web/devices/` reúne el selector, las filas, las tarjetas y los controles de las luces.
- `web/climate/` contiene el dial y los controles de climatización. El modelo y las reglas de temperatura están en `domain/climate.ts`.
- `web/rooms/` gestiona las secciones y la navegación entre habitaciones.
- `web/tasks/` permite elegir una lista de tareas.
- `web/panel/` contiene la simulación, el guardado y la recuperación de configuraciones.
- `web/home-assistant/` contiene el formulario de conexión. El cliente HTTP está en `web/api.ts` y `web/App.tsx` coordina los componentes.

## Organización del backend

Desde `configurator/`, ejecuta `npm run typecheck:backend` para comprobar los tipos de Node y `npm run typecheck:web` para los de React. `npm run dev` comprueba ambos, compila la interfaz y arranca el servidor. `npm start` ejecuta el backend TypeScript con la interfaz ya compilada.

- `backend/home-assistant/` resuelve la conexión y convierte los estados y registros de Home Assistant en el catálogo de entidades.
- `backend/configuration/` importa los ajustes clásicos, valida la selección y gestiona los borradores, el historial y la confirmación de los cambios.
- `backend/firmware/` genera el YAML, ejecuta ESPHome y comprueba la reconexión tras la instalación.
- `backend/main.ts` conecta los módulos. `backend/http.ts` expone las rutas locales y sirve los archivos compilados de React.
- `domain/api.ts` define los tipos compartidos por el cliente y el servidor. El código de dominio se puede usar desde Node y React.
