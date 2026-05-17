import { useCallback, useEffect, useState } from 'react'

export interface AdminSettings {

  openExpanded: boolean

  sidebarCollapsed: boolean

  confirmDestructive: boolean

  activityRows: number

  soundsEnabled: boolean
}

const DEFAULTS: AdminSettings = {
  openExpanded: false,
  sidebarCollapsed: false,
  confirmDestructive: true,
  activityRows: 5,
  soundsEnabled: false,
}

const KEY = 'st_admin.settings.v1'

function load(): AdminSettings {
  if (typeof localStorage === 'undefined') return DEFAULTS
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    return { ...DEFAULTS, ...JSON.parse(raw) }
  } catch {
    return DEFAULTS
  }
}

const listeners = new Set<(s: AdminSettings) => void>()
let current = load()

function set(partial: Partial<AdminSettings>) {
  current = { ...current, ...partial }
  try { localStorage.setItem(KEY, JSON.stringify(current)) } catch {  }
  listeners.forEach((fn) => fn(current))
}

export function useSettings() {
  const [snapshot, setSnapshot] = useState(current)

  useEffect(() => {
    listeners.add(setSnapshot)
    return () => { listeners.delete(setSnapshot) }
  }, [])

  const update = useCallback(<K extends keyof AdminSettings>(key: K, value: AdminSettings[K]) => {
    set({ [key]: value } as Partial<AdminSettings>)
  }, [])

  const reset = useCallback(() => set(DEFAULTS), [])

  return { settings: snapshot, update, reset }
}
