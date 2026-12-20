# Configurador local

Aplica también la [guía raíz](../AGENTS.md). Ejecuta los comandos de esta guía desde `configurator/`. Usa Node.js 22.18 o posterior y TypeScript estricto. Node ejecuta directamente los módulos del backend. Mantén las extensiones explícitas en las importaciones que ejecuta Node y el dominio compartido libre de dependencias del navegador o de Node.

## Añadir o cambiar una capacidad

1. Modela la entidad en `domain/`. Revisa la detección en [catalog.ts](backend/home-assistant/catalog.ts) y la [reconciliación](domain/panel.ts) al redescubrir. Respeta alias, favoritos, orden y entidades ausentes.
2. Actualiza la [validación](backend/configuration/validate.ts) antes de guardar o generar. Si cambia un campo persistente, prueba los borradores existentes y la [importación clásica](backend/configuration/settings.ts). Evita guardar estados transitorios en el historial.
3. Revisa selector, tarjeta y simulación en `web/`. Comparte las reglas de agrupación de [room.ts](domain/room.ts) con el [generador](backend/firmware/generate.ts). La vista previa debe funcionar sin enviar órdenes reales.
4. Mantén alineados los índices de atributos, las máscaras de capacidades y los controles [LVGL](../firmware/AGENTS.md). Conserva el escape de texto al generar C++ y prueba nombres con tildes y comillas.

## Servidor y pruebas

- Mantén sincronizados [tipos](domain/api.ts), [servidor](backend/http.ts), [cliente](web/api.ts) y [documentación HTTP](../docs/configurador.md#api-local). Conserva la escucha en loopback y la comprobación de origen. El token de `.env` se resuelve en el backend.
- Distingue borrador, instalación en curso y última OTA confirmada. Prueba errores antes y después de iniciar el flujo de progreso. Solo el evento `complete` confirma la OTA en el cliente.
- Ejecuta `npm ci` en una copia limpia, después `npm test` y `npm run build`. El build comprueba tipos en ambos entornos. Para cambios del generador, comprueba también el [firmware de prueba](../CONTRIBUTING.md#validar-el-firmware-en-una-copia-temporal).
