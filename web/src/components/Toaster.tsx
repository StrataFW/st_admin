import { useEffect, useState } from 'react'
import { Box, Stack, Text, createStyles } from '@mantine/core'
import {
  TbCircleCheck, TbAlertTriangle, TbInfoCircle, TbLoader2,
} from 'react-icons/tb'

export type Tone = 'success' | 'destructive' | 'pending' | 'info'

interface Toast {
  id: number
  title: string
  detail?: string
  tone: Tone
}

interface ShowOpts {
  title: string
  detail?: string
  tone?: Tone

  autoClose?: number
}

const listeners = new Set<(t: Toast, ttl: number) => void>()
let nextId = 1

export function notify(opts: ShowOpts): number {
  const toast: Toast = {
    id: nextId++,
    title: opts.title,
    detail: opts.detail,
    tone: opts.tone ?? 'success',
  }
  const ttl = opts.autoClose ?? 2400
  listeners.forEach((fn) => fn(toast, ttl))
  return toast.id
}

const TONE_COLOR: Record<Tone, string> = {
  success:     'teal',
  destructive: 'red',
  pending:     'blue',
  info:        'gray',
}

const TONE_ICON: Record<Tone, React.ReactNode> = {
  success:     <TbCircleCheck />,
  destructive: <TbAlertTriangle />,
  pending:     <TbLoader2 />,
  info:        <TbInfoCircle />,
}

const useStyles = createStyles((theme) => ({
  stack: {
    position: 'absolute' as const,
    right: 'clamp(10px, 0.8vw, 16px)',
    bottom: 'clamp(10px, 0.8vw, 16px)',
    display: 'flex',
    flexDirection: 'column-reverse',
    gap: 'clamp(6px, 0.4vw, 9px)',
    zIndex: 80,
    pointerEvents: 'none' as const,
    maxWidth: 'min(80%, 360px)',
  },
  toast: {
    pointerEvents: 'auto' as const,
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    gap: 'clamp(8px, 0.5vw, 11px)',
    alignItems: 'flex-start',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(11px, 0.75vw, 14px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderLeftWidth: 3,
    borderRadius: theme.radius.sm,
    boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
    animation: 'toast-in 220ms cubic-bezier(0.22, 1, 0.36, 1)',
    minWidth: 'clamp(200px, 17vw, 280px)',
    maxWidth: '100%',
  },
  toastLeaving: {
    animation: 'toast-out 180ms cubic-bezier(0.4, 0, 1, 1) forwards',
  },
  icon: {
    width: 'clamp(18px, 1vw, 22px)',
    height: 'clamp(18px, 1vw, 22px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 1,
  },
  title: {
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    fontWeight: 700,
    color: theme.white,
    lineHeight: 1.2,
  },
  detail: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    marginTop: 2,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
}))

export default function Toaster() {
  const { classes, cx, theme } = useStyles()
  const [toasts, setToasts] = useState<(Toast & { leaving?: boolean })[]>([])

  useEffect(() => {
    const handler = (t: Toast, ttl: number) => {
      setToasts((prev) => [...prev, t])
      window.setTimeout(() => {
        setToasts((prev) => prev.map((x) => (x.id === t.id ? { ...x, leaving: true } : x)))
      }, ttl)
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((x) => x.id !== t.id))
      }, ttl + 180)
    }
    listeners.add(handler)
    return () => { listeners.delete(handler) }
  }, [])

  if (toasts.length === 0) return null

  return (
    <Box className={classes.stack}>
      {toasts.map((t) => {
        const color = TONE_COLOR[t.tone]
        return (
          <Box
            key={t.id}
            className={cx(classes.toast, t.leaving && classes.toastLeaving)}
            sx={{ borderLeftColor: theme.colors[color][5] }}
            onClick={() =>
              setToasts((prev) => prev.map((x) => (x.id === t.id ? { ...x, leaving: true } : x)))
            }
          >
            <Box className={classes.icon} sx={{ color: theme.colors[color][4] }}>
              {TONE_ICON[t.tone]}
            </Box>
            <Stack spacing={0}>
              <Text className={classes.title}>{t.title}</Text>
              {t.detail && <Text className={classes.detail}>{t.detail}</Text>}
            </Stack>
          </Box>
        )
      })}
    </Box>
  )
}
