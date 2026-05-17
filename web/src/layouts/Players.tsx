import { useMemo, useState } from 'react'
import {
  Badge, Box, Button, Group, SegmentedControl, Select, Stack, Text, TextInput,
  createStyles,
} from '@mantine/core'
import {
  TbSearch, TbUser, TbCircleDot, TbCircleOff, TbHammer, TbClockHour4,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import PlayerDetail from './PlayerDetail'
import { confirmAct } from '../nui'
import { PERMS } from '../permissions'
import { useDataset } from '../datasets'

type Status = 'online' | 'offline' | 'banned'

export interface Player {
  id: number
  name: string
  stateId: string
  charId?: number
  userId?: number
  status: Status
  tier?: string
  ping?: number

  timeLabel?: string
  playtime?: string
  banReason?: string
  banExpires?: string
  joinedAt?: number
}

const STATUS_META: Record<Status | 'all', { label: string; color: string; icon: React.ReactNode }> = {
  all:     { label: 'All',     color: 'gray',  icon: <TbUser /> },
  online:  { label: 'Online',  color: 'teal',  icon: <TbCircleDot /> },
  offline: { label: 'Offline', color: 'gray',  icon: <TbCircleOff /> },
  banned:  { label: 'Banned',  color: 'red',   icon: <TbHammer /> },
}

type SortKey = 'recent' | 'name' | 'stateId' | 'playtime'

const useStyles = createStyles((theme) => ({
  toolbar: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(8px, 0.55vw, 12px)',
  },
  toolbarRow: {
    display: 'flex',
    gap: 'clamp(8px, 0.55vw, 12px)',
    flexWrap: 'wrap',
  },
  countChip: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
  },
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: 'clamp(10px, 0.7vw, 16px)',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(10px, 0.7vw, 14px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    transition: 'border-color 120ms, background-color 120ms, transform 120ms',
    cursor: 'pointer',
    '&:hover': {
      borderColor: theme.colors.dark[4],
      backgroundColor: theme.colors.dark[6],
    },
    '&:active': { transform: 'translateY(1px)' },
  },
  avatar: {
    width: 'clamp(30px, 1.8vw, 40px)',
    height: 'clamp(30px, 1.8vw, 40px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[6],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: theme.colors.dark[1],
    position: 'relative',
  },
  statusDot: {
    position: 'absolute' as const,
    bottom: -2,
    right: -2,
    width: 'clamp(8px, 0.55vw, 11px)',
    height: 'clamp(8px, 0.55vw, 11px)',
    borderRadius: '50%',
    border: `2px solid ${theme.colors.dark[7]}`,
  },
  name: {
    fontSize: 'clamp(12px, 0.65vw, 14px)',
    fontWeight: 600,
    color: theme.white,
    lineHeight: 1.1,
  },
  meta: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    marginTop: 2,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  emptyState: {
    padding: 'clamp(28px, 2.5vw, 56px)',
    border: `1px dashed ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    textAlign: 'center' as const,
    color: theme.colors.dark[3],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
  banDetail: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.red[4],
  },
}))

export default function Players() {
  const { classes } = useStyles()
  const { rows } = useDataset<Player>('players')
  const [filter, setFilter] = useState<Status | 'all'>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('recent')
  const [openId, setOpenId] = useState<number | null>(null)

  const counts = useMemo(() => ({
    all:     rows.length,
    online:  rows.filter((p) => p.status === 'online').length,
    offline: rows.filter((p) => p.status === 'offline').length,
    banned:  rows.filter((p) => p.status === 'banned').length,
  }), [rows])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = rows.filter((p) => filter === 'all' || p.status === filter)
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || p.stateId.toLowerCase().includes(q))
    switch (sort) {
      case 'name':     list = [...list].sort((a, b) => a.name.localeCompare(b.name)); break
      case 'stateId':  list = [...list].sort((a, b) => a.stateId.localeCompare(b.stateId)); break
      case 'playtime': list = [...list].sort((a, b) => parseInt(b.playtime ?? '0') - parseInt(a.playtime ?? '0')); break
      case 'recent':   break
    }
    return list
  }, [rows, filter, query, sort])

  const openedPlayer = openId !== null ? rows.find((p) => p.id === openId) ?? null : null
  if (openedPlayer) {
    return <PlayerDetail player={openedPlayer} onBack={() => setOpenId(null)} />
  }

  return (
    <PageShell title="Players" subtitle={`Browse characters across the server`}>
      <Box className={classes.toolbar}>
        <SegmentedControl
          fullWidth
          value={filter}
          onChange={(v) => setFilter(v as Status | 'all')}
          data={[
            { label: `All · ${counts.all}`,         value: 'all' },
            { label: `Online · ${counts.online}`,   value: 'online' },
            { label: `Offline · ${counts.offline}`, value: 'offline' },
            { label: `Banned · ${counts.banned}`,   value: 'banned' },
          ]}
        />
        <Box className={classes.toolbarRow}>
          <TextInput
            icon={<TbSearch />}
            placeholder="Search by name or state ID"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            sx={{ flex: 1, minWidth: 180 }}
          />
          <Select
            value={sort}
            onChange={(v) => v && setSort(v as SortKey)}
            data={[
              { label: 'Recently active', value: 'recent' },
              { label: 'Name (A → Z)',    value: 'name' },
              { label: 'State ID',        value: 'stateId' },
              { label: 'Playtime',        value: 'playtime' },
            ]}
            sx={{ width: 180 }}
          />
        </Box>
      </Box>

      <Text className={classes.countChip}>{visible.length} result{visible.length === 1 ? '' : 's'}</Text>

      {visible.length === 0 && (
        <Box className={classes.emptyState}>No players match those filters</Box>
      )}

      {visible.map((p) => {
        const meta = STATUS_META[p.status]
        return (
          <Box
            key={p.id}
            className={classes.row}
            onClick={() => setOpenId(p.id)}
            style={{ cursor: 'pointer' }}
          >
            <Box className={classes.avatar}>
              <TbUser />
              <Box
                className={classes.statusDot}
                sx={(t) => ({ backgroundColor: t.colors[meta.color][5] })}
              />
            </Box>

            <Stack spacing={0} sx={{ minWidth: 0 }}>
              <Group spacing={6} sx={{ minWidth: 0 }}>
                <Text className={classes.name}>{p.name}</Text>
                {p.tier && <Badge color="blue" size="xs">{p.tier.replace('group.', '')}</Badge>}
                <Badge color={meta.color} size="xs" variant={p.status === 'online' ? 'filled' : 'light'}>
                  {meta.label}
                </Badge>
              </Group>
              <Box className={classes.meta}>
                <Text component="span">{p.stateId || '—'}</Text>
                {p.timeLabel && (
                  <>
                    <Text component="span" c="dark.4">·</Text>
                    <TbClockHour4 size={12} />
                    <Text component="span">{p.timeLabel}</Text>
                  </>
                )}
                {p.status === 'online' && p.ping !== undefined && (
                  <>
                    <Text component="span" c="dark.4">·</Text>
                    <Text component="span">{p.ping}ms</Text>
                  </>
                )}
                {p.playtime && (
                  <>
                    <Text component="span" c="dark.4">·</Text>
                    <Text component="span">{p.playtime} total</Text>
                  </>
                )}
              </Box>
              {p.status === 'banned' && p.banReason && (
                <Text className={classes.banDetail} mt={4}>
                  {p.banReason} · expires {p.banExpires}
                </Text>
              )}
            </Stack>

            <PlayerActions player={p} />
          </Box>
        )
      })}
    </PageShell>
  )
}

function PlayerActions({ player }: { player: Player }) {
  const stop = (e: React.MouseEvent) => e.stopPropagation()
  if (player.status === 'online') {
    return (
      <Group spacing={6} noWrap onClick={stop}>
        <Button size="xs" variant="light" color="red"
          onClick={() => confirmAct({
            perm: PERMS.players.kick, label: 'Kicked', detail: player.name, tone: 'destructive', payload: { id: player.id },
            confirm: {
              title: `Kick ${player.name}?`,
              body: 'They will be disconnected immediately.',
              confirmText: 'Kick',
              tone: 'caution',
              reason: { required: true, placeholder: 'Reason shown to the player', maxLength: 200 },
            },
          })}>
          Kick
        </Button>
      </Group>
    )
  }
  if (player.status === 'offline') {
    return (
      <Group spacing={6} noWrap onClick={stop}>
        <Button size="xs" variant="light" color="red"
          onClick={() => confirmAct({
            perm: PERMS.players.ban, label: 'Banned', detail: player.name, tone: 'destructive', payload: { id: player.id },
            confirm: {
              title: `Ban ${player.name}?`,
              body: 'They cannot rejoin until the ban expires.',
              confirmText: 'Ban',
              tone: 'destructive',
              reason: { required: true, placeholder: 'Reason logged + shown on rejection', maxLength: 500 },
              duration: { units: ['hours', 'days', 'permanent'], defaultValue: 24, defaultUnit: 'hours' },
            },
          })}>
          Ban
        </Button>
      </Group>
    )
  }
  return (
    <Group spacing={6} noWrap onClick={stop}>
      <Button size="xs" variant="light" color="teal"
        onClick={() => confirmAct({
          perm: PERMS.players.unban, label: 'Unbanned', detail: player.name, tone: 'success', payload: { id: player.id },
          confirm: {
            title: `Unban ${player.name}?`,
            body: 'They can rejoin immediately.',
            confirmText: 'Unban',
            tone: 'neutral',
          },
        })}>
        Unban
      </Button>
    </Group>
  )
}
