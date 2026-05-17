---@class st_admin.Config
Config = {}

Config.Command         = 'admin'
Config.Keybind         = 'F6'
Config.RegisterKeybind = true

Config.DefaultExpanded = false
Config.DefaultTab      = 'dashboard'

Config.Modules = {
    dashboard = true,
    reports   = true,
    players   = true,
    world     = true,
    system    = true,
}

Config.ToastDuration    = 2400
Config.MaxStackedToasts = 4

Config.MaxKickReasonLength = 200
Config.MaxBanReasonLength  = 500
Config.MaxNoteLength       = 2000

Config.ConfirmDefaults = {
    ['Kicked']                    = true,
    ['Banned']                    = true,
    ['Unbanned']                  = true,
    ['Killed']                    = true,
    ['Exploded']                  = true,
    ['Set on fire']               = true,
    ['Inventory cleared']         = true,
    ['Offline inventory cleared'] = true,
    ['Stopped']                   = true,
    ['Buffer cleared']            = true,
    ['Report deleted']            = true,
}

Config.Tools = {
    noclip = {
        enabled         = true,
        defaultState    = false,
        speedMultiplier = 1.0,
        smoothing       = 0.85,
    },
    godmode = {
        enabled      = true,
        defaultState = false,
        clearOnDeath = false,
    },
    invisible = {
        enabled      = true,
        defaultState = false,
        alsoMutePed  = false,
    },
    infiniteAmmo = {
        enabled      = true,
        defaultState = false,
    },
    deleteLaser = {
        enabled      = true,
        defaultState = false,
        maxRange     = 50.0,
    },
    nuiFocus = {
        enabled      = true,
        defaultState = false,
    },
}

Config.LogActions       = true
Config.LogDenials       = true
Config.LogRegistryEdits = true

Config.RateLimit = {
    minIntervalMs    = 80,
    maxDenialsPerMin = 30,
}

Config.DiscordWebhook  = ''
Config.DiscordUsername = 'Strata Admin'
Config.DiscordAvatar   = ''

Config.GrantsTable = 'st_admin_grants'

Config.Health = {
    serverTick = {
        enabled      = true,
        sampleWindow = 60,
        publishMs    = 1000,
    },

    database = {
        enabled         = true,
        probeMs         = 5000,
        connectionPollMs = 60000,
        avgWindow       = 12,
    },

    resourceErrors = {
        enabled     = true,
        lookbackSec = 3600,
        publishMs   = 15000,
    },

    discord = {
        enabled = true,
        staleAfterSec = 300,
    },

    queue = {
        enabled = true,
    },
}

Config.DashboardRefreshMs = 5000

Config.SavedSpots = {
    { label = 'Mission Row PD',    area = 'Downtown',     coords = vec4(428.7,   -984.3,  30.7,  90.0)  },
    { label = 'Pillbox Hospital',  area = 'Strawberry',   coords = vec4(307.7,   -1433.5, 29.9,  225.0) },
    { label = 'Sandy Shores PD',   area = 'Sandy Shores', coords = vec4(1853.2,  3686.5,  34.3,  213.0) },
    { label = 'Paleto Bay PD',     area = 'Paleto',       coords = vec4(-448.5,  6011.5,  31.7,  226.0) },
    { label = 'LSIA',              area = 'LSIA',         coords = vec4(-1037.0, -2737.5, 20.2,  330.0) },
    { label = 'Vinewood Sign',     area = 'Vinewood',     coords = vec4(711.5,   1198.2,  325.7, 188.0) },
    { label = 'Maze Bank Roof',    area = 'Pillbox',      coords = vec4(-75.0,   -818.6,  326.2, 270.0) },
    { label = 'Cayo Perico Beach', area = 'Cayo Perico',  coords = vec4(4840.0,  -5174.0, 2.0,   180.0) },
}

Config.WeatherPresets = {
    'extrasunny', 'clear', 'clouds', 'overcast',
    'rain', 'thunder', 'snow', 'foggy', 'smog',
}
