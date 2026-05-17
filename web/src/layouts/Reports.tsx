import { useMemo, useState } from 'react'
import {
  Badge, Box, Button, Group, SegmentedControl, Text, TextInput,
  createStyles,
} from '@mantine/core'
import {
  TbSearch, TbFlag, TbHandClick, TbCheck, TbTrash, TbRefresh,
  TbAlertTriangle, TbBug, TbMessage, TbUserExclamation,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act, confirmAct } from '../nui'
import { PERMS, usePermissions } from '../permissions'
import { useDataset, relTime } from '../datasets'

type ReportStatus = 'open' | 'claimed' | 'resolved'
type ReportCategory = 'gameplay' | 'bug' | 'other' | 'staff'
type Filter = 'open' | 'claimed' | 'resolved' | 'all'

interface ReportRow {
  id: number
  reporter: string
  reporter_sid?: string
  body: string
  state: ReportStatus
  claimed_by?: string
  resolved_by?: string
  resolution?: string
  created_at?: string
}

interface Report {
  id: number
  category: ReportCategory
  status: ReportStatus
  reporter: { stateId: string; name: string }
  reported?: { stateId: string; name: string }
  title: string
  body: string
  timeLabel: string
  claimedBy?: string
}

function toReport(r: ReportRow): Report {
  const firstLine = (r.body ?? '').split('\n')[0]?.trim() || '(no body)'
  return {
    id: r.id,
    category: 'other',
    status: r.state ?? 'open',
    reporter: { stateId: r.reporter_sid ?? '', name: r.reporter ?? 'unknown' },
    reported: undefined,
    title: firstLine.length > 80 ? firstLine.slice(0, 80) + '…' : firstLine,
    body: r.body ?? '',
    timeLabel: relTime(r.created_at),
    claimedBy: r.claimed_by ?? r.resolved_by,
  }
}

const CATEGORY_META: Record<ReportCategory, { color: string; label: string; icon: React.ReactNode }> = {
  gameplay: { color: 'orange', label: 'Gameplay', icon: <TbUserExclamation /> },
  bug:      { color: 'violet', label: 'Bug',      icon: <TbBug /> },
  other:    { color: 'gray',   label: 'Other',    icon: <TbMessage /> },
  staff:    { color: 'red',    label: 'Staff',    icon: <TbAlertTriangle /> },
}

const STATUS_COLOR: Record<ReportStatus, string> = {
  open:     'red',
  claimed:  'yellow',
  resolved: 'teal',
}

const useStyles = createStyles((theme) => ({
  toolbar: { display: 'flex', flexDirection: 'column', gap: 'clamp(8px, 0.55vw, 12px)' },
  countChip: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
  },
  card: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(12px, 0.85vw, 16px) clamp(14px, 1vw, 18px)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(8px, 0.55vw, 10px)',
  },
  cardClaimed: {
    borderColor: theme.colors.yellow[7],
  },
  cardResolved: {
    opacity: 0.7,
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  title: { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 700, color: theme.white },
  body:  { fontSize: 'clamp(11px, 0.6vw, 13px)',  color: theme.colors.dark[0], lineHeight: 1.5 },
  meta: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  dot: { color: theme.colors.dark[4], padding: '0 2px' },
  empty: {
    padding: 'clamp(28px, 2.5vw, 56px)',
    border: `1px dashed ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    textAlign: 'center' as const,
    color: theme.colors.dark[3],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
}))

export default function Reports() {
  const { classes, cx, theme } = useStyles()
  const { has } = usePermissions()
  const { rows: rawRows } = useDataset<ReportRow>('reports')
  const [filter, setFilter] = useState<Filter>('open')
  const [query, setQuery] = useState('')

  const reports = useMemo(() => rawRows.map(toReport), [rawRows])

  const counts = useMemo(() => ({
    open:     reports.filter((r) => r.status === 'open').length,
    claimed:  reports.filter((r) => r.status === 'claimed').length,
    resolved: reports.filter((r) => r.status === 'resolved').length,
    all:      reports.length,
  }), [reports])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = reports.filter((r) => filter === 'all' || r.status === filter)
    if (q) list = list.filter((r) =>
      r.title.toLowerCase().includes(q) ||
      r.body.toLowerCase().includes(q) ||
      r.reporter.name.toLowerCase().includes(q) ||
      r.reported?.name.toLowerCase().includes(q),
    )
    return list.sort((a, b) => {
      const order: Record<ReportStatus, number> = { open: 0, claimed: 1, resolved: 2 }
      return order[a.status] - order[b.status]
    })
  }, [filter, query])

  return (
    <PageShell title="Reports" subtitle="Triage queue — claim what you're working, resolve when done">
      <Box className={classes.toolbar}>
        <SegmentedControl
          fullWidth
          value={filter}
          onChange={(v) => setFilter(v as Filter)}
          data={[
            { label: `Open · ${counts.open}`,         value: 'open' },
            { label: `Claimed · ${counts.claimed}`,   value: 'claimed' },
            { label: `Resolved · ${counts.resolved}`, value: 'resolved' },
            { label: `All · ${counts.all}`,           value: 'all' },
          ]}
        />
        <Group spacing="sm" grow>
          <TextInput
            icon={<TbSearch />}
            placeholder="Search by title, body, or player name"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            sx={{ flex: 1 }}
          />
        </Group>
        <Group position="apart">
          <Text className={classes.countChip}>
            {visible.length} result{visible.length === 1 ? '' : 's'}
          </Text>
          <Button
            size="xs"
            variant="subtle"
            color="gray"
            leftIcon={<TbRefresh />}
            onClick={() => act({ perm: PERMS.reports.view, label: 'Reports refreshed', tone: 'info' })}
          >
            Refresh
          </Button>
        </Group>
      </Box>

      {visible.length === 0 && (
        <Box className={classes.empty}>No reports match those filters</Box>
      )}

      {visible.map((r) => {
        const cat = CATEGORY_META[r.category]
        return (
          <Box
            key={r.id}
            className={cx(
              classes.card,
              r.status === 'claimed'  && classes.cardClaimed,
              r.status === 'resolved' && classes.cardResolved,
            )}
          >
            <Box className={classes.head}>
              <Box sx={{ color: theme.colors[cat.color][4], display: 'flex', alignItems: 'center' }}>
                {cat.icon}
              </Box>
              <Text className={classes.title}>{r.title}</Text>
              <Badge size="xs" color={cat.color} variant="light">{cat.label}</Badge>
              <Badge size="xs" color={STATUS_COLOR[r.status]} variant={r.status === 'open' ? 'filled' : 'light'}>
                {r.status}
              </Badge>
              <Text className={classes.meta} sx={{ marginLeft: 'auto' }}>
                <TbFlag size={12} /> {r.timeLabel}
              </Text>
            </Box>

            <Text className={classes.body}>{r.body}</Text>

            <Box className={classes.meta}>
              <Text>Reporter:</Text>
              <Text sx={{ color: theme.white, fontWeight: 600 }}>{r.reporter.name}</Text>
              <Text sx={{ fontFamily: 'monospace' }}>{r.reporter.stateId}</Text>
              {r.reported && (
                <>
                  <Text className={classes.dot}>·</Text>
                  <Text>Reported:</Text>
                  <Text sx={{ color: theme.white, fontWeight: 600 }}>{r.reported.name}</Text>
                  <Text sx={{ fontFamily: 'monospace' }}>{r.reported.stateId}</Text>
                </>
              )}
              {r.claimedBy && (
                <>
                  <Text className={classes.dot}>·</Text>
                  <Text>Claimed by</Text>
                  <Text sx={{ color: theme.colors[theme.primaryColor][4], fontWeight: 600 }}>{r.claimedBy}</Text>
                </>
              )}
            </Box>

            <Group spacing={6} sx={{ flexWrap: 'wrap' }}>
              {r.status === 'open' && has(PERMS.reports.claim) && (
                <Button size="xs" variant="light" color="yellow" leftIcon={<TbHandClick />}
                  onClick={() => act({ perm: PERMS.reports.claim, label: 'Report claimed', detail: r.title, payload: { id: r.id } })}>
                  Claim
                </Button>
              )}
              {r.status !== 'resolved' && has(PERMS.reports.resolve) && (
                <Button size="xs" variant="light" color="teal" leftIcon={<TbCheck />}
                  onClick={() => act({ perm: PERMS.reports.resolve, label: 'Report resolved', detail: r.title, tone: 'success', payload: { id: r.id } })}>
                  Resolve
                </Button>
              )}
              {r.reported && (
                <Button size="xs" variant="subtle" color="gray">
                  Open reported player
                </Button>
              )}
              {has(PERMS.reports.delete) && (
                <Button size="xs" variant="subtle" color="red" leftIcon={<TbTrash />}
                  onClick={() => confirmAct({
                    perm: PERMS.reports.delete,
                    label: 'Report deleted',
                    detail: r.title,
                    tone: 'destructive',
                    payload: { id: r.id },
                    confirm: {
                      title: 'Delete report?',
                      body: 'The report and its history disappear. This is permanent.',
                      confirmText: 'Delete',
                      tone: 'destructive',
                    },
                  })}>
                  Delete
                </Button>
              )}
            </Group>
          </Box>
        )
      })}
    </PageShell>
  )
}
