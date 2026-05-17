import { useState } from 'react'
import {
  Badge, Box, Button, Group, NumberInput, Stack, Text, TextInput,
  createStyles,
} from '@mantine/core'
import { TbMapPin, TbStar, TbHistory, TbCurrentLocation, TbCrosshair } from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act } from '../nui'
import { notify } from '../components/Toaster'
import { PERMS } from '../permissions'

interface Spot {
  label: string
  area: string
  coords: [number, number, number]
  starred?: boolean
}

const SAVED: Spot[] = [
  { label: 'Mission Row PD',    area: 'Downtown',     coords: [428.7, -984.3,   30.7], starred: true },
  { label: 'Pillbox Hospital',  area: 'Strawberry',   coords: [307.7, -1433.5,  29.9], starred: true },
  { label: 'Sandy Shores PD',   area: 'Sandy Shores', coords: [1853.2, 3686.5, 34.3] },
  { label: 'Paleto Bay PD',     area: 'Paleto',       coords: [-448.5, 6011.5, 31.7] },
  { label: 'LSIA',              area: 'LSIA',         coords: [-1037.0, -2737.5, 20.2] },
  { label: 'Vinewood Sign',     area: 'Vinewood',     coords: [711.5, 1198.2, 325.7] },
  { label: 'Maze Bank Roof',    area: 'Pillbox',      coords: [-75.0, -818.6, 326.2] },
  { label: 'Cayo Perico Beach', area: 'Cayo Perico',  coords: [4840.0, -5174.0, 2.0] },
]

const RECENT: Spot[] = [
  { label: 'Custom point',      area: 'Mirror Park',  coords: [1078.5, -772.0, 58.3] },
  { label: 'Player: JaneDoe',   area: 'Vespucci',     coords: [-1234.2, -1495.7, 4.4] },
  { label: 'Custom point',      area: 'Chumash',      coords: [-3038.7, 64.2, 11.6] },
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
    color: theme.colors[theme.primaryColor][4],
  },
  label: { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600, color: theme.white },
  coords: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], fontFamily: 'monospace' },
  manual: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(10px, 0.75vw, 16px)',
  },
}))

function PlayerJumper() {
  const [stateId, setStateId] = useState('')
  return (
    <>
      <TextInput
        placeholder="Player state ID (e.g. STR-00012)"
        value={stateId}
        onChange={(e) => setStateId(e.currentTarget.value)}
      />
      <Group mt={8} grow spacing={6}>
        <Button size="xs" variant="light" disabled={!stateId.trim()}
          onClick={() => act({ perm: PERMS.world.teleport.bringPlayer, label: 'Brought player', detail: stateId, payload: { stateId } })}>
          Bring
        </Button>
        <Button size="xs" variant="subtle" color="gray" disabled={!stateId.trim()}
          onClick={() => act({ perm: PERMS.world.teleport.self, label: 'Teleported to player', detail: stateId, tone: 'info', payload: { stateId } })}>
          Go to
        </Button>
      </Group>
    </>
  )
}

function SpotRow({ spot }: { spot: Spot }) {
  const { classes } = useStyles()
  return (
    <Box className={classes.row}>
      <Box className={classes.icon}>{spot.starred ? <TbStar /> : <TbMapPin />}</Box>
      <Stack spacing={2}>
        <Group spacing={6}>
          <Text className={classes.label}>{spot.label}</Text>
          <Badge size="xs" color="gray" variant="light">{spot.area}</Badge>
        </Group>
        <Text className={classes.coords}>
          {spot.coords.map((n) => n.toFixed(1)).join(', ')}
        </Text>
      </Stack>
      <Button size="xs" variant="light"
        onClick={() => act({ perm: PERMS.world.teleport.self, label: 'Teleported', detail: spot.label, payload: { coords: spot.coords } })}>
        Go
      </Button>
    </Box>
  )
}

export default function Teleport() {
  const { classes } = useStyles()
  const [x, setX] = useState<number | undefined>(undefined)
  const [y, setY] = useState<number | undefined>(undefined)
  const [z, setZ] = useState<number | undefined>(undefined)
  const num = (v: number | '' | undefined) => (typeof v === 'number' ? v : undefined)

  return (
    <PageShell title="Teleport" subtitle="Move yourself instantly to a saved spot, the waypoint, or any XYZ">
      <Text className={classes.group}>Quick destinations</Text>
      <Group grow spacing="xs">
        <Button leftIcon={<TbCurrentLocation />} variant="light"
          onClick={() => act({ perm: PERMS.world.teleport.self, label: 'Teleported to waypoint', tone: 'success' })}>
          Waypoint
        </Button>
        <Button leftIcon={<TbCrosshair />} variant="subtle" color="gray"
          onClick={() => act({ perm: PERMS.world.teleport.self, label: 'Teleported to camera target', tone: 'info' })}>
          Camera target
        </Button>
      </Group>

      <Text className={classes.group}>Jump to player</Text>
      <Box className={classes.manual}>
        <PlayerJumper />
      </Box>

      <Text className={classes.group}>Saved spots</Text>
      {SAVED.map((s) => <SpotRow key={s.label} spot={s} />)}

      <Text className={classes.group}>Recent</Text>
      {RECENT.map((s, i) => (
        <Box key={i} className={classes.row}>
          <Box className={classes.icon}><TbHistory /></Box>
          <Stack spacing={2}>
            <Group spacing={6}>
              <Text className={classes.label}>{s.label}</Text>
              <Badge size="xs" color="gray" variant="light">{s.area}</Badge>
            </Group>
            <Text className={classes.coords}>{s.coords.map((n) => n.toFixed(1)).join(', ')}</Text>
          </Stack>
          <Group spacing={6} noWrap>
            <Button size="xs" variant="subtle" color="gray"
              onClick={() => notify({ title: 'Saved spot', detail: s.label, tone: 'info' })}>
              Save
            </Button>
            <Button size="xs" variant="light"
              onClick={() => act({ perm: PERMS.world.teleport.self, label: 'Teleported', detail: s.label, payload: { coords: s.coords } })}>
              Go
            </Button>
          </Group>
        </Box>
      ))}

      <Text className={classes.group}>Manual coordinates</Text>
      <Box className={classes.manual}>
        <Group spacing="xs" grow>
          <NumberInput placeholder="X" precision={2} value={x} onChange={(v) => setX(num(v))} hideControls />
          <NumberInput placeholder="Y" precision={2} value={y} onChange={(v) => setY(num(v))} hideControls />
          <NumberInput placeholder="Z" precision={2} value={z} onChange={(v) => setZ(num(v))} hideControls />
        </Group>
        <Group mt={8} grow spacing={6}>
          <Button size="xs" variant="light"
            disabled={x === undefined || y === undefined || z === undefined}
            onClick={() => act({ perm: PERMS.world.teleport.self, label: 'Teleported', detail: `${x}, ${y}, ${z}`, payload: { coords: [x, y, z] } })}>
            Teleport
          </Button>
          <Button size="xs" variant="subtle" color="gray"
            onClick={async () => {
              try {
                const txt = await navigator.clipboard.readText()
                const m = txt.match(/(-?\d+(?:\.\d+)?)[\s,]+(-?\d+(?:\.\d+)?)[\s,]+(-?\d+(?:\.\d+)?)/)
                if (m) {
                  setX(parseFloat(m[1])); setY(parseFloat(m[2])); setZ(parseFloat(m[3]))
                  notify({ title: 'Coords pasted', tone: 'info' })
                } else {
                  notify({ title: 'No coords found', tone: 'destructive' })
                }
              } catch { notify({ title: 'Clipboard blocked', tone: 'destructive' }) }
            }}>
            Paste
          </Button>
        </Group>
      </Box>
    </PageShell>
  )
}
