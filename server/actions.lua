---@class st_admin.Actions
---@field [string] fun(src: integer, data: st_admin.ActionPayload)
Actions = {}

local function resolveTarget(data)
    if not data then return nil end
    local t = data.target or data.targetId or data.id
    if type(t) == 'number' then return Ox.GetPlayer(t) end
    if type(t) == 'string' and t ~= '' then return Ox.GetPlayerFromFilter({ stateId = t }) end
    if type(data.stateId) == 'string' and data.stateId ~= '' then
        return Ox.GetPlayerFromFilter({ stateId = data.stateId })
    end
    return nil
end

local function targetSource(data)
    local p = resolveTarget(data)
    return p and p.source or nil
end

local function staffName(src)
    local p = Ox.GetPlayer(src)
    return p and p.get('name') or GetPlayerName(src) or ('src:' .. src)
end

local function asNumber(x, default)
    local n = tonumber(x)
    if n == nil then return default end
    return n
end

local function clamp(n, lo, hi)
    if n < lo then return lo end
    if n > hi then return hi end
    return n
end

local function trimmed(s, max)
    if type(s) ~= 'string' then return '' end
    s = s:gsub('^%s+', ''):gsub('%s+$', '')
    if max and #s > max then s = s:sub(1, max) end
    return s
end

Actions['Report claimed'] = function(src, data)
    local id = asNumber(data.id)
    if not id then return end
    DB.claimReport(id, staffName(src))
end

Actions['Report resolved'] = function(src, data)
    local id = asNumber(data.id)
    if not id then return end
    DB.resolveReport(id, staffName(src), trimmed(data.resolution, 2000))
end

Actions['Report deleted'] = function(_, data)
    local id = asNumber(data.id)
    if id then DB.deleteReport(id) end
end

Actions['Reports refreshed'] = function(src)
    TriggerClientEvent('st_admin:reports', src, DB.reportsList(100))
end

Actions['Warned player'] = function(src, data)
    local tgt = targetSource(data); if not tgt then return end
    TriggerClientEvent('st_admin:notify', tgt, {
        title = 'Staff warning',
        detail = trimmed(data.reason, 500),
        tone = 'destructive',
    })
    Log.info('st_admin', 'warning issued', { by = src, to = tgt, reason = data.reason })
end

Actions['Messaged player'] = function(src, data)
    local tgt = targetSource(data); if not tgt then return end
    TriggerClientEvent('chat:addMessage', tgt, {
        color = { 70, 130, 180 },
        multiline = true,
        args = { 'Staff DM (' .. staffName(src) .. ')', trimmed(data.message, 500) },
    })
end

Actions['Kicked'] = function(_, data)
    local tgt = targetSource(data); if not tgt then return end
    DropPlayer(tgt, trimmed(data.reason, Config.MaxKickReasonLength or 200))
end

Actions['Banned'] = function(src, data)
    local p = resolveTarget(data); if not p then return end
    local minutes = asNumber(data.durationMinutes, 0)
    local expires = minutes > 0 and (os.time() + minutes * 60) or nil
    if Ox.BanUser then
        Ox.BanUser(p.userId, expires, trimmed(data.reason, Config.MaxBanReasonLength or 500), staffName(src))
    end
    DropPlayer(p.source, 'Banned: ' .. trimmed(data.reason, Config.MaxBanReasonLength or 500))
end

Actions['Unbanned'] = function(_, data)
    if Ox.UnbanUser and data.userId then Ox.UnbanUser(asNumber(data.userId)) end
end

Actions['Teleported to player'] = function(src, data)
    local tgt = targetSource(data); if not tgt then return end
    local p = Ox.GetPlayer(tgt)
    if not p or not p.ped then return end
    local coords = GetEntityCoords(p.ped)
    TriggerClientEvent('st_admin:setCoords', src, { x = coords.x, y = coords.y, z = coords.z })
end

Actions['Brought player'] = function(src, data)
    local tgt = targetSource(data); if not tgt then return end
    local staff = Ox.GetPlayer(src); if not staff or not staff.ped then return end
    local coords = GetEntityCoords(staff.ped)
    TriggerClientEvent('st_admin:setCoords', tgt, { x = coords.x, y = coords.y, z = coords.z })
end

Actions['Spectating'] = function(src, data)
    local tgt = targetSource(data); if not tgt then return end
    TriggerClientEvent('st_admin:spectate', src, tgt)
end

Actions['Killed']       = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:applyDamage', t, 9999) end end
Actions['Revived']      = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:revive',       t)       end end
Actions['Exploded']     = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:explode',      t)       end end
Actions['Set on fire']  = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:setOnFire',    t)       end end
Actions['Stress cleared'] = function(_, data)
    local t = targetSource(data); if not t then return end
    TriggerClientEvent('st_admin:clearStress', t)
end

Actions['Frozen']        = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:freeze', t, true)  end end
Actions['Unfrozen']      = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:freeze', t, false) end end
Actions['Muted']         = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:mute',   t, true)  end end
Actions['Unmuted']       = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:mute',   t, false) end end
Actions['Cuffs toggled'] = function(_, data) local t = targetSource(data); if t then TriggerClientEvent('st_admin:cuffs',  t)       end end

Actions['Bucket set'] = function(_, data)
    local t = targetSource(data); if not t then return end
    SetPlayerRoutingBucket(t, clamp(asNumber(data.bucket, 0), 0, 65535))
end

Actions['Opened clothing menu'] = function(src, data)
    local t = targetSource(data); if not t then return end
    TriggerClientEvent('st_admin:appearance:adminOpen', src, t)
end

Actions['Gave clothing menu'] = function(src, data)
    local t = targetSource(data); if not t then return end
    TriggerClientEvent('st_admin:appearance:adminOpen', t, t)
    TriggerClientEvent('st_admin:notify', t, {
        title = 'Clothing menu',
        detail = staffName(src) .. ' opened the clothing menu for you',
        tone = 'info',
    })
end

Actions['Player ped set'] = function(src, data)
    local t = targetSource(data); if not t then return end
    local model = trimmed(data.model, 64)
    if model == '' then
        TriggerClientEvent('st_admin:notify', src, { title = 'Set ped', detail = 'no model provided', tone = 'info' })
        return
    end
    TriggerClientEvent('st_admin:setModel', t, model)
end

Actions['Player drunk'] = function(_, data)
    local t = targetSource(data); if not t then return end
    TriggerClientEvent('st_admin:drunk', t, clamp(asNumber(data.amount, 5), 0, 60))
end

Actions['Job set'] = function(src, data)
    local p = resolveTarget(data); if not p then return end
    local group = trimmed(data.group, 32)
    if group == '' then
        TriggerClientEvent('st_admin:notify', src, { title = 'Set job', detail = 'no group provided', tone = 'info' })
        return
    end
    if p.setGroup then p.setGroup(group, asNumber(data.grade, 0)) end
end

Actions['Gang set'] = function(src, data)
    local p = resolveTarget(data); if not p then return end
    local group = trimmed(data.group, 32)
    if group == '' then
        TriggerClientEvent('st_admin:notify', src, { title = 'Set gang', detail = 'no group provided', tone = 'info' })
        return
    end
    if p.setGroup then p.setGroup(group, asNumber(data.grade, 0)) end
end

Actions['Opened inventory'] = function(src, data)
    local t = targetSource(data); if not t then return end
    exports.ox_inventory:forceOpenInventory(src, 'player', t)
end

Actions['Opened stash'] = function(src, data)
    local p = resolveTarget(data)
    local stashId = trimmed(data.stashId, 64)
    if stashId == '' and p and p.charId then stashId = ('player_%d'):format(p.charId) end
    if stashId == '' then return end
    exports.ox_inventory:forceOpenInventory(src, 'stash', stashId)
end

Actions['Inventory cleared'] = function(_, data)
    local t = targetSource(data); if not t then return end
    exports.ox_inventory:ClearInventory(t)
end

Actions['Offline inventory cleared'] = function(_, data)
    local p = resolveTarget(data)
    if p and p.source then
        exports.ox_inventory:ClearInventory(p.source)
        return
    end
    local stateId = data.stateId or (p and p.stateId)
    if not stateId then return end
    local charId = Ox.GetCharIdFromStateId and Ox.GetCharIdFromStateId(stateId)
    if charId then exports.ox_inventory:ClearInventory(('char:%s'):format(charId)) end
end

Actions['Open give-item picker'] = function() end -- UI-only

Actions['Item given to player'] = function(src, data)
    local t = targetSource(data); if not t then return end
    exports.ox_inventory:AddItem(t, trimmed(data.item, 64), clamp(asNumber(data.count, 1), 1, 100000), data.metadata)
end

Actions['Money given'] = function(src, data)
    local p = resolveTarget(data); if not p then return end
    if p.addAccountMoney then p.addAccountMoney(trimmed(data.account, 16), clamp(asNumber(data.amount, 0), 0, 1e9)) end
end

Actions['Money removed'] = function(src, data)
    local p = resolveTarget(data); if not p then return end
    if p.removeAccountMoney then p.removeAccountMoney(trimmed(data.account, 16), clamp(asNumber(data.amount, 0), 0, 1e9)) end
end

Actions['Loading transactions…'] = function(src, data)
    TriggerClientEvent('st_admin:transactions', src, { stateId = data.stateId, rows = {} })
end

Actions['Open balance adjust'] = function() end -- UI-only

Actions['Located vehicle'] = function(src, data)
    local plate = trimmed(data.plate, 16)
    if plate == '' or not Ox.GetVehicleFromFilter then return end
    local veh = Ox.GetVehicleFromFilter({ plate = plate })
    if not veh or not veh.entity then return end
    local c = GetEntityCoords(veh.entity)
    TriggerClientEvent('st_admin:setBlip', src, { x = c.x, y = c.y, z = c.z, label = 'Vehicle ' .. plate })
end

Actions['Vehicle delivered'] = function(src, data)
    if not Ox.CreateVehicle then return end
    local staff = Ox.GetPlayer(src); if not staff or not staff.ped then return end
    local c = GetEntityCoords(staff.ped)
    Ox.CreateVehicle(
        { owner = data.userId, model = trimmed(data.model, 32) },
        vector3(c.x, c.y, c.z),
        GetEntityHeading(staff.ped)
    )
end

Actions['Vehicle given to player'] = function(_, data)
    local p = resolveTarget(data); if not p or not Ox.CreateVehicle then return end
    Ox.CreateVehicle({ owner = p.userId, model = trimmed(data.model, 32) })
end

Actions['Garage state changed'] = function(_, data)
    TriggerEvent('st_admin:garageStateChanged', data.plate, data.state)
end

Actions['Loading full history…'] = function(src, data)
    TriggerClientEvent('st_admin:notes', src, {
        stateId = data.stateId,
        notes = DB.notesFor(trimmed(data.stateId, 32)),
    })
end

Actions['Loading ban record…'] = function(src, data)
    if not data.userId then return end
    TriggerClientEvent('st_admin:bans', src, {
        userId = data.userId,
        rows   = DB.banRecord(asNumber(data.userId)),
    })
end

Actions['Note saved'] = function(src, data)
    local sid = trimmed(data.stateId, 32)
    local body = trimmed(data.body, Config.MaxNoteLength or 2000)
    if sid == '' or body == '' then return end
    DB.addNote(sid, staffName(src), body)
end

Actions['Switched character'] = function(_, data)
    local p = resolveTarget(data); if not p then return end
    if p.setActiveCharacter then p.setActiveCharacter(asNumber(data.charId)) end
end

Actions['Permission granted']      = function() end
Actions['Permission revoked']      = function() end
Actions['Tier reset to defaults']  = function() end
Actions['User permission granted'] = function() end
Actions['User permission revoked'] = function() end
Actions['User overrides cleared']  = function() end
Actions['Player permissions set']  = function() end

local function selfClient(src, event, ...)
    TriggerClientEvent(event, src, ...)
end

Actions['Noclip toggled']        = function(src) selfClient(src, 'st_admin:tools:noclip')        end
Actions['Godmode toggled']       = function(src) selfClient(src, 'st_admin:tools:godmode')       end
Actions['Invisible toggled']     = function(src) selfClient(src, 'st_admin:tools:invisible')     end
Actions['Infinite ammo toggled'] = function(src) selfClient(src, 'st_admin:tools:infiniteAmmo') end
Actions['Ammo set']              = function(src, data) selfClient(src, 'st_admin:tools:setAmmo', asNumber(data.amount, 100)) end
Actions['Delete laser toggled']  = function(src) selfClient(src, 'st_admin:tools:deleteLaser')   end
Actions['NUI focus toggled']     = function(src) selfClient(src, 'st_admin:tools:nuiFocus')      end

Actions['Admin car spawned'] = function(src, data)
    selfClient(src, 'st_admin:self:spawnAdminCar', trimmed(data.model, 32))
end
Actions['Coords copied']          = function() end -- pure client clipboard
Actions['Teleported back']        = function(src) selfClient(src, 'st_admin:self:tpBack')        end
Actions['Teleported to marker']   = function(src) selfClient(src, 'st_admin:self:tpMarker')      end
Actions['Blips toggled']          = function(src) selfClient(src, 'st_admin:self:toggleBlips')   end
Actions['Coords HUD toggled']     = function(src) selfClient(src, 'st_admin:self:toggleCoords')  end
Actions['Names toggled']          = function(src) selfClient(src, 'st_admin:self:toggleNames')   end
Actions['Duty toggled']           = function(src) selfClient(src, 'st_admin:self:toggleDuty')    end

Actions['Vehicle spawned'] = function(src, data)
    if not Ox.CreateVehicle then return end
    local staff = Ox.GetPlayer(src); if not staff or not staff.ped then return end
    local c = GetEntityCoords(staff.ped)
    Ox.CreateVehicle({ model = trimmed(data.model, 32) }, vector3(c.x, c.y, c.z), GetEntityHeading(staff.ped))
end

Actions['Spawned for player'] = function(_, data)
    local p = resolveTarget(data); if not p or not Ox.CreateVehicle then return end
    if not p.ped then return end
    local c = GetEntityCoords(p.ped)
    Ox.CreateVehicle({ model = trimmed(data.model, 32) }, vector3(c.x, c.y, c.z), GetEntityHeading(p.ped))
end

Actions['Vehicle deleted']  = function(src) selfClient(src, 'st_admin:veh:delete') end
Actions['Vehicle fixed']    = function(src) selfClient(src, 'st_admin:veh:fix')    end
Actions['Vehicle refueled'] = function(src) selfClient(src, 'st_admin:veh:refuel') end
Actions['Max-mods applied'] = function(src) selfClient(src, 'st_admin:veh:maxmods') end
Actions['Plate changed']    = function(src, data) selfClient(src, 'st_admin:veh:plate', trimmed(data.plate, 8)) end
Actions['Trunk opened']     = function(src) selfClient(src, 'st_admin:veh:trunk')  end
Actions['Sat in vehicle']   = function(src) selfClient(src, 'st_admin:veh:sit')    end
Actions['Vehicle dev menu'] = function(src) selfClient(src, 'st_admin:veh:dev')    end

Actions['Teleported']                  = function(src, data) selfClient(src, 'st_admin:self:tpTo', data.coords) end
Actions['Teleported to waypoint']      = function(src) selfClient(src, 'st_admin:self:tpMarker') end
Actions['Teleported to camera target'] = function(src) selfClient(src, 'st_admin:self:tpCamera') end
Actions['Coords pasted']               = function(src, data) selfClient(src, 'st_admin:self:tpTo', data.coords) end
Actions['Saved spot']                  = function() end -- localStorage on the client

local function weatherBroadcast(weather)
    for _, src in ipairs(GetPlayers()) do
        TriggerClientEvent('st_admin:world:weather', tonumber(src), weather)
    end
end

Actions['Weather applied'] = function(_, data) weatherBroadcast(trimmed(data.weather, 16)) end
Actions['Weather reset']   = function()        weatherBroadcast('clear')                   end

Actions['Time changed'] = function(_, data)
    local h, m
    if data.minutes ~= nil then
        local mins = clamp(asNumber(data.minutes, 720), 0, 1439)
        h = math.floor(mins / 60)
        m = mins % 60
    else
        h = clamp(asNumber(data.hour,   12), 0, 23)
        m = clamp(asNumber(data.minute,  0), 0, 59)
    end
    for _, src in ipairs(GetPlayers()) do
        TriggerClientEvent('st_admin:world:time', tonumber(src), h, m)
    end
end

Actions['Server announcement sent'] = function(src, data)
    local body  = trimmed(data.body or data.message, 500)
    local title = trimmed(data.title, 120)
    if body == '' then return end

    local tone = data.tone or 'info'
    local color
    if     tone == 'critical' then color = { 220, 50,  50 }
    elseif tone == 'warning'  then color = { 240, 170, 60 }
    else                            color = { 80,  170, 240 } end

    local heading = title ~= '' and title or 'Announcement'
    if tone == 'critical' then heading = '⚠ ' .. heading
    elseif tone == 'warning' then heading = heading
    end

    for _, p in ipairs(GetPlayers()) do
        TriggerClientEvent('chat:addMessage', tonumber(p), {
            color = color,
            multiline = true,
            args = { heading, body },
        })
    end
    Log.info('st_admin', 'announcement', { by = src, tone = tone, title = title, body = body })
end

Actions['Blackout toggled'] = function(_, data)
    local on = data.state and true or false
    for _, src in ipairs(GetPlayers()) do
        TriggerClientEvent('st_admin:world:blackout', tonumber(src), on)
    end
end

Actions['Revived everyone'] = function()
    for _, src in ipairs(GetPlayers()) do
        TriggerClientEvent('st_admin:revive', tonumber(src))
    end
end

Actions['Revived radius'] = function(src, data)
    local staff = Ox.GetPlayer(src); if not staff or not staff.ped then return end
    local origin = GetEntityCoords(staff.ped)
    local r = clamp(asNumber(data.radius, 25), 1, 500)
    for _, p in ipairs(GetPlayers()) do
        local pid = tonumber(p)
        local target = Ox.GetPlayer(pid)
        if target and target.ped then
            local dc = GetEntityCoords(target.ped)
            if #(dc - origin) <= r then
                TriggerClientEvent('st_admin:revive', pid)
            end
        end
    end
end

local SOUND_MAP = {
    doorbell     = { sound = 'Boom',          set = 'WastedSounds' },
    tick         = { sound = 'TIMER_STOP',    set = 'HUD_MINI_GAME_SOUNDSET' },
    air_horn     = { sound = 'Trolley_Bell',  set = 'MP_LOBBY_SOUNDS' },
    success      = { sound = 'CHECKPOINT_PERFECT', set = 'HUD_MINI_GAME_SOUNDSET' },
    error        = { sound = 'ERROR',         set = 'HUD_FRONTEND_DEFAULT_SOUNDSET' },
    announcement = { sound = 'Beep_Red',      set = 'DLC_HEIST_HACKING_SNAKE_SOUNDS' },
}

Actions['Sound played'] = function(_, data)
    local key = trimmed(data.sound, 64)
    if key == '' then return end
    local mapped = SOUND_MAP[key]
    local sound  = mapped and mapped.sound or key
    local set    = mapped and mapped.set   or trimmed(data.set, 64)
    for _, src in ipairs(GetPlayers()) do
        TriggerClientEvent('st_admin:world:sound', tonumber(src), sound, set)
    end
end

Actions['Item given'] = function(src, data)
    exports.ox_inventory:AddItem(src, trimmed(data.item, 64), clamp(asNumber(data.count, 1), 1, 100000), data.metadata)
end

Actions['Item given to everyone'] = function(_, data)
    local item  = trimmed(data.item, 64)
    local count = clamp(asNumber(data.count, 1), 1, 100000)
    for _, src in ipairs(GetPlayers()) do
        exports.ox_inventory:AddItem(tonumber(src), item, count, data.metadata)
    end
end

Actions['Money given to everyone'] = function(_, data)
    local account = trimmed(data.account, 16)
    local amount  = clamp(asNumber(data.amount, 0), 0, 1e9)
    for _, src in ipairs(GetPlayers()) do
        local p = Ox.GetPlayer(tonumber(src))
        if p and p.addAccountMoney then p.addAccountMoney(account, amount) end
    end
end

local function listResources()
    local out = {}
    local n = GetNumResources()
    for i = 0, n - 1 do
        local name = GetResourceByFindIndex(i)
        if name then
            out[#out + 1] = {
                name    = name,
                state   = GetResourceState(name),
                version = GetResourceMetadata(name, 'version') or '',
            }
        end
    end
    return out
end

Actions['Started']   = function(src, data) local n = trimmed(data.name, 64); if n ~= '' then StartResource(n)   end; TriggerClientEvent('st_admin:resources', src, listResources()) end
Actions['Stopped']   = function(src, data) local n = trimmed(data.name, 64); if n ~= '' then StopResource(n)    end; TriggerClientEvent('st_admin:resources', src, listResources()) end
Actions['Restarted'] = function(src, data) local n = trimmed(data.name, 64); if n ~= '' then ExecuteCommand(('ensure %s'):format(n)) end; TriggerClientEvent('st_admin:resources', src, listResources()) end
Actions['List refreshed'] = function(src) TriggerClientEvent('st_admin:resources', src, listResources()) end

Actions['Export started'] = function(src)
    if exports.st_log and exports.st_log.export then
        local path = exports.st_log:export()
        TriggerClientEvent('st_admin:notify', src, { title = 'Log export', detail = path or 'ok', tone = 'success' })
    else
        TriggerClientEvent('st_admin:notify', src, { title = 'Log export unavailable', tone = 'info' })
    end
end

Actions['Buffer cleared'] = function(src)
    if exports.st_log and exports.st_log.clear then exports.st_log:clear() end
    TriggerClientEvent('st_admin:notify', src, { title = 'Log buffer cleared', tone = 'success' })
end

return Actions
