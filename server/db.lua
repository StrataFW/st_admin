---@class st_admin.DB
DB = {}

local TABLE       = Config.GrantsTable or 'st_admin_grants'
local USER_TABLE  = TABLE .. '_user'
local AUDIT_TABLE = TABLE .. '_audit'
local NOTES_TABLE = 'st_admin_notes'
local REPORTS_TABLE = 'st_admin_reports'

local SCHEMA = ([[
CREATE TABLE IF NOT EXISTS %s (
    tier        VARCHAR(32)  NOT NULL,
    permission  VARCHAR(96)  NOT NULL,
    granted_by  VARCHAR(64)  DEFAULT NULL,
    granted_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tier, permission)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
]]):format(TABLE)

local USER_SCHEMA = ([[
CREATE TABLE IF NOT EXISTS %s (
    state_id    VARCHAR(32)  NOT NULL,
    permission  VARCHAR(96)  NOT NULL,
    granted_by  VARCHAR(64)  DEFAULT NULL,
    granted_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (state_id, permission)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
]]):format(USER_TABLE)

local AUDIT_SCHEMA = ([[
CREATE TABLE IF NOT EXISTS %s (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    event       VARCHAR(16)  NOT NULL,
    scope       VARCHAR(8)   NOT NULL,
    target      VARCHAR(64)  NOT NULL,
    permission  VARCHAR(96)  DEFAULT NULL, -- NULL for tier resets
    actor       VARCHAR(64)  DEFAULT NULL,
    at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_scope_target (scope, target),
    KEY idx_at (at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
]]):format(AUDIT_TABLE)

local Q_LOAD       = ('SELECT tier, permission FROM %s'):format(TABLE)
local Q_COUNT      = ('SELECT COUNT(*) AS n FROM %s'):format(TABLE)
local Q_INSERT     = ('INSERT IGNORE INTO %s (tier, permission, granted_by) VALUES (?, ?, ?)'):format(TABLE)
local Q_BULK       = ('INSERT IGNORE INTO %s (tier, permission, granted_by) VALUES %%s'):format(TABLE)
local Q_REVOKE     = ('DELETE FROM %s WHERE tier = ? AND permission = ?'):format(TABLE)
local Q_RESET      = ('DELETE FROM %s WHERE tier = ?'):format(TABLE)

local Q_USER_LOAD     = ('SELECT state_id, permission FROM %s'):format(USER_TABLE)
local Q_USER_LOAD_ONE = ('SELECT permission FROM %s WHERE state_id = ?'):format(USER_TABLE)
local Q_USER_INSERT   = ('INSERT IGNORE INTO %s (state_id, permission, granted_by) VALUES (?, ?, ?)'):format(USER_TABLE)
local Q_USER_REVOKE   = ('DELETE FROM %s WHERE state_id = ? AND permission = ?'):format(USER_TABLE)
local Q_USER_CLEAR    = ('DELETE FROM %s WHERE state_id = ?'):format(USER_TABLE)

local Q_AUDIT_INSERT = ('INSERT INTO %s (event, scope, target, permission, actor) VALUES (?, ?, ?, ?, ?)'):format(AUDIT_TABLE)
local Q_AUDIT_TAIL   = ('SELECT event, scope, target, permission, actor, at FROM %s ORDER BY id DESC LIMIT ?'):format(AUDIT_TABLE)

local NOTES_SCHEMA = ([[
CREATE TABLE IF NOT EXISTS %s (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    state_id    VARCHAR(32)  NOT NULL,
    author      VARCHAR(64)  NOT NULL,
    body        TEXT         NOT NULL,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_state_id (state_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
]]):format(NOTES_TABLE)

local REPORTS_SCHEMA = ([[
CREATE TABLE IF NOT EXISTS %s (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    reporter     VARCHAR(64)  NOT NULL,
    reporter_sid VARCHAR(32)  DEFAULT NULL,
    body         TEXT         NOT NULL,
    state        VARCHAR(16)  NOT NULL DEFAULT 'open',
    claimed_by   VARCHAR(64)  DEFAULT NULL,
    resolved_by  VARCHAR(64)  DEFAULT NULL,
    resolution   TEXT         DEFAULT NULL,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_state (state),
    KEY idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
]]):format(REPORTS_TABLE)

local Q_NOTES_FOR   = ('SELECT id, author, body, created_at FROM %s WHERE state_id = ? ORDER BY id DESC'):format(NOTES_TABLE)
local Q_NOTES_INS   = ('INSERT INTO %s (state_id, author, body) VALUES (?, ?, ?)'):format(NOTES_TABLE)
local Q_NOTES_DEL   = ('DELETE FROM %s WHERE id = ?'):format(NOTES_TABLE)

local Q_REPORTS_LIST  = ('SELECT * FROM %s ORDER BY id DESC LIMIT ?'):format(REPORTS_TABLE)
local Q_REPORTS_INS   = ('INSERT INTO %s (reporter, reporter_sid, body) VALUES (?, ?, ?)'):format(REPORTS_TABLE)
local Q_REPORTS_CLAIM = ([[UPDATE %s SET state = 'claimed', claimed_by = ? WHERE id = ? AND state = 'open']]):format(REPORTS_TABLE)
local Q_REPORTS_RES   = ([[UPDATE %s SET state = 'resolved', resolved_by = ?, resolution = ? WHERE id = ?]]):format(REPORTS_TABLE)
local Q_REPORTS_DEL   = ('DELETE FROM %s WHERE id = ?'):format(REPORTS_TABLE)

function DB.ensureSchema()
    MySQL.query.await(SCHEMA)
    MySQL.query.await(USER_SCHEMA)
    MySQL.query.await(AUDIT_SCHEMA)
    MySQL.query.await(NOTES_SCHEMA)
    MySQL.query.await(REPORTS_SCHEMA)
end

function DB.notesFor(stateId)
    return MySQL.query.await(Q_NOTES_FOR, { stateId }) or {}
end

function DB.addNote(stateId, author, body)
    return MySQL.prepare.await(Q_NOTES_INS, { stateId, author, body })
end

function DB.deleteNote(id)
    return MySQL.prepare.await(Q_NOTES_DEL, { id })
end

function DB.reportsList(limit)
    return MySQL.query.await(Q_REPORTS_LIST, { limit or 100 }) or {}
end

function DB.addReport(reporter, reporterSid, body)
    return MySQL.prepare.await(Q_REPORTS_INS, { reporter, reporterSid, body })
end

function DB.claimReport(id, by)
    return MySQL.prepare.await(Q_REPORTS_CLAIM, { by, id })
end

function DB.resolveReport(id, by, resolution)
    return MySQL.prepare.await(Q_REPORTS_RES, { by, resolution or '', id })
end

function DB.deleteReport(id)
    return MySQL.prepare.await(Q_REPORTS_DEL, { id })
end

function DB.loadAll()
    local rows = MySQL.query.await(Q_LOAD) or {}
    local grants = {}
    for i = 1, #rows do
        local tier = rows[i].tier
        local perm = rows[i].permission
        if not grants[tier] then grants[tier] = {} end
        grants[tier][#grants[tier] + 1] = perm
    end
    return grants
end

function DB.loadUserGrants()
    local rows = MySQL.query.await(Q_USER_LOAD) or {}
    local out = {}
    for i = 1, #rows do
        local sid = rows[i].state_id
        if not out[sid] then out[sid] = {} end
        out[sid][#out[sid] + 1] = rows[i].permission
    end
    return out
end

function DB.loadUserGrantsFor(stateId)
    local rows = MySQL.query.await(Q_USER_LOAD_ONE, { stateId }) or {}
    local out = {}
    for i = 1, #rows do out[i] = rows[i].permission end
    return out
end

function DB.countRows()
    local row = MySQL.single.await(Q_COUNT)
    return row and row.n or 0
end

function DB.bulkInsert(rows)
    if #rows == 0 then return end
    local placeholders = {}
    local values = {}
    for i = 1, #rows do
        placeholders[#placeholders + 1] = '(?, ?, ?)'
        values[#values + 1] = rows[i].tier
        values[#values + 1] = rows[i].permission
        values[#values + 1] = rows[i].grantedBy or 'seed'
    end
    MySQL.prepare.await(Q_BULK:format(table.concat(placeholders, ', ')), values)
end

function DB.seedIfEmpty()
    if DB.countRows() > 0 then return false end

    local rows = {}
    for tier, perms in pairs(Permissions.DefaultGrants) do
        for i = 1, #perms do
            rows[#rows + 1] = { tier = tier, permission = perms[i], grantedBy = 'seed' }
        end
    end

    DB.bulkInsert(rows)
    Log.info('st_admin', 'permission grants seeded from defaults', { rowCount = #rows })
    return true
end

function DB.grant(tier, permission, grantedBy)
    MySQL.prepare.await(Q_INSERT, { tier, permission, grantedBy or 'unknown' })
    DB.audit('grant', 'tier', tier, permission, grantedBy)
end

function DB.revoke(tier, permission, actor)
    MySQL.prepare.await(Q_REVOKE, { tier, permission })
    DB.audit('revoke', 'tier', tier, permission, actor)
end

function DB.resetTier(tier, grantedBy)
    MySQL.prepare.await(Q_RESET, { tier })
    local defaults = Permissions.DefaultGrants[tier] or {}
    local rows = {}
    for i = 1, #defaults do
        rows[#rows + 1] = { tier = tier, permission = defaults[i], grantedBy = grantedBy or 'reset' }
    end
    DB.bulkInsert(rows)
    DB.audit('reset', 'tier', tier, nil, grantedBy)
end

function DB.grantUser(stateId, permission, grantedBy)
    MySQL.prepare.await(Q_USER_INSERT, { stateId, permission, grantedBy or 'unknown' })
    DB.audit('grant', 'user', stateId, permission, grantedBy)
end

function DB.revokeUser(stateId, permission, actor)
    MySQL.prepare.await(Q_USER_REVOKE, { stateId, permission })
    DB.audit('revoke', 'user', stateId, permission, actor)
end

function DB.clearUser(stateId, actor)
    MySQL.prepare.await(Q_USER_CLEAR, { stateId })
    DB.audit('reset', 'user', stateId, nil, actor)
end

function DB.audit(event, scope, target, permission, actor)
    MySQL.prepare.await(Q_AUDIT_INSERT, { event, scope, target, permission, actor or 'unknown' })
end

function DB.auditTail(limit)
    return MySQL.query.await(Q_AUDIT_TAIL, { limit or 50 }) or {}
end

function DB.banRecord(userId)
    if not userId then return {} end
    return MySQL.query.await(
        'SELECT * FROM ox_user_bans WHERE userId = ? ORDER BY id DESC',
        { userId }
    ) or {}
end

local _vehicleTableExists

function DB.vehicleModels()
    if _vehicleTableExists == nil then
        local probe = MySQL.single.await([[
            SELECT 1 AS ok FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ox_vehicle_data'
        ]])
        _vehicleTableExists = probe ~= nil
    end
    if not _vehicleTableExists then return {} end

    return MySQL.query.await(
        'SELECT model, class, type, name, make, price FROM ox_vehicle_data ORDER BY name LIMIT 1000'
    ) or {}
end
