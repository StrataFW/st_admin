import { Box, Group, Stack, Switch, Slider, Text, Button, createStyles } from '@mantine/core'
import { TbArrowBackUp } from 'react-icons/tb'
import PageShell from '../components/PageShell'
import { useSettings, type AdminSettings } from '../settings'

const useStyles = createStyles((theme) => ({
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr auto',
    alignItems: 'center',
    gap: 'clamp(8px, 0.7vw, 16px)',
    padding: 'clamp(10px, 0.7vw, 14px) clamp(12px, 0.9vw, 16px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  label: {
    fontSize: 'clamp(12px, 0.65vw, 14px)',
    color: theme.white,
    fontWeight: 600,
  },
  hint: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    marginTop: 2,
  },
  sliderRow: {
    display: 'block',
    padding: 'clamp(10px, 0.7vw, 14px) clamp(12px, 0.9vw, 16px)',
    backgroundColor: theme.colors.dark[7],
    border: `1px solid ${theme.colors.dark[5]}`,
    borderRadius: theme.radius.sm,
  },
  group: {
    fontSize: 'clamp(10px, 0.55vw, 12px)',
    color: theme.colors.dark[2],
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    fontWeight: 700,
    paddingTop: 'clamp(6px, 0.4vw, 10px)',
    paddingBottom: 4,
  },
}))

interface ToggleSpec {
  key: keyof AdminSettings
  label: string
  hint: string
}

const APPEARANCE: ToggleSpec[] = [
  { key: 'openExpanded',      label: 'Open in tablet mode',     hint: 'Start the menu expanded instead of as a compact column.' },
]

const BEHAVIOR: ToggleSpec[] = [
  { key: 'confirmDestructive', label: 'Confirm destructive actions', hint: 'Ask before kicks, bans, and resource restarts.' },
  { key: 'soundsEnabled',      label: 'Action sounds',               hint: 'Play a soft tick when an action completes.' },
]

export default function Settings() {
  const { classes } = useStyles()
  const { settings, update, reset } = useSettings()

  return (
    <PageShell title="Settings" subtitle="Personal preferences — stored locally on this client only">
      <Text className={classes.group}>Appearance</Text>
      {APPEARANCE.map((spec) => (
        <Box key={spec.key} className={classes.row}>
          <Stack spacing={0}>
            <Text className={classes.label}>{spec.label}</Text>
            <Text className={classes.hint}>{spec.hint}</Text>
          </Stack>
          <Switch
            checked={Boolean(settings[spec.key])}
            onChange={(e) => update(spec.key, e.currentTarget.checked as never)}
          />
        </Box>
      ))}

      <Text className={classes.group}>Behavior</Text>
      {BEHAVIOR.map((spec) => (
        <Box key={spec.key} className={classes.row}>
          <Stack spacing={0}>
            <Text className={classes.label}>{spec.label}</Text>
            <Text className={classes.hint}>{spec.hint}</Text>
          </Stack>
          <Switch
            checked={Boolean(settings[spec.key])}
            onChange={(e) => update(spec.key, e.currentTarget.checked as never)}
          />
        </Box>
      ))}

      <Text className={classes.group}>Dashboard</Text>
      <Box className={classes.sliderRow}>
        <Group position="apart" mb={6}>
          <Text className={classes.label}>Activity feed rows</Text>
          <Text className={classes.label} sx={{ fontVariantNumeric: 'tabular-nums' }}>{settings.activityRows}</Text>
        </Group>
        <Text className={classes.hint}>How many recent events to show on the dashboard before scrolling.</Text>
        <Slider
          mt={10}
          min={3}
          max={20}
          step={1}
          value={settings.activityRows}
          onChange={(v) => update('activityRows', v)}
          marks={[{ value: 3 }, { value: 10 }, { value: 20 }]}
        />
      </Box>

      <Box mt="md">
        <Button
          variant="subtle"
          color="gray"
          leftIcon={<TbArrowBackUp />}
          onClick={reset}
        >
          Reset to defaults
        </Button>
      </Box>
    </PageShell>
  )
}
