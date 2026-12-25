import type { TaskList } from '@homepanel/schema/domain/panel.ts'

interface Props {
  selected: string
  lists: TaskList[] | undefined
  onChange: (id: string, key?: string) => void
}

export function TaskListPicker({ selected, lists, onChange }: Props) {
  return (
    <section className="row">
      <b>Lista de tareas</b>
      <select
        aria-label="Lista de tareas"
        value={selected}
        onChange={(event) => {
          const id = event.target.value
          onChange(id, lists?.find((d) => d.id === id)?.key)
        }}
      >
        <option value="">Seleccionar lista</option>
        {selected && !lists?.some((d) => d.id === selected) && (
          <option value={selected}>
            {selected}
            {lists ? ' (ausente)' : ''}
          </option>
        )}
        {lists?.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
    </section>
  )
}
