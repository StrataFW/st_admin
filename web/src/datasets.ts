
import { useEffect, useState } from 'react'
import { nui } from './nui'

interface Store {
  rows: unknown[]
  ts: number
}

const stores: Record<string, Store> = {}
const listeners: Record<string, Set<() => void>> = {}

export function ingest(kind: string, rows: unknown[]) {
  stores[kind] = { rows: rows ?? [], ts: Date.now() }
  listeners[kind]?.forEach((fn) => fn())
}

export function useDataset<T>(kind: string) {
  const [rows, setRows] = useState<T[]>((stores[kind]?.rows as T[]) ?? [])

  useEffect(() => {
    const ls = listeners[kind] ?? (listeners[kind] = new Set())
    const fn = () => setRows(((stores[kind]?.rows ?? []) as T[]).slice())
    ls.add(fn)
    if (!stores[kind]) nui('fetch', { kind })
    return () => { ls.delete(fn) }
  }, [kind])

  return {
    rows,
    refresh: () => nui('fetch', { kind }),
  }
}

export function useParamDataset<T>(kind: string, args: Record<string, unknown>) {
  const [rows, setRows] = useState<T[]>([])
  const key = JSON.stringify(args)

  useEffect(() => {
    const ls = listeners[kind] ?? (listeners[kind] = new Set())
    const fn = () => setRows(((stores[kind]?.rows ?? []) as T[]).slice())
    ls.add(fn)
    nui('fetch', { kind, ...args })
    return () => { ls.delete(fn) }
  }, [kind, key])

  return { rows, refresh: () => nui('fetch', { kind, ...args }) }
}

export function relTime(unixSec: number | string | undefined | null): string {
  if (!unixSec) return ''
  const t = typeof unixSec === 'string' ? Date.parse(unixSec) / 1000 : unixSec
  if (!t || isNaN(t)) return ''
  const delta = Math.max(0, Math.floor(Date.now() / 1000 - t))
  if (delta < 60)        return `${delta}s ago`
  if (delta < 3600)      return `${Math.floor(delta / 60)}m ago`
  if (delta < 86400)     return `${Math.floor(delta / 3600)}h ago`
  return `${Math.floor(delta / 86400)}d ago`
}
