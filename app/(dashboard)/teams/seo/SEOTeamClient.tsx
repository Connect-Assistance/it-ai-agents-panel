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

function isSuccess(s: string | null | undefined) { return s === 'success' || s === 'completed' }
function isError(s: string | null | undefined)   { return s === 'error'   || s === 'failed'    }

function fmtMs(ms: number | null | undefined) {
  if (!ms) return '—'
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('es-PR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function pct(num: number, den: number) {
  return den ? `${Math.round((num / den) * 100)}%` : '—'
}

interface Props {
  agents: any[]
  runs:   any[]
}

const PERIODS: { key: Period; label: string }[] = [
  { key: 'hoy', label: 'Hoy' },
  { key: '7d',  label: '7 días' },
  { key: '30d', label: '30 días' },
]

export default function SEOTeamClient({ agents, runs }: Props) {
  const [period, setPeriod] = useState<Period>('7d')
  const cutoff = useMemo(() => periodStart(period), [period])

  const filtered = useMemo(() => runs.filter(r => new Date(r.run_at) >= cutoff), [runs, cutoff])

  const n       = filtered.length
  const success = filtered.filter(r => isSuccess(r.status)).length
  const errors  = filtered.filter(r => r.status === 'error').length
  const cost    = filtered.reduce((s, r) => s + (Number(r.cost_usd) || 0), 0)
  const durs    = filtered.filter(r => r.duration_ms).map(r => r.duration_ms)
  const avgDur  = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null

  const kpis = [
    { label: 'Runs',         value: String(n) },
    { label: 'Exitosos',     value: pct(success, n), sub: `${errors} errores` },
    { label: 'Errores',      value: String(errors) },
    { label: 'Duración avg', value: fmtMs(avgDur) },
    { label: 'Costo total',  value: `$${cost.toFixed(4)}` },
  ]

  const perAgent = agents.map((a: any) => {
    const agentRuns = filtered.filter(r => r.agent_id === a.id)
    return {
      id:      a.id,
      runs:    agentRuns.length,
      success: agentRuns.filter(r => isSuccess(r.status)).length,
      errors:  agentRuns.filter(r => r.status === 'error').length,
      cost:    agentRuns.reduce((s, r) => s + (Number(r.cost_usd) || 0), 0),
    }
  })

  const recent = filtered.slice(0, 15)

  return (
    <div className="p-8 max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold" style={{ background: '#dcfce7', color: '#15803d' }}>
            SEO
          </div>
          <div>
            <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>SEO Team</h1>
            <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Agentes internos · Modal · DataForSEO · GSC</p>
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
      <div className="grid grid-cols-5 gap-3">
        {kpis.map(k => (
          <div key={k.label} className="rounded-xl p-4 border" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-tertiary)' }}>{k.label}</div>
            <div className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>{k.value}</div>
            {k.sub && <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{k.sub}</div>}
          </div>
        ))}
      </div>

      {/* Agents table */}
      <section>
        <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
          Agentes ({agents.length})
        </h2>
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                {['Agente', 'Runs', 'Exitosos', 'Errores', 'Costo (período)', 'Status'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left font-semibold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-tertiary)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {agents.map((agent: any, i: number) => {
                const stats = perAgent.find(p => p.id === agent.id)
                return (
                  <tr key={agent.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : undefined, background: i % 2 === 0 ? 'var(--bg)' : 'var(--surface)' }}>
                    <td className="px-4 py-3">
                      <Link href={`/agents/${agent.id}/performance`} className="hover:underline">
                        <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{agent.name}</span>
                      </Link>
                      <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{agent.id}</div>
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-primary)' }}>{stats?.runs ?? 0}</td>
                    <td className="px-4 py-3" style={{ color: '#15803d' }}>{stats?.success ?? 0}</td>
                    <td className="px-4 py-3" style={{ color: stats?.errors ? '#dc2626' : 'var(--text-tertiary)' }}>{stats?.errors ?? 0}</td>
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {stats?.cost ? `$${stats.cost.toFixed(4)}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{
                          background: agent.status === 'live' ? '#dcfce7' : '#f3f4f6',
                          color:      agent.status === 'live' ? '#15803d' : '#6b7280',
                        }}>
                        {agent.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent runs */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Actividad reciente</h2>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--surface)', color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}>
            {filtered.length} runs
          </span>
        </div>
        {recent.length === 0 ? (
          <div className="rounded-xl p-8 border text-sm text-center" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
            Sin runs en este período
          </div>
        ) : (
          <div className="rounded-xl border overflow-x-auto" style={{ borderColor: 'var(--border)' }}>
            <table className="w-full text-xs">
              <thead>
                <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                  {['Fecha', 'Agente', 'Status', 'Duración', 'Costo', 'Resumen'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-semibold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-tertiary)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((run: any, i: number) => (
                  <tr key={run.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : undefined, background: i % 2 === 0 ? 'var(--bg)' : 'var(--surface)' }}>
                    <td className="px-4 py-2.5 whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{fmtDate(run.run_at)}</td>
                    <td className="px-4 py-2.5">
                      <Link href={`/agents/${run.agent_id}/performance`} className="hover:underline" style={{ color: 'var(--text-primary)' }}>
                        {run.agent_id}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium" style={{
                        background: isSuccess(run.status) ? '#dcfce7' : isError(run.status) ? '#fee2e2' : '#f3f4f6',
                        color:      isSuccess(run.status) ? '#15803d' : isError(run.status) ? '#dc2626' : '#6b7280',
                      }}>
                        {run.status ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5" style={{ color: 'var(--text-primary)' }}>{fmtMs(run.duration_ms)}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: 'var(--text-secondary)' }}>
                      {run.cost_usd ? `$${Number(run.cost_usd).toFixed(4)}` : '—'}
                    </td>
                    <td className="px-4 py-2.5 max-w-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {run.output_summary ?? run.error_message ?? <span style={{ color: 'var(--text-tertiary)' }}>—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
