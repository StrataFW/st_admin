
import { useEffect, useMemo, useState } from 'react'
import {
  Badge, Box, Group, Modal, Stack, Text, TextInput, UnstyledButton,
  createStyles,
} from '@mantine/core'
import { TbSearch, TbUser } from 'react-icons/tb'
import { useDataset } from '../datasets'

export interface PickablePlayer {
  id: number
  name: string
  stateId: string
  tier?: string
  ping?: number
}

interface Request {
  title?: string
  onPick: (player: PickablePlayer) => void
}

const listeners = new Set<(req: Request) => void>()

export function pickPlayer(onPick: (player: PickablePlayer) => void, title?: string) {
  listeners.forEach((fn) => fn({ onPick, title }))
}

const useStyles = createStyles((theme) => ({
  hint: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2] },
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: 10,
    padding: 'clamp(8px, 0.55vw, 12px) clamp(10px, 0.7vw, 14px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    cursor: 'pointer',
    '&:hover': { borderColor: theme.colors[theme.primaryColor][7], backgroundColor: theme.colors.dark[6] },
  },
  avatar: {
    width: 'clamp(28px, 1.6vw, 36px)',
    height: 'clamp(28px, 1.6vw, 36px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[6],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: theme.colors.dark[1],
  },
  name: { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600, color: theme.white },
  meta: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], fontFamily: 'monospace' },
  empty: {
    padding: 'clamp(20px, 1.6vw, 36px)',
    border: `1px dashed ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    textAlign: 'center' as const,
    color: theme.colors.dark[3],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
}))

export default function PlayerPickerHost() {
  const { classes } = useStyles()
  const { rows: online } = useDataset<PickablePlayer>('players')
  const [req, setReq] = useState<Request | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const handler = (r: Request) => {
      setQuery('')
      setReq(r)
    }
    listeners.add(handler)
    return () => { listeners.delete(handler) }
  }, [])

  const visible = useMemo(() => {
    if (!req) return []
    const q = query.trim().toLowerCase()
    if (!q) return online
    return online.filter(
      (p) => p.name.toLowerCase().includes(q) || p.stateId.toLowerCase().includes(q),
    )
  }, [query, req, online])

  if (!req) return null

  const close = () => setReq(null)

  return (
    <Modal
      opened
      onClose={close}
      title={req.title ?? 'Pick a player'}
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
        title: { fontWeight: 700, fontSize: 'clamp(13px, 0.7vw, 15px)', color: t.white },
      })}
    >
      <Stack spacing="sm">
        <TextInput
          icon={<TbSearch />}
          placeholder="Search by name or state ID"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
          autoFocus
        />
        <Text className={classes.hint}>
          {visible.length} of {online.length} online
        </Text>

        {visible.length === 0 && <Box className={classes.empty}>No matches</Box>}

        {visible.map((p) => (
          <UnstyledButton
            key={p.id}
            className={classes.row}
            onClick={() => { req.onPick(p); close() }}
          >
            <Box className={classes.avatar}><TbUser /></Box>
            <Stack spacing={2}>
              <Group spacing={6}>
                <Text className={classes.name}>{p.name}</Text>
                {p.tier && <Badge color="blue" size="xs">{p.tier.replace('group.', '')}</Badge>}
              </Group>
              <Text className={classes.meta}>{p.stateId} · {p.ping ?? '—'}ms</Text>
            </Stack>
            <Text className={classes.meta}>pick</Text>
          </UnstyledButton>
        ))}
      </Stack>
    </Modal>
  )
}
