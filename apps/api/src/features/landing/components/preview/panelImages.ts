// Los SVG son recursos compartidos con la 7B y se distribuyen como imágenes web.
const assets = import.meta.glob([
  '../../../../../../../firmware/assets/icons/studio/{bulb,air,sun,drop,hero_sun,hero_drop,hero_window,living}.svg',
  '../../../../../../../firmware/assets/icons/{power-on,power-off,cool,heat,dry,fan_only,auto}.svg',
], { eager: true, import: 'default', query: '?url&no-inline' })

export const panelImages = Object.fromEntries(
  Object.entries(assets).map(([path, url]) => [path.split('/').at(-1)!.slice(0, -4).replace('-', '_'), String(url)]),
)
