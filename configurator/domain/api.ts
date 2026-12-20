import type { PanelHistory } from './panel.ts'

export interface Credentials {
  url: string
  token: string
}
export interface ConnectionInfo {
  url: string
  hasToken: boolean
}
export interface ConfigResponse extends PanelHistory {
  connection: ConnectionInfo
}
export type SaveMode = 'draft' | 'deploy'
export type ProgressKind = 'stage' | 'log' | 'complete'
export type Report = (message: string, kind?: ProgressKind) => void
export type Progress = { message: string; kind?: ProgressKind } | { error: string }
