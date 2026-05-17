local RL <const> = Config.RateLimit or {}
local MIN_INTERVAL     <const> = RL.minIntervalMs    or 80
local MAX_DENIALS      <const> = RL.maxDenialsPerMin or 30
local DENIAL_WINDOW_MS <const> = 60000

---@type table<integer, integer>
local lastActionAt = {}
---@type table<integer, integer[]>
local denials = {}

---@param source integer
---@return st_admin.OpenPayload|nil
local function buildPayload(source)
    local tier = Permissions.tierOf(source)
    if not tier then return nil end

    local player = Ox.GetPlayer(source)
    return {
        tier        = tier,
        tabs        = Permissions.allowedTabs(source),
        permissions = Permissions.list(source),
        registry = {
            keys       = Permissions.Keys,
            tierOrder  = Permissions.TierOrder,
            grants     = Permissions.snapshot(),
            userGrants = Permissions.userSnapshot(),
        },
        staff = {
            name    = player and player.get('name') or GetPlayerName(source),
            stateId = player and player.stateId or nil,
        },
    }
end

local function broadcastRegistryUpdate()
    local snapshot = Permissions.snapshot()
    local userSnap = Permissions.userSnapshot()
    for _, src in ipairs(GetPlayers()) do
        local id = tonumber(src)
        if id then
            if Permissions.has(id, 'admin.menu.open') then
                TriggerClientEvent('st_admin:registryUpdate', id, {
                    keys       = Permissions.Keys,
                    tierOrder  = Permissions.TierOrder,
                    grants     = snapshot,
                    userGrants = userSnap,
                })
            else
                TriggerClientEvent('st_admin:accessRevoked', id)
            end
        end
    end
end

-- ─── rate limit ──────────────────────────────────────────────────────────

---@param src integer
---@return boolean
local function tooFast(src)
    local last = lastActionAt[src]
    local now  = GetGameTimer()
    if last and (now - last) < MIN_INTERVAL then return true end
    lastActionAt[src] = now
    return false
end

---@param src integer
---@return integer count
local function recordDenial(src)
    local list = denials[src] or {}
    local cutoff = GetGameTimer() - DENIAL_WINDOW_MS
    local kept = {}
    for i = 1, #list do
        if list[i] >= cutoff then kept[#kept + 1] = list[i] end
    end
    kept[#kept + 1] = GetGameTimer()
    denials[src] = kept
    return #kept
end

AddEventHandler('playerDropped', function()
    local src = source
    lastActionAt[src] = nil
    denials[src]      = nil
end)

-- ─── permission-op dispatch ──────────────────────────────────────────────

---@type table<string, fun(src: integer, data: st_admin.ActionPayload, actor: string): boolean, string?>
local PERMISSION_OPS = {
    ['Permission granted'] = function(_, data, actor)
        if not (data.tier and data.key) then return false end
        return Permissions.grant(data.tier, data.key, actor)
    end,
    ['Permission revoked'] = function(_, data, actor)
        if not (data.tier and data.key) then return false end
        return Permissions.revoke(data.tier, data.key, actor)
    end,
    ['Tier reset to defaults'] = function(_, data, actor)
        if not data.tier then return false end
        return Permissions.resetTier(data.tier, actor)
    end,
    ['User permission granted'] = function(_, data, actor)
        if not (data.stateId and data.key) then return false end
        return Permissions.grantUser(data.stateId, data.key, actor)
    end,
    ['User permission revoked'] = function(_, data, actor)
        if not (data.stateId and data.key) then return false end
        return Permissions.revokeUser(data.stateId, data.key, actor)
    end,
    ['User overrides cleared'] = function(_, data, actor)
        if not data.stateId then return false end
        return Permissions.clearUser(data.stateId, actor)
    end,
}

-- ─── event handlers ──────────────────────────────────────────────────────

RegisterNetEvent('st_admin:requestOpen', function()
    local source = source
    if not Permissions.has(source, 'admin.menu.open') then
        Log.warn('st_admin', 'open denied', { src = source, reason = 'no admin.menu.open' })
        return
    end

    local payload = buildPayload(source)
    if not payload then return end

    Log.debug('st_admin', 'open', { src = source, tier = payload.tier, tabs = payload.tabs })
    TriggerClientEvent('st_admin:open', source, payload)
end)

---@param data st_admin.ActionPayload
RegisterNetEvent('st_admin:action', function(data)
    local source = source
    if tooFast(source) then return end

    local action = data and (data.action or data.label)
    local label  = (data and data.label) or action

    if not action then
        Log.warn('st_admin', 'action without id', { src = source })
        return
    end

    local required = Permissions.requiredFor(action)
    if not required then
        Log.warn('st_admin', 'unmapped action (deny)', { src = source, action = action, label = label })
        TriggerClientEvent('st_admin:actionDenied', source, { label = label, required = 'unknown' })
        if recordDenial(source) >= MAX_DENIALS then
            DropPlayer(source, 'st_admin: action denial flood')
        end
        return
    end

    if not Permissions.has(source, required) then
        Log.warn('st_admin', 'action denied', { src = source, action = action, label = label, required = required })
        TriggerClientEvent('st_admin:actionDenied', source, { label = label, required = required })
        if recordDenial(source) >= MAX_DENIALS then
            DropPlayer(source, 'st_admin: action denial flood')
        end
        return
    end

    Log.info('st_admin', label, { src = source, action = action, required = required })

    if Actions and Actions[label] then
        local ok, err = pcall(Actions[label], source, data or {})
        if not ok then
            Log.warn('st_admin', 'action handler error', { label = label, err = err })
        end
    end

    local op = PERMISSION_OPS[action] or PERMISSION_OPS[label]
    if op then
        local actor = ('src:%d'):format(source)
        local ok, err = op(source, data or {}, actor)
        if not ok then
            Log.warn('st_admin', 'permission op failed', { src = source, op = label, err = err })
            return
        end
        broadcastRegistryUpdate()
    end
end)
