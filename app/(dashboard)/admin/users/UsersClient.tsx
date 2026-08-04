'use client'

import { useState } from 'react'
import { UserPlus, Trash2, Shield, Eye, Pencil } from 'lucide-react'

export type PanelUser = {
  id: string
  email: string
  role: 'admin' | 'editor' | 'viewer'
  full_name: string | null
  created_at: string
}

const ROLE_CONFIG = {
  admin:  { label: 'Admin',  icon: Shield, bg: '#fef2f2', text: '#b91c1c', border: '#fecaca' },
  editor: { label: 'Editor', icon: Pencil, bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  viewer: { label: 'Viewer', icon: Eye,    bg: '#f9fafb', text: '#6b7280', border: '#e5e7eb' },
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-PR', { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function UsersClient({
  initialUsers,
  myId,
}: {
  initialUsers: PanelUser[]
  myId: string
}) {
  const [users, setUsers]             = useState<PanelUser[]>(initialUsers)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole]   = useState<'admin' | 'editor' | 'viewer'>('editor')
  const [inviteName, setInviteName]   = useState('')
  const [inviting, setInviting]       = useState(false)
  const [error, setError]             = useState<string | null>(null)
  const [success, setSuccess]         = useState<string | null>(null)

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setInviting(true)

    const res = await fetch('/api/admin/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inviteEmail, role: inviteRole, full_name: inviteName || null }),
    })

    const json = await res.json()

    if (!res.ok) {
      setError(json.error ?? 'Error desconocido')
    } else {
      setSuccess(`Invitación enviada a ${inviteEmail}.`)
      setInviteEmail('')
      setInviteName('')
      setInviteRole('editor')
      // Refresh list
      const updated = await fetch('/api/admin/users').then(r => r.json())
      if (updated.users) setUsers(updated.users)
    }

    setInviting(false)
  }

  async function handleRoleChange(userId: string, newRole: 'admin' | 'editor' | 'viewer') {
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: userId, role: newRole }),
    })
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u))
  }

  async function handleRemove(userId: string, email: string) {
    if (!confirm(`¿Eliminar acceso de ${email}?`)) return
    await fetch(`/api/admin/users?id=${userId}`, { method: 'DELETE' })
    setUsers(prev => prev.filter(u => u.id !== userId))
  }

  return (
    <div className="p-8 max-w-3xl">

      <div className="mb-8">
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Usuarios
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {users.length} {users.length === 1 ? 'usuario' : 'usuarios'} con acceso al panel
        </p>
      </div>

      {/* Invite form */}
      <div
        className="rounded-xl border p-5 mb-8"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <h2 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <UserPlus size={14} />
          Invitar usuario
        </h2>

        <form onSubmit={handleInvite} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Email *</label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                placeholder="nombre@consoda.com"
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:border-blue-400"
                style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Nombre</label>
              <input
                type="text"
                value={inviteName}
                onChange={e => setInviteName(e.target.value)}
                placeholder="Nombre completo"
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:border-blue-400"
                style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Rol</label>
            <div className="flex gap-2">
              {(['editor', 'viewer', 'admin'] as const).map(role => {
                const cfg = ROLE_CONFIG[role]
                const selected = inviteRole === role
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setInviteRole(role)}
                    className="flex-1 py-2 rounded-lg border text-xs font-medium transition-colors"
                    style={{
                      background: selected ? cfg.bg : 'var(--bg)',
                      borderColor: selected ? cfg.border : 'var(--border)',
                      color: selected ? cfg.text : 'var(--text-tertiary)',
                    }}
                  >
                    {cfg.label}
                  </button>
                )
              })}
            </div>
            <div className="mt-1.5 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
              {inviteRole === 'admin'  && 'Acceso total: puede invitar usuarios y editar todo el catálogo.'}
              {inviteRole === 'editor' && 'Puede editar skills, agentes, tools y plataformas. No gestiona usuarios.'}
              {inviteRole === 'viewer' && 'Solo lectura. No puede hacer cambios.'}
            </div>
          </div>

          {error   && <p className="text-xs text-red-600">{error}</p>}
          {success && <p className="text-xs text-green-600">{success}</p>}

          <button
            type="submit"
            disabled={inviting}
            className="w-full py-2 rounded-lg text-sm font-medium text-white transition-opacity disabled:opacity-50"
            style={{ background: 'var(--accent-blue)' }}
          >
            {inviting ? 'Enviando...' : 'Enviar invitación'}
          </button>
        </form>
      </div>

      {/* Users list */}
      <div className="space-y-2">
        {users.map(user => {
          const roleCfg = ROLE_CONFIG[user.role]
          const isMe = user.id === myId

          return (
            <div
              key={user.id}
              className="flex items-center gap-4 p-4 rounded-xl border"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-semibold text-white"
                style={{ background: '#2563eb' }}
              >
                {(user.full_name ?? user.email)[0].toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  {user.full_name ?? user.email}
                  {isMe && (
                    <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>(tú)</span>
                  )}
                </div>
                {user.full_name && (
                  <div className="text-xs truncate" style={{ color: 'var(--text-tertiary)' }}>
                    {user.email}
                  </div>
                )}
              </div>

              <select
                value={user.role}
                onChange={e => handleRoleChange(user.id, e.target.value as any)}
                disabled={isMe}
                className="text-xs px-2 py-1 rounded-lg border outline-none disabled:opacity-60"
                style={{
                  background: roleCfg.bg,
                  borderColor: roleCfg.border,
                  color: roleCfg.text,
                }}
              >
                <option value="admin">Admin</option>
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>

              <div className="text-[11px] flex-shrink-0" style={{ color: 'var(--text-tertiary)' }}>
                {formatDate(user.created_at)}
              </div>

              <button
                onClick={() => handleRemove(user.id, user.email)}
                disabled={isMe}
                className="p-1.5 rounded-lg hover:bg-red-50 transition-colors flex-shrink-0 disabled:opacity-20 disabled:cursor-not-allowed"
                style={{ color: 'var(--text-tertiary)' }}
                title={isMe ? 'No puedes eliminarte a ti mismo' : 'Quitar acceso'}
              >
                <Trash2 size={13} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
