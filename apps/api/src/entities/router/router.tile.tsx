import type { TileProps } from '../shared/catalog-contract.ts'
import { TileOpen } from '../shared/tiles.tsx'
import tokens from '../shared/tokens.module.css'
import { routerStatusLabels, type RouterState } from './router.contract.ts'
import { RouterMetrics } from './router.metrics.tsx'
import styles from './router.module.css'

export function RouterTile(props: TileProps<RouterState>) {
  const { images, open, state } = props
  const bounds = props.surface === 'home' ? props.bounds : props.appearance.bounds
  return <div className={`${tokens.theme} ${styles.tile}`} data-source={state.source} style={bounds}>
    <div className={styles.tileBody}>
      <img className={styles.art} src={images.hero_router} alt="" width="144" height="144" />
      <div className={styles.tileHeading}>
        <span className={styles.title}>{state.title}</span>
        <span className={styles.status} data-status={state.status}>{routerStatusLabels[state.status]}</span>
      </div>
      <RouterMetrics state={state} />
    </div>
    {open && <TileOpen {...open} />}
  </div>
}
