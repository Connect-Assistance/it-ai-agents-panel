'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Heart, Calendar, Search, X, Clock, CheckCircle2, AlertTriangle, XCircle, Minus } from 'lucide-react'
import AgentAvatar from '@/components/agents/AgentAvatar'

type Row = {
  id:          string
  type:        'heartbeat' | 'schedule'
  agent_id:    string
  agent_name:  string
  agent_icon:  string | null
  name:        string
  cron:        string
  every:       string | null
  channel:     string | null
  enabled:     boolean
  last_run_at: string | null
  last_status: string | null
  next_run_at: string | null
  run_count:   number | null
}

const STATUS_CONFIG = {
  ok:    { label: 'ok',    icon: CheckCircle2,    bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  alert: { label: 'alert', icon: AlertTriangle,   bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  error: { label: 'error', icon: XCircle,         bg: '#fef2f2', text: '#dc2626', border: '#fecaca' },
}

const CHANNEL_LABELS: Record<string, string> = {
  telegram: '✈ Telegram',
  slack:    '# Slack',
  webhook:  '⚡ Webhook',
}

function timeAgo(iso: string) {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (secs < 60)   return 'ahora'
  if (secs < 3600) return `${Math.floor(secs / 60)}m`
  if (secs < 86400) return `${Math.floor(secs / 3600)}h`
  return `${Math.floor(secs / 86400)}d`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-PR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function SchedulesClient({ rows }: { rows: Row[] }) {
  const [query,      setQuery]      = useState('')
  const [typeFilter, setTypeFilter] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    return rows.filter(r => {
      if (typeFilter   && r.type        !== typeFilter)   return false
      if (statusFilter && r.last_status !== statusFilter) return false
      if (q && !r.name.toLowerCase().includes(q) &&
               !r.agent_name.toLowerCase().includes(q) &&
               !(r.cron).toLowerCase().includes(q)) return false
      return true
    })
  }, [rows, query, typeFilter, statusFilter])

  const hbCount   = rows.filter(r => r.type === 'heartbeat').length
  const scdCount  = rows.filter(r => r.type === 'schedule').length
  const hasFilters = query || typeFilter || statusFilter

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Schedules</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {hbCount} heartbeats · {scdCount} tareas adicionales
          </p>
        </div>
      </div>

      {/* Search + filters */}
      <div className="space-y-3 mb-6">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-tertiary)' }} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar por agente, nombre o cron..."
            className="w-full pl-9 pr-9 py-2 rounded-xl text-sm outline-none"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-tertiary)' }}>
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex gap-2 flex-wrap">
          {/* Type chips */}
          {[
            { value: 'heartbeat', label: 'Heartbeat', icon: Heart },
            { value: 'schedule',  label: 'Schedules', icon: Calendar },
          ].map(({ value, label, icon: Icon }) => {
            const active = typeFilter === value
            return (
              <button key={value} onClick={() => setTypeFilter(active ? null : value)}
                className="text-xs px-3 py-1 rounded-full font-medium transition-all flex items-center gap-1.5"
                style={{
                  background: active ? '#eff6ff' : 'var(--surface)',
                  color:      active ? '#1d4ed8' : 'var(--text-tertiary)',
                  border:     `1px solid ${active ? '#bfdbfe' : 'var(--border)'}`,
                }}>
                <Icon size={10} />
                {label}
              </button>
            )
          })}

          <span className="w-px h-5 self-center" style={{ background: 'var(--border)' }} />

          {/* Status chips */}
          {Object.entries(STATUS_CONFIG).map(([value, cfg]) => {
            const active = statusFilter === value
            return (
              <button key={value} onClick={() => setStatusFilter(active ? null : value)}
                className="text-xs px-3 py-1 rounded-full font-medium transition-all"
                style={{
                  background: active ? cfg.bg     : 'var(--surface)',
                  color:      active ? cfg.text    : 'var(--text-tertiary)',
                  border:     `1px solid ${active ? cfg.border : 'var(--border)'}`,
                }}>
                {cfg.label}
              </button>
            )
          })}

          {hasFilters && (
            <button onClick={() => { setQuery(''); setTypeFilter(null); setStatusFilter(null) }}
              className="text-xs px-3 py-1 rounded-full"
              style={{ color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}>
              × Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-xl p-10 border text-sm text-center"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
          Sin resultados.
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden"
          style={{ borderColor: 'var(--border)' }}>
          {/* Table header */}
          <div className="grid items-center px-4 py-2 text-[10px] font-semibold uppercase tracking-wider"
            style={{
              background: 'var(--surface)',
              borderBottom: '1px solid var(--border)',
              color: 'var(--text-tertiary)',
              gridTemplateColumns: '2fr 2fr 1.5fr 1fr 1fr 1fr',
            }}>
            <span>Agente / Tarea</span>
            <span>Cron</span>
            <span>Canal</span>
            <span>Último run</span>
            <span>Estado</span>
            <span>Activo</span>
          </div>

          <div style={{ background: 'var(--bg)' }}>
            {filtered.map((row, i) => {
              const isHb  = row.type === 'heartbeat'
              const scfg  = row.last_status ? STATUS_CONFIG[row.last_status as keyof typeof STATUS_CONFIG] : null
              const StatusIcon = scfg?.icon ?? Minus

              return (
                <div key={row.id}
                  className="grid items-center px-4 py-3 transition-colors hover:bg-opacity-60"
                  style={{
                    gridTemplateColumns: '2fr 2fr 1.5fr 1fr 1fr 1fr',
                    borderTop: i > 0 ? `1px solid var(--border)` : undefined,
                    background: i % 2 === 0 ? 'var(--surface)' : 'transparent',
                  }}>

                  {/* Agent + task name */}
                  <div className="min-w-0 pr-3">
                    <Link href={`/agents/${row.agent_id}/performance`}
                      className="flex items-center gap-2 group">
                      <AgentAvatar agentId={row.agent_id} size={24} style={{ borderRadius: '6px' }} />
                      <span className="text-xs truncate group-hover:underline"
                        style={{ color: 'var(--text-secondary)' }}>
                        {row.agent_name}
                      </span>
                    </Link>
                    <div className="flex items-center gap-1.5 mt-0.5 pl-8">
                      {isHb
                        ? <Heart size={10} style={{ color: '#ec4899' }} />
                        : <Calendar size={10} style={{ color: '#6366f1' }} />
                      }
                      <span className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                        {row.name}
                      </span>
                    </div>
                  </div>

                  {/* Cron */}
                  <div className="min-w-0 pr-3">
                    <code className="text-[11px] font-mono" style={{ color: 'var(--text-secondary)' }}>
                      {row.cron}
                    </code>
                    {row.every && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <Clock size={9} style={{ color: 'var(--text-tertiary)' }} />
                        <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                          cada {row.every}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Channel */}
                  <div>
                    {row.channel
                      ? <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {CHANNEL_LABELS[row.channel] ?? row.channel}
                        </span>
                      : <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>—</span>
                    }
                  </div>

                  {/* Last run */}
                  <div>
                    {row.last_run_at
                      ? <span className="text-xs" title={formatDate(row.last_run_at)}
                          style={{ color: 'var(--text-secondary)' }}>
                          {timeAgo(row.last_run_at)}
                        </span>
                      : <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>—</span>
                    }
                  </div>

                  {/* Status */}
                  <div>
                    {scfg
                      ? <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full"
                          style={{ background: scfg.bg, color: scfg.text, border: `1px solid ${scfg.border}` }}>
                          <StatusIcon size={10} />
                          {scfg.label}
                        </span>
                      : <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>sin datos</span>
                    }
                  </div>

                  {/* Enabled */}
                  <div>
                    <span className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: row.enabled ? '#dcfce7' : '#f3f4f6',
                        color:      row.enabled ? '#15803d' : '#6b7280',
                      }}>
                      {row.enabled ? 'activo' : 'pausado'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Run count footer */}
      {filtered.length > 0 && (
        <p className="text-xs mt-3 text-right" style={{ color: 'var(--text-tertiary)' }}>
          {filtered.length} de {rows.length} tareas
        </p>
      )}
    </div>
  )
}
