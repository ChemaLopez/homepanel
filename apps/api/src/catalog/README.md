# Catálogo de componentes

Astro sirve una página por entidad desde [pages/catalogo](../pages/catalogo). Cada página lee sus filtros, dibuja la cabecera y carga su entrada React. La entrada proporciona las muestras locales y los componentes de [entities](../entities). El catálogo siempre muestra datos ficticios.

Para cambiar una tarjeta o su detalle, edita su módulo de entidad, por ejemplo [Luz](../entities/light). Las entidades reciben estado, imágenes y acciones por props. El catálogo elige la muestra y aplica las acciones en memoria. [entities/shared](../entities/shared) contiene el dibujo común de lecturas, los controles de los detalles y sus estilos. La [vista previa](../panel-preview) coloca las tarjetas en la pantalla que también utilizan el editor y el simulador.

Los componentes React y Astro usan `PascalCase`. Los módulos de funciones y datos usan `kebab-case`. El directorio indica en qué parte de la ficha interviene cada archivo.

```text
catalog/
├── README.md                     Mapa del catálogo y recorrido de una ficha.
├── CatalogLayout.astro           Marco común con cabecera, navegación y estilos.
├── CatalogNavigation.tsx         Enlaces a las siete fichas y marca de página activa.
├── catalog-route.ts              URLs de entidad y filtros de muestra, filas, estado y detalle.
├── catalog.css                   Estilos de la página, los controles y las vistas previas.
├── add-card-to-draft.ts          Añade una tarjeta al borrador y abre el configurador.
├── entries/
│   ├── LightCatalog.tsx          Conecta las muestras y los controles de Luz.
│   ├── ClimateCatalog.tsx        Conecta las muestras y los controles de Clima.
│   ├── WindowCatalog.tsx         Configura la lectura de Ventana y sus tamaños visibles.
│   ├── TemperatureCatalog.tsx    Aplica las dimensiones mínimas de Temperatura.
│   ├── HumidityCatalog.tsx       Configura Humedad y permite añadirla al borrador.
│   ├── RouterCatalog.tsx         Presenta los estados ficticios de Router.
│   └── PrinterCatalog.tsx        Presenta las muestras de Impresora con su ilustración.
├── views/
│   ├── ReadOnlyCardCatalog.tsx   Normaliza la lectura de ejemplo para toda la galería.
│   ├── InteractiveCardCatalog.tsx Sincroniza Luz o Clima con la URL y el historial.
│   ├── InteractiveCardSimulation.tsx Aplica acciones a la muestra y abre o cierra el detalle.
│   ├── CatalogControls.tsx       Selector de estado, escala y acciones disponibles.
│   └── create-detail-adapter.ts  Vincula la tarjeta y el detalle al mismo estado.
└── previews/
    ├── CardSizeGallery.tsx       Filtra tamaños y agrupa las tarjetas por filas o distribución.
    ├── card-preview-sizes.ts     Calcula dimensiones usando la geometría del panel.
    ├── CardPreview.tsx           Encuadra una tarjeta y etiqueta su tamaño en píxeles.
    ├── PreviewScale.tsx          Conserva el ancho lógico y permite ajustar la escala.
    └── PanelDetailPreview.tsx    Dibuja el marco de la pantalla y el diálogo accesible.
```

Por ejemplo, al abrir `/catalogo/luz?estado=rgb&vista=detalle`, Astro pasa la selección a `LightCatalog`. La simulación obtiene la muestra RGB y aplica los cambios de brillo en memoria. `PanelDetailPreview` dibuja el diálogo y comunica su cierre. Al cerrarlo, la simulación devuelve el foco al control que lo abrió.
