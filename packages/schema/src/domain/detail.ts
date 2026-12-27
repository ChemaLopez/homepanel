import type { RGB } from './device.ts'

export type LightDetailTab = 'rgb_color' | 'color_temp_kelvin' | 'effect'

export type LightDetailAction =
  | { type: 'toggle' }
  | { type: 'brightness' | 'color_temp_kelvin'; value: number }
  | { type: 'rgb_color'; value: RGB }
  | { type: 'effect'; value: string }

export type ClimateDetailAction =
  | { type: 'temperature'; value: number }
  | { type: 'hvac_mode' | 'fan_mode'; value: string }

export type DetailAction = LightDetailAction | ClimateDetailAction
