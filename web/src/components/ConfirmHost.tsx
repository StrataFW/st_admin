
import { useEffect, useState } from 'react'
import {
  Box, Button, Group, Modal, NumberInput, Select, Stack, Text, Textarea,
  createStyles,
} from '@mantine/core'
import { TbAlertTriangle } from 'react-icons/tb'

export type ConfirmTone = 'destructive' | 'caution' | 'neutral'

interface DurationField {

  units: Array<'minutes' | 'hours' | 'days' | 'permanent'>
  defaultValue?: number
  defaultUnit?: 'minutes' | 'hours' | 'days' | 'permanent'
}

interface ReasonField {
  required?: boolean
  placeholder?: string

  maxLength?: number
}

export interface ConfirmRequest {
  title: string
  body?: string

  reason?: ReasonField

  duration?: DurationField
  confirmText: string
  cancelText?: string
  tone?: ConfirmTone
  onConfirm: (result: { reason?: string; durationMinutes?: number }) => void
}

const listeners = new Set<(req: ConfirmRequest) => void>()

export function confirm(req: ConfirmRequest) {
  listeners.forEach((fn) => fn(req))
}

const TONE_COLOR: Record<ConfirmTone, string> = {
  destructive: 'red',
  caution:     'orange',
  neutral:     'blue',
}

const useStyles = createStyles((theme) => ({
  bodyText: { color: theme.colors.dark[1], fontSize: 'clamp(11px, 0.6vw, 13px)' },
  warnRow: {
    display: 'flex',
    gap: 10,
    alignItems: 'center',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.fn.rgba(theme.colors.red[9], 0.18),
    border: `1px solid ${theme.colors.red[8]}`,
    borderRadius: theme.radius.sm,
    color: theme.colors.red[2],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
  },
  durationRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 8,
  },
}))

function toMinutes(value: number | undefined, unit: 'minutes' | 'hours' | 'days' | 'permanent'): number | undefined {
  if (unit === 'permanent') return -1
  if (value === undefined) return undefined
  if (unit === 'minutes') return value
  if (unit === 'hours')   return value * 60
  if (unit === 'days')    return value * 60 * 24
  return undefined
}

export default function ConfirmHost() {
  const { classes } = useStyles()
  const [req, setReq] = useState<ConfirmRequest | null>(null)
  const [reason, setReason] = useState('')
  const [durValue, setDurValue] = useState<number | undefined>(undefined)
  const [durUnit, setDurUnit] = useState<'minutes' | 'hours' | 'days' | 'permanent'>('hours')

  useEffect(() => {
    const handler = (r: ConfirmRequest) => {
      setReason('')
      setDurValue(r.duration?.defaultValue)
      setDurUnit(r.duration?.defaultUnit ?? 'hours')
      setReq(r)
    }
    listeners.add(handler)
    return () => { listeners.delete(handler) }
  }, [])

  if (!req) return null

  const tone = req.tone ?? 'destructive'
  const reasonInvalid = req.reason?.required && reason.trim() === ''
  const durationInvalid =
    req.duration && durUnit !== 'permanent' && (durValue === undefined || durValue <= 0)

  const close = () => setReq(null)

  return (
    <Modal
      opened
      onClose={close}
      title={req.title}
      centered
      withinPortal={false}
      transition="pop"
      transitionDuration={160}
      size="sm"
      styles={(t) => ({
        modal: {
          backgroundColor: t.colors.dark[8],
          border: `1px solid ${t.colors.dark[5]}`,
        },
        header: { paddingBottom: 8 },
        title: { fontWeight: 700, fontSize: 'clamp(13px, 0.7vw, 15px)', color: t.white },
      })}
    >
      <Stack spacing="sm">
        {tone === 'destructive' && (
          <Box className={classes.warnRow}>
            <TbAlertTriangle size={16} />
            <Text>This action cannot be undone.</Text>
          </Box>
        )}

        {req.body && <Text className={classes.bodyText}>{req.body}</Text>}

        {req.reason && (
          <Textarea
            placeholder={req.reason.placeholder ?? 'Reason…'}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            maxLength={req.reason.maxLength ?? 500}
            minRows={2}
            autosize
          />
        )}

        {req.duration && (
          <Box className={classes.durationRow}>
            <NumberInput
              placeholder="Duration"
              value={durValue}
              onChange={(v) => setDurValue(typeof v === 'number' ? v : undefined)}
              min={1}
              max={9999}
              disabled={durUnit === 'permanent'}
            />
            <Select
              value={durUnit}
              onChange={(v) => v && setDurUnit(v as typeof durUnit)}
              data={req.duration.units.map((u) => ({
                value: u,
                label: u === 'permanent' ? 'Permanent' : u.charAt(0).toUpperCase() + u.slice(1),
              }))}
            />
          </Box>
        )}

        <Group position="right" spacing={6} mt={6}>
          <Button size="xs" variant="subtle" color="gray" onClick={close}>
            {req.cancelText ?? 'Cancel'}
          </Button>
          <Button
            size="xs"
            variant="light"
            color={TONE_COLOR[tone]}
            disabled={Boolean(reasonInvalid) || Boolean(durationInvalid)}
            onClick={() => {
              req.onConfirm({
                reason: req.reason ? reason.trim() : undefined,
                durationMinutes: req.duration ? toMinutes(durValue, durUnit) : undefined,
              })
              close()
            }}
          >
            {req.confirmText}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
