---@class st_admin.Datasets
---@field [string] fun(src: integer, args: table?): table[]
local Datasets = {}

local function checkPerm(src, key)
    return Permissions.has(src, key)
end

Datasets.players = function(src)
    if not checkPerm(src, 'admin.players.view') then return {} end
    local rows = {}
    for _, sid in ipairs(GetPlayers()) do
        local id = tonumber(sid)
        if id then
            local p = Ox.GetPlayer(id)
            rows[#rows + 1] = {
                id      = id,
                name    = (p and p.get and p.get('name')) or GetPlayerName(id) or ('id ' .. id),
                stateId = p and p.stateId or '',
                charId  = p and p.charId  or nil,
                userId  = p and p.userId  or nil,
                status  = 'online',
                tier    = Permissions.tierOf(id),
                ping    = GetPlayerPing(id),
                joinedAt = nil,
            }
        end
    end
    return rows
end

Datasets.reports = function(src)
    if not checkPerm(src, 'admin.reports.view') then return {} end
    return DB.reportsList(100)
end

Datasets.resources = function(src)
    if not checkPerm(src, 'admin.system.resources.view') then return {} end
    local out = {}
    local n = GetNumResources()
    for i = 0, n - 1 do
        local name = GetResourceByFindIndex(i)
        if name then
            out[#out + 1] = {
                name    = name,
                state   = GetResourceState(name),
                version = GetResourceMetadata(name, 'version', 0) or '',
            }
        end
    end
    table.sort(out, function(a, b) return a.name < b.name end)
    return out
end

Datasets.items = function(src)
    if not checkPerm(src, 'admin.menu.open') then return {} end
    local out = {}
    local items = exports.ox_inventory and exports.ox_inventory:Items()
    if type(items) == 'table' then
        for name, data in pairs(items) do
            out[#out + 1] = {
                name   = name,
                label  = data.label or name,
                weight = data.weight or 0,
                stack  = data.stack ~= false,
                close  = data.close ~= false,
            }
        end
        table.sort(out, function(a, b) return a.label < b.label end)
    end
    return out
end

Datasets.vehicles = function(src)
    if not checkPerm(src, 'admin.menu.open') then return {} end
    local out = {}
    local rows = DB.vehicleModels()
    for i = 1, #rows do
        local r = rows[i]
        out[#out + 1] = {
            model = r.model,
            name  = r.name or r.model,
            make  = r.make or '',
            class = r.class or '',
            type  = r.type or '',
            price = r.price or 0,
        }
    end
    return out
end

Datasets.logs = function(src)
    if not checkPerm(src, 'admin.system.logs.view') then return {} end
    if exports.st_log and exports.st_log.tail then
        local rows = exports.st_log:tail(500)
        if type(rows) == 'table' then return rows end
    end
    return {}
end

Datasets.audit = function(src)
    if not checkPerm(src, 'admin.system.permissions.view') then return {} end
    return DB.auditTail(200)
end

Datasets.playerDetail = function(src, args)
    if not checkPerm(src, 'admin.players.view') then return {} end
    local stateId = args and args.stateId
    if not stateId or stateId == '' then return {} end

    local player = Ox.GetPlayerFromFilter and Ox.GetPlayerFromFilter({ stateId = stateId })
    if not player then return {} end

    local firstName, lastName, gender, dob, phone =
        player.firstName or (player.get and player.get('firstName')) or '',
        player.lastName  or (player.get and player.get('lastName'))  or '',
        player.gender    or (player.get and player.get('gender'))    or '',
        player.dob       or (player.get and player.get('dateofbirth')) or '',
        player.phoneNumber or (player.get and player.get('phoneNumber')) or ''

    local licenses = {}
    if Ox.GetLicenses and player.charId then
        local rows = Ox.GetLicenses(player.charId)
        if type(rows) == 'table' then
            for i = 1, #rows do licenses[i] = rows[i].name or rows[i] end
        end
    end

    local characters = {}
    if player.characters then
        for i = 1, #player.characters do
            local c = player.characters[i]
            characters[i] = {
                charId = c.charId or c.id,
                name   = (c.firstName or '') .. ' ' .. (c.lastName or ''),
                active = c.charId == player.charId,
            }
        end
    end

    local inventory = {}
    if exports.ox_inventory and exports.ox_inventory.GetInventory then
        local inv = exports.ox_inventory:GetInventory(player.source)
        if inv and inv.items then
            for _, item in pairs(inv.items) do
                inventory[#inventory + 1] = {
                    name   = item.name,
                    label  = item.label or item.name,
                    count  = item.count or 1,
                    weight = item.weight or 0,
                }
            end
        end
    end

    local vehicles = {}
    if Ox.GetVehicles and player.charId then
        local rows = Ox.GetVehicles({ owner = player.charId })
        if type(rows) == 'table' then
            for i = 1, #rows do
                local v = rows[i]
                vehicles[i] = {
                    plate = v.plate,
                    model = v.model,
                    label = v.label or v.model,
                    garage = v.garage or '',
                    stored = v.stored ~= false,
                }
            end
        end
    end

    local money = { cash = 0, bank = 0, dirty = 0 }
    if player.getAccount then
        local acc = player.getAccount()
        if acc and acc.balance then money.bank = acc.balance end
    end
    if exports.ox_inventory and exports.ox_inventory.GetItemCount then
        money.cash  = exports.ox_inventory:GetItemCount(player.source, 'money')        or 0
        money.dirty = exports.ox_inventory:GetItemCount(player.source, 'black_money')  or 0
    end

    return {{
        stateId    = stateId,
        firstName  = firstName,
        lastName   = lastName,
        gender     = gender,
        dob        = dob,
        phone      = phone,
        licenses   = licenses,
        characters = characters,
        inventory  = inventory,
        vehicles   = vehicles,
        money      = money,
        history    = {},
        notes      = DB.notesFor(stateId),
    }}
end

Datasets.dashboard = function(src)
    if not checkPerm(src, 'admin.menu.open') then return {} end

    local players = GetPlayers()
    local staffCount = 0
    for _, sid in ipairs(players) do
        local id = tonumber(sid)
        if id and Permissions.tierOf(id) then staffCount = staffCount + 1 end
    end

    local openReports = 0
    local reports = DB.reportsList(50)
    for i = 1, #reports do if reports[i].state == 'open' then openReports = openReports + 1 end end

    local maxPlayers = GetConvarInt('sv_maxclients', 32)

    local activity = {}
    local audit = DB.auditTail(20)
    for i = 1, #audit do
        local a = audit[i]
        activity[#activity + 1] = {
            kind    = a.event,
            actor   = a.actor,
            message = ('%s %s %s'):format(a.event, a.scope, a.target) ..
                      (a.permission and (' ' .. a.permission) or ''),
            ts      = a.at,
        }
    end

    return {{
        players      = #players,
        maxPlayers   = maxPlayers,
        staffCount   = staffCount,
        openReports  = openReports,
        uptimeSec    = math.floor((GetGameTimer() or 0) / 1000),
        activity     = activity,
    }}
end

RegisterNetEvent('st_admin:fetch', function(data)
    local src = source
    if not Permissions.has(src, 'admin.menu.open') then return end

    local kind = data and data.kind
    local handler = kind and Datasets[kind]
    if not handler then
        Log.warn('st_admin', 'fetch unknown kind', { src = src, kind = kind })
        return
    end

    local ok, rows = pcall(handler, src, data)
    if not ok then
        Log.warn('st_admin', 'fetch error', { kind = kind, err = rows })
        rows = {}
    end

    TriggerClientEvent('st_admin:dataset', src, { kind = kind, rows = rows or {} })
end)
