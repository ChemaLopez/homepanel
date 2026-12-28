import type { TileProps } from '../shared/catalog-contract.ts'
import tokens from '../shared/tokens.module.css'
import { printerLowInk, printerStatusLabels, type PrinterInk, type PrinterState } from './printer.contract.ts'
import styles from './printer.module.css'

function InkLevel({ ink, bar }: { ink: PrinterInk; bar: boolean }) {
  const { id, label, level } = ink
  const low = level !== undefined && level < printerLowInk
  return <span className={styles.ink} data-cartridge={id} data-low={low || undefined}>
    <span className={styles.inkLabel}>
      <span>{label}</span>
      <strong aria-label={level === undefined ? 'Sin lectura' : undefined}>
        {level === undefined ? '—' : `${level} %`}
      </strong>
    </span>
    {bar && <span className={styles.track} aria-hidden="true">
      {level !== undefined && level > 0 && <span className={styles.fill} style={{ width: `${level}%` }} />}
    </span>}
  </span>
}

export function PrinterTile(props: TileProps<PrinterState>) {
  const { images, state } = props
  const bounds = props.surface === 'home' ? props.bounds : props.appearance.bounds
  const mini = bounds.width < 220
  const tall = bounds.height >= 160
  const wide = bounds.width >= 460
  const layout = mini ? 'mini' : wide ? (tall ? 'hero' : 'wide') : tall ? 'standard' : 'short'

  return <div className={`${tokens.theme} ${styles.tile}`} data-layout={layout} data-tall={tall || undefined} style={bounds}>
    <img className={styles.art} src={images.hero_printer} alt="" width="144" height="144" />
    <span className={styles.heading}>
      <span className={styles.title}>{state.title}</span>
      <span className={styles.status} data-status={state.status}>{printerStatusLabels[state.status]}</span>
    </span>
    <span className={styles.levels}>
      {state.ink.map((ink) => <InkLevel key={ink.id} ink={ink} bar={!mini || tall} />)}
    </span>
  </div>
}
