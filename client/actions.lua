local FIRE_DURATION_MS  <const> = 8000
local BLIP_LIFETIME_MS  <const> = 30000
local MODEL_LOAD_MS     <const> = 5000
local WAYPOINT_BLIP_ID  <const> = 8

---@class st_admin.ClientState
local State = {
    noclip = false, godmode = false, invisible = false,
    infiniteAmmo = false, deleteLaser = false, nuiFocus = false,
    duty = false, blips = false, coords = false, names = false,
    ---@type vector3|nil
    lastCoords = nil,
}

local function ped() return cache.ped end

local function notify(title, detail, tone)
    SendNUIMessage({
        type = 'notify',
        payload = { title = title, detail = detail, tone = tone or 'info' },
    })
end

RegisterNetEvent('st_admin:notify', function(data)
    notify(data.title, data.detail, data.tone)
end)

RegisterNetEvent('st_admin:applyDamage', function(amount)
    SetEntityHealth(ped(), math.max(0, GetEntityHealth(ped()) - (tonumber(amount) or 9999)))
end)

RegisterNetEvent('st_admin:revive', function()
    local p = ped()
    if IsEntityDead(p) then
        NetworkResurrectLocalPlayer(GetEntityCoords(p), GetEntityHeading(p), true, false)
    end
    SetEntityHealth(p, GetEntityMaxHealth(p))
    ClearPedBloodDamage(p)
    SetPlayerSprint(cache.playerId, true)
end)

RegisterNetEvent('st_admin:explode', function()
    local c = GetEntityCoords(ped())
    AddExplosion(c.x, c.y, c.z, 4, 1.0, true, false, 1.0)
end)

RegisterNetEvent('st_admin:setOnFire', function()
    StartEntityFire(ped())
    SetTimeout(FIRE_DURATION_MS, function() StopEntityFire(ped()) end)
end)

RegisterNetEvent('st_admin:clearStress', function()
    TriggerEvent('hud:client:RelieveStress', 100)
end)

RegisterNetEvent('st_admin:freeze', function(state)
    FreezeEntityPosition(ped(), state and true or false)
end)

RegisterNetEvent('st_admin:mute', function(state)
    NetworkSetVoiceActive(not state)
end)

RegisterNetEvent('st_admin:cuffs', function()
    SetEnableHandcuffs(ped(), not GetPedConfigFlag(ped(), 102, true))
end)

RegisterNetEvent('st_admin:appearance:adminOpen', function(targetSrc)
    TriggerServerEvent('st_appearance:server:adminRequestAppearance', targetSrc)
end)

RegisterNetEvent('st_admin:setModel', function(model)
    local hash = type(model) == 'string' and joaat(model) or model
    if not lib.requestModel(hash, MODEL_LOAD_MS) then return end
    SetPlayerModel(cache.playerId, hash)
    SetModelAsNoLongerNeeded(hash)
end)

RegisterNetEvent('st_admin:drunk', function(seconds)
    SetTimecycleModifier('Drunk')
    SetPedIsDrunk(ped(), true)
    SetPedMotionBlur(cache.playerId, true)
    SetPedMovementClipset(ped(), 'move_m@drunk@verydrunk', 1.0)
    SetTimeout((tonumber(seconds) or 5) * 1000, function()
        ClearTimecycleModifier()
        SetPedIsDrunk(ped(), false)
        SetPedMotionBlur(cache.playerId, false)
        ResetPedMovementClipset(ped(), 0.0)
    end)
end)

RegisterNetEvent('st_admin:setCoords', function(c)
    if not c then return end
    local p = ped()
    State.lastCoords = GetEntityCoords(p)
    SetEntityCoords(p, c.x + 0.0, c.y + 0.0, c.z + 0.0, false, false, false, false)
end)

RegisterNetEvent('st_admin:setBlip', function(data)
    local blip = AddBlipForCoord(data.x, data.y, data.z)
    SetBlipSprite(blip, 225)
    SetBlipColour(blip, 5)
    BeginTextCommandSetBlipName('STRING')
    AddTextComponentString(data.label or 'Vehicle')
    EndTextCommandSetBlipName(blip)
    SetTimeout(BLIP_LIFETIME_MS, function() RemoveBlip(blip) end)
end)

local spectating = nil
RegisterNetEvent('st_admin:spectate', function(targetServerId)
    if spectating == targetServerId then
        NetworkSetInSpectatorMode(false, ped())
        spectating = nil
        notify('Stopped spectating', nil, 'info')
        return
    end
    local pid = GetPlayerFromServerId(targetServerId)
    if pid == -1 then
        notify('Cannot spectate', 'target not in scope', 'destructive')
        return
    end
    NetworkSetInSpectatorMode(true, GetPlayerPed(pid))
    spectating = targetServerId
    notify('Spectating', 'id ' .. targetServerId, 'info')
end)

RegisterNetEvent('st_admin:tools:noclip', function()
    State.noclip = not State.noclip
    SetEntityVisible(ped(), not State.noclip, false)
    SetEntityInvincible(ped(), State.noclip)
    FreezeEntityPosition(ped(), State.noclip)
    SetEntityCollision(ped(), not State.noclip, not State.noclip)
end)

RegisterNetEvent('st_admin:tools:godmode', function()
    State.godmode = not State.godmode
    SetEntityInvincible(ped(), State.godmode)
end)

RegisterNetEvent('st_admin:tools:invisible', function()
    State.invisible = not State.invisible
    SetEntityVisible(ped(), not State.invisible, false)
end)

RegisterNetEvent('st_admin:tools:infiniteAmmo', function()
    State.infiniteAmmo = not State.infiniteAmmo
    SetPedInfiniteAmmoClip(ped(), State.infiniteAmmo)
end)

RegisterNetEvent('st_admin:tools:setAmmo', function(amount)
    local weapon = GetSelectedPedWeapon(ped())
    SetPedAmmo(ped(), weapon, math.max(0, tonumber(amount) or 100))
end)

RegisterNetEvent('st_admin:tools:deleteLaser', function()
    State.deleteLaser = not State.deleteLaser
end)

RegisterNetEvent('st_admin:tools:nuiFocus', function()
    State.nuiFocus = not State.nuiFocus
    SetNuiFocus(State.nuiFocus, State.nuiFocus)
end)

CreateThread(function()
    while true do
        if State.deleteLaser then
            local cam = GetGameplayCamCoord()
            local fwd = GetEntityForwardVector(ped())
            local dst = cam + fwd * (Config and Config.Tools and Config.Tools.deleteLaser and Config.Tools.deleteLaser.maxRange or 50.0)
            local ray = StartShapeTestRay(cam.x, cam.y, cam.z, dst.x, dst.y, dst.z, -1, ped(), 0)
            local _, hit, _, _, entity = GetShapeTestResult(ray)
            if hit == 1 and entity and entity ~= 0 and entity ~= ped() and IsControlJustReleased(0, 38) then
                NetworkRequestControlOfEntity(entity)
                SetEntityAsMissionEntity(entity, true, true)
                DeleteEntity(entity)
            end
            Wait(0)
        else
            Wait(500)
        end
    end
end)

CreateThread(function()
    local speed = Config and Config.Tools and Config.Tools.noclip and Config.Tools.noclip.speedMultiplier or 1.0
    while true do
        if State.noclip then
            local p = ped()
            local pos = GetEntityCoords(p)
            local rot = GetGameplayCamRot(2)
            local fwd = vector3(-math.sin(math.rad(rot.z)), math.cos(math.rad(rot.z)), math.sin(math.rad(rot.x)))
            local move = vector3(0, 0, 0)
            if IsControlPressed(0, 32) then move = move + fwd            end -- W
            if IsControlPressed(0, 33) then move = move - fwd            end -- S
            if IsControlPressed(0, 34) then move = move + vector3(-fwd.y, fwd.x, 0) end -- A
            if IsControlPressed(0, 35) then move = move + vector3(fwd.y, -fwd.x, 0) end -- D
            if IsControlPressed(0, 44) then move = move + vector3(0, 0, 1)  end -- Q up
            if IsControlPressed(0, 46) then move = move - vector3(0, 0, 1)  end -- E down
            local mult = IsControlPressed(0, 21) and 3.0 or 1.0
            SetEntityCoordsNoOffset(p, pos.x + move.x * speed * mult * 0.3, pos.y + move.y * speed * mult * 0.3, pos.z + move.z * speed * mult * 0.3, true, true, true)
            Wait(0)
        else
            Wait(200)
        end
    end
end)

RegisterNetEvent('st_admin:self:tpBack', function()
    if not State.lastCoords then return end
    SetEntityCoords(ped(), State.lastCoords.x, State.lastCoords.y, State.lastCoords.z, false, false, false, false)
end)

RegisterNetEvent('st_admin:self:tpTo', function(c)
    if not c then return end
    State.lastCoords = GetEntityCoords(ped())
    SetEntityCoords(ped(), c.x + 0.0, c.y + 0.0, c.z + 0.0, false, false, false, false)
end)

RegisterNetEvent('st_admin:self:tpMarker', function()
    local marker = GetFirstBlipInfoId(WAYPOINT_BLIP_ID)
    if marker == 0 then notify('No waypoint set', nil, 'destructive'); return end
    local c = GetBlipInfoIdCoord(marker)
    State.lastCoords = GetEntityCoords(ped())
    local _, gz = GetGroundZFor_3dCoord(c.x, c.y, 1000.0, false)
    SetEntityCoords(ped(), c.x, c.y, gz > 0 and gz or 100.0, false, false, false, false)
end)

RegisterNetEvent('st_admin:self:tpCamera', function()
    local cam = GetGameplayCamCoord()
    local fwd = GetGameplayCamRot(2)
    local end_ = cam + vector3(-math.sin(math.rad(fwd.z)), math.cos(math.rad(fwd.z)), math.sin(math.rad(fwd.x))) * 200.0
    local ray = StartShapeTestRay(cam.x, cam.y, cam.z, end_.x, end_.y, end_.z, -1, ped(), 0)
    local _, _, hitCoords = GetShapeTestResult(ray)
    if hitCoords then
        State.lastCoords = GetEntityCoords(ped())
        SetEntityCoords(ped(), hitCoords.x, hitCoords.y, hitCoords.z + 1.0, false, false, false, false)
    end
end)

RegisterNetEvent('st_admin:self:toggleBlips', function()
    State.blips = not State.blips
    notify('Blips', State.blips and 'on' or 'off', 'info')
end)

RegisterNetEvent('st_admin:self:toggleCoords', function()
    State.coords = not State.coords
    notify('Coords HUD', State.coords and 'on' or 'off', 'info')
end)

RegisterNetEvent('st_admin:self:toggleNames', function()
    State.names = not State.names
    notify('Names', State.names and 'on' or 'off', 'info')
end)

RegisterNetEvent('st_admin:self:toggleDuty', function()
    State.duty = not State.duty
    notify('Duty', State.duty and 'on' or 'off', 'info')
end)

CreateThread(function()
    while true do
        if State.coords then
            local c = GetEntityCoords(ped())
            SetTextFont(4); SetTextProportional(0); SetTextScale(0.35, 0.35)
            SetTextColour(255, 255, 255, 215); SetTextDropshadow(1, 0, 0, 0, 255)
            SetTextEdge(1, 0, 0, 0, 255); SetTextDropShadow(); SetTextOutline()
            SetTextEntry('STRING')
            AddTextComponentString(('%.2f, %.2f, %.2f'):format(c.x, c.y, c.z))
            DrawText(0.92, 0.96)
            Wait(0)
        else
            Wait(400)
        end
    end
end)

RegisterNetEvent('st_admin:self:spawnAdminCar', function(model)
    local hash = joaat(model and model ~= '' and model or 'sultanrs')
    if not lib.requestModel(hash, MODEL_LOAD_MS) then return end
    local p = ped()
    local c = GetEntityCoords(p)
    local h = GetEntityHeading(p)
    local veh = CreateVehicle(hash, c.x + 2.0, c.y, c.z, h, true, false)
    SetPedIntoVehicle(p, veh, -1)
    SetModelAsNoLongerNeeded(hash)
end)

local function currentVehicle()
    local v = GetVehiclePedIsIn(ped(), false)
    return v ~= 0 and v or nil
end

RegisterNetEvent('st_admin:veh:delete', function()
    local v = currentVehicle(); if not v then return end
    NetworkRequestControlOfEntity(v)
    SetEntityAsMissionEntity(v, true, true)
    DeleteEntity(v)
end)

RegisterNetEvent('st_admin:veh:fix', function()
    local v = currentVehicle(); if not v then return end
    SetVehicleFixed(v); SetVehicleDeformationFixed(v); SetVehicleUndriveable(v, false); SetVehicleEngineHealth(v, 1000.0); SetVehicleBodyHealth(v, 1000.0); SetVehicleEngineOn(v, true, true, false)
end)

RegisterNetEvent('st_admin:veh:refuel', function()
    local v = currentVehicle(); if not v then return end
    SetVehicleFuelLevel(v, 100.0)
    if Entity and Entity(v) and Entity(v).state then Entity(v).state.fuel = 100.0 end
end)

RegisterNetEvent('st_admin:veh:maxmods', function()
    local v = currentVehicle(); if not v then return end
    SetVehicleModKit(v, 0)
    for mod = 0, 49 do
        local n = GetNumVehicleMods(v, mod)
        if n > 0 then SetVehicleMod(v, mod, n - 1, false) end
    end
    SetVehicleTyresCanBurst(v, false)
    ToggleVehicleMod(v, 18, true) -- turbo
end)

RegisterNetEvent('st_admin:veh:plate', function(plate)
    local v = currentVehicle(); if not v then return end
    SetVehicleNumberPlateText(v, (plate or 'ADMIN'):sub(1, 8))
end)

RegisterNetEvent('st_admin:veh:trunk', function()
    local v = currentVehicle() or GetVehiclePedIsEntering(ped())
    if not v or v == 0 then return end
    SetVehicleDoorOpen(v, 5, false, false)
end)

RegisterNetEvent('st_admin:veh:sit', function()
    local p = ped(); local c = GetEntityCoords(p)
    local handle, veh = FindFirstVehicle()
    local closest, dist = nil, 5.0
    repeat
        if veh and DoesEntityExist(veh) then
            local d = #(GetEntityCoords(veh) - c)
            if d < dist then closest = veh; dist = d end
        end
        local ok; ok, veh = FindNextVehicle(handle)
    until not ok
    EndFindVehicle(handle)
    if closest then
        for seat = -1, GetVehicleMaxNumberOfPassengers(closest) - 1 do
            if IsVehicleSeatFree(closest, seat) then
                SetPedIntoVehicle(p, closest, seat)
                return
            end
        end
    end
end)

RegisterNetEvent('st_admin:veh:dev', function()
    if GetResourceState('st_debug') == 'started' then
        TriggerEvent('st_debug:openVehicleDev')
    else
        notify('Vehicle dev menu', 'st_debug not started', 'info')
    end
end)

RegisterNetEvent('st_admin:world:weather', function(weather)
    if not weather then return end
    SetWeatherTypeOverTime(weather, 10.0)
    SetTimeout(11000, function() ClearOverrideWeather(); SetWeatherTypePersist(weather); SetWeatherTypeNow(weather); SetWeatherTypeNowPersist(weather) end)
end)

RegisterNetEvent('st_admin:world:time', function(h, m)
    NetworkOverrideClockTime(h or 12, m or 0, 0)
end)

RegisterNetEvent('st_admin:world:blackout', function(state)
    SetArtificialLightsState(state and true or false)
end)

RegisterNetEvent('st_admin:world:sound', function(sound, set)
    PlaySoundFrontend(-1, sound, set or '', true)
end)
