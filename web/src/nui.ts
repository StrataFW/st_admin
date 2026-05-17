import { notify } from './components/Toaster'
import { confirm, type ConfirmRequest } from './components/ConfirmHost'
import { hasPermission } from './permissions'

import { nui } from './nui-kit/nui'
export { nui, isInGame, useNuiEvent } from './nui-kit/nui'

interface ActOpts {

  perm: string

  label: string

  detail?: string

  tone?: 'success' | 'destructive' | 'pending' | 'info'

  method?: string

  payload?: unknown
}

export function act(opts: ActOpts) {
  if (!hasPermission(opts.perm)) {
    notify({
      title: 'Permission denied',
      detail: opts.perm,
      tone: 'destructive',
    })
    return
  }

  notify({
    title: opts.label,
    detail: opts.detail,
    tone: opts.tone ?? 'success',
  })
  nui(opts.method ?? 'action', { action: opts.perm, label: opts.label, ...((opts.payload ?? {}) as object) }).catch(() => {
  })
}

type ConfirmSpec = Omit<ConfirmRequest, 'onConfirm'>

interface ConfirmActOpts extends ActOpts {

  confirm: ConfirmSpec
}

export function confirmAct(opts: ConfirmActOpts) {
  if (!hasPermission(opts.perm)) {
    notify({ title: 'Permission denied', detail: opts.perm, tone: 'destructive' })
    return
  }

  confirm({
    ...opts.confirm,
    onConfirm: ({ reason, durationMinutes }) => {
      const payload = { ...(opts.payload ?? {}) } as Record<string, unknown>
      if (reason !== undefined)          payload.reason = reason
      if (durationMinutes !== undefined) payload.durationMinutes = durationMinutes

      act({
        perm: opts.perm,
        label: opts.label,
        detail: opts.detail,
        tone: opts.tone,
        method: opts.method,
        payload,
      })
    },
  })
}

