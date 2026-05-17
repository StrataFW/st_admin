
import { useEffect, useState } from 'react'

let current = new Set<string>()
const listeners = new Set<(s: Set<string>) => void>()

export function setPermissions(list: string[]) {
  current = new Set(list)
  listeners.forEach((fn) => fn(current))
}

export function hasPermission(key: string): boolean {
  return current.has(key)
}

export function usePermissions() {
  const [snapshot, setSnapshot] = useState(current)

  useEffect(() => {
    listeners.add(setSnapshot)
    return () => { listeners.delete(setSnapshot) }
  }, [])

  return {
    permissions: snapshot,
    has: (key: string) => snapshot.has(key),
    hasAny: (...keys: string[]) => keys.some((k) => snapshot.has(k)),
    hasAll: (...keys: string[]) => keys.every((k) => snapshot.has(k)),
  }
}

export const PERMS = {
  menu: { open: 'admin.menu.open' },

  reports: {
    view:    'admin.reports.view',
    claim:   'admin.reports.claim',
    resolve: 'admin.reports.resolve',
    delete:  'admin.reports.delete',
  },

  players: {
    view:       'admin.players.view',
    warn:       'admin.players.warn',
    message:    'admin.players.message',
    kick:       'admin.players.kick',
    ban:        'admin.players.ban',
    unban:      'admin.players.unban',
    teleportTo: 'admin.players.teleport_to',
    bring:      'admin.players.bring',
    spectate:   'admin.players.spectate',
    permissions: 'admin.players.permissions',
    life: {
      kill:    'admin.players.life.kill',
      revive:  'admin.players.life.revive',
      explode: 'admin.players.life.explode',
      fire:    'admin.players.life.fire',
      removeStress: 'admin.players.life.remove_stress',
    },
    control: {
      freeze: 'admin.players.control.freeze',
      mute:   'admin.players.control.mute',
      cuffs:  'admin.players.control.cuffs',
      bucket: 'admin.players.control.bucket',
    },
    ped: {
      clothing:     'admin.players.ped.clothing',
      giveClothing: 'admin.players.ped.give_clothing',
      model:        'admin.players.ped.model',
      drunk:        'admin.players.ped.drunk',
    },
    job:  'admin.players.job',
    gang: 'admin.players.gang',
    inv: {
      view:         'admin.players.inventory.view',
      open:         'admin.players.inventory.open',
      clear:        'admin.players.inventory.clear',
      clearOffline: 'admin.players.inventory.clear_offline',
      give:         'admin.players.inventory.give',
      stash:        'admin.players.inventory.stash',
    },
    money: {
      view:   'admin.players.money.view',
      adjust: 'admin.players.money.adjust',
    },
    economy: {
      give:   'admin.players.economy.give',
      remove: 'admin.players.economy.remove',
    },
    veh: {
      locate:         'admin.players.vehicles.locate',
      deliver:        'admin.players.vehicles.deliver',
      give:           'admin.players.vehicles.give',
      setGarageState: 'admin.players.vehicles.set_garage_state',
    },
    notes: {
      read:  'admin.players.notes.read',
      write: 'admin.players.notes.write',
    },
    character: { switch: 'admin.players.character.switch' },
  },

  tools: {
    noclip:        'admin.tools.noclip',
    godmode:       'admin.tools.godmode',
    invisible:     'admin.tools.invisible',
    infiniteAmmo:  'admin.tools.infinite_ammo',
    setAmmo:       'admin.tools.set_ammo',
    deleteLaser:   'admin.tools.delete_laser',
    nuiFocus:      'admin.tools.nui_focus',
  },

  self: {
    admincar:      'admin.self.admincar',
    copyCoords:    'admin.self.copy_coords',
    tpBack:        'admin.self.tp_back',
    tpMarker:      'admin.self.tp_marker',
    tpCoords:      'admin.self.tp_coords',
    toggleBlips:   'admin.self.toggle_blips',
    toggleCoords:  'admin.self.toggle_coords',
    toggleNames:   'admin.self.toggle_names',
    toggleDuty:    'admin.self.toggle_duty',
  },

  vehicle: {
    spawn:        'admin.vehicle.spawn',
    delete:       'admin.vehicle.delete',
    fix:          'admin.vehicle.fix',
    refuel:       'admin.vehicle.refuel',
    maxmods:      'admin.vehicle.maxmods',
    changePlate:  'admin.vehicle.change_plate',
    openTrunk:    'admin.vehicle.open_trunk',
    sit:          'admin.vehicle.sit',
    devMenu:      'admin.vehicle.dev_menu',
  },

  world: {
    time:          'admin.world.time',
    announce:      'admin.world.announce',
    blackout:      'admin.world.blackout',
    reviveAll:     'admin.world.revive_all',
    reviveRadius:  'admin.world.revive_radius',
    playSound:     'admin.world.play_sound',
    vehicles: { spawn: 'admin.world.vehicles.spawn', spawnForOther: 'admin.world.vehicles.spawn_for_other' },
    items:    { giveSelf: 'admin.world.items.give_self', giveOther: 'admin.world.items.give_other', giveAll: 'admin.world.items.give_all' },
    economy:  { giveAll: 'admin.world.economy.give_all' },
    teleport: { self: 'admin.world.teleport.self', bringPlayer: 'admin.world.teleport.bring_player' },
    weather:  { setSelf: 'admin.world.weather.set_self', setServer: 'admin.world.weather.set_server' },
  },

  system: {
    resources:   { view: 'admin.system.resources.view', start: 'admin.system.resources.start', stop: 'admin.system.resources.stop', restart: 'admin.system.resources.restart' },
    logs:        { view: 'admin.system.logs.view', export: 'admin.system.logs.export', clear: 'admin.system.logs.clear' },
    permissions: { view: 'admin.system.permissions.view', grant: 'admin.system.permissions.grant', revoke: 'admin.system.permissions.revoke' },
  },
} as const
