local SELF <const> = GetCurrentResourceName()

local visible = false

---@param payload st_admin.OpenPayload?
local function showNui(payload)
    SetNuiFocus(true, true)
    SendNUIMessage({ type = 'setVisible', payload = { visible = true } })
    if payload then
        SendNUIMessage({ type = 'setConfig', payload = payload })
    end
    visible = true
end

local function hideNui()
    SetNuiFocus(false, false)
    SendNUIMessage({ type = 'setVisible', payload = { visible = false } })
    visible = false
end

-- ─── server events ───────────────────────────────────────────────────────

RegisterNetEvent('st_admin:open', function(payload)
    if visible then return end
    showNui(payload)
end)

RegisterNetEvent('st_admin:dataset', function(data)
    SendNUIMessage({ type = 'dataset', payload = data })
end)

RegisterNetEvent('st_admin:actionDenied', function(data)
    SendNUIMessage({ type = 'actionDenied', payload = data })
end)

RegisterNetEvent('st_admin:registryUpdate', function(data)
    SendNUIMessage({ type = 'registryUpdate', payload = data })
end)

RegisterNetEvent('st_admin:accessRevoked', function()
    SendNUIMessage({ type = 'accessRevoked' })
    if visible then hideNui() end
end)

-- ─── nui callbacks ───────────────────────────────────────────────────────

RegisterNUICallback('exit', function(_, cb)
    hideNui()
    cb({ ok = true })
end)

RegisterNUICallback('action', function(data, cb)
    TriggerServerEvent('st_admin:action', data)
    cb({ ok = true })
end)

RegisterNUICallback('fetch', function(data, cb)
    TriggerServerEvent('st_admin:fetch', data)
    cb({ ok = true })
end)

-- ─── keybind ─────────────────────────────────────────────────────────────

if Config.RegisterKeybind then
    lib.addKeybind({
        name        = Config.Command,
        description = 'Open Strata admin menu',
        defaultKey  = Config.Keybind,
        onPressed   = function() TriggerServerEvent('st_admin:requestOpen') end,
    })
else
    RegisterCommand(Config.Command, function()
        TriggerServerEvent('st_admin:requestOpen')
    end, false)
end

-- ─── teardown ────────────────────────────────────────────────────────────

AddEventHandler('onResourceStop', function(name)
    if name ~= SELF then return end
    if visible then SetNuiFocus(false, false) end
end)
