import type { DetailProps } from '../shared/catalog-contract.ts'
import tokens from '../shared/tokens.module.css'
import { routerDiagnosticLabels, routerStatusLabels, type RouterState } from './router.contract.ts'
import { RouterMetrics } from './router.metrics.tsx'
import styles from './router.module.css'

export function RouterDetail({ images, onClose, state }: DetailProps<RouterState, never>) {
  const diagnostics = (Object.keys(routerDiagnosticLabels) as Array<keyof typeof routerDiagnosticLabels>)
    .map((key) => ({ label: routerDiagnosticLabels[key], count: state.disabled?.[key] ?? 0 }))
    .filter(({ count }) => count > 0)
  return <div className={`${tokens.theme} ${styles.detail}`}>
    <header className={styles.detailHeading}>
      <button type="button" className={styles.back} aria-label="Volver" onClick={onClose}>‹</button>
      <h3>{state.title}</h3>
      <span>TP-Link · UPnP</span>
      <img className={styles.art} src={images.hero_router} alt="" width="144" height="144" />
    </header>
    <section className={styles.detailSection} aria-label="Estado y red">
      <dl className={styles.network}>
        <div>
          <dt>Conexión WAN</dt>
          <dd className={styles.status} data-status={state.status}>{routerStatusLabels[state.status]}</dd>
        </div>
        <div>
          <dt>{state.source === 'example' ? 'IP externa de ejemplo' : 'IP externa'}</dt>
          <dd>{state.externalIp ?? '—'}</dd>
        </div>
      </dl>
    </section>
    <section className={styles.detailSection} aria-label="Tráfico">
      <h4>Tráfico</h4>
      <RouterMetrics state={state} />
    </section>
    <section className={styles.detailSection} aria-label="Diagnóstico">
      <h4>Lecturas deshabilitadas</h4>
      {diagnostics.length ? <dl className={styles.diagnostics}>
        {diagnostics.map(({ label, count }) => <div key={label}>
          <dt>{label}</dt><dd>{count}</dd>
        </div>)}
      </dl> : <p className={styles.emptyDiagnostics}>{state.disabled ? 'Ninguna' : 'Sin datos'}</p>}
    </section>
  </div>
}
