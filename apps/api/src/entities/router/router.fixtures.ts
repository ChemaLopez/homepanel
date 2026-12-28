import { catalogFixture } from '../shared/catalog-fixture.ts'
import { available, routerCatalogDisabled, type Device, type DeviceCard } from '../shared/panel-contract.ts'
import { RouterConfigSchema, RouterMetadata, type RouterReading, type RouterState } from './router.contract.ts'

export const RouterFixture = catalogFixture(RouterMetadata.id, RouterConfigSchema)

/** Reúne las lecturas ficticias de la tarjeta y distingue la caída de WAN de un dato ausente. */
export function normalizeRouterState(entity: Device, offline: boolean, card: DeviceCard): RouterState {
  const status = offline ? 'offline' : entity.state === 'on' ? 'connected'
    : entity.state === 'off' ? 'wan-down' : 'unavailable'

  function reading(metric: string): RouterReading | undefined {
    const sample = card.sources.find((source) => source.entity.metric === metric)?.entity
    if (status !== 'connected' || !sample?.state || !available(sample.state)) return undefined
    return { value: sample.state, ...(sample.unit && { unit: sample.unit }) }
  }

  return {
    title: card.name, source: 'example', status, disabled: routerCatalogDisabled,
    down: reading('down'), up: reading('up'), externalIp: reading('external_ip')?.value,
  }
}
