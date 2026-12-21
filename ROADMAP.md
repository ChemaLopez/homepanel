# Hoja de ruta

En la rama `feat/full-node` sigue el [plan de arquitectura de HomePanel Studio](docs/plan-full-node.md).

El [registro de cambios](CHANGELOG.md) resume lo implementado. La [guía del configurador](docs/configurador.md) describe las funciones disponibles. Las propuestas siguientes aún no tienen versión asignada.

## Antes de publicar

- [ ] Confirmar en [CI](.github/workflows/validate.yml) la compilación del panel generado, el clásico, la demo y los seis ejemplos desde un clon limpio.
- [ ] Contrastar en placa la navegación, los favoritos y los controles de luz y climatización con la vista previa y Home Assistant.
- [ ] Verificar el funcionamiento con el ordenador apagado y la recuperación ante desconexiones y actualizaciones interrumpidas.
- [ ] Completar el diagnóstico de las líneas y el parpadeo del LCD, documentar la revisión de placa y añadir fotos reales. Registrar resultados en las [pruebas físicas](tests/manual-test-plan.md).
- [ ] Elegir la licencia del código propio.

## Posibles ampliaciones

- Climatización con dos consignas, ventiladores independientes, persianas, escenas y temporizadores.
- Energía, históricos de consumo, calendario, meteorología y multimedia.
- Teclado español completo, más temas y modo nocturno.
- Otros perfiles de pantalla, sensores I²C, RS485 y CAN.
