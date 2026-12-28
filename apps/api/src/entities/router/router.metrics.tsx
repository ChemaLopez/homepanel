import type { RouterState } from './router.contract.ts'
import styles from './router.module.css'

const directions = [
  { key: 'down', label: 'Bajada', symbol: '↓' },
  { key: 'up', label: 'Subida', symbol: '↑' },
] as const

export function RouterMetrics({ state }: { state: RouterState }) {
  return <dl className={styles.metrics}>
    {directions.map(({ key, label, symbol }) => <div key={key} className={styles.metric} data-direction={key}>
      <dt><span aria-hidden="true">{symbol}</span> {label}</dt>
      <dd>{state[key]?.value ?? '—'}{state[key]?.unit && <> <span>{state[key].unit}</span></>}</dd>
    </div>)}
  </dl>
}
