import onIcon from '../../../../firmware/assets/icons/power-on.svg?no-inline'
import offIcon from '../../../../firmware/assets/icons/power-off.svg?no-inline'

interface Props {
  name: string
  on: boolean
  onToggle: () => void
}

export function PowerSwitch({ name, on, onToggle }: Props) {
  return (
    <button
      className="power-switch"
      role="switch"
      aria-label={'Encendido de ' + name}
      aria-checked={on}
      onClick={onToggle}
    >
      <img src={on ? onIcon : offIcon} alt="" />
    </button>
  )
}
