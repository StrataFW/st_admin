import { useMemo, useState } from 'react'
import { Badge, Box, Button, Group, SegmentedControl, Stack, Switch, Text, TextInput, createStyles } from '@mantine/core'
import { TbSearch, TbDownload, TbTrash, TbPlayerPause, TbPlayerPlay } from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act, confirmAct } from '../nui'
import { PERMS } from '../permissions'
import { useDataset } from '../datasets'

type Level = 'debug' | 'info' | 'warn' | 'error'
type Filter = 'all' | Level

interface LogEntry {
  ts: string
  level: Level
  resource: string
  message: string
  ctx?: string
}

const LEVEL_COLOR: Record<Level, string> = { debug: 'gray', info: 'blue', warn: 'yellow', error: 'red' }

const useStyles = createStyles((theme) => ({
  toolbar: { display: 'flex', flexDirection: 'column', gap: 'clamp(8px, 0.55vw, 12px)' },
  card: {
    flex: 1,
    minHeight: 0,
    backgroundColor: theme.colors.dark[9],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto auto 1fr',
    alignItems: 'baseline',
    columnGap: 'clamp(8px, 0.6vw, 12px)',
    rowGap: 4,
    padding: 'clamp(6px, 0.4vw, 9px) clamp(10px, 0.7vw, 14px)',
    borderBottom: `1px solid ${theme.colors.dark[7]}`,
    fontFamily: 'monospace',
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    '&:last-of-type': { borderBottom: 'none' },
  },
  time: { color: theme.colors.dark[3], fontVariantNumeric: 'tabular-nums' },
  resource: {
    color: theme.colors[theme.primaryColor][4],
    gridColumn: '1 / -1',
    fontSize: 'clamp(9px, 0.5vw, 11px)',
    letterSpacing: '0.04em',
    textTransform: 'uppercase' as const,
  },
  message: { color: theme.white },
  ctx: { color: theme.colors.dark[3], marginTop: 2 },
  status: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 'clamp(6px, 0.4vw, 10px) clamp(10px, 0.7vw, 14px)',
    borderBottom: `1px solid ${theme.colors.dark[7]}`,
    backgroundColor: theme.colors.dark[8],
  },
}))

export default function Logs() {
  const { classes } = useStyles()
  const { rows } = useDataset<LogEntry>('logs')
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const [live, setLive] = useState(true)
  const [wrap, setWrap] = useState(true)

  const visible = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return rows.filter((e) =>
      (filter === 'all' || e.level === filter) &&
      (!ql || e.message.toLowerCase().includes(ql) || e.resource.toLowerCase().includes(ql) || (e.ctx?.toLowerCase().includes(ql) ?? false)),
    )
  }, [rows, filter, q])

  return (
    <PageShell title="Logs" subtitle="Live tail of st_log output across every resource">
      <Box className={classes.toolbar}>
        <SegmentedControl
          fullWidth
          value={filter}
          onChange={(v) => setFilter(v as Filter)}
          data={[
            { label: 'All',   value: 'all' },
            { label: 'Debug', value: 'debug' },
            { label: 'Info',  value: 'info' },
            { label: 'Warn',  value: 'warn' },
            { label: 'Error', value: 'error' },
          ]}
        />
        <Group spacing="sm" grow>
          <TextInput
            icon={<TbSearch />}
            placeholder="Filter by message, resource, or context"
            value={q}
            onChange={(e) => setQ(e.currentTarget.value)}
          />
        </Group>
        <Group spacing="lg">
          <Switch label="Live tail"  checked={live} onChange={(e) => setLive(e.currentTarget.checked)} />
          <Switch label="Wrap lines" checked={wrap} onChange={(e) => setWrap(e.currentTarget.checked)} />
        </Group>
      </Box>

      <Box className={classes.card}>
        <Box className={classes.status}>
          <Group spacing={8}>
            <Badge color={live ? 'teal' : 'gray'} variant="light">
              {live ? 'LIVE' : 'PAUSED'}
            </Badge>
            <Text sx={{ fontSize: 'clamp(10px, 0.55vw, 12px)', color: 'inherit' }}>
              {visible.length} entries
            </Text>
          </Group>
          <Group spacing={4}>
            <Button size="xs" variant="subtle" color="gray" leftIcon={live ? <TbPlayerPause /> : <TbPlayerPlay />} onClick={() => setLive(!live)}>
              {live ? 'Pause' : 'Resume'}
            </Button>
            <Button size="xs" variant="subtle" color="gray" leftIcon={<TbDownload />}
              onClick={() => act({ perm: PERMS.system.logs.export, label: 'Export started', tone: 'pending' })}>
              Export
            </Button>
            <Button size="xs" variant="subtle" color="red"  leftIcon={<TbTrash />}
              onClick={() => confirmAct({
                perm: PERMS.system.logs.clear, label: 'Buffer cleared', tone: 'destructive',
                confirm: {
                  title: 'Clear log buffer?',
                  body: 'The on-server tail buffer is wiped. Persisted log files on disk are unaffected.',
                  confirmText: 'Clear', tone: 'destructive',
                },
              })}>
              Clear
            </Button>
          </Group>
        </Box>
        <Box sx={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
          {visible.map((e, i) => (
            <Box key={i} className={classes.row}>
              <Text className={classes.time}>{e.ts}</Text>
              <Badge size="xs" color={LEVEL_COLOR[e.level]} variant={e.level === 'error' ? 'filled' : 'light'} sx={{ minWidth: 56 }}>
                {e.level}
              </Badge>
              <Stack spacing={2} sx={{ minWidth: 0 }}>
                <Text className={classes.message} sx={{ whiteSpace: wrap ? 'pre-wrap' : 'nowrap', overflow: wrap ? 'visible' : 'hidden', textOverflow: 'ellipsis' }}>
                  {e.message}
                </Text>
                {e.ctx && <Text className={classes.ctx}>{e.ctx}</Text>}
              </Stack>
              <Text className={classes.resource}>{e.resource}</Text>
            </Box>
          ))}
        </Box>
      </Box>
    </PageShell>
  )
}
