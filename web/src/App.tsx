import { useEffect, useState } from 'react'
import { Badge, Box, Group, Text, Tooltip, createStyles, Transition } from '@mantine/core'
import {
  TbX, TbSettings,
  TbLayoutSidebarRightExpand, TbLayoutSidebarRightCollapse,
} from 'react-icons/tb'
import Sidebar, { type Route } from './components/Sidebar'
import Toaster from './components/Toaster'
import ConfirmHost from './components/ConfirmHost'
import PlayerPickerHost from './components/PlayerPicker'
import CommandPalette from './components/CommandPalette'
import Logo from './components/Logo'
import Dashboard from './layouts/Dashboard'
import Self from './layouts/Self'
import Reports from './layouts/Reports'
import Players from './layouts/Players'
import Vehicles from './layouts/Vehicles'
import Items from './layouts/Items'
import Teleport from './layouts/Teleport'
import Weather from './layouts/Weather'
import Server from './layouts/Server'
import Resources from './layouts/Resources'
import Logs from './layouts/Logs'
import Permissions from './layouts/Permissions'
import Settings from './layouts/Settings'
import { nui, useNuiEvent } from './nui'
import { useSettings } from './settings'
import { setPermissions } from './permissions'
import { setRegistry } from './registry'
import { ingest } from './datasets'
import { notify } from './components/Toaster'
import type { AdminConfig, TabKey } from './types'

const useStyles = createStyles((theme, { expanded }: { expanded: boolean }) => ({
  container: {
    width: '100%',
    height: '100dvh',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: expanded
      ? 'clamp(40px, 7vh, 96px) clamp(24px, 4vw, 80px)'
      : 'clamp(24px, 5vh, 72px) clamp(16px, 1.6vw, 32px)',
    boxSizing: 'border-box' as const,
    transition: 'padding 320ms cubic-bezier(0.22, 1, 0.36, 1)',
    overflow: 'hidden',
  },
  main: {
    width: expanded
      ? 'clamp(720px, 62vw, 1100px)'
      : 'clamp(390px, 27vw, 560px)',
    maxWidth: 'calc(100vw - 32px)',
    minWidth: 'min(340px, calc(100vw - 32px))',
    height: '100%',
    maxHeight: expanded ? 'clamp(540px, 78vh, 820px)' : 'none',
    backgroundColor: theme.colors.dark[8],
    display: 'flex',
    overflow: 'hidden',
    position: 'relative',
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: expanded ? 'clamp(14px, 1.1vw, 22px)' : theme.radius.md,
    boxShadow: expanded
      ? '0 32px 80px rgba(0, 0, 0, 0.55), 0 4px 14px rgba(0, 0, 0, 0.3)'
      : '0 24px 60px rgba(0, 0, 0, 0.45), 0 2px 8px rgba(0, 0, 0, 0.25)',
    transform: expanded
      ? 'translateX(0)'
      : 'translateX(calc(50vw - clamp(390px, 27vw, 560px) / 2 - clamp(16px, 1.6vw, 32px)))',
    willChange: 'transform, width',
    transition:
      'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), ' +
      'width 420ms cubic-bezier(0.22, 1, 0.36, 1), ' +
      'max-height 420ms cubic-bezier(0.22, 1, 0.36, 1), ' +
      'border-radius 320ms ease, ' +
      'box-shadow 320ms ease',
  },
  content: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  topbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'clamp(8px, 0.7vw, 14px)',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(14px, 1vw, 20px)',
    borderBottom: `1px solid ${theme.colors.dark[5]}`,
    backgroundColor: theme.colors.dark[7],
    minWidth: 0,
  },
  topbarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 'clamp(8px, 0.7vw, 14px)',
    minWidth: 0,
    flex: 1,
  },
  crumb: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: 'clamp(3px, 0.25vw, 5px) clamp(8px, 0.55vw, 12px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[6],
    border: `1px solid ${theme.colors.dark[5]}`,
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    fontWeight: 600,
    color: theme.colors.dark[1],
    letterSpacing: '0.04em',
    minWidth: 0,
    overflow: 'hidden',
    whiteSpace: 'nowrap' as const,
    textOverflow: 'ellipsis',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    backgroundColor: theme.colors.teal[5],
    boxShadow: `0 0 0 0 ${theme.fn.rgba(theme.colors.teal[5], 0.7)}`,
    animation: 'live-pulse 1800ms ease-out infinite',
    flexShrink: 0,
  },
  identity: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
    flexShrink: 0,
  },
  staffName: {
    fontSize: 'clamp(12px, 0.65vw, 14px)',
    color: theme.white,
    fontWeight: 600,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
    minWidth: 0,
  },
  iconBtn: {
    width: 'clamp(22px, 1.3vw, 30px)',
    height: 'clamp(22px, 1.3vw, 30px)',
    borderRadius: theme.radius.sm,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: theme.colors.dark[2],
    background: 'transparent',
    border: 'none',
    transition: 'background-color 120ms, color 120ms',
    '&:hover': {
      backgroundColor: theme.colors.dark[6],
      color: theme.white,
    },
  },
  iconBtnActive: {
    backgroundColor: theme.colors.dark[6],
    color: theme.colors[theme.primaryColor][4],
  },
}))

const DEV_PERMS: string[] = [
  'admin.menu.open',
  'admin.reports.view', 'admin.reports.claim', 'admin.reports.resolve', 'admin.reports.delete',
  'admin.players.view', 'admin.players.warn', 'admin.players.message',
  'admin.players.kick', 'admin.players.ban', 'admin.players.unban',
  'admin.players.teleport_to', 'admin.players.bring', 'admin.players.spectate',
  'admin.players.permissions', 'admin.players.character.switch',
  'admin.players.life.kill', 'admin.players.life.revive', 'admin.players.life.explode',
  'admin.players.life.fire', 'admin.players.life.remove_stress',
  'admin.players.control.freeze', 'admin.players.control.mute', 'admin.players.control.cuffs', 'admin.players.control.bucket',
  'admin.players.ped.clothing', 'admin.players.ped.give_clothing', 'admin.players.ped.model', 'admin.players.ped.drunk',
  'admin.players.job', 'admin.players.gang',
  'admin.players.inventory.view', 'admin.players.inventory.open', 'admin.players.inventory.clear',
  'admin.players.inventory.clear_offline', 'admin.players.inventory.give', 'admin.players.inventory.stash',
  'admin.players.money.view', 'admin.players.money.adjust',
  'admin.players.economy.give', 'admin.players.economy.remove',
  'admin.players.vehicles.locate', 'admin.players.vehicles.deliver',
  'admin.players.vehicles.give', 'admin.players.vehicles.set_garage_state',
  'admin.players.notes.read', 'admin.players.notes.write',
  'admin.tools.noclip', 'admin.tools.godmode', 'admin.tools.invisible',
  'admin.tools.infinite_ammo', 'admin.tools.set_ammo', 'admin.tools.delete_laser', 'admin.tools.nui_focus',
  'admin.self.admincar', 'admin.self.copy_coords', 'admin.self.tp_back', 'admin.self.tp_marker', 'admin.self.tp_coords',
  'admin.self.toggle_blips', 'admin.self.toggle_coords', 'admin.self.toggle_names', 'admin.self.toggle_duty',
  'admin.vehicle.spawn', 'admin.vehicle.delete', 'admin.vehicle.fix', 'admin.vehicle.refuel',
  'admin.vehicle.maxmods', 'admin.vehicle.change_plate', 'admin.vehicle.open_trunk',
  'admin.vehicle.sit', 'admin.vehicle.dev_menu',
  'admin.world.time', 'admin.world.announce', 'admin.world.blackout',
  'admin.world.revive_all', 'admin.world.revive_radius', 'admin.world.play_sound',
  'admin.world.vehicles.spawn', 'admin.world.vehicles.spawn_for_other',
  'admin.world.items.give_self', 'admin.world.items.give_other', 'admin.world.items.give_all',
  'admin.world.economy.give_all',
  'admin.world.teleport.self', 'admin.world.teleport.bring_player',
  'admin.world.weather.set_self', 'admin.world.weather.set_server',
  'admin.system.resources.view', 'admin.system.resources.start', 'admin.system.resources.stop', 'admin.system.resources.restart',
  'admin.system.logs.view', 'admin.system.logs.export', 'admin.system.logs.clear',
  'admin.system.permissions.view', 'admin.system.permissions.grant', 'admin.system.permissions.revoke',
]

const DEV_FALLBACK: AdminConfig = {
  tier: 'group.dev',
  tabs: ['dashboard', 'reports', 'players', 'world', 'system'],
  permissions: DEV_PERMS,
  registry: {
    keys: DEV_PERMS,
    tierOrder: ['group.jrmod', 'group.mod', 'group.admin', 'group.sudo', 'group.dev'],
    grants: {
      'group.jrmod': ['admin.menu.open', 'admin.players.view', 'admin.players.kick', 'admin.players.notes.read', 'admin.system.resources.view'],
      'group.mod':   ['admin.players.ban', 'admin.players.unban', 'admin.players.teleport_to', 'admin.players.bring', 'admin.players.inventory.view', 'admin.players.vehicles.locate', 'admin.players.notes.write', 'admin.world.teleport.self', 'admin.world.teleport.bring_player', 'admin.world.weather.set_self', 'admin.system.logs.view', 'admin.tools.noclip'],
      'group.admin': ['admin.tools.godmode', 'admin.tools.invisible', 'admin.players.spectate', 'admin.players.inventory.clear', 'admin.players.inventory.give', 'admin.players.vehicles.deliver', 'admin.players.money.view', 'admin.players.money.adjust', 'admin.players.character.switch', 'admin.world.vehicles.spawn', 'admin.world.vehicles.spawn_for_other', 'admin.world.items.give_self', 'admin.world.items.give_other', 'admin.world.weather.set_server', 'admin.system.resources.restart', 'admin.system.logs.export', 'admin.system.permissions.view'],
      'group.sudo':  ['admin.system.resources.start', 'admin.system.resources.stop', 'admin.system.logs.clear', 'admin.system.permissions.grant', 'admin.system.permissions.revoke'],
      'group.dev':   [],
    },
    userGrants: {},
  },
  staff: { name: 'Dev Preview', stateId: 'STR-DEV' },
}

const EMPTY_CONFIG: AdminConfig = {
  tier: '',
  tabs: [],
  permissions: [],
  registry: { keys: [], tierOrder: [], grants: {}, userGrants: {} },
  staff: { name: '', stateId: undefined },
}

const inGame = typeof (window as unknown as { invokeNative?: unknown }).invokeNative !== 'undefined'

export default function App() {
  const { settings } = useSettings()
  const [visible, setVisible] = useState(!inGame)
  const [expanded, setExpanded] = useState(settings.openExpanded)
  const [config, setConfig] = useState<AdminConfig>(inGame ? EMPTY_CONFIG : DEV_FALLBACK)
  const [route, setRoute] = useState<Route>('dashboard')

  useEffect(() => {
    if (inGame) return
    setPermissions(DEV_FALLBACK.permissions)
    if (DEV_FALLBACK.registry) setRegistry(DEV_FALLBACK.registry)
  }, [])

  useEffect(() => {
    if (visible) setExpanded(settings.openExpanded)
  }, [visible])

  const { classes } = useStyles({ expanded })

  useNuiEvent<{ visible: boolean }>('setVisible', (data) => {
    setVisible(Boolean(data?.visible))
  })

  useNuiEvent<AdminConfig>('setConfig', (data) => {
    if (!data) return
    setConfig(data)
    setPermissions(data.permissions ?? [])
    if (data.registry) setRegistry(data.registry)
    const fallbackRoute = pickDefaultRoute(data.tabs)
    if (fallbackRoute) setRoute(fallbackRoute)
  })

  useNuiEvent<{ keys: string[]; tierOrder: string[]; grants: Record<string, string[]> }>('registryUpdate', (data) => {
    setRegistry(data)
  })

  useNuiEvent<{ kind: string; rows: unknown[] }>('dataset', (data) => {
    if (data?.kind) ingest(data.kind, data.rows ?? [])
  })

  useNuiEvent<{ label: string; required: string }>('actionDenied', (data) => {
    notify({
      title: 'Server denied action',
      detail: `${data.label} · needs ${data.required}`,
      tone: 'destructive',
    })
  })

  useNuiEvent('accessRevoked', () => {
    notify({
      title: 'Admin access revoked',
      detail: 'Your menu was closed by a permission change.',
      tone: 'destructive',
    })
    setVisible(false)
  })

  const close = () => {
    setVisible(false)
    nui('exit')
  }

  useEffect(() => {
    if (!visible) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keyup', onKey)
    return () => window.removeEventListener('keyup', onKey)
  }, [visible])

  return (
    <Box className={classes.container}>
      <Transition transition="fade" duration={220} mounted={visible}>
        {(style) => (
          <Box className={classes.main} style={style}>
            <Sidebar
              allowedTabs={config.tabs}
              active={route}
              onSelect={setRoute}
            />
            <Box className={classes.content}>
              <Box className={classes.topbar}>
                <Box className={classes.topbarLeft}>
                  {expanded && <Logo size="sm" />}
                  <Box className={classes.crumb} aria-label="Current section">
                    {ROUTE_CRUMB[route] ?? 'Admin'}
                  </Box>
                </Box>
                <Box className={classes.identity}>
                  <Box className={classes.liveDot} aria-hidden />
                  <Text className={classes.staffName}>{config.staff.name}</Text>
                  <Badge size="xs" color="blue" variant="light">
                    {config.tier.replace('group.', '').toUpperCase()}
                  </Badge>
                </Box>
                <Group spacing={4}>
                  <Tooltip label="Settings" withinPortal position="bottom" transition="pop">
                    <button
                      className={`${classes.iconBtn} ${route === 'settings' ? classes.iconBtnActive : ''}`}
                      onClick={() => setRoute(route === 'settings' ? 'dashboard' : 'settings')}
                      aria-label="Settings"
                    >
                      <TbSettings />
                    </button>
                  </Tooltip>
                  <Tooltip label={expanded ? 'Collapse to compact' : 'Expand to tablet'} withinPortal position="bottom" transition="pop">
                    <button
                      className={classes.iconBtn}
                      onClick={() => setExpanded((e) => !e)}
                      aria-label={expanded ? 'Collapse' : 'Expand'}
                    >
                      {expanded ? <TbLayoutSidebarRightCollapse /> : <TbLayoutSidebarRightExpand />}
                    </button>
                  </Tooltip>
                  <Tooltip label="Close (Esc)" withinPortal position="bottom" transition="pop">
                    <button className={classes.iconBtn} onClick={close} aria-label="Close">
                      <TbX />
                    </button>
                  </Tooltip>
                </Group>
              </Box>
              <RouteView route={route} />
            </Box>
            <Toaster />
            <ConfirmHost />
            <PlayerPickerHost />
            <CommandPalette onNavigate={(r) => setRoute(r as Route)} />
          </Box>
        )}
      </Transition>
    </Box>
  )

}

const ROUTE_CRUMB: Record<Route, string> = {
  'dashboard':          'Overview · Dashboard',
  'self':               'Overview · Self',
  'reports':            'Roster · Reports',
  'players':            'Roster · Players',
  'world.vehicles':     'World · Vehicles',
  'world.items':        'World · Items',
  'world.teleport':     'World · Teleport',
  'world.weather':      'World · Weather',
  'world.server':       'World · Server',
  'system.resources':   'System · Resources',
  'system.logs':        'System · Logs',
  'system.permissions': 'System · Permissions',
  'settings':           'Settings',
}

function pickDefaultRoute(tabs: TabKey[]): Route | null {
  if (tabs.includes('dashboard')) return 'dashboard'
  if (tabs.includes('reports'))   return 'reports'
  if (tabs.includes('players'))   return 'players'
  if (tabs.includes('world'))     return 'world.vehicles'
  if (tabs.includes('system'))    return 'system.resources'
  return null
}

function RouteView({ route }: { route: Route }) {
  switch (route) {
    case 'dashboard':          return <Dashboard />
    case 'self':               return <Self />
    case 'reports':            return <Reports />
    case 'players':            return <Players />
    case 'world.vehicles':     return <Vehicles />
    case 'world.items':        return <Items />
    case 'world.teleport':     return <Teleport />
    case 'world.weather':      return <Weather />
    case 'world.server':       return <Server />
    case 'system.resources':   return <Resources />
    case 'system.logs':        return <Logs />
    case 'system.permissions': return <Permissions />
    case 'settings':           return <Settings />
  }
}
