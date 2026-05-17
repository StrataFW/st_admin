import { useState } from 'react'
import { Badge, Box, Button, Group, SegmentedControl, Slider, Stack, Switch, Text, createStyles } from '@mantine/core'
import {
  TbSun, TbCloud, TbCloudRain, TbCloudStorm, TbSnowflake, TbWind, TbMist,
  TbClock,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act } from '../nui'
import { notify } from '../components/Toaster'
import { PERMS } from '../permissions'

type WeatherKey = 'extrasunny' | 'clear' | 'clouds' | 'overcast' | 'rain' | 'thunder' | 'snow' | 'foggy' | 'smog'

const WEATHERS: { key: WeatherKey; label: string; icon: React.ReactNode; color: string }[] = [
  { key: 'extrasunny', label: 'Extra Sunny', icon: <TbSun />,        color: 'yellow' },
  { key: 'clear',      label: 'Clear',       icon: <TbSun />,        color: 'yellow' },
  { key: 'clouds',     label: 'Cloudy',      icon: <TbCloud />,      color: 'gray'   },
  { key: 'overcast',   label: 'Overcast',    icon: <TbCloud />,      color: 'gray'   },
  { key: 'rain',       label: 'Rain',        icon: <TbCloudRain />,  color: 'blue'   },
  { key: 'thunder',    label: 'Thunder',     icon: <TbCloudStorm />, color: 'violet' },
  { key: 'snow',       label: 'Snow',        icon: <TbSnowflake />,  color: 'cyan'   },
  { key: 'foggy',      label: 'Fog',         icon: <TbMist />,       color: 'gray'   },
  { key: 'smog',       label: 'Smog',        icon: <TbWind />,       color: 'gray'   },
]

const useStyles = createStyles((theme) => ({
  group: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    fontWeight: 700,
    paddingTop: 'clamp(4px, 0.3vw, 8px)',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(120px, 100%), 1fr))',
    gap: 'clamp(8px, 0.5vw, 10px)',
  },
  tile: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(10px, 0.7vw, 14px)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    cursor: 'pointer',
    transition: 'border-color 120ms, background-color 120ms',
    '&:hover': { borderColor: theme.colors.dark[4], backgroundColor: theme.colors.dark[6] },
  },
  tileActive: {
    borderColor: theme.colors[theme.primaryColor][6],
    backgroundColor: theme.colors.dark[6],
  },
  tileIcon: {
    width: 'clamp(32px, 2vw, 44px)',
    height: 'clamp(32px, 2vw, 44px)',
    borderRadius: theme.radius.sm,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 22,
  },
  tileLabel: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
  },
  card: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(12px, 0.85vw, 18px)',
  },
  toggleRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  hint: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], marginTop: 2 },
  timeReadout: {
    fontFamily: 'monospace',
    fontSize: 'clamp(20px, 1.4vw, 28px)',
    fontWeight: 700,
    color: theme.white,
    fontVariantNumeric: 'tabular-nums',
  },
}))

function pad(n: number) { return n.toString().padStart(2, '0') }

export default function Weather() {
  const { classes, cx, theme } = useStyles()
  const [scope, setScope] = useState<'server' | 'me'>('server')
  const [weather, setWeather] = useState<WeatherKey>('clear')
  const [time, setTime] = useState(720) // minutes — 12:00
  const [freeze, setFreeze] = useState(false)
  const [autoCycle, setAutoCycle] = useState(false)

  const h = Math.floor(time / 60)
  const m = time % 60

  return (
    <PageShell title="Weather & Time" subtitle="Override the server's weather and time-of-day, or scope it to just yourself">
      <SegmentedControl
        fullWidth
        value={scope}
        onChange={(v) => setScope(v as 'server' | 'me')}
        data={[
          { label: 'Whole server', value: 'server' },
          { label: 'Me only',      value: 'me' },
        ]}
      />

      <Text className={classes.group}>Weather</Text>
      <Box className={classes.grid}>
        {WEATHERS.map((w) => (
          <Box
            key={w.key}
            className={cx(classes.tile, weather === w.key && classes.tileActive)}
            onClick={() => setWeather(w.key)}
          >
            <Box className={classes.tileIcon} sx={{ color: theme.colors[w.color][4] }}>{w.icon}</Box>
            <Text className={classes.tileLabel}>{w.label}</Text>
          </Box>
        ))}
      </Box>

      <Text className={classes.group}>Time of day</Text>
      <Box className={classes.card}>
        <Group position="apart" align="center">
          <Group spacing={8}>
            <TbClock />
            <Text className={classes.timeReadout}>{pad(h)}:{pad(m)}</Text>
          </Group>
          <Badge color={h >= 6 && h < 19 ? 'yellow' : 'violet'} variant="light">
            {h >= 6 && h < 19 ? 'Day' : 'Night'}
          </Badge>
        </Group>
        <Slider
          mt={12}
          min={0}
          max={1439}
          step={5}
          value={time}
          onChange={setTime}
          label={(v) => `${pad(Math.floor(v / 60))}:${pad(v % 60)}`}
          marks={[
            { value: 0,    label: '00' },
            { value: 360,  label: '06' },
            { value: 720,  label: '12' },
            { value: 1080, label: '18' },
            { value: 1439, label: '24' },
          ]}
        />
        <Group grow mt={20} spacing={6}>
          <Button size="xs" variant="subtle" color="gray" onClick={() => setTime(360)}>Morning</Button>
          <Button size="xs" variant="subtle" color="gray" onClick={() => setTime(720)}>Noon</Button>
          <Button size="xs" variant="subtle" color="gray" onClick={() => setTime(1140)}>Evening</Button>
          <Button size="xs" variant="subtle" color="gray" onClick={() => setTime(0)}>Midnight</Button>
        </Group>
      </Box>

      <Text className={classes.group}>Options</Text>
      <Box className={classes.toggleRow}>
        <Stack spacing={0}>
          <Text sx={{ fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600 }}>Freeze time</Text>
          <Text className={classes.hint}>Lock time-of-day at the slider value (no natural cycle).</Text>
        </Stack>
        <Switch checked={freeze} onChange={(e) => setFreeze(e.currentTarget.checked)} />
      </Box>
      <Box className={classes.toggleRow}>
        <Stack spacing={0}>
          <Text sx={{ fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600 }}>Auto-cycle weather</Text>
          <Text className={classes.hint}>Restore stochastic weather transitions on the next reset.</Text>
        </Stack>
        <Switch checked={autoCycle} onChange={(e) => setAutoCycle(e.currentTarget.checked)} />
      </Box>

      <Group position="right" mt="sm">
        <Button variant="subtle" color="gray"
          onClick={() => { setWeather('clear'); setTime(720); setFreeze(false); setAutoCycle(false); notify({ title: 'Form reset', tone: 'info' }) }}>
          Reset
        </Button>
        <Button variant="light"
          onClick={() => act({
            perm: scope === 'server' ? PERMS.world.weather.setServer : PERMS.world.weather.setSelf,
            label: 'Weather applied',
            detail: `${weather} · ${pad(h)}:${pad(m)} · ${scope}`,
            payload: { weather, time, scope, freeze, autoCycle },
          })}>
          Apply
        </Button>
      </Group>
    </PageShell>
  )
}
