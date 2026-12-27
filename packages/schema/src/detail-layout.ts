// Posiciones en la superficie lateral de 856 × 456. Las dos salidas
// conservan los tamaños y las zonas de interacción del panel aprobado.
type Rect = readonly [x: number, y: number, width: number, height: number]
export const lightDetail = {
  back: [20, 12, 65, 58],
  sample: [98, 22, 38, 38],
  title: [146, 12, 322, 58],
  power: [736, 13, 100, 56],
  wheel: [60, 94, 276, 276],
  white: [98, 157, 200, 200],
  compactWhite: [139, 98, 200, 200],
  tracks: [396, 87, 438, 350],
  effect: [412, 159, 400, 80],
  red: [524, 117, 187, 34],
  green: [524, 199, 187, 34],
  blue: [524, 281, 187, 34],
  kelvin: [524, 148, 187, 34],
  brightness: [524, 369, 187, 34],
  compactBrightness: [128, 369, 214, 34],
} as const satisfies Record<string, Rect>

export const climateDetail = {
  back: [20, 12, 70, 60],
  name: [96, 12, 378, 60],
  action: [482, 12, 242, 60],
  power: [736, 13, 100, 56],
  dial: [48, 90, 300, 300],
  caption: [50, 62, 200, 40],
  target: [31, 106, 238, 70],
  ambient: [38, 180, 224, 45],
  minus: [98, 365, 92, 68],
  plus: [204, 365, 92, 68],
  options: [396, 88, 438, 348],
} as const satisfies Record<string, Rect>

export const lightPresets = [0xff3046, 0xff8e24, 0xffe130, 0x24e27a, 0x19c8ff, 0x4363ff, 0xb455ff, 0xff4eb0] as const
