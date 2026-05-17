export type TabKey = 'dashboard' | 'reports' | 'players' | 'world' | 'system'

export interface AdminConfig {
  tier: string
  tabs: TabKey[]

  permissions: string[]

  registry?: {
    keys: string[]
    tierOrder: string[]
    grants: Record<string, string[]>

    userGrants?: Record<string, string[]>
  }
  staff: { name: string; stateId?: string }
}
