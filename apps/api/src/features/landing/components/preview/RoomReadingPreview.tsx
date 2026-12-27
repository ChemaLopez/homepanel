import { RoomCard } from '@homepanel/design-system/room'
import type { ComponentProps } from 'react'
import { panelImages } from './panelImages'

export function RoomReadingPreview(props: Omit<ComponentProps<typeof RoomCard>, 'images'>) {
  return props.style.face ? <RoomCard {...props} images={panelImages} /> : null
}
