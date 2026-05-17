import React, { useState } from 'react'
import {
  Badge, Box, Button, Collapse, Group, SegmentedControl, Stack, Text, Textarea,
  createStyles,
} from '@mantine/core'
import {
  TbArrowLeft, TbUser, TbCircleDot, TbCircleOff, TbHammer,
  TbCurrentLocation, TbCrosshair, TbLogout, TbBan, TbHistory,
  TbWallet, TbBuildingBank, TbCar, TbPackage, TbNotes,
  TbFingerprint, TbCalendar, TbPhone, TbId, TbDeviceGamepad2,
  TbHeartbeat, TbBomb, TbFlame, TbSkull, TbMoodSad, TbBolt,
  TbSnowflake, TbMicrophoneOff, TbHandStop, TbBoxMultiple,
  TbShirt, TbUsersGroup, TbBriefcase, TbMessage, TbAlertTriangle,
  TbCoin, TbCoinOff, TbArchive, TbChevronDown, TbChevronUp,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act, confirmAct } from '../nui'
import { PERMS, usePermissions } from '../permissions'
import { useParamDataset } from '../datasets'

type Status = 'online' | 'offline' | 'banned'

interface PlayerLike {
  id: number
  name: string
  stateId: string
  charId?: number
  userId?: number
  status: Status
  tier?: string
  ping?: number
  timeLabel?: string
  playtime?: string
  banReason?: string
  banExpires?: string
}

interface Detail {
  firstName: string
  lastName: string
  gender: string
  dob: string
  phone: string
  licenses: string[]
  characters: { charId: number; name: string; active: boolean }[]
  inventory: { name: string; label: string; count: number; weight: number }[]
  vehicles: { plate: string; model: string; label: string; garage: string; stored: boolean }[]
  money: { cash: number; bank: number; dirty: number }
  history: { ts: string; kind: string; message: string }[]
  notes: { id?: number; author: string; body: string; created_at?: string }[]
}

const STATUS_META: Record<Status, { label: string; color: string; icon: React.ReactNode }> = {
  online:  { label: 'Online',  color: 'teal',  icon: <TbCircleDot /> },
  offline: { label: 'Offline', color: 'gray',  icon: <TbCircleOff /> },
  banned:  { label: 'Banned',  color: 'red',   icon: <TbHammer /> },
}

type Tab = 'overview' | 'inventory' | 'vehicles' | 'money' | 'history' | 'notes'

const useStyles = createStyles((theme) => ({
  back: {
    alignSelf: 'flex-start',
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    color: theme.colors.dark[2],
    marginBottom: 4,
  },
  hero: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    gap: 'clamp(12px, 0.9vw, 18px)',
    alignItems: 'center',
    padding: 'clamp(14px, 1vw, 22px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.md,
  },
  avatar: {
    width: 'clamp(54px, 3.4vw, 80px)',
    height: 'clamp(54px, 3.4vw, 80px)',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.dark[6],
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: theme.colors.dark[1],
    position: 'relative',
    fontSize: 32,
  },
  statusDot: {
    position: 'absolute' as const,
    bottom: -3,
    right: -3,
    width: 'clamp(14px, 0.9vw, 18px)',
    height: 'clamp(14px, 0.9vw, 18px)',
    borderRadius: '50%',
    border: `3px solid ${theme.colors.dark[7]}`,
  },
  name: {
    fontSize: 'clamp(16px, 1vw, 22px)',
    fontWeight: 700,
    color: theme.white,
    lineHeight: 1.1,
  },
  meta: {
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    color: theme.colors.dark[2],
    marginTop: 4,
  },
  quickBar: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(6px, 0.45vw, 10px)',
    padding: 'clamp(10px, 0.7vw, 14px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  actionRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  moreToggle: {
    alignSelf: 'flex-end',
    marginTop: 2,
  },
  banner: {
    padding: 'clamp(10px, 0.7vw, 14px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.fn.rgba(theme.colors.red[9], 0.25),
    border: `1px solid ${theme.colors.red[8]}`,
    borderRadius: theme.radius.sm,
    color: theme.colors.red[2],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
  },
  groupLabel: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    fontWeight: 700,
    paddingTop: 'clamp(4px, 0.3vw, 8px)',
  },
  card: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    overflow: 'hidden',
  },
  cardPad: {
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    padding: 'clamp(12px, 0.85vw, 18px)',
  },
  kvGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))',
    gap: 'clamp(10px, 0.7vw, 14px)',
  },
  kv: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    fontSize: 'clamp(11px, 0.6vw, 13px)',
  },
  kvLabel: {
    fontSize: 'clamp(9px, 0.5vw, 11px)',
    color: theme.colors.dark[2],
    textTransform: 'uppercase' as const,
    letterSpacing: '0.06em',
    fontWeight: 600,
  },
  kvValue: { color: theme.white, fontSize: 'clamp(12px, 0.65vw, 14px)' },
  rowItem: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr auto',
    alignItems: 'center',
    gap: 'clamp(10px, 0.7vw, 14px)',
    padding: 'clamp(8px, 0.55vw, 12px) clamp(12px, 0.85vw, 16px)',
    borderBottom: `1px solid ${theme.colors.dark[6]}`,
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    '&:last-of-type': { borderBottom: 'none' },
  },
  rowIcon: {
    width: 'clamp(28px, 1.6vw, 36px)',
    height: 'clamp(28px, 1.6vw, 36px)',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dark[6],
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: theme.colors.dark[1],
  },
  moneyGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(160px, 100%), 1fr))',
    gap: 'clamp(8px, 0.6vw, 12px)',
  },
  moneyCard: {
    padding: 'clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  moneyAmount: {
    fontSize: 'clamp(18px, 1.1vw, 24px)',
    fontWeight: 700,
    color: theme.white,
    fontVariantNumeric: 'tabular-nums',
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
  noteCard: {
    padding: 'clamp(10px, 0.7vw, 14px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  noteHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  noteAuthor: {
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    fontWeight: 600,
    color: theme.colors[theme.primaryColor][4],
  },
  noteTime: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[3] },
  noteBody: { fontSize: 'clamp(11px, 0.6vw, 13px)', color: theme.colors.dark[0], marginTop: 6 },
}))

interface Props {
  player: PlayerLike
  onBack: () => void
}

export default function PlayerDetail({ player, onBack }: Props) {
  const { classes, theme } = useStyles()
  const { hasAny } = usePermissions()
  const [tab, setTab] = useState<Tab>('overview')
  const [noteDraft, setNoteDraft] = useState('')
  const [showMore, setShowMore] = useState(false)
  const status = STATUS_META[player.status]
  const { rows: detailRows } = useParamDataset<Detail>('playerDetail', { stateId: player.stateId })
  const detail = detailRows[0]

  const hasMoreActions = player.status === 'online' && hasAny(
    PERMS.players.control.freeze, PERMS.players.control.mute, PERMS.players.control.cuffs,
    PERMS.players.ped.drunk, PERMS.players.control.bucket,
    PERMS.players.life.kill, PERMS.players.life.fire, PERMS.players.life.explode,
  )

  return (
    <PageShell title={player.name} subtitle={`${player.stateId} · char #${player.charId}`}>
      <Button
        variant="subtle"
        color="gray"
        size="xs"
        leftIcon={<TbArrowLeft />}
        onClick={onBack}
        className={classes.back}
      >
        Back to roster
      </Button>

      <Box className={classes.hero}>
        <Box className={classes.avatar}>
          <TbUser />
          <Box className={classes.statusDot} sx={{ backgroundColor: theme.colors[status.color][5] }} />
        </Box>
        <Stack spacing={4}>
          <Group spacing={8}>
            <Text className={classes.name}>{player.name}</Text>
            {player.tier && <Badge color="blue" variant="light">{player.tier.replace('group.', '')}</Badge>}
            <Badge color={status.color} variant={player.status === 'online' ? 'filled' : 'light'}>
              {status.label}
            </Badge>
          </Group>
          <Text className={classes.meta}>
            {player.stateId} · char #{player.charId} · {player.timeLabel}
            {player.status === 'online' && player.ping !== undefined && <> · {player.ping}ms</>} · {player.playtime} total
          </Text>
        </Stack>
      </Box>
      <Box className={classes.quickBar}>
        {player.status === 'online' && (
          <ActionRow>
            <ActionBtn perm={PERMS.players.teleportTo} label="Teleported to player" detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbCurrentLocation />} text="Goto" />
            <ActionBtn perm={PERMS.players.bring}      label="Brought player"       detail={player.name}             payload={{ id: player.id }} icon={<TbCrosshair />}      text="Bring" />
            <ActionBtn perm={PERMS.players.spectate}   label="Spectating"           detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbDeviceGamepad2 />} text="Spectate" variant="subtle" color="gray" />
            <ActionBtn perm={PERMS.players.life.revive}       label="Revived"        detail={player.name} tone="success" payload={{ id: player.id }} icon={<TbHeartbeat />} text="Revive" color="teal" />
            <ActionBtn perm={PERMS.players.life.removeStress} label="Stress cleared" detail={player.name}                payload={{ id: player.id }} icon={<TbMoodSad />}   text="Clear stress" color="teal" variant="subtle" />
          </ActionRow>
        )}

        <ActionRow>
          {player.status !== 'banned' && (
            <ActionBtn perm={PERMS.players.warn}    label="Warned player"   detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbAlertTriangle />} text="Warn"    color="yellow" />
          )}
          {player.status === 'online' && (
            <ActionBtn perm={PERMS.players.message} label="Messaged player" detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbMessage />}       text="Message" color="blue" />
          )}
          {player.status === 'offline' && (
            <ActionBtn perm={PERMS.players.view}    label="Loading full history…" tone="pending" payload={{ id: player.id }} icon={<TbHistory />} text="Full history" variant="subtle" color="gray" />
          )}
          {player.status === 'banned' && (
            <ActionBtn perm={PERMS.players.view}    label="Loading ban record…"   tone="pending" payload={{ id: player.id }} icon={<TbHistory />} text="Ban record"   variant="subtle" color="gray" />
          )}
          {player.status !== 'banned' && (
            <ActionBtn perm={PERMS.players.kick} label="Kicked" detail={player.name} tone="destructive" payload={{ id: player.id }} icon={<TbLogout />} text="Kick" color="orange"
              confirm={{
                title: `Kick ${player.name}?`,
                body: 'They will be disconnected immediately.',
                confirmText: 'Kick', tone: 'caution',
                reason: { required: true, placeholder: 'Reason shown to the player', maxLength: 200 },
              }} />
          )}
          {player.status !== 'banned' && (
            <ActionBtn perm={PERMS.players.ban}  label="Banned" detail={player.name} tone="destructive" payload={{ id: player.id }} icon={<TbBan />}    text="Ban"  color="red"
              confirm={{
                title: `Ban ${player.name}?`,
                body: 'They cannot rejoin until the ban expires.',
                confirmText: 'Ban', tone: 'destructive',
                reason: { required: true, placeholder: 'Reason logged + shown on rejection', maxLength: 500 },
                duration: { units: ['hours', 'days', 'permanent'], defaultValue: 24, defaultUnit: 'hours' },
              }} />
          )}
          {player.status === 'banned' && (
            <ActionBtn perm={PERMS.players.unban} label="Unbanned" detail={player.name} tone="success" payload={{ id: player.id }} icon={<TbHammer />} text="Unban" color="teal"
              confirm={{ title: `Unban ${player.name}?`, body: 'They can rejoin immediately.', confirmText: 'Unban', tone: 'neutral' }} />
          )}
        </ActionRow>

        {hasMoreActions && (
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            rightIcon={showMore ? <TbChevronUp /> : <TbChevronDown />}
            onClick={() => setShowMore((s) => !s)}
            className={classes.moreToggle}
          >
            {showMore ? 'Fewer actions' : 'More actions'}
          </Button>
        )}
      </Box>

      <Collapse in={showMore && hasMoreActions}>
        <Stack spacing="md">
          {player.status === 'online' && (
            <ActionSection title="Control · reversible">
              <ActionBtn perm={PERMS.players.control.freeze} label="Frozen"        detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbSnowflake />}     text="Freeze"     color="cyan"   variant="subtle" />
              <ActionBtn perm={PERMS.players.control.mute}   label="Muted"         detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbMicrophoneOff />} text="Mute"       color="orange" variant="subtle" />
              <ActionBtn perm={PERMS.players.control.cuffs}  label="Cuffs toggled" detail={player.name}             payload={{ id: player.id }} icon={<TbHandStop />}      text="Cuffs"      color="gray"   variant="subtle" />
              <ActionBtn perm={PERMS.players.ped.drunk}      label="Player drunk"  detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbBolt />}          text="Drunk"      color="violet" variant="subtle" />
              <ActionBtn perm={PERMS.players.control.bucket} label="Bucket set"    detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbBoxMultiple />}   text="Set bucket" color="violet" variant="subtle" />
            </ActionSection>
          )}

          {player.status === 'online' && (
            <ActionSection title="Danger zone">
              <ActionBtn perm={PERMS.players.life.kill}    label="Killed"      detail={player.name} tone="destructive" payload={{ id: player.id }} icon={<TbSkull />} text="Kill"        color="red"    variant="subtle"
                confirm={{ title: `Kill ${player.name}?`, confirmText: 'Kill', tone: 'destructive' }} />
              <ActionBtn perm={PERMS.players.life.fire}    label="Set on fire" detail={player.name} tone="destructive" payload={{ id: player.id }} icon={<TbFlame />} text="Set on fire" color="orange" variant="subtle"
                confirm={{ title: `Set ${player.name} on fire?`, confirmText: 'Light up', tone: 'destructive' }} />
              <ActionBtn perm={PERMS.players.life.explode} label="Exploded"    detail={player.name} tone="destructive" payload={{ id: player.id }} icon={<TbBomb />}  text="Explode"     color="red"    variant="subtle"
                confirm={{ title: `Explode ${player.name}?`, confirmText: 'Detonate', tone: 'destructive' }} />
            </ActionSection>
          )}
        </Stack>
      </Collapse>

      {player.status === 'banned' && player.banReason && (
        <Box className={classes.banner}>
          <Group spacing={8} mb={4}>
            <TbBan />
            <Text sx={{ fontWeight: 700 }}>BANNED</Text>
            <Badge color="red" variant="filled" size="xs">{player.banExpires}</Badge>
          </Group>
          {player.banReason}
        </Box>
      )}

      <SegmentedControl
        fullWidth
        value={tab}
        onChange={(v) => setTab(v as Tab)}
        data={[
          { label: 'Profile',  value: 'overview' },
          { label: 'Items',    value: 'inventory' },
          { label: 'Cars',     value: 'vehicles' },
          { label: 'Money',    value: 'money' },
          { label: 'Activity', value: 'history' },
          { label: 'Notes',    value: 'notes' },
        ]}
      />

      {!detail && <Box className={classes.emptyState}>Loading…</Box>}

      {detail && tab === 'overview' && (
        <>
          <Text className={classes.groupLabel}>Identity</Text>
          <Box className={classes.cardPad}>
            <Box className={classes.kvGrid}>
              <KV icon={<TbFingerprint />} label="Full name" value={`${detail.firstName} ${detail.lastName}`} />
              <KV icon={<TbId />}          label="Gender"    value={detail.gender} />
              <KV icon={<TbCalendar />}    label="DOB"       value={detail.dob} />
              <KV icon={<TbPhone />}       label="Phone"     value={detail.phone} />
            </Box>
          </Box>

          <Text className={classes.groupLabel}>Licenses</Text>
          <Group spacing={6}>
            {detail.licenses.length === 0
              ? <Text sx={{ color: theme.colors.dark[3], fontSize: 'clamp(11px, 0.6vw, 13px)' }}>None</Text>
              : detail.licenses.map((l) => <Badge key={l} color="blue" variant="light">{l}</Badge>)}
          </Group>

          <Text className={classes.groupLabel}>Characters on this account</Text>
          <Box className={classes.card}>
            {detail.characters.map((c) => (
              <Box key={c.charId} className={classes.rowItem}>
                <Box className={classes.rowIcon}><TbUser /></Box>
                <Stack spacing={2}>
                  <Text sx={{ color: theme.white, fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600 }}>
                    {c.name}
                  </Text>
                  <Text sx={{ color: theme.colors.dark[2], fontSize: 'clamp(10px, 0.55vw, 12px)', fontFamily: 'monospace' }}>
                    char #{c.charId}
                  </Text>
                </Stack>
                {c.active
                  ? <Badge color="teal" variant="filled" size="xs">active</Badge>
                  : <Button size="xs" variant="subtle" color="gray"
                      onClick={() => act({ perm: PERMS.players.character.switch, label: 'Switched character', detail: c.name, tone: 'info', payload: { id: player.id, charId: c.charId } })}>
                      Switch
                    </Button>}
              </Box>
            ))}
          </Box>

          <Text className={classes.groupLabel}>Identity actions</Text>
          <Group spacing={6} sx={{ flexWrap: 'wrap' }}>
            <ActionBtn perm={PERMS.players.ped.clothing}     label="Opened clothing menu"   detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbShirt />}      text="Clothing"      variant="subtle" color="gray" />
            <ActionBtn perm={PERMS.players.ped.giveClothing} label="Gave clothing menu"     detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbShirt />}      text="Give clothing" variant="subtle" color="gray" />
            <ActionBtn perm={PERMS.players.ped.model}        label="Player ped set"         detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbUser />}       text="Set ped"       variant="subtle" color="gray" />
            <ActionBtn perm={PERMS.players.job}              label="Job set"                detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbBriefcase />}  text="Set job"       variant="subtle" color="gray" />
            <ActionBtn perm={PERMS.players.gang}             label="Gang set"               detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbUsersGroup />} text="Set gang"      variant="subtle" color="gray" />
            <ActionBtn perm={PERMS.players.permissions}      label="Player permissions set" detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbId />}         text="Permissions"   variant="subtle" color="gray" />
          </Group>
        </>
      )}

      {detail && tab === 'inventory' && (
        <>
          <Text className={classes.groupLabel}>
            {detail.inventory.length} item{detail.inventory.length === 1 ? '' : 's'} · {totalWeight(detail).toFixed(1)}kg total
          </Text>
          {detail.inventory.length === 0
            ? <Box className={classes.emptyState}>Inventory is empty</Box>
            : (
              <Box className={classes.card}>
                {detail.inventory.map((it) => (
                  <Box key={it.name} className={classes.rowItem}>
                    <Box className={classes.rowIcon}><TbPackage /></Box>
                    <Stack spacing={2}>
                      <Text sx={{ color: theme.white, fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600 }}>{it.label}</Text>
                      <Text sx={{ color: theme.colors.dark[2], fontSize: 'clamp(10px, 0.55vw, 12px)', fontFamily: 'monospace' }}>
                        {it.name} · {it.weight}kg
                      </Text>
                    </Stack>
                    <Badge color="blue" variant="light">×{it.count}</Badge>
                  </Box>
                ))}
              </Box>
            )}
          <Group position="right" sx={{ flexWrap: 'wrap' }}>
            <ActionBtn perm={PERMS.players.inv.open}  label="Opened inventory" detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbPackage />} text="Open"      color="blue" />
            <ActionBtn perm={PERMS.players.inv.stash} label="Opened stash"     detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbArchive />} text="Stash"     color="blue" variant="subtle" />
            <ActionBtn perm={PERMS.players.inv.give}  label="Open give-item picker"                  tone="info" payload={{ id: player.id }} icon={<TbPackage />} text="Give item…" variant="subtle" color="gray" />
            <ActionBtn perm={PERMS.players.inv.clear} label="Inventory cleared" detail={player.name} tone="destructive" payload={{ id: player.id }} icon={<TbPackage />} text="Clear" color="red" variant="subtle"
              confirm={{ title: `Clear ${player.name}'s inventory?`, body: 'Every item in their slots is destroyed. Stash + glove box are untouched.', confirmText: 'Clear', tone: 'destructive' }} />
            {player.status === 'offline' && (
              <ActionBtn perm={PERMS.players.inv.clearOffline} label="Offline inventory cleared" detail={player.name} tone="destructive" payload={{ id: player.id }} icon={<TbPackage />} text="Clear (offline)" color="red" variant="subtle"
                confirm={{ title: `Clear offline inventory for ${player.name}?`, body: 'Runs against the DB row directly. Useful when the player is suspended.', confirmText: 'Clear offline', tone: 'destructive' }} />
            )}
          </Group>
        </>
      )}

      {detail && tab === 'vehicles' && (
        <>
          <Text className={classes.groupLabel}>{detail.vehicles.length} registered</Text>
          {detail.vehicles.length === 0
            ? <Box className={classes.emptyState}>No registered vehicles</Box>
            : (
              <Box className={classes.card}>
                {detail.vehicles.map((v) => (
                  <Box key={v.plate} className={classes.rowItem}>
                    <Box className={classes.rowIcon}><TbCar /></Box>
                    <Stack spacing={2}>
                      <Group spacing={6}>
                        <Text sx={{ color: theme.white, fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600 }}>{v.label}</Text>
                        <Badge color={v.stored ? 'teal' : 'gray'} variant="light" size="xs">
                          {v.stored ? `stored · ${v.garage}` : 'out'}
                        </Badge>
                      </Group>
                      <Text sx={{ color: theme.colors.dark[2], fontSize: 'clamp(10px, 0.55vw, 12px)', fontFamily: 'monospace' }}>
                        {v.plate} · {v.model}
                      </Text>
                    </Stack>
                    <Group spacing={4} noWrap>
                      <Button size="xs" variant="subtle" color="gray"
                        onClick={() => act({ perm: PERMS.players.veh.locate, label: 'Located vehicle', detail: v.plate, tone: 'info', payload: { plate: v.plate } })}>
                        Locate
                      </Button>
                      <Button size="xs" variant="light"
                        onClick={() => act({ perm: PERMS.players.veh.deliver, label: 'Vehicle delivered', detail: v.label, payload: { plate: v.plate } })}>
                        Deliver
                      </Button>
                    </Group>
                  </Box>
                ))}
              </Box>
            )}

          <Group position="right">
            <ActionBtn perm={PERMS.players.veh.give}           label="Vehicle given to player" detail={player.name}             payload={{ id: player.id }} icon={<TbCar />}     text="Give vehicle"     color="teal" variant="subtle" />
            <ActionBtn perm={PERMS.players.veh.setGarageState} label="Garage state changed"    detail={player.name} tone="info" payload={{ id: player.id }} icon={<TbArchive />} text="Set garage state" variant="subtle" color="gray" />
          </Group>
        </>
      )}

      {detail && tab === 'money' && (
        <>
          <Box className={classes.moneyGrid}>
            <MoneyCard label="Cash"  amount={detail.money.cash}  icon={<TbWallet />} color="teal" />
            <MoneyCard label="Bank"  amount={detail.money.bank}  icon={<TbBuildingBank />} color="blue" />
            <MoneyCard label="Dirty" amount={detail.money.dirty} icon={<TbWallet />} color="red" />
          </Box>
          <Group position="right" sx={{ flexWrap: 'wrap' }}>
            <ActionBtn perm={PERMS.players.economy.give}   label="Money given"           detail={player.name} tone="success"     payload={{ id: player.id }} icon={<TbCoin />}         text="Give money"   color="teal" />
            <ActionBtn perm={PERMS.players.economy.remove} label="Money removed"         detail={player.name} tone="destructive" payload={{ id: player.id }} icon={<TbCoinOff />}      text="Take money"   color="red" />
            <ActionBtn perm={PERMS.players.money.adjust}   label="Open balance adjust"                       tone="info"        payload={{ id: player.id }} icon={<TbWallet />}       text="Adjust…"       variant="subtle" color="gray" />
            <ActionBtn perm={PERMS.players.money.view}     label="Loading transactions…"                    tone="pending"     payload={{ id: player.id }} icon={<TbBuildingBank />} text="Transactions"  variant="subtle" color="gray" />
          </Group>
        </>
      )}

      {detail && tab === 'history' && (
        <Box className={classes.card}>
          {detail.history.map((h, i) => (
            <Box key={i} className={classes.rowItem}>
              <Badge size="xs" color={historyColor(h.kind)} variant="dot" sx={{ textTransform: 'uppercase', minWidth: 72 }}>
                {h.kind}
              </Badge>
              <Text sx={{ color: theme.colors.dark[0] }}>{h.message}</Text>
              <Text sx={{ color: theme.colors.dark[3], fontFamily: 'monospace', fontSize: 'clamp(10px, 0.55vw, 12px)' }}>
                {h.ts}
              </Text>
            </Box>
          ))}
        </Box>
      )}

      {detail && tab === 'notes' && (
        <>
          {detail.notes.length === 0
            ? <Box className={classes.emptyState}>No staff notes yet</Box>
            : detail.notes.map((n, i) => (
              <Box key={i} className={classes.noteCard}>
                <Box className={classes.noteHead}>
                  <Text className={classes.noteAuthor}>{n.author}</Text>
                  <Text className={classes.noteTime}>{n.created_at ?? ''}</Text>
                </Box>
                <Text className={classes.noteBody}>{n.body}</Text>
              </Box>
            ))}
          <Box className={classes.cardPad}>
            <Group spacing={6} mb={6}>
              <TbNotes />
              <Text sx={{ fontSize: 'clamp(11px, 0.6vw, 13px)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Leave a note
              </Text>
            </Group>
            <Textarea
              placeholder="Visible to all staff. Be specific — these inform future moderation."
              minRows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.currentTarget.value)}
            />
            <Group position="right" mt={8}>
              <Button size="xs" variant="subtle" color="gray" onClick={() => setNoteDraft('')}>Cancel</Button>
              <Button size="xs" variant="light" disabled={!noteDraft.trim()}
                onClick={() => {
                  act({ perm: PERMS.players.notes.write, label: 'Note saved', detail: player.name, payload: { id: player.id, body: noteDraft } })
                  setNoteDraft('')
                }}>
                Save note
              </Button>
            </Group>
          </Box>
        </>
      )}
    </PageShell>
  )
}

function ActionRow({ children }: { children: React.ReactNode }) {
  const childArray = React.Children.toArray(children).filter(Boolean)
  if (childArray.length === 0) return null
  return <Group spacing={6} sx={{ flexWrap: 'wrap' }}>{childArray}</Group>
}

interface ActionSectionProps { title: string; children: React.ReactNode }

function ActionSection({ title, children }: ActionSectionProps) {
  const childArray = React.Children.toArray(children).filter(Boolean)
  if (childArray.length === 0) return null

  return (
    <Box>
      <Text
        sx={(t) => ({
          fontSize: 'clamp(10px, 0.55vw, 12px)',
          color: t.colors.dark[2],
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          fontWeight: 700,
          paddingBottom: 6,
        })}
      >
        {title}
      </Text>
      <Group spacing={6} sx={{ flexWrap: 'wrap' }}>{childArray}</Group>
    </Box>
  )
}

interface ConfirmSpec {
  title: string
  body?: string
  confirmText: string
  tone?: 'destructive' | 'caution' | 'neutral'
  reason?: { required?: boolean; placeholder?: string; maxLength?: number }
  duration?: { units: Array<'minutes' | 'hours' | 'days' | 'permanent'>; defaultValue?: number; defaultUnit?: 'minutes' | 'hours' | 'days' | 'permanent' }
}

interface ActionBtnProps {
  perm: string
  label: string
  detail?: string
  payload?: Record<string, unknown>
  tone?: 'success' | 'destructive' | 'pending' | 'info'
  icon: React.ReactNode
  text: string
  color?: string
  variant?: 'light' | 'subtle' | 'filled'

  confirm?: ConfirmSpec
}

function ActionBtn(props: ActionBtnProps) {
  const { has } = usePermissions()
  if (!has(props.perm)) return null

  const onClick = () => {
    const base = {
      perm: props.perm,
      label: props.label,
      detail: props.detail,
      tone: props.tone,
      payload: props.payload,
    }
    if (props.confirm) {
      confirmAct({ ...base, confirm: props.confirm })
    } else {
      act(base)
    }
  }

  return (
    <Button
      size="xs"
      variant={props.variant ?? 'light'}
      color={props.color}
      leftIcon={props.icon}
      onClick={onClick}
    >
      {props.text}
    </Button>
  )
}

function KV({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const { classes, theme } = useStyles()
  return (
    <Box className={classes.kv}>
      <Box sx={{ color: theme.colors.dark[2], paddingTop: 2 }}>{icon}</Box>
      <Stack spacing={0}>
        <Text className={classes.kvLabel}>{label}</Text>
        <Text className={classes.kvValue}>{value}</Text>
      </Stack>
    </Box>
  )
}

function MoneyCard({ label, amount, icon, color }: { label: string; amount: number; icon: React.ReactNode; color: string }) {
  const { classes, theme } = useStyles()
  return (
    <Box className={classes.moneyCard}>
      <Group spacing={6}>
        <Box sx={{ color: theme.colors[color][4] }}>{icon}</Box>
        <Text sx={{
          fontSize: 'clamp(10px, 0.55vw, 12px)',
          color: theme.colors.dark[2],
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          fontWeight: 700,
        }}>
          {label}
        </Text>
      </Group>
      <Text className={classes.moneyAmount}>${amount.toLocaleString()}</Text>
    </Box>
  )
}

function totalWeight(d: Detail) {
  return d.inventory.reduce((sum, it) => sum + it.weight * it.count, 0)
}

function historyColor(kind: string): string {
  switch (kind) {
    case 'login':  return 'teal'
    case 'logout': return 'gray'
    case 'spawn':  return 'blue'
    case 'death':  return 'orange'
    case 'ban':    return 'red'
    case 'report': return 'yellow'
    default:       return 'gray'
  }
}
