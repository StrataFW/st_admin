
import { useEffect, useState } from 'react'

export interface PermissionRegistry {
  keys: string[]
  tierOrder: string[]

  grants: Record<string, string[]>

  userGrants: Record<string, string[]>
}

const empty: PermissionRegistry = { keys: [], tierOrder: [], grants: {}, userGrants: {} }

let current: PermissionRegistry = empty
const listeners = new Set<(r: PermissionRegistry) => void>()

export function setRegistry(reg: Partial<PermissionRegistry>) {
  current = {
    keys: reg.keys ?? [],
    tierOrder: reg.tierOrder ?? [],
    grants: reg.grants ?? {},
    userGrants: reg.userGrants ?? {},
  }
  listeners.forEach((fn) => fn(current))
}

export function useRegistry() {
  const [snap, setSnap] = useState(current)
  useEffect(() => {
    listeners.add(setSnap)
    return () => { listeners.delete(setSnap) }
  }, [])
  return snap
}

export function tierHasDirect(reg: PermissionRegistry, tier: string, key: string): boolean {
  return (reg.grants[tier] ?? []).includes(key)
}

export function tierHasInherited(reg: PermissionRegistry, tier: string, key: string): boolean {
  const idx = reg.tierOrder.indexOf(tier)
  if (idx < 0) return false
  for (let i = 0; i <= idx; i++) {
    if ((reg.grants[reg.tierOrder[i]] ?? []).includes(key)) return true
  }
  return false
}
