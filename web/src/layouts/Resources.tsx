import { useMemo, useState } from 'react'
import { Badge, Box, Button, Group, SegmentedControl, Stack, Text, TextInput, createStyles } from '@mantine/core'
import {
  TbSearch, TbServer2, TbCircleDot, TbCircleOff, TbRefresh,
  TbPlayerPlay, TbPlayerStop,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act, confirmAct } from '../nui'
import { PERMS } from '../permissions'
import { useDataset } from '../datasets'

type State = 'started' | 'stopped' | 'starting' | 'stopping' | 'uninitialized' | 'unknown'
type Filter = 'all' | 'started' | 'stopped'
type Category = 'strata' | 'ox' | 'vendor' | 'graphics' | 'other'

interface Resource {
  name: string
  state: State
  version?: string
}

function categoryOf(name: string): Category {
  if (name.startsWith('st_')) return 'strata'
  if (name.startsWith('ox') || name === 'oxmysql') return 'ox'
  if (name === 'CoreFX' || name.toLowerCase().includes('shader') || name.toLowerCase().includes('graphic')) return 'graphics'
  if (name === 'pma-voice' || name === 'npwd' || name === 'screenshot-basic' || name === 'sessionmanager' || name === 'chat') return 'vendor'
  return 'other'
}

const CAT_COLOR: Record<Category, string> = { strata: 'blue', ox: 'cyan', vendor: 'gray', graphics: 'violet', other: 'dark' }

const useStyles = createStyles((theme) => ({
  toolbar: { display: 'flex', flexDirection: 'column', gap: 'clamp(8px, 0.55vw, 12px)' },
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr auto',
    alignItems: 'center',
    gap: 'clamp(10px, 0.7vw, 16px)',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(10px, 0.7vw, 14px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    '&:hover': { borderColor: theme.colors.dark[4], backgroundColor: theme.colors.dark[6] },
  },
  icon: {
    width: 'clamp(30px, 1.7vw, 38px)',
    height: 'clamp(30px, 1.7vw, 38px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[6],
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: theme.colors.dark[1],
  },
  name: { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600, color: theme.white, fontFamily: 'monospace' },
  meta: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], marginTop: 2 },
}))

export default function Resources() {
  const { classes, theme } = useStyles()
  const { rows } = useDataset<Resource>('resources')
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')

  const counts = useMemo(() => ({
    all:     rows.length,
    started: rows.filter((r) => r.state === 'started').length,
    stopped: rows.filter((r) => r.state !== 'started').length,
  }), [rows])

  const visible = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (filter === 'started' && r.state !== 'started') return false
      if (filter === 'stopped' && r.state === 'started') return false
      if (ql && !r.name.toLowerCase().includes(ql)) return false
      return true
    })
  }, [rows, filter, q])

  return (
    <PageShell title="Resources" subtitle="Inspect, restart, or toggle any running resource">
      <Box className={classes.toolbar}>
        <SegmentedControl
          fullWidth
          value={filter}
          onChange={(v) => setFilter(v as Filter)}
          data={[
            { label: `All · ${counts.all}`,         value: 'all' },
            { label: `Started · ${counts.started}`, value: 'started' },
            { label: `Stopped · ${counts.stopped}`, value: 'stopped' },
          ]}
        />
        <TextInput
          icon={<TbSearch />}
          placeholder="Search by resource name"
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
        />
      </Box>

      {visible.map((r) => (
        <Box key={r.name} className={classes.row}>
          <Box className={classes.icon}><TbServer2 /></Box>
          <Stack spacing={2}>
            <Group spacing={6}>
              <Text className={classes.name}>{r.name}</Text>
              <Badge size="xs" color={CAT_COLOR[categoryOf(r.name)]} variant="light">{categoryOf(r.name)}</Badge>
              <Badge
                size="xs"
                color={r.state === 'started' ? 'teal' : 'gray'}
                variant={r.state === 'started' ? 'filled' : 'light'}
                leftSection={r.state === 'started' ? <TbCircleDot size={9} /> : <TbCircleOff size={9} />}
              >
                {r.state}
              </Badge>
            </Group>
            <Text className={classes.meta}>
              {r.version ? <>v{r.version}</> : '—'}
            </Text>
          </Stack>
          <Group spacing={6} noWrap>
            {r.state === 'started' ? (
              <>
                <Button size="xs" variant="subtle" color="gray" leftIcon={<TbRefresh />}
                  onClick={() => act({ perm: PERMS.system.resources.restart, label: 'Restarted', detail: r.name, tone: 'pending', payload: { name: r.name } })}>
                  Restart
                </Button>
                <Button size="xs" variant="light"  color="red"  leftIcon={<TbPlayerStop />}
                  onClick={() => confirmAct({
                    perm: PERMS.system.resources.stop, label: 'Stopped', detail: r.name, tone: 'destructive', payload: { name: r.name },
                    confirm: {
                      title: `Stop ${r.name}?`,
                      body: 'Any player relying on this resource will lose its features until it restarts.',
                      confirmText: 'Stop', tone: 'destructive',
                    },
                  })}>
                  Stop
                </Button>
              </>
            ) : (
              <Button size="xs" variant="light" color="teal" leftIcon={<TbPlayerPlay />}
                onClick={() => act({ perm: PERMS.system.resources.start, label: 'Started', detail: r.name, payload: { name: r.name } })}>
                Start
              </Button>
            )}
          </Group>
        </Box>
      ))}

      <Group position="right" mt="sm">
        <Button variant="subtle" color="gray" leftIcon={<TbRefresh />} sx={{ color: theme.colors.dark[1] }}
          onClick={() => act({ perm: PERMS.system.resources.view, label: 'List refreshed', tone: 'info' })}>
          Refresh list
        </Button>
      </Group>
    </PageShell>
  )
}
