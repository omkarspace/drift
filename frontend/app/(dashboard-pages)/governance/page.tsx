"use client"

import React from "react"
import { cn } from "@/lib/utils"

type RoleRow = { id: number; name: string; permissions: string }

export default function GovernancePage() {
  const [currentRole, setCurrentRole] = React.useState<string>("admin")
  const [roles, setRoles] = React.useState<RoleRow[]>([
    { id: 1, name: "admin", permissions: "all" },
  ])
  const [newRole, setNewRole] = React.useState<string>("")
  const [newPerms, setNewPerms] = React.useState<string>("read, write, audit")

  const addRole = () => {
    if (!newRole?.trim()) return
    const next = { id: roles.length + 1, name: newRole.trim(), permissions: newPerms }
    setRoles((r) => [...r, next])
    setNewRole("")
  }

  const allRoles = ["admin", "ops", "ml_engineer", "data_scientist"]

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Glass Hero */}
      <div className="glass rounded-xl p-8">
        <h1 className="text-2xl font-bold text-white">Governance & RBAC</h1>
        <p className="text-zinc-400 mt-1">RBAC administration, audit policies, and access controls.</p>
      </div>

      {/* Role Selector */}
      <div className="glass rounded-xl p-6">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-white">Current role in UI:</span>
          <select
            value={currentRole}
            onChange={(e) => setCurrentRole(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-emerald-500/50"
          >
            {allRoles.map((role) => (
              <option key={role} value={role} className="bg-zinc-900">
                {role}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Role List */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Roles</h2>
        <div className="space-y-3">
          {roles.map((role) => (
            <div key={role.id} className="glass rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-white">{role.name}</span>
                <span className="text-xs text-zinc-500">ID: {role.id}</span>
              </div>
              <div className="flex gap-2 mt-3">
                {role.permissions.split(", ").map((perm) => (
                  <span
                    key={perm}
                    className="px-2.5 py-1 text-xs rounded-full bg-white/5 text-zinc-400"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Role — admin only */}
      {currentRole === "admin" ? (
        <div className="glass rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Create Role</h2>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[160px]">
              <label className="block text-xs text-zinc-500 mb-1">Role name</label>
              <input
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-emerald-500/50"
                placeholder="e.g. viewer"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs text-zinc-500 mb-1">Permissions (comma-separated)</label>
              <input
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-emerald-500/50"
                placeholder="read, write, audit"
                value={newPerms}
                onChange={(e) => setNewPerms(e.target.value)}
              />
            </div>
            <button
              onClick={addRole}
              className="px-5 py-2.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors text-sm font-medium"
            >
              Add Role
            </button>
          </div>
        </div>
      ) : (
        <div className="glass rounded-xl p-6">
          <p className="text-zinc-500 text-sm">Admin access required to manage roles.</p>
        </div>
      )}

      {/* Audit Section */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Audit Policy & Reports</h2>
        <div className="h-[150px] bg-white/5 rounded-lg flex items-center justify-center">
          <span className="text-zinc-600 text-sm">[Audit UI Placeholder]</span>
        </div>
      </div>
    </div>
  )
}
