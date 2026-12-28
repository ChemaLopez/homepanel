# HomePanel Studio · Plan maestro de evolución

**Versión:** 1.0
**Estado:** Implementación disponible en la rama. Verificación física y de contenedores pendiente
**Rama objetivo:** `feat/full-node`
**Documento objetivo:** `docs/plan-full-node.md`
**Backend definitivo:** Astro SSR + TypeScript

## 1. Conservación del plan

Mantener este plan como documento vivo dentro del repositorio para poder retomarlo en futuras sesiones de Codex y evolucionarlo junto al proyecto.

- Crear `docs/plan-full-node.md` con el plan técnico completo.
- Enlazarlo desde `ROADMAP.md` y `docs/README.md`.
- Referenciarlo desde `AGENTS.md` como guía arquitectónica de la nueva rama.
- Mantenerlo bajo control de versiones Git.
- Conservar el borrador privado existente `docs/plan-homepanel-2.0.md`.
- Actualizar el documento al finalizar cada fase de implementación.
- Registrar las decisiones arquitectónicas y sus motivos.
- Distinguir funcionalidades implementadas, pendientes y futuras.

## Estado del proyecto

- [x] Fase 1. Monorepo
- [x] Fase 2. Esquemas compartidos
- [x] Fase 3. Backend Astro
- [x] Fase 4. Integración Home Assistant
- [x] Fase 5. Diseñador visual
- [x] Fase 6. Generador de firmware
- [x] Fase 7. Worker ESPHome
- [ ] Fase 8. Publicación OTA
- [ ] Fase 9. Docker y despliegue
- [x] Fase 10. Pruebas y documentación

## 2. Visión del producto

Convertir HomePanel en una herramienta visual para diseñar interfaces físicas de Home Assistant.

El usuario podrá crear sus propios componentes, distribuirlos sobre un lienzo que representa la pantalla real, vincularlos con entidades de Home Assistant y publicar el resultado directamente mediante OTA.

La pantalla seguirá funcionando autónomamente una vez instalado el firmware.

## 3. Arquitectura definitiva

```mermaid
flowchart TB
    subgraph Browser["Navegador"]
        Editor[React · Diseñador visual]
        Canvas[Lienzo]
        Inspector[Inspector]
        Console[Consola OTA]
    end

    subgraph App["Contenedor HomePanel"]
        Astro[Astro SSR]
        API[Astro API Routes]
        HAClient[Cliente Home Assistant]
        Generator[Generador YAML]
        Queue[Cola de trabajos]
        DB[(SQLite)]
    end

    subgraph Worker["Contenedor Worker"]
        Node[Worker TypeScript]
        ESPHome[ESPHome CLI]
        Cache[(Caché persistente)]
    end

    Schema[packages/schema]

    Schema --> Editor
    Schema --> API
    Schema --> Node

    Astro --> Editor
    Editor <-->|HTTP| API
    API -->|SSE| Console
    API --> DB
    API --> Generator
    API --> Queue
    API --> HAClient
    Queue <-->|HTTP| Node
    Node --> ESPHome
    ESPHome --> Cache
    HAClient <-->|WebSocket| HA[Home Assistant]
    ESPHome -->|OTA| ESP[Waveshare ESP32-S3]
    ESP <-->|API nativa| HA
```

### Stack tecnológico

| Responsabilidad | Tecnología elegida |
|---|---|
| Monorepo | npm workspaces |
| Lenguaje | TypeScript estricto |
| Backend | **Astro SSR** |
| Adaptador | `@astrojs/node` |
| Frontend | Astro SSR + React |
| Estado | Zustand |
| Editor visual | dnd-kit |
| Validación | Zod |
| Base de datos | SQLite |
| Tiempo real | WebSocket y SSE |
| Generación YAML | yaml |
| Compilación | ESPHome |
| Instalación USB | ESP Web Tools |
| Pantalla | LVGL |
| Validación | TypeScript, compilación de Studio, Docker y ESPHome |
| Despliegue | Docker Compose |

## 4. Estructura del monorepo

```text
homepanel/
├── apps/
│   ├── api/src/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── catalog/
│   │   ├── configurator/
│   │   ├── entities/
│   │   ├── api-client/
│   │   ├── ui/panel/
│   │   ├── usb/UsbInstall.astro
│   │   ├── StudioCatalogPage.tsx
│   │   ├── modules/
│   │   │   ├── home-assistant/
│   │   │   ├── generator/
│   │   │   ├── publishing/
│   │   │   └── devices/
│   │   ├── database/
│   │   ├── middleware.ts
│   │   └── runtime.ts
│   └── worker/src/
│       ├── jobs/
│       ├── esphome/
│       ├── setup.ts
│       └── main.ts
├── packages/schema/src/
│   ├── domain/
│   ├── components.ts
│   ├── layout.ts
│   ├── document.ts
│   └── contracts.ts
├── firmware/
│   ├── assets/
│   ├── core/
│   ├── features/
│   ├── hardware/
│   ├── integrations/
│   └── ui/
├── docs/
├── compose.yaml
├── package.json
└── tsconfig.base.json
```

## 5. Responsabilidades de cada aplicación

### `packages/schema`

Fuente compartida de definiciones y reglas.

- Componentes personalizados.
- Propiedades configurables.
- Dominios de Home Assistant compatibles.
- Vinculaciones con entidades y atributos.
- Geometría y límites del lienzo.
- Validación de documentos.
- Contratos HTTP.
- Migraciones de diseños.

Cada componente genérico nace en el Catálogo de componentes. Un contrato portable de TypeScript alimenta los componentes React puros de Astro y la implementación C++ con LVGL para el ESP32. El visor WebAssembly ya no forma parte del ciclo de Astro.

### Editor en `apps/api/src/configurator`

Astro renderiza Studio y React hidrata los controles que comparten el diseño en memoria.

- Catálogo de componentes.
- Inventario de Home Assistant.
- Habitaciones, dispositivos, entidades y listas.
- Arrastrar y soltar.
- Redimensionamiento.
- Inspector lateral.
- Páginas personalizadas.
- Deshacer y rehacer.
- Simulación interactiva.
- Historial de diseños.
- Publicación OTA.
- Consola en directo.

### `apps/api`

Backend Astro organizado por módulos funcionales.

- Astro API Routes.
- Conexión WebSocket persistente con Home Assistant.
- Caché de inventario.
- Gestión de diseños y revisiones.
- Persistencia SQLite.
- Generación de proyectos ESPHome.
- Coordinación del worker.
- Eventos SSE.
- Documentación OpenAPI.
- Renderizado SSR de Studio y distribución de componentes React desde Astro.

Separar rutas, servicios, repositorios y clientes externos. Mantener la lógica de negocio fuera de las rutas Astro.

### `apps/worker`

Servicio TypeScript independiente dentro de una imagen basada en ESPHome.

- Recibir trabajos mediante HTTP.
- Validar configuraciones.
- Compilar firmware.
- Gestionar artefactos.
- Instalar OTA.
- Comprobar reconexiones.
- Transmitir registros filtrados.
- Mantener la caché de compilación.

El worker será el único servicio autorizado para ejecutar la CLI de ESPHome.

## 6. Diseñador visual

Conservar la resolución física de la Waveshare.

| Propiedad | Valor |
|---|---|
| Resolución | 1024 × 600 |
| Cabecera | 62 px |
| Área editable | 1024 × 456 |
| Navegación | 82 px |
| Cuadrícula | 8 × 4 |
| Celda | 120 × 106 px |
| Separación | 8 px |
| Márgenes | 4 px |

Permitir componentes que ocupen varias celdas, detección de colisiones, ajuste automático, zoom y redimensionamiento.

Mantener Inicio y páginas personalizadas como superficies editables. Conservar Habitaciones, Tareas y Ajustes como funcionalidades del sistema.

### Catálogo inicial

- Texto, iconos y reloj.
- Botones de navegación.
- Habitaciones.
- Iluminación.
- Interruptores y regletas.
- Temperatura y humedad.
- Sensores y sensores binarios.
- Climatización.
- Persianas.
- Ventiladores.
- Válvulas.
- Dispositivos compuestos.
- Listas de tareas.

La simulación utilizará información de lectura de Home Assistant y estados locales para las interacciones, sin accionar dispositivos reales.

## 7. Modelo de datos

Introducir `PanelDocument` versión 3.

```json
{
  "version": 3,
  "id": "panel-salon",
  "name": "Panel del salón",
  "hardware": "waveshare-7b",
  "homePage": "home",
  "pages": [
    {
      "id": "home",
      "name": "Inicio",
      "components": [
        {
          "id": "main-light",
          "type": "light-card",
          "version": 1,
          "layout": {
            "column": 0,
            "row": 0,
            "columns": 3,
            "rows": 2
          },
          "bindings": {
            "light": {
              "entityId": "light.salon"
            }
          },
          "properties": {
            "title": "Luz del salón",
            "accentColor": "#61E5CB",
            "showBrightness": true
          }
        }
      ]
    }
  ]
}
```

Mantener compatibilidad con diseños v1 y v2 mediante migraciones automáticas que preserven dispositivos, alias, habitaciones, favoritos, lecturas y orden.

### SQLite

Persistir las siguientes entidades.

| Tabla | Responsabilidad |
|---|---|
| `panels` | Pantallas físicas |
| `designs` | Diseños |
| `design_revisions` | Revisiones inmutables |
| `jobs` | Trabajos |
| `job_events` | Progreso |
| `artifacts` | Binarios generados |
| `deployments` | Instalaciones |

## 8. API y publicación

Astro expondrá las siguientes familias de endpoints.

| Ruta | Responsabilidad |
|---|---|
| `/api/health` | Diagnóstico |
| `/api/components` | Catálogo |
| `/api/ha/*` | Home Assistant |
| `/api/panels/*` | Pantallas físicas |
| `/api/designs/*` | Diseños e historial |
| `/api/designs/:id/validate` | Validación |
| `/api/designs/:id/build` | Compilación |
| `/api/designs/:id/publish` | Publicación OTA |
| `/api/jobs/:id` | Estado |
| `/api/jobs/:id/events` | Progreso SSE |
| `/api/artifacts/:id` | Descarga de artefactos |

Cada publicación estará vinculada a una revisión inmutable.

```mermaid
sequenceDiagram
    actor U as Usuario
    participant E as React
    participant A as Astro
    participant H as Home Assistant
    participant D as SQLite
    participant W as Worker
    participant P as ESP32

    A->>H: Conectar WebSocket
    H-->>A: Estados y registros

    U->>A: Abrir editor
    A-->>E: React compilado
    E->>A: Consultar componentes e inventario
    A-->>E: Datos disponibles

    U->>E: Diseñar interfaz
    U->>E: Vincular dispositivos
    U->>E: Guardar diseño

    E->>A: PUT diseño
    A->>D: Guardar revisión

    U->>E: Publicar OTA
    E->>A: POST publicación
    A->>D: Encolar trabajo
    A-->>E: HTTP 202

    E->>A: Suscripción SSE
    A->>A: Generar YAML y LVGL
    A->>W: Enviar trabajo

    W->>W: Validar y compilar
    W-->>A: Eventos de progreso
    A-->>E: Consola en directo

    W->>P: Transferir OTA
    P->>P: Reiniciar
    P->>H: Reconectar API nativa
    W->>P: Verificar reconexión
    W-->>A: Resultado

    A->>D: Registrar instalación
    A-->>E: Publicación completada
```

## 9. Firmware y despliegue

Mantener intacta la configuración de hardware de la Waveshare 7B.

El generador TypeScript producirá los archivos YAML y las tablas C++ necesarias para representar el diseño mediante LVGL.

Conservar las suscripciones compartidas, las confirmaciones de operaciones sensibles y la conexión autónoma con Home Assistant.

Desplegar dos servicios Docker Compose.

| Servicio | Contenido | Puerto |
|---|---|---|
| `homepanel` | Astro, React compilado y SQLite | 4173 |
| `worker` | Node.js y ESPHome | 8081 interno |

Persistir diseños, revisiones, configuración, artefactos y cachés. Mantener acceso mediante túnel SSH y soporte USB desde el navegador.

## 10. Calidad y documentación

- TypeScript estricto en los cuatro paquetes.
- JSDoc en español.
- Identificadores técnicos en inglés.
- Validación Zod.
- Comprobación de los contratos compartidos y la integración del editor con la API.
- Revisión visual en el navegador.
- Igualdad de píxeles entre el catálogo y el simulador con la misma entidad y capacidades.
- Validación de firmware con datos ficticios.
- Integración continua.
- Documentación de arquitectura y flujos de llamadas.
- Tutorial completo para desarrollar componentes personalizados.

## 11. Hoja de ruta

| Fase | Entregable | Estado |
|---|---|---|
| 0 | Guardar el plan maestro en Git | Conservado |
| 1 | Crear rama y monorepo | Implementado |
| 2 | Esquemas y componentes compartidos | Implementado |
| 3 | Backend Astro y SQLite | Implementado |
| 4 | Integración Home Assistant | Probada con WebSocket simulado |
| 5 | Diseñador visual React | Probado en Chromium |
| 6 | Generador YAML y LVGL | Compilado para 7B |
| 7 | Worker ESPHome | Probado con ESPHome |
| 8 | Publicación OTA y USB | Implementada, falta instalación en placa |
| 9 | Docker y servidor local | Preparado, falta ejecutar Compose |
| 10 | Pruebas y documentación | Pruebas locales y guías disponibles |

## 12. Evolución futura

- Actualización dinámica del diseño mediante JSON sin OTA.
- Biblioteca de componentes reutilizables.
- Importación y exportación de diseños.
- Temas visuales.
- Plantillas de páginas.
- Gestión de múltiples paneles.
- Nuevos perfiles de hardware.
- Diagnóstico remoto.
- Actualizaciones programadas.
- Integración como complemento de Home Assistant.

## 13. Registro de decisiones arquitectónicas

| ID | Decisión | Estado | Motivo |
|---|---|---|---|
| ADR-001 | Monorepo TypeScript | Aprobada | Persistir artefactos y cachés con un único puerto público local | Reutilizar el perfil y los detalles táctiles existentes | Mantener un catálogo común para el inspector y el generador | Aprovechar los 456 píxeles útiles sin invadir la navegación | Comprobar datos en los límites entre procesos | Conservar revisiones y eventos sin otro servicio | Separar procesos largos y claves de la placa | Reutilizar los controles y la simulación locales | Servir editor, API y USB desde el mismo origen | Compartir tipos sin duplicar conversiones |
| ADR-002 | Astro SSR como backend | Aprobada |
| ADR-003 | React para el editor visual | Aprobada |
| ADR-004 | ESPHome aislado en un worker | Aprobada |
| ADR-005 | SQLite para persistencia | Aprobada |
| ADR-006 | Zod como contrato compartido | Aprobada |
| ADR-007 | Cuadrícula flexible 8 × 4 | Aprobada |
| ADR-008 | Componentes definidos en TypeScript | Aprobada |
| ADR-009 | LVGL como motor gráfico físico | Aprobada |
| ADR-010 | Dos contenedores Docker | Aprobada |

## 14. Seguimiento de la implementación

- **Fases 0–2**. La rama contiene los cuatro paquetes con un lockfile común. El documento v3 añade `selection` para conservar los metadatos de v2. Los enlaces simples admiten también el ejemplo mínimo de esta guía.
- **Fases 3–4**. Astro sirve la aplicación y la API. SQLite mantiene las siete tablas. El inventario se inicia al descubrir y conserva una sesión de lectura. La reconexión y los permisos de una instancia real siguen pendientes de prueba.
- **Fase 5**. El lienzo usa arrastre y ajuste a celdas. El inspector redimensiona con ancho y alto. La simulación y el inventario pertenecen al editor React de Studio. Tareas y Ajustes se simulan localmente. El [Catálogo de componentes](studio.md#catálogo-de-componentes), el simulador y Minimal consumen las definiciones compartidas; el navegador no compila LVGL.
- **Fases 6–7**. La generación se ejecuta en Astro y el worker compila una copia propia. Las tablas se incluyen en el bloque C++ de arranque. Se validaron la compilación, el manifiesto USB y la descarga de la imagen de fábrica con datos ficticios.
- **Fases 8–9**. El flujo OTA exige confirmación y comprueba el puerto 6053. El manifiesto de USB usa la imagen de fábrica de un trabajo concreto. Quedan pendientes las instalaciones físicas y la ejecución de los contenedores en un equipo con Docker.
- **Fase 10**. Durante el desarrollo se verificaron los contratos, la migración, la persistencia, el renderizado y la navegación. Tras retirar las pruebas auxiliares, CI conserva la comprobación de tipos y la construcción de Studio, las imágenes y el firmware. Falta observar una ejecución remota de CI.

El [manual de Studio](studio.md) explica el flujo de llamadas. El [tutorial de componentes](studio-components.md) recorre el catálogo, los enlaces, la representación y las pruebas. Las comprobaciones en placa se mantienen en el [plan manual](verification.md). Las propuestas de la sección 12 quedan fuera de esta entrega.

## 15. Consolidación de Studio

El editor, la API y el worker comparten el esquema de `packages/schema/` mediante el workspace `@homepanel/schema`. La preparación local se ejecuta con `npm run setup:local`. El editor se distribuye con Astro. Se retiraron el configurador anterior, la interfaz independiente, las prácticas, las variantes de firmware ajenas a Studio y los archivos de pruebas. La migración de documentos v1 y v2 se conserva en el esquema compartido.

## 16. Minimal en Studio

El editor adapta Inicio al abrir la última revisión antigua. La marca opcional `homeStyle` del documento v3 identifica los diseños ya guardados con la plantilla Minimal. Historial permite recuperar la distribución previa. El inventario toma el catálogo actualizado de la API y distingue entidades, equipos y tarjetas. El catálogo interactivo comparte la paleta y los componentes de producción. CI ejecuta pruebas de regresión y compila un diseño migrado y otro con dispositivos ficticios. Las instalaciones OTA pasan siempre por Studio, su API y el worker.
