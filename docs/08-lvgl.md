# 08 · Diseño de páginas y widgets

El panel por habitaciones usa [ui/panel.yaml](../firmware/ui/panel.yaml). El clásico y la demo usan [ui/lvgl.yaml](../firmware/ui/lvgl.yaml). Ambos diseños colocan cabecera y barra de navegación en `top_layer` para que permanezcan visibles. El contenido ocupa el espacio entre y=62 e y=517. Cada página contiene widgets con posiciones relativas a su contenedor.

```yaml
- button:
    align: CENTER
    width: 200
    height: 60
    widgets:
      - label: {align: CENTER, text: "Pulsa"}
```

`styles: card` comparte fondo, esquinas y relleno. [colors.yaml](../firmware/ui/theme/colors.yaml) define la paleta. Liberation Sans muestra castellano y Montserrat incorpora símbolos del teclado. El teclado estándar de LVGL tiene una distribución básica, sin teclas dedicadas para todas las tildes.

Las tarjetas clásicas usan `on_click`. En el panel por habitaciones, [panel.h](../firmware/ui/panel.h) asocia cada tarjeta a la entidad visible mediante los controles de [panel_base.h](../firmware/ui/panel_base.h). Si tiene ajustes disponibles, al tocar su nombre se abre el [selector de luz](../firmware/ui/light_detail.h) o el [termostato](../firmware/ui/climate_detail.h). La rueda de color se genera al abrir una luz RGB y se reutiliza en las siguientes aperturas.

El código de renderizado compara el texto anterior antes de reemplazarlo para limitar el trabajo gráfico.

## Práctica y resultado esperado

En 04 modifica el ancho del botón y añade un color de fondo. Verifica que la etiqueta sigue centrada y el contador aumenta con cada toque.

**Si algo falla.** Si un control queda tapado comprueba los límites del contenedor, sus márgenes y la capa superior.

[Referencia oficial](https://esphome.io/components/lvgl/) · [Volver al índice](README.md)
