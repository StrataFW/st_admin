import { useState, useCallback, useMemo } from 'react'
import {
  Box, Stack, Text, ScrollArea, createStyles, Portal,
  UnstyledButton, Divider,
} from '@mantine/core'
import {
  TbLayoutDashboard, TbUsers, TbCar, TbBox, TbMap2, TbCloud,
  TbServer2, TbFileText, TbShieldLock,
  TbGhost2, TbShieldHalf, TbEyeOff, TbBoltFilled, TbCrosshair, TbHandClick,
  TbCompass, TbBroadcast, TbFlag,
} from 'react-icons/tb'
import type { TabKey } from '../types'
import Logo from './Logo'
import { act } from '../nui'
import { PERMS, usePermissions } from '../permissions'

const collapsedWidth = 'clamp(46px, 2.35vw, 58px)'
const expandedWidth  = 'clamp(150px, 7.6vw, 188px)'

const useStyles = createStyles((theme, { collapsed }: { collapsed: boolean }) => ({
  sidebar: {
    width: collapsed ? collapsedWidth : expandedWidth,
    minWidth: collapsed ? collapsedWidth : expandedWidth,
    height: '100%',
    backgroundColor: theme.colors.dark[7],
    borderRight: `1px solid ${theme.colors.dark[5]}`,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    transition: 'width 200ms ease, min-width 200ms ease',
  },
  brand: {
    padding: 'clamp(12px, 0.85vw, 18px) clamp(10px, 0.6vw, 14px)',
    borderBottom: `1px solid ${theme.colors.dark[5]}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: collapsed ? 'center' : 'flex-start',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: collapsed ? 'center' : 'flex-start',
    gap: 'clamp(8px, 0.45vw, 11px)',
    width: '100%',
    padding: collapsed
      ? 'clamp(8px, 0.45vw, 11px) 0'
      : 'clamp(6px, 0.4vw, 10px) clamp(10px, 0.6vw, 14px)',
    color: theme.colors.dark[1],
    fontSize: 'clamp(12px, 0.6vw, 14px)',
    transition: 'background-color 150ms',
    '& svg': {
      width: 'clamp(16px, 0.85vw, 21px)',
      height: 'clamp(16px, 0.85vw, 21px)',
      flexShrink: 0,
    },
    '&:hover': {
      backgroundColor: theme.colors.dark[6],
      color: theme.white,
    },
  },
  navItemActive: {
    backgroundColor: theme.colors.dark[6],
    color: theme.colors[theme.primaryColor][4],
    borderLeft: collapsed ? 'none' : `2px solid ${theme.colors[theme.primaryColor][5]}`,
  },
  tooltip: {
    position: 'fixed' as const,
    pointerEvents: 'none' as const,
    padding: 'clamp(4px, 0.3vw, 6px) clamp(8px, 0.45vw, 12px)',
    backgroundColor: theme.colors.dark[5],
    color: theme.white,
    fontSize: 'clamp(11px, 0.55vw, 13px)',
    fontWeight: 500,
    borderRadius: theme.radius.sm,
    whiteSpace: 'nowrap' as const,
    zIndex: 10000,
  },
  navList: {
    padding: collapsed
      ? 'clamp(8px, 0.45vw, 12px) 4px'
      : 'clamp(8px, 0.45vw, 12px) clamp(6px, 0.35vw, 9px)',
    flex: 1,
  },
  sectionLabel: {
    fontSize: 'clamp(9px, 0.48vw, 11px)',
    color: theme.colors.dark[3],
    textTransform: 'uppercase' as const,
    fontWeight: 700,
    padding: collapsed ? '6px 0 2px 0' : '6px 10px 2px 10px',
    letterSpacing: 0.5,
    textAlign: (collapsed ? 'center' : 'left') as 'center' | 'left',
  },
  toolsRow: {
    display: 'flex',
    flexDirection: collapsed ? 'column' : 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'clamp(4px, 0.3vw, 6px)',
    padding: collapsed
      ? 'clamp(8px, 0.5vw, 11px) 0'
      : 'clamp(8px, 0.5vw, 11px) clamp(8px, 0.5vw, 10px)',
    borderTop: `1px solid ${theme.colors.dark[5]}`,
  },
  toolBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 'clamp(28px, 1.6vw, 36px)',
    height: 'clamp(28px, 1.6vw, 36px)',
    borderRadius: theme.radius.sm,
    color: theme.colors.dark[2],
    backgroundColor: 'transparent',
    border: `1px solid ${theme.colors.dark[5]}`,
    transition: 'background-color 120ms, color 120ms, border-color 120ms',
    '& svg': {
      width: 'clamp(14px, 0.8vw, 18px)',
      height: 'clamp(14px, 0.8vw, 18px)',
    },
    '&:hover': {
      color: theme.white,
      backgroundColor: theme.colors.dark[6],
      borderColor: theme.colors.dark[4],
    },
  },
  toolBtnActive: {
    color: theme.colors[theme.primaryColor][3],
    backgroundColor: theme.fn.rgba(theme.colors[theme.primaryColor][9], 0.4),
    borderColor: theme.colors[theme.primaryColor][7],
    '&:hover': {
      color: theme.colors[theme.primaryColor][2],
      backgroundColor: theme.fn.rgba(theme.colors[theme.primaryColor][9], 0.55),
      borderColor: theme.colors[theme.primaryColor][6],
    },
  },
}))

type Route = 'dashboard' | 'self' | 'reports' | 'players' | 'world.vehicles' | 'world.items' | 'world.teleport' | 'world.weather' | 'world.server' | 'system.resources' | 'system.logs' | 'system.permissions' | 'settings'

interface NavItem {
  label: string
  route: Route
  section: string
  tab: TabKey
  icon: React.ReactNode
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',   route: 'dashboard',          section: 'Overview', tab: 'dashboard', icon: <TbLayoutDashboard /> },
  { label: 'Self',        route: 'self',               section: 'Overview', tab: 'dashboard', icon: <TbCompass /> },
  { label: 'Reports',     route: 'reports',            section: 'Roster',   tab: 'reports',   icon: <TbFlag /> },
  { label: 'Players',     route: 'players',            section: 'Roster',   tab: 'players',   icon: <TbUsers /> },
  { label: 'Vehicles',    route: 'world.vehicles',     section: 'World',   tab: 'world',   icon: <TbCar /> },
  { label: 'Items',       route: 'world.items',        section: 'World',   tab: 'world',   icon: <TbBox /> },
  { label: 'Teleport',    route: 'world.teleport',     section: 'World',   tab: 'world',   icon: <TbMap2 /> },
  { label: 'Weather',     route: 'world.weather',      section: 'World',   tab: 'world',   icon: <TbCloud /> },
  { label: 'Server',      route: 'world.server',       section: 'World',   tab: 'world',   icon: <TbBroadcast /> },
  { label: 'Resources',   route: 'system.resources',   section: 'System',  tab: 'system',  icon: <TbServer2 /> },
  { label: 'Logs',        route: 'system.logs',        section: 'System',  tab: 'system',  icon: <TbFileText /> },
  { label: 'Permissions', route: 'system.permissions', section: 'System',  tab: 'system',  icon: <TbShieldLock /> },
]

interface Props {
  allowedTabs: TabKey[]
  active: Route
  onSelect: (route: Route) => void
}

interface TooltipState { label: string; top: number; left: number }

const collapsed = true

export default function Sidebar({ allowedTabs, active, onSelect }: Props) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const [tools, setTools] = useState({
    noclip: false, godmode: false, invisible: false,
    infiniteAmmo: false, deleteLaser: false, nuiFocus: false,
  })
  const { classes, cx } = useStyles({ collapsed })
  const { has } = usePermissions()

  const toggleTool = (key: keyof typeof tools, perm: string, label: string) => {
    const next = !tools[key]
    setTools((s) => ({ ...s, [key]: next }))
    act({
      perm,
      label,
      detail: next ? 'On' : 'Off',
      tone: next ? 'success' : 'info',
      payload: { state: next },
    })
  }

  const showTooltip = useCallback((e: React.MouseEvent, label: string) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setTooltip({ label, top: rect.top + rect.height / 2, left: rect.right + 8 })
  }, [])
  const hideTooltip = useCallback(() => setTooltip(null), [])

  const filtered = useMemo(
    () => NAV_ITEMS.filter((item) => allowedTabs.includes(item.tab)),
    [allowedTabs],
  )

  let lastSection = ''

  return (
    <Box className={classes.sidebar}>
      <Box className={classes.brand}>
        <Logo wordmark={!collapsed} size="md" tagline={!collapsed ? 'Admin' : undefined} />
      </Box>
      <ScrollArea sx={{ flex: 1, minHeight: 0, minWidth: 0 }}>
        <Stack spacing={2} className={classes.navList} sx={{ minWidth: 0, minHeight: 0 }}>
          {filtered.map((item, idx) => {
            const showSection = item.section !== lastSection
            if (showSection) lastSection = item.section
            const isActive = active === item.route

            return (
              <div key={item.route}>
                {showSection && idx > 0 && <Divider my={4} color="dark.5" />}
                {showSection && !collapsed && (
                  <Text className={classes.sectionLabel}>{item.section}</Text>
                )}
                <UnstyledButton
                  className={cx(classes.navItem, isActive && classes.navItemActive)}
                  onClick={() => onSelect(item.route)}
                  onMouseEnter={collapsed ? (e) => showTooltip(e, item.label) : undefined}
                  onMouseLeave={collapsed ? hideTooltip : undefined}
                >
                  {item.icon}
                  {!collapsed && <Text size="xs">{item.label}</Text>}
                </UnstyledButton>
              </div>
            )
          })}
        </Stack>
      </ScrollArea>
      <Box className={classes.toolsRow}>
        {has(PERMS.tools.noclip) && (
          <ToolButton
            label={`Noclip ${tools.noclip ? 'on' : 'off'}`}
            active={tools.noclip}
            collapsed={collapsed}
            onShowTip={showTooltip}
            onHideTip={hideTooltip}
            classes={classes}
            cx={cx}
            onClick={() => toggleTool('noclip', PERMS.tools.noclip, 'Noclip toggled')}
            icon={<TbGhost2 />}
          />
        )}
        {has(PERMS.tools.godmode) && (
          <ToolButton
            label={`Godmode ${tools.godmode ? 'on' : 'off'}`}
            active={tools.godmode}
            collapsed={collapsed}
            onShowTip={showTooltip}
            onHideTip={hideTooltip}
            classes={classes}
            cx={cx}
            onClick={() => toggleTool('godmode', PERMS.tools.godmode, 'Godmode toggled')}
            icon={<TbShieldHalf />}
          />
        )}
        {has(PERMS.tools.invisible) && (
          <ToolButton
            label={`Invisible ${tools.invisible ? 'on' : 'off'}`}
            active={tools.invisible}
            collapsed={collapsed}
            onShowTip={showTooltip}
            onHideTip={hideTooltip}
            classes={classes}
            cx={cx}
            onClick={() => toggleTool('invisible', PERMS.tools.invisible, 'Invisible toggled')}
            icon={<TbEyeOff />}
          />
        )}
        {has(PERMS.tools.infiniteAmmo) && (
          <ToolButton
            label={`Infinite ammo ${tools.infiniteAmmo ? 'on' : 'off'}`}
            active={tools.infiniteAmmo}
            collapsed={collapsed}
            onShowTip={showTooltip}
            onHideTip={hideTooltip}
            classes={classes}
            cx={cx}
            onClick={() => toggleTool('infiniteAmmo', PERMS.tools.infiniteAmmo, 'Infinite ammo toggled')}
            icon={<TbBoltFilled />}
          />
        )}
        {has(PERMS.tools.deleteLaser) && (
          <ToolButton
            label={`Delete laser ${tools.deleteLaser ? 'on' : 'off'}`}
            active={tools.deleteLaser}
            collapsed={collapsed}
            onShowTip={showTooltip}
            onHideTip={hideTooltip}
            classes={classes}
            cx={cx}
            onClick={() => toggleTool('deleteLaser', PERMS.tools.deleteLaser, 'Delete laser toggled')}
            icon={<TbCrosshair />}
          />
        )}
        {has(PERMS.tools.nuiFocus) && (
          <ToolButton
            label={`NUI focus ${tools.nuiFocus ? 'on' : 'off'}`}
            active={tools.nuiFocus}
            collapsed={collapsed}
            onShowTip={showTooltip}
            onHideTip={hideTooltip}
            classes={classes}
            cx={cx}
            onClick={() => toggleTool('nuiFocus', PERMS.tools.nuiFocus, 'NUI focus toggled')}
            icon={<TbHandClick />}
          />
        )}
      </Box>
      {tooltip && (
        <Portal>
          <Box
            className={classes.tooltip}
            style={{ top: tooltip.top, left: tooltip.left, transform: 'translateY(-50%)' }}
          >
            {tooltip.label}
          </Box>
        </Portal>
      )}
    </Box>
  )
}

interface ToolButtonProps {
  label: string
  active: boolean
  collapsed: boolean
  icon: React.ReactNode
  onClick: () => void
  onShowTip: (e: React.MouseEvent, label: string) => void
  onHideTip: () => void
  classes: { toolBtn: string; toolBtnActive: string }
  cx: (...args: unknown[]) => string
}

function ToolButton({ label, active, icon, onClick, onShowTip, onHideTip, classes, cx }: ToolButtonProps) {
  return (
    <UnstyledButton
      className={cx(classes.toolBtn, active && classes.toolBtnActive)}
      onClick={onClick}
      onMouseEnter={(e: React.MouseEvent) => onShowTip(e, label)}
      onMouseLeave={onHideTip}
      aria-pressed={active}
      aria-label={label}
    >
      {icon}
    </UnstyledButton>
  )
}

export type { Route }
