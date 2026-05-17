import { useMemo, useState } from 'react'
import {
  Badge, Box, Button, Group, NumberInput, SegmentedControl, Stack, Text, TextInput,
  createStyles,
} from '@mantine/core'
import {
  TbSearch, TbPackage, TbPill, TbToolsKitchen2, TbBolt,
  TbKey, TbDeviceMobile, TbCash,
} from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { pickPlayer } from '../components/PlayerPicker'
import { act } from '../nui'
import { PERMS } from '../permissions'
import { useDataset } from '../datasets'

type Category = 'all' | 'consumable' | 'weapon' | 'utility' | 'money' | 'key' | 'misc'

interface Item {
  name: string
  label: string
  weight: number
  stack: boolean
}

function categorize(name: string): Exclude<Category, 'all'> {
  const n = name.toLowerCase()
  if (n.startsWith('weapon_') || n.startsWith('ammo')) return 'weapon'
  if (n === 'cash' || n === 'money' || n.includes('black_money')) return 'money'
  if (n.endsWith('_key') || n.startsWith('key_')) return 'key'
  if (n === 'phone' || n.startsWith('lockpick') || n === 'flashlight' || n.startsWith('radio')) return 'utility'
  if (n.startsWith('water') || n.startsWith('bread') || n.startsWith('bandage') || n.startsWith('med') || n.startsWith('burger') || n.startsWith('drink')) return 'consumable'
  return 'misc'
}

const CAT_ICON: Record<Exclude<Category, 'all'>, React.ReactNode> = {
  consumable: <TbToolsKitchen2 />, weapon: <TbBolt />, utility: <TbDeviceMobile />, money: <TbCash />, key: <TbKey />, misc: <TbPackage />,
}

const CAT_COLOR: Record<Exclude<Category, 'all'>, string> = {
  consumable: 'teal', weapon: 'red', utility: 'blue', money: 'yellow', key: 'orange', misc: 'gray',
}

const useStyles = createStyles((theme) => ({
  toolbar: { display: 'flex', flexDirection: 'column', gap: 'clamp(8px, 0.55vw, 12px)' },
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto',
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
  },
  label: { fontSize: 'clamp(12px, 0.65vw, 14px)', fontWeight: 600, color: theme.white },
  meta: { fontSize: 'clamp(10px, 0.55vw, 12px)', color: theme.colors.dark[2], fontFamily: 'monospace' },
}))

export default function Items() {
  const { classes, theme } = useStyles()
  const { rows } = useDataset<Item>('items')
  const [cat, setCat] = useState<Category>('all')
  const [q, setQ] = useState('')
  const [qty, setQty] = useState<number | undefined>(1)

  const visible = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return rows.filter((i) => {
      const c = categorize(i.name)
      if (cat !== 'all' && c !== cat) return false
      if (ql && !i.label.toLowerCase().includes(ql) && !i.name.includes(ql)) return false
      return true
    })
  }, [rows, cat, q])

  return (
    <PageShell title="Give Items" subtitle="Drop an item into your inventory or a target player's">
      <Box className={classes.toolbar}>
        <SegmentedControl
          fullWidth
          value={cat}
          onChange={(v) => setCat(v as Category)}
          data={[
            { label: 'All',   value: 'all' },
            { label: 'Food',  value: 'consumable' },
            { label: 'Wpn',   value: 'weapon' },
            { label: 'Util',  value: 'utility' },
            { label: 'Money', value: 'money' },
            { label: 'Key',   value: 'key' },
            { label: 'Misc',  value: 'misc' },
          ]}
        />
        <Group spacing="sm" grow>
          <TextInput
            icon={<TbSearch />}
            placeholder="Search by label or item name"
            value={q}
            onChange={(e) => setQ(e.currentTarget.value)}
          />
          <NumberInput
            icon={<TbPill />}
            label=""
            placeholder="Qty"
            value={qty}
            onChange={(v) => setQty(typeof v === 'number' ? v : undefined)}
            min={1}
            max={9999}
            sx={{ maxWidth: 140 }}
          />
        </Group>
      </Box>

      {visible.map((it) => {
        const c = categorize(it.name)
        return (
        <Box key={it.name} className={classes.row}>
          <Box className={classes.icon} sx={{ color: theme.colors[CAT_COLOR[c]][4] }}>
            {CAT_ICON[c]}
          </Box>
          <Stack spacing={2}>
            <Group spacing={6}>
              <Text className={classes.label}>{it.label}</Text>
              <Badge color={CAT_COLOR[c]} size="xs" variant="light">
                {c}
              </Badge>
            </Group>
            <Text className={classes.meta}>
              {it.name} · {it.weight}kg · {it.stack ? 'stackable' : 'unique'}
            </Text>
          </Stack>
          <Group spacing={6} noWrap>
            <Button size="xs" variant="light"
              onClick={() => act({ perm: PERMS.world.items.giveSelf, label: 'Item given', detail: `${qty ?? 1} × ${it.label}`, payload: { item: it.name, count: qty ?? 1 } })}>
              Self
            </Button>
            <Button size="xs" variant="subtle" color="gray"
              onClick={() => pickPlayer(
                (target) => act({
                  perm: PERMS.world.items.giveOther,
                  label: 'Item given to player',
                  detail: `${qty ?? 1} × ${it.label} → ${target.name}`,
                  tone: 'info',
                  payload: { item: it.name, count: qty ?? 1, target: target.id },
                }),
                `Give ${qty ?? 1} × ${it.label} to…`,
              )}>
              Player
            </Button>
          </Group>
        </Box>
      )})}
    </PageShell>
  )
}
