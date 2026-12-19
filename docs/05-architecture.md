# 05 · Responsabilidades y flujo de datos

Empieza por los paquetes del [punto de entrada](../firmware/homepanel.yaml). [shared.yaml](../firmware/shared.yaml) reúne los paquetes comunes al panel real y a la demo. Cada ruta parte del documento que hace la inclusión. El archivo C++ se incorpora mediante `esphome.includes` del paquete system.

```mermaid
flowchart LR
  HA[Home Assistant] <--> API[core/api]
  API <--> I[integrations]
  I <--> F[features]
  F <--> U[ui]
  U <--> H[hardware]
```

Los sensores importan valores. Los scripts encapsulan operaciones que se repiten y la interfaz utiliza esos valores al dibujar. El temporizador de renderizado local de 500 ms comprueba qué cambió. El intervalo remoto de 30 s solo consulta tareas si su vista está abierta.

`task_view` distingue el listado del editor aunque ambos pertenezcan a la pestaña 2. El [script de navegación](../firmware/features/navigation.yaml) también amplía el táctil para reactivar la luz al soltar.

## Práctica y resultado esperado

Localiza las dos instancias de la tarjeta de Salón. Anota sus IDs y su origen común `living`. Debes encontrar dos vistas y una única suscripción.

**Si algo falla.** Un ID de widget repetido impide generar código. Asigna IDs propios a cada instancia reutilizada.

[Referencia oficial](https://esphome.io/automations/actions/) · [Volver al índice](README.md)
