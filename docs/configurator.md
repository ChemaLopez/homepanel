# Configurador

Abre el configurador en [la página de inicio](http://127.0.0.1:4173/). Para arrancar en local, sigue la [guía del entorno](03-development-environment.md), instala las dependencias con `npm ci` y ejecuta `npm run build`. Configura el mismo `WORKER_TOKEN` en la API y el worker. Inicia los procesos con `npm start` y `npm run worker` desde la raíz con el entorno de ESPHome activo.

## Catálogo de componentes

La cabecera abre [Luz](http://127.0.0.1:4173/catalogo/luz). Cada una de las siete fichas muestra datos ficticios y admite un enlace directo. Consulta el [mapa de archivos](../apps/api/src/catalog/README.md) para localizar la entrada de cada entidad.

## Flujo de llamadas

El configurador carga la revisión guardada y permite editar una copia de trabajo. Guardar crea una revisión. Al publicar, la API encarga la revisión elegida al worker y devuelve su progreso. Consulta el [flujo de datos](05-architecture.md).

## Servidor con Docker Compose

El [archivo Compose](../compose.yaml) define los servicios de la API y del worker. Prepara los archivos de configuración privados y el token antes de ejecutar `docker compose up --build`. Los volúmenes conservan las revisiones, los proyectos y los artefactos.

El configurador y el worker usan `.homepanel/` por defecto. Para elegir otra ubicación, configura `HOMEPANEL_DATA` en ambos procesos. El configurador guarda las revisiones en `homepanel.sqlite` dentro de ese directorio.
