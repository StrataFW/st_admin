import { Box, Group, Stack, Text, Badge, createStyles } from '@mantine/core'
import {
  TbUsers, TbShieldCheck, TbFlag, TbActivityHeartbeat,
  TbCircleFilled,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { useSettings } from '../settings'
import { useDataset, relTime } from '../datasets'

interface ActivityRow {
  kind: string
  message: string
  actor?: string
  ts?: string
}

interface DashboardData {
  players: number
  maxPlayers: number
  staffCount: number
  openReports: number
  uptimeSec: number
  activity: ActivityRow[]
}

const ACTIVITY_COLOR: Record<string, string> = {
  grant: 'teal', revoke: 'red', reset: 'orange',
  join: 'teal', leave: 'gray', kick: 'red', spawn: 'blue', restart: 'orange',
}

function fmtUptime(sec: number): string {
  if (!sec || sec < 0) return '—'
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

const useStyles = createStyles((theme) => ({
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))',
    gap: 'clamp(8px, 0.7vw, 14px)',
  },
  statCard: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(10px, 0.75vw, 16px) clamp(12px, 0.9vw, 18px)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(4px, 0.35vw, 8px)',
    transition: 'border-color 150ms, background-color 150ms',
    '&:hover': {
      borderColor: theme.colors.dark[4],
      backgroundColor: theme.colors.dark[6],
    },
  },
  statHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statLabel: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
    fontWeight: 600,
  },
  statIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 'clamp(20px, 1.1vw, 26px)',
    height: 'clamp(20px, 1.1vw, 26px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[6],
  },
  statValue: {
    fontSize: 'clamp(18px, 1.15vw, 24px)',
    fontWeight: 700,
    color: theme.white,
    lineHeight: 1.1,
    fontVariantNumeric: 'tabular-nums',
  },
  statDelta: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
  },
  sectionTitle: {
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    fontWeight: 700,
    paddingBottom: 6,
    borderBottom: `1px solid ${theme.colors.dark[5]}`,
  },
  activityCard: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    overflow: 'hidden',
  },
  activityRow: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr auto',
    alignItems: 'center',
    gap: 'clamp(8px, 0.6vw, 12px)',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(12px, 0.9vw, 16px)',
    borderBottom: `1px solid ${theme.colors.dark[6]}`,
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    '&:last-of-type': { borderBottom: 'none' },
  },
  activityMsg: { color: theme.colors.dark[0] },
  activityActor: {
    color: theme.colors[theme.primaryColor][4],
    fontWeight: 600,
  },
  activityTime: {
    color: theme.colors.dark[3],
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    fontVariantNumeric: 'tabular-nums',
  },
}))

export default function Dashboard() {
  const { classes } = useStyles()
  const { settings } = useSettings()
  const { rows } = useDataset<DashboardData>('dashboard')
  const data = rows[0]

  const stats = [
    { label: 'Players Online', value: data ? `${data.players} / ${data.maxPlayers}` : '—', icon: <TbUsers />, accent: 'blue' as const },
    { label: 'Staff Online',   value: data ? String(data.staffCount) : '—',                icon: <TbShieldCheck />, accent: 'teal' as const },
    { label: 'Open Reports',   value: data ? String(data.openReports) : '—',               icon: <TbFlag />, accent: 'orange' as const },
    { label: 'Server Uptime',  value: data ? fmtUptime(data.uptimeSec) : '—',              icon: <TbActivityHeartbeat />, accent: 'teal' as const },
  ]

  const activityRows = (data?.activity ?? []).slice(0, settings.activityRows)

  return (
    <PageShell title="Dashboard" subtitle="Live snapshot of server state">
      <Box className={classes.statGrid}>
        {stats.map((s) => (
          <Box key={s.label} className={classes.statCard}>
            <Box className={classes.statHead}>
              <Text className={classes.statLabel}>{s.label}</Text>
              <Box className={classes.statIcon} sx={(t) => ({ color: t.colors[s.accent][4] })}>
                {s.icon}
              </Box>
            </Box>
            <Text className={classes.statValue}>{s.value}</Text>
          </Box>
        ))}
      </Box>

      <Text className={classes.sectionTitle}>Recent Activity</Text>
      <Box className={classes.activityCard}>
        {activityRows.length === 0 && (
          <Box sx={(t) => ({ padding: 'clamp(12px, 0.8vw, 18px)', color: t.colors.dark[3], fontSize: 'clamp(11px, 0.6vw, 13px)' })}>
            No recent activity
          </Box>
        )}
        {activityRows.map((row, i) => (
          <Box key={i} className={classes.activityRow}>
            <Badge
              size="xs"
              variant="dot"
              color={ACTIVITY_COLOR[row.kind] ?? 'gray'}
              styles={{ root: { textTransform: 'uppercase', minWidth: 64 } }}
            >
              {row.kind}
            </Badge>
            <Group spacing={6} sx={{ minWidth: 0 }}>
              {row.actor && <Text className={classes.activityActor}>{row.actor}</Text>}
              <Text className={classes.activityMsg}>{row.message}</Text>
            </Group>
            <Text className={classes.activityTime}>{relTime(row.ts)}</Text>
          </Box>
        ))}
      </Box>

      <Text className={classes.sectionTitle}>System health</Text>
      <Box className={classes.activityCard}>
        <StatusRow label="Players" state={data && data.players > 0 ? 'ok' : 'idle'} detail={data ? `${data.players} of ${data.maxPlayers}` : '—'} />
        <StatusRow label="Staff coverage" state={data && data.staffCount > 0 ? 'ok' : 'warn'} detail={data ? `${data.staffCount} on duty` : '—'} />
        <StatusRow label="Open reports" state={data && data.openReports === 0 ? 'ok' : data && data.openReports > 5 ? 'warn' : 'idle'} detail={data ? `${data.openReports} unclaimed` : '—'} />
        <StatusRow label="Uptime" state="ok" detail={data ? fmtUptime(data.uptimeSec) : '—'} />
      </Box>
    </PageShell>
  )
}

function StatusRow({ label, state, detail }: { label: string; state: 'ok' | 'idle' | 'warn' | 'down'; detail: string }) {
  const color = state === 'ok' ? 'teal' : state === 'idle' ? 'gray' : state === 'warn' ? 'yellow' : 'red'
  const stateLabel = state === 'ok' ? 'healthy' : state === 'idle' ? 'idle' : state === 'warn' ? 'warning' : 'down'
  return (
    <Box
      sx={(t) => ({
        display: 'grid',
        gridTemplateColumns: 'auto 1fr auto',
        gap: 'clamp(8px, 0.6vw, 12px)',
        alignItems: 'center',
        padding: 'clamp(8px, 0.55vw, 12px) clamp(12px, 0.9vw, 16px)',
        borderBottom: `1px solid ${t.colors.dark[6]}`,
        '&:last-of-type': { borderBottom: 'none' },
      })}
    >
      <Stack spacing={0}>
        <Group spacing={6}>
          <Box sx={(t) => ({ color: t.colors[color][4], display: 'flex', alignItems: 'center' })}>
            <TbCircleFilled size={8} />
          </Box>
          <Text sx={{ fontSize: 'clamp(11px, 0.6vw, 13px)', fontWeight: 600 }}>{label}</Text>
        </Group>
      </Stack>
      <Text sx={(t) => ({ color: t.colors.dark[2], fontSize: 'clamp(10px, 0.55vw, 12px)' })}>{detail}</Text>
      <Badge size="xs" color={color} variant="light">{stateLabel}</Badge>
    </Box>
  )
}
