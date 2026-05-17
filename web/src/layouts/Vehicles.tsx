import { useMemo, useState } from 'react'
import {
  Badge, Box, Button, Group, SegmentedControl, Stack, Text, TextInput,
  createStyles,
} from '@mantine/core'
import {
  TbSearch, TbCar, TbMotorbike, TbHelicopter, TbAnchor, TbPlane, TbTruck,
  TbTool, TbGasStation, TbAdjustmentsHorizontal, TbTrash, TbLicense,
  TbBriefcase, TbArmchair, TbBrandCodepen,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { pickPlayer } from '../components/PlayerPicker'
import { act } from '../nui'
import { notify } from '../components/Toaster'
import { PERMS, usePermissions } from '../permissions'
import { useDataset } from '../datasets'

type Category = 'all' | 'cars' | 'bikes' | 'helis' | 'planes' | 'boats' | 'industrial'

interface Vehicle {
  model: string
  name: string
  make?: string
  class?: string
  type?: string
  price?: number
}

function categoryOf(v: Vehicle): Exclude<Category, 'all'> {
  const t = (v.type || v.class || '').toLowerCase()
  if (t.includes('bike') || t.includes('cycle')) return 'bikes'
  if (t.includes('heli')) return 'helis'
  if (t.includes('plane')) return 'planes'
  if (t.includes('boat')) return 'boats'
  if (t.includes('industrial') || t.includes('utility') || t.includes('commercial') || t.includes('truck')) return 'industrial'
  return 'cars'
}

const CAT_ICON: Record<Exclude<Category, 'all'>, React.ReactNode> = {
  cars: <TbCar />, bikes: <TbMotorbike />, helis: <TbHelicopter />, planes: <TbPlane />, boats: <TbAnchor />, industrial: <TbTruck />,
}

const useStyles = createStyles((theme) => ({
  toolbar: { display: 'flex', flexDirection: 'column', gap: 'clamp(8px, 0.55vw, 12px)' },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))',
    gap: 'clamp(8px, 0.6vw, 12px)',
  },
  card: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(10px, 0.7vw, 14px)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(6px, 0.4vw, 10px)',
    transition: 'border-color 120ms, background-color 120ms',
    '&:hover': { borderColor: theme.colors.dark[4], backgroundColor: theme.colors.dark[6] },
  },
  head: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  icon: {
    width: 'clamp(28px, 1.6vw, 38px)',
    height: 'clamp(28px, 1.6vw, 38px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[6],
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: theme.colors[theme.primaryColor][4],
  },
  label: { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600, color: theme.white, lineHeight: 1.2 },
  model: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], fontFamily: 'monospace' },
  group: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    fontWeight: 700,
    paddingTop: 'clamp(4px, 0.3vw, 8px)',
  },
  currentCard: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(12px, 0.85vw, 18px)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(8px, 0.55vw, 12px)',
  },
  plateRow: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  plateInput: { fontFamily: 'monospace', textTransform: 'uppercase' as const, letterSpacing: '0.08em' },
}))

const CURRENT_VEHICLE_PREVIEW = {
  inVehicle: true,
  model: 'sultanrs',
  label: 'Karin Sultan RS',
  plate: '14STR001',
  fuel: 64,
  health: 880,
  maxHealth: 1000,
}

export default function Vehicles() {
  const { classes, theme } = useStyles()
  const { has } = usePermissions()
  const [cat, setCat] = useState<Category>('all')
  const [q, setQ] = useState('')
  const [plate, setPlate] = useState(CURRENT_VEHICLE_PREVIEW.plate)

  const current = CURRENT_VEHICLE_PREVIEW
  const showCurrent =
    current.inVehicle && (
      has(PERMS.vehicle.fix) || has(PERMS.vehicle.refuel) || has(PERMS.vehicle.maxmods) ||
      has(PERMS.vehicle.delete) || has(PERMS.vehicle.changePlate) || has(PERMS.vehicle.devMenu) ||
      has(PERMS.vehicle.sit) || has(PERMS.vehicle.openTrunk)
    )

  const { rows } = useDataset<Vehicle>('vehicles')

  const visible = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return rows.filter((v) =>
      (cat === 'all' || categoryOf(v) === cat) &&
      (!ql || v.name.toLowerCase().includes(ql) || v.model.includes(ql)),
    )
  }, [rows, cat, q])

  return (
    <PageShell title="Vehicles" subtitle="Spawn anything, or act on whatever you're currently driving">
      <Text className={classes.group}>Current vehicle</Text>
      {!showCurrent && (
        <Box
          sx={(t) => ({
            padding: 'clamp(14px, 1vw, 22px)',
            backgroundColor: t.colors.dark[7],
            border: `1px dashed ${t.colors.dark[5]}`,
            borderRadius: t.radius.sm,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            color: t.colors.dark[3],
            fontSize: 'clamp(11px, 0.6vw, 13px)',
          })}
        >
          <TbCar />
          <Text>Not in a vehicle — actions appear here once you're driving something.</Text>
        </Box>
      )}
      {showCurrent && (
        <>
          <Box className={classes.currentCard}>
            <Group position="apart" align="flex-start">
              <Stack spacing={2}>
                <Group spacing={6}>
                  <Text className={classes.label}>{current.label}</Text>
                  <Badge size="xs" color="blue" variant="light">{current.model}</Badge>
                </Group>
                <Text className={classes.model}>
                  plate {current.plate} · fuel {current.fuel}% · hp {current.health}/{current.maxHealth}
                </Text>
              </Stack>
            </Group>

            <Group spacing={6} sx={{ flexWrap: 'wrap' }}>
              {has(PERMS.vehicle.fix) && (
                <Button size="xs" variant="light" color="teal" leftIcon={<TbTool />}
                  onClick={() => act({ perm: PERMS.vehicle.fix, label: 'Vehicle fixed', detail: current.label, payload: { plate: current.plate } })}>
                  Fix
                </Button>
              )}
              {has(PERMS.vehicle.refuel) && (
                <Button size="xs" variant="light" leftIcon={<TbGasStation />}
                  onClick={() => act({ perm: PERMS.vehicle.refuel, label: 'Vehicle refueled', detail: current.label, payload: { plate: current.plate } })}>
                  Refuel
                </Button>
              )}
              {has(PERMS.vehicle.maxmods) && (
                <Button size="xs" variant="light" leftIcon={<TbAdjustmentsHorizontal />}
                  onClick={() => act({ perm: PERMS.vehicle.maxmods, label: 'Max-mods applied', detail: current.label, payload: { plate: current.plate } })}>
                  Max mods
                </Button>
              )}
              {has(PERMS.vehicle.openTrunk) && (
                <Button size="xs" variant="subtle" color="gray" leftIcon={<TbBriefcase />}
                  onClick={() => act({ perm: PERMS.vehicle.openTrunk, label: 'Trunk opened', detail: current.label, tone: 'info', payload: { plate: current.plate } })}>
                  Open trunk
                </Button>
              )}
              {has(PERMS.vehicle.sit) && (
                <Button size="xs" variant="subtle" color="gray" leftIcon={<TbArmchair />}
                  onClick={() => act({ perm: PERMS.vehicle.sit, label: 'Sat in vehicle', detail: current.label, tone: 'info', payload: { plate: current.plate } })}>
                  Sit
                </Button>
              )}
              {has(PERMS.vehicle.devMenu) && (
                <Button size="xs" variant="subtle" color="gray" leftIcon={<TbBrandCodepen />}
                  onClick={() => act({ perm: PERMS.vehicle.devMenu, label: 'Vehicle dev menu', detail: current.label, tone: 'info', payload: { plate: current.plate } })}>
                  Dev menu
                </Button>
              )}
              {has(PERMS.vehicle.delete) && (
                <Button size="xs" variant="light" color="red" leftIcon={<TbTrash />}
                  onClick={() => act({ perm: PERMS.vehicle.delete, label: 'Vehicle deleted', detail: current.label, tone: 'destructive', payload: { plate: current.plate } })}>
                  Delete
                </Button>
              )}
            </Group>

            {has(PERMS.vehicle.changePlate) && (
              <Box className={classes.plateRow}>
                <TbLicense color={theme.colors.dark[2]} />
                <TextInput
                  className={classes.plateInput}
                  value={plate}
                  onChange={(e) => setPlate(e.currentTarget.value.toUpperCase().slice(0, 8))}
                  placeholder="NEWPLATE"
                  sx={{ flex: 1, minWidth: 140, maxWidth: 220 }}
                />
                <Button size="xs" variant="light"
                  disabled={!plate.trim() || plate === current.plate}
                  onClick={() => {
                    if (plate.length < 2 || plate.length > 8) {
                      notify({ title: 'Plate must be 2–8 chars', tone: 'destructive' })
                      return
                    }
                    act({
                      perm: PERMS.vehicle.changePlate,
                      label: 'Plate changed',
                      detail: `${current.plate} → ${plate}`,
                      payload: { from: current.plate, to: plate },
                    })
                  }}>
                  Set plate
                </Button>
              </Box>
            )}
          </Box>
        </>
      )}

      {has(PERMS.world.vehicles.spawn) && <Text className={classes.group}>Spawn from catalog</Text>}
      <Box className={classes.toolbar}>
        <SegmentedControl
          fullWidth
          value={cat}
          onChange={(v) => setCat(v as Category)}
          data={[
            { label: 'All',    value: 'all' },
            { label: 'Cars',   value: 'cars' },
            { label: 'Bikes',  value: 'bikes' },
            { label: 'Heli',   value: 'helis' },
            { label: 'Plane',  value: 'planes' },
            { label: 'Boat',   value: 'boats' },
            { label: 'Indus.', value: 'industrial' },
          ]}
        />
        <TextInput
          icon={<TbSearch />}
          placeholder="Search by label or model name"
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
        />
      </Box>

      <Box className={classes.grid}>
        {visible.map((v) => (
          <Box key={v.model} className={classes.card}>
            <Box className={classes.head}>
              <Box className={classes.icon}>{CAT_ICON[categoryOf(v)]}</Box>
              {v.class && <Badge size="xs" color="blue" variant="light">{v.class}</Badge>}
            </Box>
            <Stack spacing={2}>
              <Text className={classes.label}>{v.name}</Text>
              <Text className={classes.model}>{v.model}</Text>
            </Stack>
            <Group grow spacing={6}>
              <Button size="xs" variant="light"
                onClick={() => act({ perm: PERMS.world.vehicles.spawn, label: 'Vehicle spawned', detail: v.name, payload: { model: v.model } })}>
                Spawn
              </Button>
              <Button size="xs" variant="subtle" color="gray"
                onClick={() => pickPlayer(
                  (target) => act({
                    perm: PERMS.world.vehicles.spawnForOther,
                    label: 'Spawned for player',
                    detail: `${v.name} → ${target.name}`,
                    tone: 'info',
                    payload: { model: v.model, target: target.id },
                  }),
                  `Spawn ${v.name} for…`,
                )}>
                For player
              </Button>
            </Group>
          </Box>
        ))}
      </Box>
    </PageShell>
  )
}
