# st_admin

Strata's admin panel — DB-managed permissions, command palette, reports
queue, and ~80 staff actions across players, vehicles, world, and system.

**What you get:**

- Full Mantine UI with dashboard, players, world, system, and per-player
  detail tabs — every tab gated by permission keys
- DB-backed permission system with **tier grants** (e.g. `group.mod` →
  `admin.players.kick`) and **per-user overrides** keyed by `stateId`
- Default-seed permission catalog (110+ keys) with `Permissions.Keys` +
  `Permissions.DefaultGrants` driving the seed
- Reports queue (open / claimed / resolved) backed by `st_admin_reports`
- Per-player notes thread (`st_admin_notes`)
- Audit log of every grant / revoke / reset (`st_admin_audit`)
- Live registry broadcast — when permissions change, every connected
  staff member's panel refreshes automatically; loss of access kicks
  them out of the UI
- ~80 server-dispatched actions — kick / ban / kill / freeze / mute /
  set ped / teleport / spectate / vehicle spawn / give item / weather /
  blackout / play sound / etc.
- Client-side toolset — noclip / godmode / invisible / infinite ammo /
  delete laser / NUI focus toggle
- Coords / blips / names / duty HUD toggles
- Rate-limited action handler (default: 80ms min interval, drop after
  30 denials/min) so a malicious client can't spam-flood
- `/whoami` console command to debug who-has-what
- `/admin.permreload` (`group.dev`) to bust the permission cache

## Setup

1. Drop the resource into `resources/[strata]/st_admin/`.
2. Build the UI (see below).
3. In `server.cfg`:
   ```
   ensure st_admin
   ```
   Order it after `ox_core`, `ox_inventory`, `oxmysql`, and `st_log`.
4. On first boot, the resource will create the four tables
   (`st_admin_grants`, `st_admin_grants_user`, `st_admin_grants_audit`,
   `st_admin_notes`, `st_admin_reports`) and seed from
   `Permissions.DefaultGrants`.

## Build the UI

```sh
cd web
bun install
bun run dev    # http://localhost:5504 — browser preview with mock data
bun run build  # → ./dist  (committed assets served by FiveM)
```

## Opening the menu

| Trigger             | When                                                            |
|---------------------|-----------------------------------------------------------------|
| `/admin` command    | Player has `admin.menu.open` permission                         |
| `F6` (configurable) | Same — wired via `lib.addKeybind` so users can rebind in FiveM Settings |

## Configuration

All runtime config lives in `shared/config.lua`. Highlights:

| Field                    | Purpose                                                          |
|--------------------------|------------------------------------------------------------------|
| `Command` / `Keybind` / `RegisterKeybind` | Command name + default key + whether to wire the keybind. |
| `DefaultTab`             | Tab opened when the panel boots.                                 |
| `Modules`                | Per-tab enable flags (dashboard / reports / players / world / system). |
| `ToastDuration` / `MaxStackedToasts` | In-panel toast pacing.                              |
| `MaxKickReasonLength` / `MaxBanReasonLength` / `MaxNoteLength` | Server-side input caps. |
| `ConfirmDefaults`        | Destructive actions that require a confirm modal by default.     |
| `Tools`                  | noclip / godmode / invisible / infiniteAmmo / deleteLaser / nuiFocus defaults. |
| `RateLimit`              | `minIntervalMs` (per-action throttle) + `maxDenialsPerMin` (auto-drop threshold). |
| `LogActions` / `LogDenials` / `LogRegistryEdits` | st_log routing.                          |
| `DiscordWebhook` / `Username` / `Avatar` | Optional Discord forwarder.                      |
| `Health`                 | Dashboard health probe intervals.                                |
| `SavedSpots[]`           | Quick-teleport waypoints surfaced in the World tab.              |
| `WeatherPresets[]`       | Allowed weather names.                                           |
| `GrantsTable`            | Table-name prefix (`st_admin_grants` → adds `_user` / `_audit`). |

## Permission catalog

`shared/permissions.lua` defines:

- `Permissions.TierOrder` — `group.jrmod` → `group.mod` → `group.admin` →
  `group.sudo` → `group.dev`. Higher tiers inherit lower tiers' grants.
- `Permissions.Keys` — every permission string the system knows about.
  Used to type-gate the grant/revoke ACLs.
- `Permissions.DefaultGrants` — seed grants per tier.
- `Permissions.TabGate` — which permission(s) unlock a UI tab.
- `Permissions.ActionGate` — maps human-readable action labels
  ("Kicked", "Banned", …) to the permission key required.

Granting / revoking through the UI mutates `st_admin_grants` /
`st_admin_grants_user` directly and broadcasts a registry update to
every connected staff member.

## Console commands

| Command            | Permission     | Action                                       |
|--------------------|----------------|----------------------------------------------|
| `admin.permreload` | `group.dev`    | reload the permission cache from the DB      |
| `whoami`           | none (client)  | print the calling player's resolved tier + identifiers |

## Exports

There are no first-party exports — st_admin owns its own dispatch
boundary. Other resources interact via the `chatMessage`, `playerDropped`,
ox lifecycle events, and ox_inventory / ox_doorlock exports it consumes.

## Layout

```
st_admin/
├── fxmanifest.lua
├── shared/
│   ├── types.lua          ---@meta — Tier, PermissionScope, ActionPayload, OpenPayload, …
│   ├── config.lua         brand / tools / rate-limit / saved spots / health
│   └── permissions.lua    Permissions.* — TierOrder, Keys, DefaultGrants, TabGate, ActionGate
├── client/
│   ├── actions.lua        State + 70+ event handlers (noclip, model, drunk, fade, vehicle ops, …)
│   └── main.lua           entry — NUI bridge + lib.addKeybind
└── server/
    ├── db.lua             DB.*          — schema + reports + notes + grants + audit + vehicle catalog
    ├── permissions.lua    Permissions.* — resolve, grant, revoke, reset, snapshot, tierOf
    ├── actions.lua        Actions.*     — 80+ staff action handlers indexed by label
    ├── datasets.lua       Datasets.*    — fetch handlers for the NUI tabs (players, reports, logs, …)
    └── main.lua           entry — request/open, rate-limited dispatch, permission-op router
```

Uses ox_lib helpers — `lib.requestModel`, `lib.addKeybind`,
`lib.addCommand`, `cache.ped`, `cache.playerId`.

## Dependencies

- `ox_core` — character + group lookups
- `ox_lib` — keybinds, commands, cache, request helpers
- `ox_inventory` — inventory open / clear / give / stash actions
- `oxmysql` — persistence layer
- `st_log` — structured logging
- `st_appearance` *(optional)* — admin "open clothing menu" action
- `st_debug` *(optional)* — vehicle dev-menu hook

## License

MIT — see [`LICENSE`](./LICENSE).
