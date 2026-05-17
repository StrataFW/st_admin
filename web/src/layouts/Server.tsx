import { useState } from 'react'
import {
  Badge, Box, Button, Group, NumberInput, Select, SegmentedControl, Slider,
  Stack, Switch, Text, Textarea, TextInput, createStyles,
} from '@mantine/core'
import {
  TbBroadcast, TbBulb, TbBulbOff, TbHeartbeat, TbVolume,
  TbBox, TbCoin, TbClock, TbAlertTriangle,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { act } from '../nui'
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
    padding: 'clamp(10px, 0.7vw, 14px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  label:    { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600, color: theme.white },
  subtitle: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], marginTop: 2 },
  warnBanner: {
    padding: 'clamp(8px, 0.55vw, 12px) clamp(12px, 0.85vw, 16px)',
    backgroundColor: theme.fn.rgba(theme.colors.red[9], 0.2),
    border: `1px solid ${theme.colors.red[8]}`,
    borderRadius: theme.radius.sm,
    color: theme.colors.red[2],
    fontSize: 'clamp(11px, 0.6vw, 13px)',
  },
  timeReadout: {
    fontFamily: 'monospace',
    fontSize: 'clamp(18px, 1.1vw, 24px)',
    fontWeight: 700,
    color: theme.white,
    fontVariantNumeric: 'tabular-nums',
  },
}))

function pad(n: number) { return n.toString().padStart(2, '0') }

const SOUND_LIBRARY = [
  { value: 'doorbell',     label: 'Doorbell' },
  { value: 'tick',         label: 'Tick' },
  { value: 'air_horn',     label: 'Air horn' },
  { value: 'success',      label: 'Success chime' },
  { value: 'error',        label: 'Error buzz' },
  { value: 'announcement', label: 'Announcement tone' },
]

const MONEY_ACCOUNTS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'dirty', label: 'Dirty money' },
]

export default function Server() {
  const { classes } = useStyles()
  const { has } = usePermissions()

  const [announceTitle, setAnnounceTitle] = useState('')
  const [announceBody,  setAnnounceBody]  = useState('')
  const [announceTone,  setAnnounceTone]  = useState<'info' | 'warning' | 'critical'>('info')

  const [blackout, setBlackout] = useState(false)

  const [reviveRadius, setReviveRadius] = useState<number | undefined>(50)

  const [sound, setSound]     = useState<string | null>('doorbell')
  const [volume, setVolume]   = useState(60)

  const [itemName, setItemName] = useState('water')
  const [itemQty,  setItemQty]  = useState<number | undefined>(1)

  const [moneyAcct,   setMoneyAcct]   = useState<string | null>('cash')
  const [moneyAmount, setMoneyAmount] = useState<number | undefined>(500)

  const [time, setTime] = useState(720)
  const h = Math.floor(time / 60), m = time % 60

  return (
    <PageShell
      title="Server"
      subtitle="Actions that affect every connected player at once — use sparingly"
    >
      <Box className={classes.warnBanner}>
        <Group spacing={6}>
          <TbAlertTriangle size={14} />
          <Text>
            Every action on this page is broadcast to the entire server. Double-check before pressing.
          </Text>
        </Group>
      </Box>
      {has(PERMS.world.announce) && (
        <>
          <Text className={classes.group}>Announcement</Text>
          <Box className={classes.card}>
            <Stack spacing="sm">
              <SegmentedControl
                fullWidth
                value={announceTone}
                onChange={(v) => setAnnounceTone(v as typeof announceTone)}
                data={[
                  { label: 'Info',     value: 'info' },
                  { label: 'Warning',  value: 'warning' },
                  { label: 'Critical', value: 'critical' },
                ]}
              />
              <TextInput
                placeholder="Title (optional)"
                value={announceTitle}
                onChange={(e) => setAnnounceTitle(e.currentTarget.value)}
                maxLength={120}
              />
              <Textarea
                placeholder="Body text — keep it short."
                minRows={3}
                value={announceBody}
                onChange={(e) => setAnnounceBody(e.currentTarget.value)}
                maxLength={500}
              />
              <Group position="right">
                <Button size="xs" variant="subtle" color="gray"
                  onClick={() => { setAnnounceTitle(''); setAnnounceBody('') }}>
                  Clear
                </Button>
                <Button size="xs" variant="light" leftIcon={<TbBroadcast />}
                  disabled={!announceBody.trim()}
                  onClick={() => {
                    act({
                      perm: PERMS.world.announce,
                      label: 'Server announcement sent',
                      detail: announceTitle || announceBody.slice(0, 60),
                      tone: announceTone === 'critical' ? 'destructive' : announceTone === 'warning' ? 'pending' : 'info',
                      payload: { title: announceTitle, body: announceBody, tone: announceTone },
                    })
                    setAnnounceTitle(''); setAnnounceBody('')
                  }}>
                  Send
                </Button>
              </Group>
            </Stack>
          </Box>
        </>
      )}
      {(has(PERMS.world.reviveAll) || has(PERMS.world.reviveRadius)) && (
        <Text className={classes.group}>Rescue</Text>
      )}

      {has(PERMS.world.reviveAll) && (
        <Box className={classes.toggleRow}>
          <Stack spacing={0}>
            <Text className={classes.label}>Revive everyone</Text>
            <Text className={classes.subtitle}>Heal and resurrect every connected player.</Text>
          </Stack>
          <Button size="xs" variant="light" color="teal" leftIcon={<TbHeartbeat />}
            onClick={() => act({
              perm: PERMS.world.reviveAll,
              label: 'Revived everyone',
              tone: 'success',
            })}>
            Revive all
          </Button>
        </Box>
      )}

      {has(PERMS.world.reviveRadius) && (
        <Box className={classes.card}>
          <Group position="apart" align="flex-end">
            <Stack spacing={0}>
              <Text className={classes.label}>Revive within radius</Text>
              <Text className={classes.subtitle}>Everyone inside <b>{reviveRadius ?? '?'}m</b> of your current position.</Text>
            </Stack>
            <Group spacing={6}>
              <NumberInput
                value={reviveRadius}
                onChange={(v) => setReviveRadius(typeof v === 'number' ? v : undefined)}
                min={5}
                max={500}
                step={5}
                sx={{ width: 100 }}
                hideControls
              />
              <Button size="xs" variant="light" color="teal" leftIcon={<TbHeartbeat />}
                disabled={!reviveRadius}
                onClick={() => act({
                  perm: PERMS.world.reviveRadius,
                  label: 'Revived radius',
                  detail: `${reviveRadius}m`,
                  tone: 'success',
                  payload: { radius: reviveRadius },
                })}>
                Revive radius
              </Button>
            </Group>
          </Group>
        </Box>
      )}
      {(has(PERMS.world.blackout) || has(PERMS.world.time)) && (
        <Text className={classes.group}>Environment</Text>
      )}

      {has(PERMS.world.blackout) && (
        <Box className={classes.toggleRow}>
          <Stack spacing={0}>
            <Text className={classes.label}>Server-wide blackout</Text>
            <Text className={classes.subtitle}>Kill every world light — streetlamps, headlamps, building windows.</Text>
          </Stack>
          <Switch
            size="md"
            thumbIcon={blackout ? <TbBulbOff size={10} /> : <TbBulb size={10} />}
            checked={blackout}
            onChange={(e) => {
              const next = e.currentTarget.checked
              setBlackout(next)
              act({
                perm: PERMS.world.blackout,
                label: 'Blackout toggled',
                detail: next ? 'On' : 'Off',
                tone: next ? 'destructive' : 'info',
                payload: { state: next },
              })
            }}
          />
        </Box>
      )}

      {has(PERMS.world.time) && (
        <Box className={classes.card}>
          <Group position="apart">
            <Group spacing={8}>
              <TbClock />
              <Text className={classes.timeReadout}>{pad(h)}:{pad(m)}</Text>
            </Group>
            <Badge color={h >= 6 && h < 19 ? 'yellow' : 'violet'} variant="light">
              {h >= 6 && h < 19 ? 'Day' : 'Night'}
            </Badge>
          </Group>
          <Slider
            mt={10}
            min={0}
            max={1439}
            step={5}
            value={time}
            onChange={setTime}
            label={(v) => `${pad(Math.floor(v / 60))}:${pad(v % 60)}`}
            marks={[
              { value: 0, label: '00' }, { value: 360, label: '06' },
              { value: 720, label: '12' }, { value: 1080, label: '18' }, { value: 1439, label: '24' },
            ]}
          />
          <Group position="right" mt={16}>
            <Button size="xs" variant="light"
              onClick={() => act({
                perm: PERMS.world.time,
                label: 'Time changed',
                detail: `${pad(h)}:${pad(m)}`,
                payload: { minutes: time },
              })}>
              Apply time
            </Button>
          </Group>
        </Box>
      )}
      {has(PERMS.world.playSound) && (
        <>
          <Text className={classes.group}>Broadcast sound</Text>
          <Box className={classes.card}>
            <Group spacing="sm" grow>
              <Select
                value={sound}
                onChange={setSound}
                data={SOUND_LIBRARY}
                icon={<TbVolume />}
              />
              <Stack spacing={2}>
                <Group position="apart">
                  <Text className={classes.subtitle}>Volume</Text>
                  <Text className={classes.subtitle}>{volume}%</Text>
                </Group>
                <Slider value={volume} onChange={setVolume} min={0} max={100} step={5} />
              </Stack>
            </Group>
            <Group position="right" mt={12}>
              <Button size="xs" variant="light" leftIcon={<TbVolume />}
                disabled={!sound}
                onClick={() => act({
                  perm: PERMS.world.playSound,
                  label: 'Sound played',
                  detail: sound ?? '',
                  payload: { sound, volume },
                })}>
                Play to all
              </Button>
            </Group>
          </Box>
        </>
      )}
      {(has(PERMS.world.items.giveAll) || has(PERMS.world.economy.giveAll)) && (
        <Text className={classes.group}>Bulk rewards</Text>
      )}

      {has(PERMS.world.items.giveAll) && (
        <Box className={classes.card}>
          <Group spacing="sm" grow>
            <TextInput
              icon={<TbBox />}
              placeholder="Item name (e.g. water)"
              value={itemName}
              onChange={(e) => setItemName(e.currentTarget.value)}
            />
            <NumberInput
              value={itemQty}
              onChange={(v) => setItemQty(typeof v === 'number' ? v : undefined)}
              min={1}
              max={9999}
              placeholder="Qty"
            />
          </Group>
          <Group position="right" mt={12}>
            <Button size="xs" variant="light"
              disabled={!itemName.trim() || !itemQty}
              onClick={() => act({
                perm: PERMS.world.items.giveAll,
                label: 'Item given to everyone',
                detail: `${itemQty} × ${itemName}`,
                payload: { item: itemName, count: itemQty },
              })}>
              Give item to all
            </Button>
          </Group>
        </Box>
      )}

      {has(PERMS.world.economy.giveAll) && (
        <Box className={classes.card}>
          <Group spacing="sm" grow>
            <Select
              value={moneyAcct}
              onChange={setMoneyAcct}
              data={MONEY_ACCOUNTS}
              icon={<TbCoin />}
            />
            <NumberInput
              value={moneyAmount}
              onChange={(v) => setMoneyAmount(typeof v === 'number' ? v : undefined)}
              min={1}
              max={1_000_000}
              step={100}
              placeholder="Amount"
            />
          </Group>
          <Group position="right" mt={12}>
            <Button size="xs" variant="light" color="teal"
              disabled={!moneyAcct || !moneyAmount}
              onClick={() => act({
                perm: PERMS.world.economy.giveAll,
                label: 'Money given to everyone',
                detail: `$${moneyAmount?.toLocaleString()} ${moneyAcct}`,
                tone: 'success',
                payload: { account: moneyAcct, amount: moneyAmount },
              })}>
              Give money to all
            </Button>
          </Group>
        </Box>
      )}
    </PageShell>
  )
}
