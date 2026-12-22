import { useMemo, useState, useRef, useEffect } from 'react'
import { demoDocument, type Demo } from '@homepanel/schema'
import { Canvas } from '../canvas/Canvas'
import './demos.css'
import './minimal.css'

export function Demos({ initial }: { initial: Demo }) {
  const [variant, select] = useState(initial)
  const [actual, toggle] = useState(false)
  const [offline, disconnect] = useState(false)
  const [run, restart] = useState(0)
  const [fit, resize] = useState(1)
  const stage = useRef<HTMLDivElement>(null)
  const doc = useMemo(() => demoDocument(variant), [variant])
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect
      resize(Math.min(1, width / 1024, height / 600))
    })
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [])
  function choose(name: Demo) {
    select(name)
    history.replaceState(null, '', '?demo=' + name)
  }
  return (
    <div className="demos">
      <header>
        <strong>
          HomePanel <span>/ Demos</span>
        </strong>
        <div role="group" aria-label="Diseño">
          <button aria-pressed={variant === 'minimal'} onClick={() => choose('minimal')}>
            Minimal
          </button>
          <button aria-pressed={variant === 'control'} onClick={() => choose('control')}>
            Control
          </button>
        </div>
        <a href="./">Abrir Studio ↗</a>
      </header>
      <div className="demo-stage" ref={stage}>
        <Canvas
          key={variant + run}
          demo={doc}
          scale={actual ? 1 : fit}
          simulate
          config={doc.selection}
          offline={offline}
        />
      </div>
      <footer>
        <span>Waveshare 7B　·　1024 × 600　·　Datos ficticios</span>
        <button
          onClick={() => {
            restart(run + 1)
            disconnect(false)
          }}
        >
          Restablecer
        </button>
        <button aria-pressed={offline} onClick={() => disconnect(!offline)}>
          {offline ? 'Reconectar' : 'Simular desconexión'}
        </button>
        <button aria-pressed={actual} onClick={() => toggle(!actual)}>
          {actual ? 'Ajustar' : 'Escala 1:1'}
        </button>
      </footer>
    </div>
  )
}
