import { useState, useRef } from 'react'

export type Task = { title: string; done: boolean }

export function Tasks({
  tasks,
  update,
  offline,
}: {
  tasks: Task[]
  update: (list: Task[]) => void
  offline: boolean
}) {
  const [done, filter] = useState(false)
  const [page, move] = useState(0)
  const [draft, write] = useState<string>()
  const [mode, keyboard] = useState('abc')
  const input = useRef<HTMLInputElement>(null)
  const rows = tasks.filter((t) => t.done === done)
  const pages = Math.max(1, Math.ceil(rows.length / 6))
  const current = Math.min(pages - 1, page)
  if (draft !== undefined) {
    function save() {
      if (offline || !draft?.trim()) return
      update([...tasks, { title: draft.trim(), done: false }])
      filter(false)
      move(0)
      write(undefined)
    }
    const rows =
      mode === '123'
        ? [[...'1234567890', '⌫'], ['abc', ...'+&/*=%!?#<>'], [...'\\@$(){}[];"\'']]
        : [
            ['123', ...'qwertyuiop', '⌫'],
            [mode === 'abc' ? 'ABC' : 'abc', ...'asdfghjkl', '↵'],
            [...'_-zxcvbnm.,:'],
          ]
    function press(key: string) {
      const field = input.current!
      if (key === 'Cancelar') return write(undefined)
      if (key === 'OK' || key === '↵') return save()
      if (key.length === 3) return keyboard(key)
      const start = field.selectionStart ?? 0,
        end = field.selectionEnd ?? start
      if (key === '←' || key === '→') {
        const cursor = Math.max(0, key === '←' ? start - 1 : end + 1)
        field.setSelectionRange(cursor, cursor)
      } else {
        const remove = key === '⌫'
        if (!remove && start === end && field.value.length >= 96) return
        field.setRangeText(
          remove ? '' : mode === 'ABC' ? key.toUpperCase() : key,
          remove && start === end ? Math.max(0, start - 1) : start,
          end,
          'end',
        )
        write(field.value)
      }
      field.focus()
    }
    return (
      <div className="utility">
        <input
          ref={input}
          maxLength={96}
          style={{ left: 20, top: 10, width: 710, height: 68 }}
          placeholder="Escribe una tarea"
          value={draft}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save()
          }}
        />
        <button
          style={{ left: 749, top: 10, width: 256, height: 68 }}
          disabled={offline}
          onClick={save}
        >
          Guardar
        </button>
        <span style={{ left: 23, top: 86 }}>
          {offline ? 'Sin conexión' : 'Pulsa Tareas para volver'}
        </span>
        <div className="task-keys">
          {[...rows, ['Cancelar', '←', ' ', '→', 'OK']].map((row, i) => (
            <div key={i}>
              {row.map((k) => (
                <button
                  key={k}
                  style={{ flex: k === ' ' ? 6 : k === 'Cancelar' ? 2 : 1 }}
                  onClick={() => press(k)}
                >
                  {mode === 'ABC' && k.length === 1 ? k.toUpperCase() : k}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="utility">
      <button
        disabled={offline}
        style={{ left: 20, top: 8, width: 282, height: 58 }}
        onClick={() => {
          filter(!done)
          move(0)
        }}
      >
        {done ? 'Ver pendientes' : 'Ver hechas'}
      </button>
      <span style={{ left: 330, top: 20, color: '#61e5cb' }}>
        {offline ? 'Sin conexión' : done ? 'Completadas' : 'Toca para completar'}
      </span>
      <button
        disabled={offline}
        style={{ left: 751, top: 8, width: 252, height: 58 }}
        onClick={() => write('')}
      >
        + Añadir
      </button>
      {[73, 127, 180, 234, 288, 342].map((top, i) => {
        const task = rows[current * 6 + i]
        return (
          <button
            key={i}
            style={{
              left: 20,
              top,
              width: 983,
              height: 51,
              textAlign: 'left',
              background: '#192a40',
              whiteSpace: 'pre',
            }}
            disabled={offline || !task || done}
            onClick={() => update(tasks.map((t) => (t === task ? { ...t, done: true } : t)))}
          >
            {task ? (done ? '[x]    ' : '[   ]    ') + task.title : ''}
          </button>
        )
      })}
      <button
        style={{ left: 20, top: 398, width: 229, height: 52 }}
        disabled={offline || current === 0}
        onClick={() => move(current - 1)}
      >
        &lt; Anterior
      </button>
      <span style={{ left: 410, top: 408 }}>
        Página {current + 1} / {pages}
      </span>
      <button
        style={{ left: 774, top: 398, width: 229, height: 52 }}
        disabled={offline || current === pages - 1}
        onClick={() => move(current + 1)}
      >
        Siguiente &gt;
      </button>
    </div>
  )
}

const colors = ['red', 'lime', 'blue', 'white', 'black']
const targets = [
  [8, 8],
  [936, 8],
  [472, 260],
  [8, 512],
  [936, 512],
] as const

export function Settings({ restart }: { restart: () => void }) {
  const [confirm, ask] = useState(false)
  const [phase, advance] = useState(-1)
  const [hits, mark] = useState<number[]>([])
  const [result, report] = useState('')
  if (phase >= 0)
    return (
      <div
        className="test-screen"
        onPointerDown={(e) => {
          if (phase !== 5) return
          const rect = e.currentTarget.getBoundingClientRect()
          const x = Math.round(((e.clientX - rect.left) * 1024) / rect.width)
          const y = Math.round(((e.clientY - rect.top) * 600) / rect.height)
          const hit = targets.findIndex(
            ([left, top]) => Math.hypot(x - left - 40, y - top - 40) <= 40,
          )
          const next = hit < 0 || hits.includes(hit) ? hits : [...hits, hit]
          mark(next)
          report('X ' + x + '     Y ' + y + '     ·     ' + next.length + ' / 5')
        }}
      >
        {phase < 5 ? (
          <button
            aria-label="Siguiente color"
            style={{ inset: 0, background: colors[phase] }}
            onClick={() => advance(phase + 1)}
          />
        ) : (
          <>
            <span>{result || 'Toca los cinco círculos'}</span>
            {targets.map(([left, top], i) => (
              <button
                key={i}
                aria-label={'Diana ' + (i + 1)}
                style={{
                  left,
                  top,
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  border: '2px solid #61e5cb',
                  background: hits.includes(i) ? '#16b892' : '#254362',
                }}
              />
            ))}
            <button
              style={{ left: 402, top: 391, width: 220, height: 58 }}
              onClick={() => advance(-1)}
            >
              Volver
            </button>
          </>
        )}
      </div>
    )
  if (confirm)
    return (
      <div className="utility">
        <span style={{ top: 132, width: '100%', textAlign: 'center' }}>¿Reiniciar el panel?</span>
        <button style={{ left: 224, top: 201, width: 269, height: 75 }} onClick={() => ask(false)}>
          Cancelar
        </button>
        <button
          style={{ left: 532, top: 201, width: 269, height: 75, background: '#9E384F' }}
          onClick={restart}
        >
          Reiniciar
        </button>
      </div>
    )
  return (
    <div className="utility">
      <span style={{ left: 28, top: 26, color: '#61e5cb' }}>Diagnóstico　 /　 HomePanel 0.1.0</span>
      <span style={{ left: 28, top: 94 }}>
        ESP32-S3　 /　 Waveshare 7B
        <br />
        IP: 192.0.2.7　 WiFi: -52 dBm
        <br />
        Memoria libre: 312 KiB
        <br />
        Tiempo activo: 15 minutos
      </span>
      <span style={{ left: 28, top: 276, color: '#a9bdd8' }}>
        Prueba de pantalla: toca para avanzar por 5 colores y 5 dianas.
      </span>
      <button style={{ left: 28, top: 357, width: 307, height: 70 }} onClick={() => ask(true)}>
        Reiniciar panel
      </button>
      <button
        style={{ left: 365, top: 357, width: 384, height: 70 }}
        onClick={() => {
          mark([])
          report('')
          advance(0)
        }}
      >
        Probar pantalla
      </button>
    </div>
  )
}
