'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'

type Period = 'hoy' | '7d' | '30d'

function periodStart(p: Period): Date {
  const now = new Date()
  if (p === 'hoy') { const d = new Date(now); d.setHours(0,0,0,0); return d }
  if (p === '7d')  return new Date(now.getTime() - 7  * 86400000)
  return             new Date(now.getTime() - 30 * 86400000)
}

function fmtSecs(s: number | null | undefined) {
  if (!s) return '—'
  const m = Math.floor(s / 60), sec = s % 60
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('es-PR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function pct(num: number, den: number) {
  return den ? `${Math.round((num / den) * 100)}%` : '—'
}

interface Props {
  agents: any[]
  calls:  any[]
}

const PERIODS: { key: Period; label: string }[] = [
  { key: 'hoy', label: 'Hoy' },
  { key: '7d',  label: '7 días' },
  { key: '30d', label: '30 días' },
]

export default function CXTeamClient({ agents, calls }: Props) {
  const [period, setPeriod] = useState<Period>('7d')
  const cutoff = useMemo(() => periodStart(period), [period])

  const filtered = useMemo(() => calls.filter(c => new Date(c.called_at) >= cutoff), [calls, cutoff])

  const n        = filtered.length
  const resolved = filtered.filter(c => c.resolved).length
  const escalated = filtered.filter(c => c.escalation_reason).length
  const cost     = filtered.reduce((s, c) => s + (Number(c.cost_usd) || 0), 0)
  const durs     = filtered.filter(c => c.duration_secs).map(c => c.duration_secs)
  const avgDur   = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null
  const csatRows = filtered.filter(c => c.csat_score != null)
  const avgCsat  = csatRows.length ? (csatRows.reduce((s, c) => s + c.csat_score, 0) / csatRows.length).toFixed(1) : null

  const kpis = [
    { label: 'Llamadas',    value: String(n) },
    { label: 'Containment', value: pct(resolved, n),  sub: `${resolved} resueltas` },
    { label: 'Escalaciones', value: pct(escalated, n), sub: `${escalated} escaladas` },
    { label: 'Duración avg', value: fmtSecs(avgDur) },
    { label: 'CSAT avg',    value: avgCsat ?? '—' },
    { label: 'Costo total', value: `$${cost.toFixed(2)}` },
  ]

  const recent = filtered.slice(0, 15)

  return (
    <div className="p-8 max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold" style={{ background: '#dbeafe', color: '#1e40af' }}>
            CX
          </div>
          <div>
            <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>CX Team</h1>
            <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Voz inbound · Customer Experience · Puerto Rico</p>
          </div>
        </div>
        <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          {PERIODS.map(p => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className="px-3 py-1 rounded-md text-xs font-medium transition-colors"
              style={period === p.key
                ? { background: 'var(--sidebar-active)', color: 'var(--text-primary)' }
                : { color: 'var(--text-tertiary)' }
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        {kpis.map(k => (
          <div key={k.label} className="rounded-xl p-4 border" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-tertiary)' }}>{k.label}</div>
            <div className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>{k.value}</div>
            {k.sub && <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{k.sub}</div>}
          </div>
        ))}
      </div>

      {/* Agents */}
      <section>
        <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
          Agentes ({agents.length})
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {agents.map((agent: any) => (
            <Link
              key={agent.id}
              href={`/agents/${agent.id}/performance`}
              className="flex items-center gap-3 p-4 rounded-xl border transition-colors hover:border-blue-200"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold text-white flex-shrink-0" style={{ background: '#2563eb' }}>
                {agent.icon_label ?? agent.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{agent.name}</div>
                <div className="text-xs truncate" style={{ color: 'var(--text-tertiary)' }}>{agent.description}</div>
              </div>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full flex-shrink-0"
                style={{
                  background: agent.status === 'live' ? '#dcfce7' : '#f3f4f6',
                  color:      agent.status === 'live' ? '#15803d' : '#6b7280',
                }}>
                {agent.status}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent calls */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Actividad reciente</h2>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--surface)', color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}>
            {filtered.length} llamadas
          </span>
        </div>
        {recent.length === 0 ? (
          <div className="rounded-xl p-8 border text-sm text-center" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
            Sin llamadas en este período
          </div>
        ) : (
          <div className="rounded-xl border overflow-x-auto" style={{ borderColor: 'var(--border)' }}>
            <table className="w-full text-xs">
              <thead>
                <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                  {['Hora', 'Duración', 'Estado', 'Costo', 'Escalación', 'Ver'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap" style={{ color: 'var(--text-tertiary)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((row: any, i: number) => {
                  const convId = row.elevenlabs_data?.data?.conversation_id
                  const reason = row.escalation_reason
                    || (row.escalation_type === 'warm_transfer' ? row.elevenlabs_data?.data?.analysis?.call_summary_title : null)
                  return (
                    <tr key={row.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : undefined, background: i % 2 === 0 ? 'var(--bg)' : 'var(--surface)' }}>
                      <td className="px-4 py-2.5 whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{fmtDate(row.called_at)}</td>
                      <td className="px-4 py-2.5" style={{ color: 'var(--text-primary)' }}>{fmtSecs(row.duration_secs)}</td>
                      <td className="px-4 py-2.5">
                        {row.resolved == null
                          ? <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                          : row.resolved
                            ? <span className="px-2 py-0.5 rounded-full text-[10px] font-medium" style={{ background: '#dcfce7', color: '#15803d' }}>Resuelto</span>
                            : <span className="px-2 py-0.5 rounded-full text-[10px] font-medium" style={{ background: '#fee2e2', color: '#dc2626' }}>Escalado</span>
                        }
                      </td>
                      <td className="px-4 py-2.5 font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {row.cost_usd ? `$${Number(row.cost_usd).toFixed(4)}` : '—'}
                      </td>
                      <td className="px-4 py-2.5 max-w-[160px] truncate" style={{ color: reason ? '#d97706' : 'var(--text-tertiary)' }}>
                        {reason ?? '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        {convId
                          ? <a href={`https://elevenlabs.io/app/conversational-ai/history/${convId}`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">ElevenLabs ↗</a>
                          : <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                        }
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
