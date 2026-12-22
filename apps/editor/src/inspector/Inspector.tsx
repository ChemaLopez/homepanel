import {
  appearance,
  variants,
  roomIcons,
  compatible,
  definitions,
  pixels,
  source,
  type Component,
} from '@homepanel/schema'
import { rooms } from '@homepanel/schema/domain/room.ts'
import { useEditor } from '../store/editor'

export function Inspector() {
  const { doc, page, selected, update, edit } = useEditor()
  const p = doc.pages.find((x) => x.id === page)!
  const c = p.components.find((x) => x.id === selected)
  if (!c)
    return (
      <>
        <h2>Diseño</h2>
        <label>
          Nombre
          <input
            maxLength={96}
            value={doc.name}
            onChange={(e) => edit({ ...doc, name: e.target.value })}
          />
        </label>
        <label>
          Página
          <input
            maxLength={64}
            value={p.name}
            onChange={(e) =>
              edit({
                ...doc,
                pages: doc.pages.map((x) => (x === p ? { ...x, name: e.target.value } : x)),
              })
            }
          />
        </label>
        {p.id !== doc.homePage && (
          <>
            <p>
              Para abrir esta página desde Inicio añade un componente de navegación y elige esta
              página como destino.
            </p>
            <button
              onClick={() => {
                const linked = doc.pages.some((x) =>
                  x.components.some((c) => c.type === 'navigation' && c.properties.target === p.id),
                )
                if (linked)
                  return useEditor.setState({
                    note: 'Cambia los enlaces a esta página antes de eliminarla',
                  })
                if (!p.components.length || confirm('¿Eliminar la página y sus componentes?'))
                  edit({ ...doc, pages: doc.pages.filter((x) => x !== p) }, '', doc.homePage)
              }}
            >
              Eliminar página
            </button>
          </>
        )}
        <h3>Componentes · {p.components.length}</h3>
        {p.components.map((x) => (
          <button
            key={x.id}
            className="list"
            onClick={() => useEditor.setState({ selected: x.id })}
          >
            {x.properties.title || definitions[x.type][0]}
          </button>
        ))}
        <p>Selecciona un componente para cambiar su posición, tamaño o enlace.</p>
      </>
    )
  const props = c.properties,
    b = source(c),
    domain = definitions[c.type][1]
  function change(patch: Partial<Component['properties']>) {
    update(c!.id, { properties: { ...props, ...patch } })
  }
  const dim = pixels(c.layout)
  const { face } = appearance(c)
  return (
    <>
      <div className="line">
        <h2>{definitions[c.type][0]}</h2>
        <button onClick={() => useEditor.setState({ selected: undefined })}>×</button>
      </div>
      {c.type === 'icon' ? (
        <label>
          Icono
          <select
            value={props.icon}
            onChange={(e) => change({ icon: e.target.value as typeof props.icon })}
          >
            {[...'☼⌂♦●≈↕◊◐'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      ) : (
        <label>
          Título
          <input
            value={props.title}
            maxLength={96}
            onChange={(e) => change({ title: e.target.value })}
          />
        </label>
      )}
      {c.type !== 'icon' && c.layout.columns >= 2 && (
        <label>
          Estilo
          <select
            value={props.variant ?? 'classic'}
            onChange={(e) => change({ variant: e.target.value as typeof props.variant })}
          >
            {variants.map((v, i) => (
              <option key={v} value={v}>
                {['Clásico', 'Minimal', 'Control'][i]}
              </option>
            ))}
          </select>
        </label>
      )}
      {c.type === 'room' && face && (
        <label>
          Icono
          <select
            value={props.roomIcon ?? ''}
            onChange={(e) =>
              change({ roomIcon: (e.target.value || undefined) as typeof props.roomIcon })
            }
          >
            <option value="">Sin icono</option>
            {roomIcons.map((v, i) => (
              <option key={v} value={v}>
                {['Salón', 'Cocina', 'Dormitorio', 'Terraza'][i]}
              </option>
            ))}
          </select>
        </label>
      )}
      {(!face || ((domain || c.type === 'clock') && face.valueColor === props.accentColor)) && (
        <label>
          Color
          <input
            type="color"
            value={props.accentColor}
            onChange={(e) => change({ accentColor: e.target.value })}
          />
        </label>
      )}
      {c.type === 'light-card' && (
        <label>
          <input
            type="checkbox"
            checked={props.showBrightness}
            onChange={(e) => change({ showBrightness: e.target.checked })}
          />{' '}
          Mostrar brillo
        </label>
      )}
      {b && domain !== 'todo' && (
        <label>
          Entidad
          <select
            value={b.entityId}
            onChange={(e) => update(c.id, { bindings: { entity: { entityId: e.target.value } } })}
          >
            {doc.selection.devices
              .filter((x) => compatible(c.type, x))
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.id}
                </option>
              ))}
          </select>
        </label>
      )}
      {b && /^(light|climate)\./.test(b.entityId) && (
        <label>
          Lectura
          <select
            value={b.attribute ?? ''}
            onChange={(e) =>
              update(c.id, {
                bindings: {
                  entity: { ...b, attribute: (e.target.value as typeof b.attribute) || undefined },
                },
              })
            }
          >
            <option value="">Principal</option>
            {b.entityId.startsWith('light.') ? (
              <option value="brightness">Brillo</option>
            ) : (
              <>
                <option value="current_temperature">Temperatura</option>
                <option value="current_humidity">Humedad</option>
              </>
            )}
          </select>
        </label>
      )}
      {(c.type === 'navigation' || c.type === 'room') && (
        <label>
          Destino
          <select value={props.target} onChange={(e) => change({ target: e.target.value })}>
            {(c.type === 'room' ? rooms(doc.selection.devices) : doc.pages).map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <h3>
        Cuadrícula · {dim.width} × {dim.height}
      </h3>
      <div className="dimensions">
        {(['column', 'row', 'columns', 'rows'] as const).map((field, i) => (
          <label key={field}>
            {['Columna', 'Fila', 'Ancho', 'Alto'][i]}
            <input
              type="number"
              min={1}
              max={i % 2 ? 4 : 8}
              value={c.layout[field] + Number(i < 2)}
              onChange={(e) =>
                update(c.id, {
                  layout: { ...c.layout, [field]: Number(e.target.value) - Number(i < 2) },
                })
              }
            />
          </label>
        ))}
      </div>
      <button
        className="remove"
        onClick={() =>
          edit(
            {
              ...doc,
              pages: doc.pages.map((x) => ({
                ...x,
                components: x.components.filter((x) => x !== c),
              })),
            },
            '',
          )
        }
      >
        Eliminar componente
      </button>
    </>
  )
}
