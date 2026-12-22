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
}
