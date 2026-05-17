local TIER_ORDER <const> = Permissions.TierOrder

local direct = {}

local flattened = {}

local userGrants = {}

local sourceCache = {}

local function tierIndex(tier)
    for i = 1, #TIER_ORDER do if TIER_ORDER[i] == tier then return i end end
    return nil
end

local function highestTier(source)
    local highest
    for i = 1, #TIER_ORDER do
        if IsPlayerAceAllowed(source, TIER_ORDER[i]) then highest = TIER_ORDER[i] end
    end
    return highest
end

local function stateIdOf(source)
    local player = Ox and Ox.GetPlayer and Ox.GetPlayer(source)
    return player and player.stateId or nil
end

local function rebuildFlattened()
    flattened = {}
    for i = 1, #TIER_ORDER do
        local tier = TIER_ORDER[i]
        local set = {}
        for j = 1, i do
            local lowerTier = TIER_ORDER[j]
            local g = direct[lowerTier]
            if g then for key in pairs(g) do set[key] = true end end
        end
        flattened[tier] = set
    end
end

function Permissions.reload()
    local raw = DB.loadAll()
    direct = {}
    for tier, perms in pairs(raw) do
        local set = {}
        for i = 1, #perms do set[perms[i]] = true end
        direct[tier] = set
    end
    rebuildFlattened()

    userGrants = {}
    local rawUsers = DB.loadUserGrants()
    for sid, perms in pairs(rawUsers) do
        local set = {}
        for i = 1, #perms do set[perms[i]] = true end
        userGrants[sid] = set
    end

    sourceCache = {}
end

local function resolve(source)
    local hit = sourceCache[source]
    if hit then return hit.set, hit.tier end

    local tier = highestTier(source)
    if not tier then return nil, nil end

    local tierSet = flattened[tier] or {}

    local sid = stateIdOf(source)
    local overrides = sid and userGrants[sid]
    local set
    if overrides and next(overrides) then
        set = {}
        for k in pairs(tierSet) do set[k] = true end
        for k in pairs(overrides) do set[k] = true end
    else
        set = tierSet
    end

    sourceCache[source] = { set = set, tier = tier }
    return set, tier
end

Permissions.resolve = resolve

---@param source integer
---@param key string
---@return boolean
function Permissions.has(source, key)
    if IsPlayerAceAllowed(source, 'group.dev') then return true end
    local set = resolve(source)
    return set ~= nil and set[key] == true
end

function Permissions.list(source)
    if IsPlayerAceAllowed(source, 'group.dev') then
        return Permissions.Keys
    end
    local set = resolve(source)
    if not set then return {} end
    local out = {}
    for key in pairs(set) do out[#out + 1] = key end
    return out
end

---@param source integer
---@return st_admin.Tier|nil
function Permissions.tierOf(source)
    local _, tier = resolve(source)
    return tier
end

function Permissions.allowedTabs(source)
    local modules = Config.Modules or {}
    local out = {}
    for tabKey, required in pairs(Permissions.TabGate or {}) do
        if modules[tabKey] ~= false then
            if type(required) == 'string' then
                if Permissions.has(source, required) then out[#out + 1] = tabKey end
            else
                for i = 1, #required do
                    if Permissions.has(source, required[i]) then
                        out[#out + 1] = tabKey
                        break
                    end
                end
            end
        end
    end
    return out
end

function Permissions.requiredFor(actionOrLabel)
    if not actionOrLabel then return nil end
    for i = 1, #Permissions.Keys do
        if Permissions.Keys[i] == actionOrLabel then return actionOrLabel end
    end
    return Permissions.ActionGate and Permissions.ActionGate[actionOrLabel] or nil
end

function Permissions.invalidate(source)
    if source then sourceCache[source] = nil else sourceCache = {} end
end

function Permissions.snapshot()
    local out = {}
    for tier, set in pairs(direct) do
        local keys = {}
        for k in pairs(set) do keys[#keys + 1] = k end
        out[tier] = keys
    end
    for i = 1, #TIER_ORDER do
        if not out[TIER_ORDER[i]] then out[TIER_ORDER[i]] = {} end
    end
    return out
end

function Permissions.userSnapshot()
    local out = {}
    for sid, set in pairs(userGrants) do
        local keys = {}
        for k in pairs(set) do keys[#keys + 1] = k end
        out[sid] = keys
    end
    return out
end

local function knownKey(key)
    for i = 1, #Permissions.Keys do
        if Permissions.Keys[i] == key then return true end
    end
    return false
end

local function editableTier(tier)
    return tier ~= 'group.dev' and tierIndex(tier) ~= nil
end

---@param tier st_admin.Tier
---@param key string
---@param grantedBy string?
---@return boolean ok, string? err
function Permissions.grant(tier, key, grantedBy)
    if not editableTier(tier) then return false, 'invalid tier' end
    if not knownKey(key)      then return false, 'unknown permission key' end

    DB.grant(tier, key, grantedBy)
    Permissions.reload()
    Log.info('st_admin', 'permission granted', { tier = tier, key = key, by = grantedBy })
    return true
end

---@param tier st_admin.Tier
---@param key string
---@param by string?
---@return boolean ok, string? err
function Permissions.revoke(tier, key, by)
    if not editableTier(tier) then return false, 'invalid tier' end
    if not knownKey(key)      then return false, 'unknown permission key' end

    DB.revoke(tier, key, by)
    Permissions.reload()
    Log.info('st_admin', 'permission revoked', { tier = tier, key = key, by = by })
    return true
end

function Permissions.resetTier(tier, by)
    if not editableTier(tier) then return false, 'invalid tier' end
    DB.resetTier(tier, by)
    Permissions.reload()
    Log.info('st_admin', 'permission tier reset to defaults', { tier = tier, by = by })
    return true
end

function Permissions.grantUser(stateId, key, by)
    if not stateId or stateId == ''  then return false, 'missing state id' end
    if not knownKey(key)              then return false, 'unknown permission key' end

    DB.grantUser(stateId, key, by)
    Permissions.reload()
    Log.info('st_admin', 'user permission granted', { stateId = stateId, key = key, by = by })
    return true
end

function Permissions.revokeUser(stateId, key, by)
    if not stateId or stateId == ''  then return false, 'missing state id' end
    if not knownKey(key)              then return false, 'unknown permission key' end

    DB.revokeUser(stateId, key, by)
    Permissions.reload()
    Log.info('st_admin', 'user permission revoked', { stateId = stateId, key = key, by = by })
    return true
end

function Permissions.clearUser(stateId, by)
    if not stateId or stateId == '' then return false, 'missing state id' end
    DB.clearUser(stateId, by)
    Permissions.reload()
    Log.info('st_admin', 'user permission overrides cleared', { stateId = stateId, by = by })
    return true
end

CreateThread(function()
    DB.ensureSchema()
    DB.seedIfEmpty()
    Permissions.reload()
    Log.info('st_admin', 'permission grants loaded', {
        tierCount = (function()
            local n = 0
            for _ in pairs(direct) do n = n + 1 end
            return n
        end)(),
    })
end)

AddEventHandler('playerDropped', function()
    local src = source
    Permissions.invalidate(src)
end)

lib.addCommand('admin.permreload', {
    help = 'Reload st_admin permission grants from the database.',
    restricted = 'group.dev',
}, function(src)
    Permissions.reload()
    Log.info('st_admin', 'permission cache reloaded', { by = src })
end)

RegisterCommand('whoami', function(src)
    if src == 0 then print('[st_admin] /whoami: must run from a connected client'); return end

    local ids = GetPlayerIdentifiers(src) or {}
    local tier = Permissions.tierOf(src)
    local hasOpen = Permissions.has(src, 'admin.menu.open')

    print('================ [st_admin] whoami ================')
    print(('  src=%d  name=%s'):format(src, GetPlayerName(src) or '?'))
    print(('  resolvedTier=%s  hasMenuOpen=%s'):format(tostring(tier), tostring(hasOpen)))
    print('  identifiers:')
    for i = 1, #ids do print(('    %s'):format(ids[i])) end
    print('====================================================')
end, false)
