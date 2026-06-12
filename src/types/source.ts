export type SourceType = 'smb' | 'ftp' | 'http' | 'local' | 'usb' | 'dlna' | 'aihomecloud'

export type SourceHealth = 'ONLINE' | 'OFFLINE' | 'DEGRADED' | 'UNKNOWN'

export interface Source {
  id: number
  name: string
  type: SourceType
  host: string | null
  port: number | null
  share: string | null
  keychainRef: string | null
  createdAt: string
  updatedAt: string
}

export interface SourceConfig {
  name: string
  type: SourceType
  host?: string
  port?: number
  username?: string
  password?: string
  share?: string
}
