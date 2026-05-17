fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'st_admin'
author 'Strata Framework'
description 'Strata admin menu — DB-managed permissions, in-panel toasts, command palette, reports queue.'
version '1.0.0'
repository 'https://github.com/StrataFW/st_admin'

shared_scripts {
    '@ox_lib/init.lua',
    'shared/types.lua',
    'shared/config.lua',
    'shared/permissions.lua',
}

client_scripts {
    'client/actions.lua',
    'client/main.lua',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    '@ox_core/lib/init.lua',
    '@st_log/lib/init.lua',
    'server/db.lua',
    'server/permissions.lua',
    'server/actions.lua',
    'server/datasets.lua',
    'server/main.lua',
}

ui_page 'web/dist/index.html'

files {
    'web/dist/index.html',
    'web/dist/assets/*',
    'web/dist/logo/*',
}

dependencies {
    'ox_lib',
    'ox_core',
    'ox_inventory',
    'oxmysql',
    'st_log',
}
