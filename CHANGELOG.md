# Cambios

## Sin publicar

### HomePanel Studio

- [Diseñador visual](docs/studio.md) con páginas, inventario de lectura, simulación y migración de diseños v1 y v2 a v3.
- Revisiones SQLite, generación LVGL y trabajos de ESPHome con progreso SSE. El worker prepara imágenes USB y publica por OTA con confirmación.
- Dos servicios Compose y compilación de firmware en integración continua.

- El inventario, las habitaciones y la simulación se integran en `apps/editor`. Se retiran las aplicaciones anteriores, los ejemplos, el firmware clásico, la demo y los archivos de pruebas.
- La [verificación en placa](docs/verification.md) conserva las mediciones de hardware y las comprobaciones pendientes.
