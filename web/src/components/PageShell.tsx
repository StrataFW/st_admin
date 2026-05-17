import { Box, Stack, Text, createStyles } from '@mantine/core'

const useStyles = createStyles((theme) => ({
  shell: {
    flex: 1,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    padding: 'clamp(14px, 1.1vw, 22px) clamp(16px, 1.3vw, 26px)',
    gap: 'clamp(10px, 0.7vw, 16px)',
    animation: 'fade-up 220ms ease-out',
  },
  header: {
    paddingBottom: 'clamp(8px, 0.55vw, 12px)',
    borderBottom: `1px solid ${theme.colors.dark[5]}`,
  },
  title: {
    fontSize: 'clamp(15px, 0.95vw, 19px)',
    fontWeight: 700,
    letterSpacing: '0.02em',
    color: theme.white,
  },
  subtitle: {
    fontSize: 'clamp(11px, 0.6vw, 13px)',
    color: theme.colors.dark[2],
    marginTop: 2,
  },
  body: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto' as const,
    paddingRight: 2, // gives Mantine focus rings breathing room against the scroll edge
    paddingBottom: 'clamp(8px, 0.6vw, 14px)',
  },
}))

interface Props {
  title: string
  subtitle?: string
  children: React.ReactNode
}

export default function PageShell({ title, subtitle, children }: Props) {
  const { classes } = useStyles()
  return (
    <Box className={classes.shell}>
      <Box className={classes.header}>
        <Text className={classes.title}>{title}</Text>
        {subtitle && <Text className={classes.subtitle}>{subtitle}</Text>}
      </Box>
      <Box className={classes.body}>
        <Stack spacing="md">{children}</Stack>
      </Box>
    </Box>
  )
}
