# 10 · Lista de tareas y respuestas JSON

[todo.yaml](../firmware/integrations/homeassistant/todo.yaml) importa el número de pendientes. Para obtener títulos [actions.yaml](../firmware/features/todo/actions.yaml) pide `todo.get_items` con estado `needs_action` o `completed`. El servidor aplica una plantilla Jinja generada por [task_page.h](../firmware/features/todo/task_page.h) y devuelve el total y dos listas paralelas. El resultado esperado tras la plantilla tiene esta forma.

```json
{"response":{"total":2,"ids":["a","b"],"titles":["Pan","Pan"]}}
```

La primera página toma el intervalo [0,6) y la segunda [6,12). `std::array<Task, 6>` reserva seis posiciones. `auto &t` hace referencia al estado compartido sin copiarlo. Si al completar la tarea número siete desaparece la última página, se pide la anterior.

El estado `busy` bloquea operaciones simultáneas. A los 20 segundos se libera una petición bloqueada. Tras un error de escritura revisa la lista antes de volver a guardar. No hay cola de escrituras sin conexión. `todo.add_item` descarta espacios extremos y el teclado acepta 96 caracteres. La fila trunca títulos largos solo en pantalla. `todo.update_item` envía el UID.

## Práctica y resultado esperado

Ejecuta `python tests/check.py` con los requisitos de pruebas instalados. Después crea siete tareas, dos con el mismo título. Completa la séptima y comprueba que vuelves a la primera página.

**Si algo falla.** Si falla la lectura con contador válido, comprueba los campos UID y summary, la compatibilidad con respuestas y el permiso para ejecutar acciones.

[Referencia oficial](https://www.home-assistant.io/integrations/todo/) · [Volver al índice](README.md)
