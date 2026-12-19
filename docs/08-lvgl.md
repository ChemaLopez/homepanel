# 08 · Diseño de páginas y widgets

[lvgl.yaml](../firmware/ui/lvgl.yaml) coloca cabecera y barra de navegación en `top_layer` para que permanezcan visibles. El contenido ocupa el espacio entre y=62 e y=517. Cada página contiene widgets con posiciones relativas a su contenedor.

```yaml
- button:
    align: CENTER
    width: 200
    height: 60
    widgets:
      - label: {align: CENTER, text: "Pulsa"}
```

`styles: card` comparte fondo, esquinas y relleno. [colors.yaml](../firmware/ui/theme/colors.yaml) define la paleta. Liberation Sans muestra castellano y Montserrat incorpora símbolos del teclado. El teclado estándar de LVGL tiene una distribución básica, sin teclas dedicadas para todas las tildes.

Las tarjetas usan `on_click`. El código de renderizado compara el texto anterior antes de reemplazarlo para limitar el trabajo gráfico.

## Práctica y resultado esperado

En 04 modifica el ancho del botón y añade un color de fondo. Verifica que la etiqueta sigue centrada y el contador aumenta con cada toque.

**Si algo falla.** Si un control queda tapado comprueba los límites del contenedor, sus márgenes y la capa superior.

[Referencia oficial](https://esphome.io/components/lvgl/) · [Volver al índice](README.md)
