import type { RouterState } from './router.contract.ts'
import styles from './router.module.css'

const directions = [
  { key: 'down', label: 'Bajada', symbol: '↓' },
  { key: 'up', label: 'Subida', symbol: '↑' },
] as const

export function RouterMetrics({ state }: { state: RouterState }) {
  return <dl className={styles.metrics}>
    {directions.map(({ key, label, symbol }) => {
      const { value = '—', unit } = state[key] ?? {}
      return <div key={key} className={styles.metric} data-direction={key}>
        <dt><span aria-hidden="true">{symbol}</span> {label}</dt>
        <dd data-long={value.length >= 6 || undefined}>{value}{unit && <> <span>{unit}</span></>}</dd>
      </div>
    })}
  </dl>
}
