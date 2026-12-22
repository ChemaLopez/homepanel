const images = import.meta.glob('../../../../firmware/assets/icons/studio/*.svg', {
  eager: true,
  query: '?no-inline',
  import: 'default',
}) as Record<string, string>

export function pictureUrl(name: string) {
  return images['../../../../firmware/assets/icons/studio/' + name + '.svg']
}
