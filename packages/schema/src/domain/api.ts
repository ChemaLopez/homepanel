import type { Catalog, Exclusion } from './panel.ts'

export interface Credentials {
  url: string
  token: string
}
export interface ConnectionInfo {
  url: string
  hasToken: boolean
}
export interface Discovery {
  catalog: Catalog
  excluded: Exclusion[]
  summary: {
    hidden: number
    disabled: number
    unsupported: number
    diagnostic: number
  }
}

export interface RouterDisabledCounts {
  totals: number
  packetRates: number
  uncorrectedRates: number
  network: number
  other: number
}

export interface RouterRate {
  value: number
  unit: string
}

export type RouterLive =
  | {
      status: 'ready'
      wan: 'on' | 'off' | 'unavailable'
      down: RouterRate | null
      up: RouterRate | null
      externalIpDetected: boolean
      disabled: RouterDisabledCounts
    }
  | { status: 'connecting' | 'offline' | 'unconfigured' | 'not-found' | 'ambiguous' }
