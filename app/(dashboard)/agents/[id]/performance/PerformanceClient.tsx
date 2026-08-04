'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'

type Period = 'hoy' | '7d' | '30d'

function isSuccess(s: string | null | undefined) { return s === 'success' || s === 'completed' }
function isError(s: string | null | undefined)   { return s === 'error'   || s === 'failed'    }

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
function fmtMs(ms: number | null | undefined) {
  if (!ms) return '—'
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
}
function fmtUSD(v: number | null | undefined) {
  if (!v) return '—'
  return `$${Number(v).toFixed(4)}`
}
function pct(num: number, den: number) {
  return den ? `${Math.round((num / den) * 100)}%` : '—'
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('es-PR', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

interface Props {
  agentId:       string
  metricsTable:  string | null
  cxRows:        any[]
  runRows:       any[]
  consolidated?: boolean
  hasHeartbeat:  boolean
}

export default function PerformanceClient({ agentId, metricsTable, cxRows, runRows, consolidated, hasHeartbeat }: Props) {
  const [period, setPeriod] = useState<Period>('7d')
  const [runningHb, setRunningHb] = useState(false)
  const [hbResult,  setHbResult]  = useState<string | null>(null)

  async function handleRunHeartbeat() {
    setRunningHb(true); setHbResult(null)
    try {
      const res = await fetch(`/api/agents//heartbeat/run`, { method: 'POST' })
      const data = await res.json()
      setHbResult(data.ok ? '✓ Heartbeat ejecutado' : data.error ?? 'Error')
    } catch { setHbResult('Error al conectar') }
    finally { setRunningHb(false) }
  }

  const isCX   = metricsTable === 'cx_calls'
  const isRuns = metricsTable === 'agent_runs'
  const noData = !metricsTable

  const cutoff = useMemo(() => periodStart(period), [period])

  const filteredCX   = useMemo(() => cxRows.filter(r  => new Date(r.called_at) >= cutoff), [cxRows, cutoff])
  const filteredRuns = useMemo(() => runRows.filter(r => new Date(r.run_at)    >= cutoff), [runRows, cutoff])

  // ── CX KPIs ──
  const cxKpis = useMemo(() => {
    if (!isCX) return null
    const n        = filteredCX.length
    const resolved = filteredCX.filter(r => r.resolved).length
    const cost     = filteredCX.reduce((s, r) => s + (Number(r.cost_usd) || 0), 0)
    const durs     = filteredCX.filter(r => r.duration_secs).map(r => r.duration_secs)
    const avgDur   = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null
    return { n, resolved, cost, avgDur }
  }, [isCX, filteredCX])

  // ── Runs KPIs ──
  const runKpis = useMemo(() => {
    if (!isRuns) return null
    const n       = filteredRuns.length
    const success = filteredRuns.filter(r => isSuccess(r.status)).length
    const errors  = filteredRuns.filter(r => r.status === 'error').length
    const cost    = filteredRuns.reduce((s, r) => s + (Number(r.cost_usd) || 0), 0)
    const durs    = filteredRuns.filter(r => r.duration_ms).map(r => r.duration_ms)
    const avgDur  = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null
    return { n, success, errors, cost, avgDur }
  }, [isRuns, filteredRuns])

  const kpis: { label: string; value: string; sub?: string }[] =
    isCX && cxKpis
      ? [
          { label: 'Llamadas',     value: String(cxKpis.n) },
          { label: 'Containment',  value: pct(cxKpis.resolved, cxKpis.n), sub: `${cxKpis.resolved} resueltas` },
          { label: 'Costo total',  value: `$${cxKpis.cost.toFixed(2)}`, sub: 'ElevenLabs' },
          { label: 'Duración avg', value: fmtSecs(cxKpis.avgDur) },
        ]
      : isRuns && runKpis
      ? [
          { label: 'Runs',         value: String(runKpis.n) },
          { label: 'Exitosos',     value: pct(runKpis.success, runKpis.n), sub: `${runKpis.errors} errores` },
          { label: 'Costo total',  value: `$${runKpis.cost.toFixed(4)}` },
          { label: 'Duración avg', value: fmtMs(runKpis.avgDur) },
        ]
      : []

  const PERIODS: { key: Period; label: string }[] = [
    { key: 'hoy', label: 'Hoy' },
    { key: '7d',  label: '7 días' },
    { key: '30d', label: '30 días' },
  ]

  return (
    <div className="p-8 max-w-5xl space-y-6">
      {/* Header + toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Performance</h2>
        </div>
        <div className="flex items-center gap-2">
          {hasHeartbeat && (
            <button onClick={handleRunHeartbeat} disabled={runningHb}
              className="text-xs px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors"
              style={{ background: '#059669', color: 'white', opacity: runningHb ? 0.6 : 1, cursor: runningHb ? 'not-allowed' : 'pointer' }}>
              {runningHb ? '...' : '♥ Run Heartbeat'}
            </button>
          )}
          {hbResult && (
            <span className="text-xs px-2 py-1 rounded" style={{ background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' }}>
              {hbResult}
            </span>
          )}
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
      </div>

      {/* Consolidated mode banner */}
      {consolidated && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs" style={{ background: '#fefce8', border: '1px solid #fde68a', color: '#92400e' }}>
          <span>⚠</span>
          <span>Mostrando runs del agente consolidado <strong>seo-agent</strong> — en migración a agentes independientes.</span>
        </div>
      )}

      {noData ? (
        <div className="rounded-xl p-10 border text-sm text-center" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
          Sin métricas configuradas para este agente.
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-4 gap-3">
            {kpis.map(k => (
              <div key={k.label} className="rounded-xl p-4 border" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
                <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-tertiary)' }}>
                  {k.label}
                </div>
                <div className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {k.value}
                </div>
                {k.sub && <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{k.sub}</div>}
              </div>
            ))}
          </div>

          {/* CX calls table */}
          {isCX && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Llamadas recientes</h3>
                <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--surface)', color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}>
                  {filteredCX.length} llamadas
                </span>
              </div>
              {filteredCX.length === 0 ? (
                <div className="rounded-xl p-8 border text-sm text-center" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
                  Sin llamadas en este período
                </div>
              ) : (
                <div className="rounded-xl border overflow-x-auto" style={{ borderColor: 'var(--border)' }}>
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                        {['Hora', 'Duración', 'Estado', 'Costo', 'Razón escalación', 'Ver'].map(h => (
                          <th key={h} className="px-4 py-2.5 text-left font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap" style={{ color: 'var(--text-tertiary)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCX.map((row: any, i: number) => {
                        const convId    = row.elevenlabs_data?.data?.conversation_id
                        const rawReason = row.escalation_reason
                          || (row.escalation_type === 'warm_transfer'
                            ? row.elevenlabs_data?.data?.analysis?.call_summary_title
                            : null)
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
                            <td className="px-4 py-2.5 font-mono" style={{ color: 'var(--text-secondary)' }}>{fmtUSD(row.cost_usd)}</td>
                            <td className="px-4 py-2.5 max-w-[180px] truncate" style={{ color: rawReason ? '#d97706' : 'var(--text-tertiary)' }}>{rawReason ?? '—'}</td>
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
            </div>
          )}

          {/* Agent runs table */}
          {isRuns && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Runs recientes</h3>
                <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--surface)', color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}>
                  {filteredRuns.length} runs
                </span>
              </div>
              {filteredRuns.length === 0 ? (
                <div className="rounded-xl p-8 border text-sm text-center" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
                  Sin runs en este período
                </div>
              ) : (
                <div className="rounded-xl border overflow-x-auto" style={{ borderColor: 'var(--border)' }}>
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                        {['Fecha', 'Status', 'Duración', 'Costo', 'Resumen'].map(h => (
                          <th key={h} className="px-4 py-2.5 text-left font-semibold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-tertiary)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRuns.map((run: any, i: number) => (
                        <tr key={run.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : undefined, background: i % 2 === 0 ? 'var(--bg)' : 'var(--surface)' }}>
                          <td className="px-4 py-2.5 whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{fmtDate(run.run_at)}</td>
                          <td className="px-4 py-2.5">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium" style={{
                              background: isSuccess(run.status) ? '#dcfce7' : isError(run.status) ? '#fee2e2' : '#f3f4f6',
                              color:      isSuccess(run.status) ? '#15803d' : isError(run.status) ? '#dc2626' : '#6b7280',
                            }}>
                              {run.status ?? '—'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5" style={{ color: 'var(--text-primary)' }}>{fmtMs(run.duration_ms)}</td>
                          <td className="px-4 py-2.5 font-mono" style={{ color: 'var(--text-secondary)' }}>{fmtUSD(run.cost_usd)}</td>
                          <td className="px-4 py-2.5 max-w-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                            {run.output_summary ?? run.error_message ?? <span style={{ color: 'var(--text-tertiary)' }}>—</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
