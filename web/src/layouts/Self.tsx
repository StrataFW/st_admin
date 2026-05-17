import { useState } from 'react'
import {
  Box, Button, Group, Stack, Switch, Text, createStyles,
} from '@mantine/core'
import {
  TbCompass, TbCar, TbMapPin, TbCurrentLocation,
  TbClipboard, TbArrowBackUp, TbBriefcase, TbEye, TbMap2, TbId,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act } from '../nui'
import { notify } from '../components/Toaster'
import { PERMS, usePermissions } from '../permissions'

const useStyles = createStyles((theme) => ({
  group: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    fontWeight: 700,
    paddingTop: 'clamp(4px, 0.3vw, 8px)',
  },
  toggleRow: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr auto',
    alignItems: 'center',
    gap: 'clamp(8px, 0.6vw, 12px)',
    padding: 'clamp(10px, 0.7vw, 14px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  icon: {
    width: 'clamp(28px, 1.6vw, 36px)',
    height: 'clamp(28px, 1.6vw, 36px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[6],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: theme.colors[theme.primaryColor][4],
  },
  label:    { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600, color: theme.white },
  subtitle: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], marginTop: 2 },
  card: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(12px, 0.85vw, 18px)',
  },
}))

interface ToggleSpec {
  perm: string
  label: string
  title: string
  hint:  string
  icon: React.ReactNode
  stateKey: 'blips' | 'coordsHud' | 'names' | 'duty'
}

const TOGGLES: ToggleSpec[] = [
  { perm: PERMS.self.toggleBlips,  label: 'Blips toggled',       title: 'Player blips',        hint: 'Show every connected player on your minimap.',        icon: <TbMapPin />,  stateKey: 'blips' },
  { perm: PERMS.self.toggleCoords, label: 'Coords HUD toggled',  title: 'Coords HUD',          hint: 'Pin your live XYZ + heading in the corner.',          icon: <TbMap2 />,    stateKey: 'coordsHud' },
  { perm: PERMS.self.toggleNames,  label: 'Names toggled',       title: 'Player names',        hint: 'Floating name tags above every visible player.',      icon: <TbId />,      stateKey: 'names' },
  { perm: PERMS.self.toggleDuty,   label: 'Duty toggled',        title: 'On-duty',             hint: 'Flips your duty flag — visible in staff listings.',   icon: <TbBriefcase />, stateKey: 'duty' },
]

export default function Self() {
  const { classes, theme } = useStyles()
  const { has } = usePermissions()
  const [state, setState] = useState({ blips: false, coordsHud: false, names: false, duty: true })

  const onToggle = (spec: ToggleSpec) => {
    const next = !state[spec.stateKey]
    setState((s) => ({ ...s, [spec.stateKey]: next }))
    act({
      perm: spec.perm,
      label: spec.label,
      detail: next ? 'On' : 'Off',
      tone: next ? 'success' : 'info',
      payload: { state: next },
    })
  }

  const visibleToggles = TOGGLES.filter((t) => has(t.perm))

  return (
    <PageShell
      title="Self"
      subtitle="Personal toggles + quick utilities for your own session"
    >
      <Text className={classes.group}>Movement</Text>
      <Box className={classes.card}>
        <Group spacing={6} sx={{ flexWrap: 'wrap' }}>
          {has(PERMS.self.tpMarker) && (
            <Button size="xs" variant="light" leftIcon={<TbCurrentLocation />}
              onClick={() => act({ perm: PERMS.self.tpMarker, label: 'Teleported to marker' })}>
              TP marker
            </Button>
          )}
          {has(PERMS.self.tpBack) && (
            <Button size="xs" variant="subtle" color="gray" leftIcon={<TbArrowBackUp />}
              onClick={() => act({ perm: PERMS.self.tpBack, label: 'Teleported back' })}>
              TP back
            </Button>
          )}
          {has(PERMS.self.tpCoords) && (
            <Button size="xs" variant="subtle" color="gray" leftIcon={<TbCompass />}
              onClick={() => act({ perm: PERMS.self.tpCoords, label: 'Teleported', tone: 'info' })}>
              TP coords
            </Button>
          )}
          {has(PERMS.self.copyCoords) && (
            <Button size="xs" variant="subtle" color="gray" leftIcon={<TbClipboard />}
              onClick={() => act({ perm: PERMS.self.copyCoords, label: 'Coords copied', tone: 'info' })}>
              Copy coords
            </Button>
          )}
          {has(PERMS.self.admincar) && (
            <Button size="xs" variant="light" leftIcon={<TbCar />}
              onClick={() => act({ perm: PERMS.self.admincar, label: 'Admin car spawned' })}>
              Admin car
            </Button>
          )}
        </Group>
      </Box>

      {visibleToggles.length > 0 && <Text className={classes.group}>HUD &amp; status toggles</Text>}
      {visibleToggles.map((t) => (
        <Box key={t.stateKey} className={classes.toggleRow}>
          <Box className={classes.icon}>{t.icon}</Box>
          <Stack spacing={0}>
            <Text className={classes.label}>{t.title}</Text>
            <Text className={classes.subtitle}>{t.hint}</Text>
          </Stack>
          <Switch checked={state[t.stateKey]} onChange={() => onToggle(t)} />
        </Box>
      ))}

      {visibleToggles.length > 0 && (
        <Box>
          <Button size="xs" variant="subtle" color="gray"
            onClick={() => { setState({ blips: false, coordsHud: false, names: false, duty: true }); notify({ title: 'Toggles reset', tone: 'info' }) }}>
            Reset toggles
          </Button>
        </Box>
      )}

      <Text className={classes.group}>Tips</Text>
      <Box className={classes.card}>
        <Group spacing={6} align="flex-start">
          <Box sx={{ color: theme.colors[theme.primaryColor][4], paddingTop: 2 }}><TbEye /></Box>
          <Stack spacing={4}>
            <Text className={classes.subtitle}>
              <b>Spectate, bring, and goto</b> a specific player from each row on the <b>Players</b> page.
            </Text>
            <Text className={classes.subtitle}>
              <b>Noclip, godmode, invisible</b> and other personal tools live in the sidebar dock at the bottom-left.
            </Text>
          </Stack>
        </Group>
      </Box>
    </PageShell>
  )
}
