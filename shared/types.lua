---@meta

---@alias st_admin.Tier 'group.jrmod'|'group.mod'|'group.admin'|'group.sudo'|'group.dev'

---@alias st_admin.PermissionScope 'tier'|'user'

---@alias st_admin.ActionEvent 'grant'|'revoke'|'reset'

---@class st_admin.ActionPayload
---@field action?    string
---@field label?     string
---@field target?    integer|string
---@field targetId?  integer
---@field stateId?   string
---@field id?        integer
---@field tier?      st_admin.Tier
---@field key?       string
---@field reason?    string
---@field message?   string
---@field model?     string|integer
---@field amount?    number
---@field item?      string
---@field metadata?  table
---@field group?     string
---@field grade?     integer
---@field bucket?    integer
---@field plate?     string
---@field [string]   any

---@class st_admin.OpenPayload
---@field tier        st_admin.Tier
---@field tabs        string[]
---@field permissions string[]
---@field registry    st_admin.RegistryPayload
---@field staff       { name: string?, stateId: string? }

---@class st_admin.RegistryPayload
---@field keys       string[]
---@field tierOrder  st_admin.Tier[]
---@field grants     table<st_admin.Tier, string[]>
---@field userGrants table<string, string[]>

---@class st_admin.ReportRow
---@field id           integer
---@field reporter     string
---@field reporter_sid string?
---@field body         string
---@field state        'open'|'claimed'|'resolved'
---@field claimed_by   string?
---@field resolved_by  string?
---@field resolution   string?
---@field created_at   string
---@field updated_at   string

---@class st_admin.NoteRow
---@field id         integer
---@field author     string
---@field body       string
---@field created_at string
