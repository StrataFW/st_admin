import { useMemo, useState } from 'react'
import {
  Badge, Box, Button, Divider, Group, SegmentedControl, Select, Stack, Text, TextInput, Tooltip,
  createStyles,
} from '@mantine/core'
import {
  TbShield, TbShieldCheck, TbShieldLock, TbCrown, TbSearch,
  TbCheck, TbX, TbRefresh, TbLock, TbUserCog, TbPlus, TbTrash,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act } from '../nui'
import { PERMS, usePermissions } from '../permissions'
import { useRegistry, tierHasDirect, tierHasInherited } from '../registry'

interface TierMeta {
  name: string
  label: string
  icon: React.ReactNode
  color: string
}

const TIER_META: Record<string, TierMeta> = {
  'group.jrmod': { name: 'group.jrmod', label: 'Jr. Mod', icon: <TbShield />,      color: 'gray'   },
  'group.mod':   { name: 'group.mod',   label: 'Mod',     icon: <TbShield />,      color: 'yellow' },
  'group.admin': { name: 'group.admin', label: 'Admin',   icon: <TbShieldCheck />, color: 'orange' },
  'group.sudo':  { name: 'group.sudo',  label: 'Sudo',    icon: <TbShieldLock />,  color: 'red'    },
  'group.dev':   { name: 'group.dev',   label: 'Dev',     icon: <TbCrown />,       color: 'violet' },
}

function sectionOf(key: string): string {
  if (key === 'admin.menu.open')           return 'Menu'
  if (key.startsWith('admin.players.'))    return 'Players'
  if (key.startsWith('admin.world.'))      return 'World'
  if (key.startsWith('admin.tools.'))      return 'Personal Tools'
  if (key.startsWith('admin.system.'))     return 'System'
  return 'Other'
}

const SECTION_ORDER = ['Menu', 'Players', 'World', 'Personal Tools', 'System', 'Other']

const useStyles = createStyles((theme) => ({
  group: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    fontWeight: 700,
    paddingTop: 'clamp(4px, 0.3vw, 8px)',
  },
  tierBar: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 'clamp(6px, 0.4vw, 10px)',
    padding: 'clamp(10px, 0.7vw, 14px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  tierChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: 'clamp(4px, 0.3vw, 6px) clamp(8px, 0.55vw, 12px)',
    borderRadius: theme.radius.sm,
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    fontWeight: 700,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
    cursor: 'pointer',
    transition: 'transform 100ms',
    '&:hover': { transform: 'translateY(-1px)' },
  },
  tierChipActive: {
    boxShadow: `0 0 0 2px ${theme.white}`,
  },
  permRow: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: 'clamp(10px, 0.7vw, 14px)',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(10px, 0.7vw, 14px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  permKey: {
    fontFamily: 'monospace',
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    color: theme.white,
  },
  permSubtitle: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    marginTop: 2,
  },
  statusBtn: {
    minWidth: 'clamp(60px, 4vw, 80px)',
    fontFamily: 'monospace',
    textTransform: 'none' as const,
    letterSpacing: 0,
  },
  lockedRow: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  emptyState: {
    padding: 'clamp(20px, 1.6vw, 36px)',
    border: `1px dashed ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    textAlign: 'center' as const,
    color: theme.colors.dark[3],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
  banner: {
    padding: 'clamp(8px, 0.55vw, 12px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.fn.rgba(theme.colors.blue[9], 0.18),
    border: `1px solid ${theme.colors.blue[8]}`,
    borderRadius: theme.radius.sm,
    color: theme.colors.blue[2],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
  },
}))

export default function Permissions() {
  const { classes, cx, theme } = useStyles()
  const registry = useRegistry()
  const { has } = usePermissions()
  const canGrant  = has(PERMS.system.permissions.view) && has('admin.system.permissions.grant')
  const canRevoke = has(PERMS.system.permissions.view) && has('admin.system.permissions.revoke')

  const editableTiers = useMemo(
    () => registry.tierOrder.filter((t) => t !== 'group.dev'),
    [registry.tierOrder],
  )

  const [selectedTier, setSelectedTier] = useState<string | null>(editableTiers[0] ?? null)
  const [query, setQuery] = useState('')
  const [view, setView]   = useState<'all' | 'direct' | 'inherited' | 'missing'>('all')

  const visibleKeys = useMemo(() => {
    const q = query.trim().toLowerCase()
    return registry.keys.filter((k) => {
      if (q && !k.toLowerCase().includes(q)) return false
      if (!selectedTier) return true
      const direct = tierHasDirect(registry, selectedTier, k)
      const inherited = tierHasInherited(registry, selectedTier, k)
      if (view === 'direct'    && !direct)  return false
      if (view === 'inherited' && !inherited) return false
      if (view === 'missing'   && inherited) return false
      return true
    })
  }, [registry, selectedTier, query, view])

  const sections = useMemo(() => {
    const grouped: Record<string, string[]> = {}
    visibleKeys.forEach((k) => {
      const s = sectionOf(k)
      ;(grouped[s] = grouped[s] || []).push(k)
    })
    return SECTION_ORDER.filter((s) => grouped[s]?.length).map((s) => ({ section: s, keys: grouped[s] }))
  }, [visibleKeys])

  return (
    <PageShell
      title="Permissions"
      subtitle="Live grant editor — changes write to the database immediately and propagate to every connected admin"
    >
      <Box className={classes.banner}>
        <Group spacing={6}>
          <TbLock size={14} />
          <Text>
            <b>group.dev</b> always inherits every key and cannot be edited (lockout safety).
            Edits below require the <b>admin.system.permissions.grant</b> / <b>revoke</b> keys.
          </Text>
        </Group>
      </Box>

      <Text className={classes.group}>Tier</Text>
      <Box className={classes.tierBar}>
        {registry.tierOrder.map((tier) => {
          const meta = TIER_META[tier] ?? { name: tier, label: tier.replace('group.', ''), icon: <TbShield />, color: 'gray' }
          const isActive = selectedTier === tier
          const isDev = tier === 'group.dev'
          const directCount = (registry.grants[tier] ?? []).length

          return (
            <Box
              key={tier}
              className={cx(classes.tierChip, isActive && classes.tierChipActive)}
              onClick={() => !isDev && setSelectedTier(tier)}
              sx={(th) => ({
                backgroundColor: th.fn.rgba(th.colors[meta.color][8], 0.35),
                color: th.colors[meta.color][3],
                border: `1px solid ${th.colors[meta.color][7]}`,
                cursor: isDev ? 'not-allowed' : 'pointer',
                opacity: isDev ? 0.7 : 1,
              })}
            >
              {meta.icon}
              {meta.label}
              <Badge size="xs" color={meta.color} variant="filled" sx={{ marginLeft: 4 }}>
                {isDev ? '∞' : directCount}
              </Badge>
            </Box>
          )
        })}
      </Box>

      {!selectedTier && (
        <Box className={classes.emptyState}>Pick a tier above to inspect its grants</Box>
      )}

      {selectedTier && (
        <>
          <Group position="apart" align="flex-end">
            <Stack spacing={0}>
              <Text className={classes.group}>Editing {TIER_META[selectedTier]?.label ?? selectedTier}</Text>
              <Text className={classes.permSubtitle}>
                {(registry.grants[selectedTier] ?? []).length} direct ·
                {' '}{registry.keys.filter((k) => tierHasInherited(registry, selectedTier, k)).length} effective (with inheritance)
              </Text>
            </Stack>
            <Tooltip label="Restore this tier to its seed defaults" withinPortal position="left">
              <Button
                size="xs"
                variant="subtle"
                color="gray"
                leftIcon={<TbRefresh />}
                disabled={!canGrant || !canRevoke}
                onClick={() => act({
                  perm: 'admin.system.permissions.grant',
                  label: 'Tier reset to defaults',
                  detail: TIER_META[selectedTier]?.label ?? selectedTier,
                  tone: 'pending',
                  payload: { tier: selectedTier },
                })}
              >
                Reset
              </Button>
            </Tooltip>
          </Group>

          <SegmentedControl
            fullWidth
            value={view}
            onChange={(v) => setView(v as typeof view)}
            data={[
              { label: 'All',       value: 'all' },
              { label: 'Direct',    value: 'direct' },
              { label: 'Inherited', value: 'inherited' },
              { label: 'Missing',   value: 'missing' },
            ]}
          />

          <TextInput
            icon={<TbSearch />}
            placeholder="Filter by permission key"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
          />

          {sections.length === 0 && (
            <Box className={classes.emptyState}>No permissions match those filters</Box>
          )}
          <UserOverrides
            classes={classes}
            canGrant={canGrant}
            canRevoke={canRevoke}
          />

          {sections.map(({ section, keys }) => (
            <Box key={section}>
              <Text className={classes.group}>{section}</Text>
              <Stack spacing={6}>
                {keys.map((key) => {
                  const direct = tierHasDirect(registry, selectedTier, key)
                  const inheritedOnly = !direct && tierHasInherited(registry, selectedTier, key)
                  return (
                    <Box key={key} className={classes.permRow}>
                      <Stack spacing={2} sx={{ minWidth: 0 }}>
                        <Text className={classes.permKey}>{key}</Text>
                        {inheritedOnly && (
                          <Text className={classes.permSubtitle}>
                            inherited from a lower tier — revoke at the source to remove
                          </Text>
                        )}
                      </Stack>

                      <PermAction
                        tier={selectedTier}
                        permKey={key}
                        direct={direct}
                        inherited={inheritedOnly}
                        canGrant={canGrant}
                        canRevoke={canRevoke}
                        classes={classes}
                        theme={theme}
                      />
                    </Box>
                  )
                })}
              </Stack>
            </Box>
          ))}
        </>
      )}
    </PageShell>
  )
}

interface PermActionProps {
  tier: string
  permKey: string
  direct: boolean
  inherited: boolean
  canGrant: boolean
  canRevoke: boolean
  classes: { statusBtn: string }
  theme: { colors: Record<string, string[]> }
}

function PermAction({ tier, permKey, direct, inherited, canGrant, canRevoke, classes }: PermActionProps) {
  if (inherited) {
    return (
      <Badge size="md" color="gray" variant="light">inherited</Badge>
    )
  }
  if (direct) {
    return (
      <Button
        size="xs"
        variant="filled"
        color="teal"
        className={classes.statusBtn}
        leftIcon={<TbCheck />}
        disabled={!canRevoke}
        onClick={() => act({
          perm: 'admin.system.permissions.revoke',
          label: 'Permission revoked',
          detail: `${tier} · ${permKey}`,
          tone: 'destructive',
          payload: { tier, key: permKey },
        })}
      >
        Granted
      </Button>
    )
  }
  return (
    <Button
      size="xs"
      variant="subtle"
      color="gray"
      className={classes.statusBtn}
      leftIcon={<TbX />}
      disabled={!canGrant}
      onClick={() => act({
        perm: 'admin.system.permissions.grant',
        label: 'Permission granted',
        detail: `${tier} · ${permKey}`,
        tone: 'success',
        payload: { tier, key: permKey },
      })}
    >
      Grant
    </Button>
  )
}

interface UserOverridesProps {
  classes: ReturnType<typeof useStyles>['classes']
  canGrant: boolean
  canRevoke: boolean
}

function UserOverrides({ classes, canGrant, canRevoke }: UserOverridesProps) {
  const registry = useRegistry()
  const entries = useMemo(
    () => Object.entries(registry.userGrants).filter(([, keys]) => keys.length > 0),
    [registry.userGrants],
  )

  const [stateId, setStateId] = useState('')
  const [permKey, setPermKey] = useState<string | null>(null)

  const onAdd = () => {
    if (!stateId.trim() || !permKey) return
    act({
      perm: 'admin.system.permissions.grant',
      label: 'User permission granted',
      detail: `${stateId} · ${permKey}`,
      tone: 'success',
      payload: { stateId: stateId.trim(), key: permKey },
    })
    setStateId('')
    setPermKey(null)
  }

  return (
    <Box>
      <Group spacing={6} align="center" mt="sm" mb="xs">
        <TbUserCog size={14} />
        <Text className={classes.group} sx={{ paddingTop: 0 }}>Per-player overrides</Text>
      </Group>
      <Text className={classes.permSubtitle} mb="xs">
        Additive — these stack on top of a player's tier grants. They cannot remove tier perms.
      </Text>

      <Box className={classes.permRow} sx={{ gridTemplateColumns: '1fr 1fr auto auto' }}>
        <TextInput
          size="xs"
          placeholder="State ID (e.g. STR-12345)"
          value={stateId}
          onChange={(e) => setStateId(e.currentTarget.value)}
        />
        <Select
          size="xs"
          placeholder="Permission key"
          searchable
          clearable
          value={permKey}
          onChange={setPermKey}
          data={registry.keys.map((k) => ({ value: k, label: k }))}
        />
        <Button
          size="xs"
          leftIcon={<TbPlus />}
          disabled={!canGrant || !stateId.trim() || !permKey}
          onClick={onAdd}
        >
          Grant
        </Button>
      </Box>

      <Divider my="sm" />

      {entries.length === 0 && (
        <Box className={classes.emptyState}>No per-player overrides set</Box>
      )}

      <Stack spacing={6}>
        {entries.map(([sid, keys]) => (
          <Box key={sid} className={classes.permRow} sx={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
            <Stack spacing={2} sx={{ minWidth: 0 }}>
              <Text className={classes.permKey}>{sid}</Text>
              <Group spacing={4} sx={{ flexWrap: 'wrap' }}>
                {keys.map((k) => (
                  <Badge
                    key={k}
                    size="sm"
                    color="blue"
                    variant="light"
                    rightSection={
                      canRevoke ? (
                        <TbX
                          size={10}
                          style={{ cursor: 'pointer' }}
                          onClick={() => act({
                            perm: 'admin.system.permissions.revoke',
                            label: 'User permission revoked',
                            detail: `${sid} · ${k}`,
                            tone: 'destructive',
                            payload: { stateId: sid, key: k },
                          })}
                        />
                      ) : undefined
                    }
                  >
                    {k}
                  </Badge>
                ))}
              </Group>
            </Stack>
            <Tooltip label="Clear every override for this state id" withinPortal position="left">
              <Button
                size="xs"
                variant="subtle"
                color="red"
                leftIcon={<TbTrash />}
                disabled={!canRevoke}
                onClick={() => act({
                  perm: 'admin.system.permissions.revoke',
                  label: 'User overrides cleared',
                  detail: sid,
                  tone: 'destructive',
                  payload: { stateId: sid },
                })}
              >
                Clear
              </Button>
            </Tooltip>
          </Box>
        ))}
      </Stack>
    </Box>
  )
}
