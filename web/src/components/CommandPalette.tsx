
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Badge, Box, Group, Kbd, Modal, ScrollArea, Stack, Text, TextInput,
  UnstyledButton, createStyles,
} from '@mantine/core'
import {
  TbSearch, TbLayoutDashboard, TbCompass, TbUsers, TbFlag, TbCar, TbBox,
  TbMap2, TbCloud, TbBroadcast, TbServer2, TbFileText, TbShieldLock,
  TbSettings, TbGhost2, TbShieldHalf, TbEyeOff, TbBoltFilled, TbCrosshair,
  TbHandClick, TbCurrentLocation, TbArrowBackUp, TbHeartbeat, TbBulbOff,
} from 'react-icons/tb'
import { act } from '../nui'
import { PERMS, usePermissions } from '../permissions'

export type PaletteRoute =
  | 'dashboard' | 'self' | 'reports' | 'players'
  | 'world.vehicles' | 'world.items' | 'world.teleport' | 'world.weather' | 'world.server'
  | 'system.resources' | 'system.logs' | 'system.permissions' | 'settings'

interface NavEntry {
  kind: 'nav'
  label: string
  hint: string
  icon: React.ReactNode
  perm: string
  route: PaletteRoute
}

interface ActionEntry {
  kind: 'action'
  label: string
  hint: string
  icon: React.ReactNode
  perm: string

  actionLabel: string
  tone?: 'success' | 'destructive' | 'pending' | 'info'
}

type Entry = NavEntry | ActionEntry

const NAV_ENTRIES: NavEntry[] = [
  { kind: 'nav', label: 'Dashboard',   hint: 'Overview · stats',          icon: <TbLayoutDashboard />, perm: PERMS.menu.open,             route: 'dashboard' },
  { kind: 'nav', label: 'Self',        hint: 'Personal toggles + utils',  icon: <TbCompass />,         perm: PERMS.menu.open,             route: 'self' },
  { kind: 'nav', label: 'Reports',     hint: 'Triage queue',              icon: <TbFlag />,            perm: PERMS.reports.view,          route: 'reports' },
  { kind: 'nav', label: 'Players',     hint: 'Roster · online/offline',   icon: <TbUsers />,           perm: PERMS.players.view,          route: 'players' },
  { kind: 'nav', label: 'Vehicles',    hint: 'Spawn + current vehicle',   icon: <TbCar />,             perm: PERMS.world.vehicles.spawn,  route: 'world.vehicles' },
  { kind: 'nav', label: 'Items',       hint: 'Give items',                icon: <TbBox />,             perm: PERMS.world.items.giveSelf,  route: 'world.items' },
  { kind: 'nav', label: 'Teleport',    hint: 'Saved spots + manual XYZ',  icon: <TbMap2 />,            perm: PERMS.world.teleport.self,   route: 'world.teleport' },
  { kind: 'nav', label: 'Weather',     hint: 'Set weather + time',        icon: <TbCloud />,           perm: PERMS.world.weather.setSelf, route: 'world.weather' },
  { kind: 'nav', label: 'Server',      hint: 'Server-wide actions',       icon: <TbBroadcast />,       perm: PERMS.world.announce,        route: 'world.server' },
  { kind: 'nav', label: 'Resources',   hint: 'Restart / inspect',         icon: <TbServer2 />,         perm: PERMS.system.resources.view, route: 'system.resources' },
  { kind: 'nav', label: 'Logs',        hint: 'Live tail',                 icon: <TbFileText />,        perm: PERMS.system.logs.view,      route: 'system.logs' },
  { kind: 'nav', label: 'Permissions', hint: 'Grant editor',              icon: <TbShieldLock />,      perm: PERMS.system.permissions.view, route: 'system.permissions' },
  { kind: 'nav', label: 'Settings',    hint: 'Personal preferences',      icon: <TbSettings />,        perm: PERMS.menu.open,             route: 'settings' },
]

const QUICK_ACTIONS: ActionEntry[] = [
  { kind: 'action', label: 'Toggle noclip',        hint: 'Personal tool',          icon: <TbGhost2 />,          perm: PERMS.tools.noclip,        actionLabel: 'Noclip toggled' },
  { kind: 'action', label: 'Toggle godmode',       hint: 'Personal tool',          icon: <TbShieldHalf />,      perm: PERMS.tools.godmode,       actionLabel: 'Godmode toggled' },
  { kind: 'action', label: 'Toggle invisible',     hint: 'Personal tool',          icon: <TbEyeOff />,          perm: PERMS.tools.invisible,     actionLabel: 'Invisible toggled' },
  { kind: 'action', label: 'Toggle infinite ammo', hint: 'Personal tool',          icon: <TbBoltFilled />,      perm: PERMS.tools.infiniteAmmo,  actionLabel: 'Infinite ammo toggled' },
  { kind: 'action', label: 'Toggle delete laser',  hint: 'Personal tool',          icon: <TbCrosshair />,       perm: PERMS.tools.deleteLaser,   actionLabel: 'Delete laser toggled' },
  { kind: 'action', label: 'Toggle NUI focus',     hint: 'Personal tool',          icon: <TbHandClick />,       perm: PERMS.tools.nuiFocus,      actionLabel: 'NUI focus toggled' },
  { kind: 'action', label: 'Spawn admin car',      hint: 'Self · movement',        icon: <TbCar />,             perm: PERMS.self.admincar,       actionLabel: 'Admin car spawned' },
  { kind: 'action', label: 'TP to waypoint',       hint: 'Self · movement',        icon: <TbCurrentLocation />, perm: PERMS.world.teleport.self, actionLabel: 'Teleported to waypoint' },
  { kind: 'action', label: 'TP back',              hint: 'Self · movement',        icon: <TbArrowBackUp />,     perm: PERMS.self.tpBack,         actionLabel: 'Teleported back' },
  { kind: 'action', label: 'Revive everyone',      hint: 'Server-wide',            icon: <TbHeartbeat />,       perm: PERMS.world.reviveAll,     actionLabel: 'Revived everyone',  tone: 'success' },
  { kind: 'action', label: 'Toggle blackout',      hint: 'Server-wide',            icon: <TbBulbOff />,         perm: PERMS.world.blackout,      actionLabel: 'Blackout toggled' },
]

const useStyles = createStyles((theme) => ({
  hint: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2] },
  empty: {
    padding: 'clamp(20px, 1.6vw, 36px)',
    textAlign: 'center' as const,
    color: theme.colors.dark[3],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: 10,
    padding: 'clamp(8px, 0.55vw, 12px) clamp(10px, 0.7vw, 14px)',
    backgroundColor: 'transparent',
    border: `1px solid transparent`,
    borderRadius: theme.radius.sm,
    cursor: 'pointer',
    transition: 'background-color 80ms',
    '&:hover': { backgroundColor: theme.colors.dark[7] },
  },
  rowActive: {
    backgroundColor: theme.colors.dark[6],
    border: `1px solid ${theme.colors[theme.primaryColor][7]}`,
  },
  icon: {
    width: 'clamp(26px, 1.4vw, 32px)',
    height: 'clamp(26px, 1.4vw, 32px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[7],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: theme.colors.dark[1],
  },
  label:    { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600, color: theme.white },
  rowMeta:  { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], marginTop: 2 },
  sectionLabel: {
    fontSize: 'clamp(9px, 0.5vw, 11px)',
    color: theme.colors.dark[3],
    textTransform: 'uppercase' as const,
    letterSpacing: '0.1em',
    fontWeight: 700,
    padding: 'clamp(6px, 0.4vw, 10px) clamp(10px, 0.7vw, 14px) 4px',
  },
  footer: {
    borderTop: `1px solid ${theme.colors.dark[6]}`,
    padding: 'clamp(6px, 0.4vw, 10px) clamp(12px, 0.85vw, 16px)',
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[3],
  },
}))

interface Props {
  onNavigate: (route: PaletteRoute) => void
}

export default function CommandPalette({ onNavigate }: Props) {
  const { classes, cx } = useStyles()
  const { has } = usePermissions()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (e.key === 'Escape' && open) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matches = (e: Entry) =>
      has(e.perm) && (!q || e.label.toLowerCase().includes(q) || e.hint.toLowerCase().includes(q))
    return {
      nav: NAV_ENTRIES.filter(matches),
      actions: QUICK_ACTIONS.filter(matches),
    }
  }, [query, has])

  const flat = useMemo<Entry[]>(() => [...filtered.nav, ...filtered.actions], [filtered])

  useEffect(() => { setCursor(0) }, [query, open])

  const run = (entry: Entry) => {
    if (entry.kind === 'nav') {
      onNavigate(entry.route)
    } else {
      act({ perm: entry.perm, label: entry.actionLabel, tone: entry.tone })
    }
    setOpen(false)
    setQuery('')
  }

  return (
    <Modal
      opened={open}
      onClose={() => setOpen(false)}
      withCloseButton={false}
      withinPortal={false}
      centered
      transition="pop"
      transitionDuration={140}
      size="lg"
      padding={0}
      styles={(t) => ({
        modal: {
          backgroundColor: t.colors.dark[8],
          border: `1px solid ${t.colors.dark[5]}`,
          overflow: 'hidden',
        },
        body: { padding: 0 },
      })}
    >
      <Box sx={(t) => ({ padding: 'clamp(8px, 0.6vw, 12px) clamp(12px, 0.85vw, 16px)', borderBottom: `1px solid ${t.colors.dark[6]}` })}>
        <TextInput
          ref={inputRef}
          icon={<TbSearch />}
          placeholder="Jump to a tab, fire an action…"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
          variant="unstyled"
          autoFocus
          sx={{ input: { fontSize: 'clamp(13px, 0.75vw, 16px)' } }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, flat.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)) }
            else if (e.key === 'Enter' && flat[cursor]) { e.preventDefault(); run(flat[cursor]) }
          }}
        />
      </Box>

      <ScrollArea sx={{ maxHeight: 'clamp(280px, 40vh, 480px)' }}>
        {flat.length === 0 && <Box className={classes.empty}>No matches</Box>}

        {filtered.nav.length > 0 && <Text className={classes.sectionLabel}>Navigate</Text>}
        <Stack spacing={2} sx={{ padding: '0 clamp(6px, 0.45vw, 10px)' }}>
          {filtered.nav.map((entry, i) => (
            <UnstyledButton
              key={entry.label}
              className={cx(classes.row, cursor === i && classes.rowActive)}
              onClick={() => run(entry)}
              onMouseEnter={() => setCursor(i)}
            >
              <Box className={classes.icon}>{entry.icon}</Box>
              <Stack spacing={0}>
                <Text className={classes.label}>{entry.label}</Text>
                <Text className={classes.rowMeta}>{entry.hint}</Text>
              </Stack>
              <Badge size="xs" color="blue" variant="light">go</Badge>
            </UnstyledButton>
          ))}
        </Stack>

        {filtered.actions.length > 0 && <Text className={classes.sectionLabel}>Actions</Text>}
        <Stack spacing={2} sx={{ padding: '0 clamp(6px, 0.45vw, 10px) clamp(6px, 0.45vw, 10px)' }}>
          {filtered.actions.map((entry, i) => {
            const idx = filtered.nav.length + i
            return (
              <UnstyledButton
                key={entry.label}
                className={cx(classes.row, cursor === idx && classes.rowActive)}
                onClick={() => run(entry)}
                onMouseEnter={() => setCursor(idx)}
              >
                <Box className={classes.icon}>{entry.icon}</Box>
                <Stack spacing={0}>
                  <Text className={classes.label}>{entry.label}</Text>
                  <Text className={classes.rowMeta}>{entry.hint}</Text>
                </Stack>
                <Badge size="xs" color="teal" variant="light">run</Badge>
              </UnstyledButton>
            )
          })}
        </Stack>
      </ScrollArea>

      <Box className={classes.footer}>
        <Group spacing={8}>
          <Group spacing={4}><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</Group>
          <Group spacing={4}><Kbd>↵</Kbd> select</Group>
          <Group spacing={4}><Kbd>Esc</Kbd> close</Group>
        </Group>
        <Group spacing={4}><Kbd>Ctrl</Kbd><Kbd>K</Kbd></Group>
      </Box>
    </Modal>
  )
}
