'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'

// ── Types ────────────────────────────────────────────────────────────
type Agent = {
  id: string
  name: string
  status: string
  monthly_budget_usd: number | null
  icon_label: string | null
  channel: string | null
  metrics_table: string | null
}
type CXCall = {
  id: string
  called_at: string
  duration_secs: number | null
  resolved: boolean | null
  escalation_reason: string | null
  escalation_type: string | null
  customer_found: boolean | null
  csat_score: number | null
  cost_usd: number | null
  intents_detected: string[] | null
  elevenlabs_data: any
}
type AgentRun = {
  id: string
  agent_id: string
  run_at: string
  status: string | null
  duration_ms: number | null
  cost_usd: number | null
  output_summary: string | null
  error_message: string | null
}

type Period = 'today' | '7d' | '30d'

const PERIODS: { label: string; key: Period }[] = [
  { label: 'Hoy',    key: 'today' },
  { label: '7 días', key: '7d'    },
  { label: '30 días',key: '30d'   },
]

// ── Helpers ──────────────────────────────────────────────────────────
function periodStart(p: Period): Date {
  const now = new Date()
  if (p === 'today') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  }
  const days = p === '7d' ? 7 : 30
  return new Date(Date.now() - days * 86400000)
}

function isSuccess(s: string | null | undefined) { return s === 'success' || s === 'completed' }
function isError(s: string | null | undefined)   { return s === 'error'   || s === 'failed'    }

function pct(num: number, den: number) {
  return den ? `${Math.round((num / den) * 100)}%` : '—'
}
function fmtUSD(v: number) {
  return `$${v.toFixed(2)}`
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
function fmtTime(iso: string) {
  return new Date(iso).toLocaleString('es-PR', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

// ── KPI Card ─────────────────────────────────────────────────────────
function KpiCard({
  label, value, sub, accent,
}: {
  label: string
  value: string
  sub?: string
  accent?: 'green' | 'red' | 'yellow'
}) {
  const accentColor = accent === 'green' ? '#15803d' : accent === 'red' ? '#dc2626' : accent === 'yellow' ? '#d97706' : 'var(--text-primary)'
  return (
    <div
      className="rounded-xl p-4 border"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div className="text-[10px] uppercase tracking-wider mb-2" style={{ color: 'var(--text-tertiary)' }}>
        {label}
      </div>
      <div className="text-2xl font-semibold" style={{ color: accentColor }}>
        {value}
      </div>
      {sub && (
        <div className="text-[11px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
          {sub}
        </div>
      )}
    </div>
  )
}

// ── Section header ────────────────────────────────────────────────────
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--text-tertiary)' }}>
      {children}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────
export default function OverviewClient({
  agents,
  cxCalls,
  agentRuns,
}: {
  agents: Agent[]
  cxCalls: CXCall[]
  agentRuns: AgentRun[]
}) {
  const [period, setPeriod] = useState<Period>('7d')

  // Filter data to selected period
  const { cx, runs } = useMemo(() => {
    const since = periodStart(period).getTime()
    return {
      cx:   cxCalls.filter(c  => new Date(c.called_at).getTime()  >= since),
      runs: agentRuns.filter(r => new Date(r.run_at).getTime()     >= since),
    }
  }, [period, cxCalls, agentRuns])

  // ── Stack health ──────────────────────────────────────────────────
  const liveAgents     = agents.filter(a => a.status === 'live')
  const errorsInPeriod = runs.filter(r => r.status === 'error').length
  const cxCostPeriod   = cx.reduce((s, c) => s + (Number(c.cost_usd) || 0), 0)
  const seoCostPeriod  = runs.reduce((s, r) => s + (Number(r.cost_usd) || 0), 0)
  const totalCost      = cxCostPeriod + seoCostPeriod

  const totalBudget    = agents.reduce((s, a) => s + (Number(a.monthly_budget_usd) || 0), 0)
  const budgetUsed     = totalBudget > 0
    ? `${Math.round((totalCost / totalBudget) * 100)}% del budget`
    : undefined

  // ── CX KPIs ───────────────────────────────────────────────────────
  const cxN         = cx.length
  const cxResolved  = cx.filter(c => c.resolved).length
  const cxEscalated = cx.filter(c => c.escalation_reason || c.escalation_type === 'warm_transfer').length
  const cxCostPerCall = cxN ? cxCostPeriod / cxN : null
  const cxCustomerFound = cx.filter(c => c.customer_found).length
  const cxDurs      = cx.filter(c => c.duration_secs).map(c => c.duration_secs as number)
  const cxAvgDur    = cxDurs.length ? Math.round(cxDurs.reduce((a, b) => a + b, 0) / cxDurs.length) : null

  // ── SEO KPIs ──────────────────────────────────────────────────────
  const runsN       = runs.length
  const runsSuccess = runs.filter(r => isSuccess(r.status)).length
  const runsErrors  = runs.filter(r => r.status === 'error').length

  // ── Activity feed — last 20 events merged ─────────────────────────
  type FeedItem = {
    time: string
    type: 'call' | 'run'
    label: string
    status: string
    cost: number | null
    link?: string
    detail?: string
  }

  const agentNameMap = Object.fromEntries(agents.map(a => [a.id, a.name]))

  const feedItems: FeedItem[] = [
    ...cx.slice(0, 50).map(c => ({
      time:   c.called_at,
      type:   'call' as const,
      label:  'CX Agent',
      status: c.resolved ? 'resuelto' : c.escalation_reason ? 'escalado' : 'sin datos',
      cost:   c.cost_usd ? Number(c.cost_usd) : null,
      link:   c.elevenlabs_data?.data?.conversation_id
        ? `https://elevenlabs.io/app/conversational-ai/history/${c.elevenlabs_data.data.conversation_id}`
        : undefined,
      detail: c.escalation_reason ?? undefined,
    })),
    ...runs.slice(0, 50).map(r => ({
      time:   r.run_at,
      type:   'run' as const,
      label:  agentNameMap[r.agent_id] ?? r.agent_id,
      status: r.status ?? '—',
      cost:   r.cost_usd ? Number(r.cost_usd) : null,
      detail: r.output_summary ?? r.error_message ?? undefined,
    })),
  ]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 20)

  const hasAnyCX   = cxCalls.length  > 0
  const hasAnyRuns = agentRuns.length > 0

  return (
    <div className="p-8 max-w-5xl space-y-8">

      {/* Header + period toggle */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Dashboard
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
            Soda Intelligence Stack
          </p>
        </div>

        {/* Period toggle */}
        <div
          className="flex items-center rounded-lg p-0.5 gap-0.5"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          {PERIODS.map(({ label, key }) => (
            <button
              key={key}
              onClick={() => setPeriod(key)}
              className="px-3 py-1.5 rounded-md text-xs font-medium transition-all"
              style={{
                background: period === key ? '#2563eb' : 'transparent',
                color:      period === key ? '#fff'    : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Fila 1: Stack health ─────────────────────────────────── */}
      <section>
        <SectionLabel>Stack health</SectionLabel>
        <div className="grid grid-cols-4 gap-3">
          <KpiCard
            label="Agentes live"
            value={`${liveAgents.length} / ${agents.length}`}
            sub={liveAgents.map(a => a.name).join(', ')}
            accent={liveAgents.length > 0 ? 'green' : undefined}
          />
          <KpiCard
            label="Errores en período"
            value={String(errorsInPeriod)}
            sub={errorsInPeriod > 0 ? 'agent_runs con status=error' : 'sin errores'}
            accent={errorsInPeriod > 0 ? 'red' : 'green'}
          />
          <KpiCard
            label="Costo total"
            value={fmtUSD(totalCost)}
            sub={budgetUsed}
          />
          <KpiCard
            label="Costo CX / SEO"
            value={`${fmtUSD(cxCostPeriod)} / ${fmtUSD(seoCostPeriod)}`}
            sub="CX (ElevenLabs) · SEO (Modal)"
          />
        </div>
      </section>

      {/* ── Fila 2: CX + SEO KPIs ────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-6">

        {/* CX */}
        <section>
          <SectionLabel>
            CX Agent
            {!hasAnyCX && <span className="ml-2 font-normal normal-case tracking-normal" style={{ color: 'var(--text-tertiary)' }}>— sin datos todavía</span>}
          </SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <KpiCard label="Llamadas"       value={String(cxN)} />
            <KpiCard
              label="Containment"
              value={pct(cxResolved, cxN)}
              sub={`${cxResolved} resueltas`}
              accent={cxN > 0 ? (cxResolved / cxN >= 0.7 ? 'green' : 'yellow') : undefined}
            />
            <KpiCard
              label="Escalaciones"
              value={pct(cxEscalated, cxN)}
              sub={`${cxEscalated} escaladas`}
              accent={cxEscalated > 0 ? 'yellow' : undefined}
            />
            <KpiCard
              label="Costo / llamada"
              value={cxCostPerCall ? `$${cxCostPerCall.toFixed(3)}` : '—'}
              sub={fmtSecs(cxAvgDur) !== '—' ? `avg ${fmtSecs(cxAvgDur)}` : undefined}
            />
          </div>
          {cxN > 0 && (
            <div className="mt-2 text-right">
              <Link href="/teams/cx" className="text-xs hover:underline" style={{ color: '#2563eb' }}>
                Ver equipo CX →
              </Link>
            </div>
          )}
        </section>

        {/* SEO */}
        <section>
          <SectionLabel>
            SEO Team
            {!hasAnyRuns && <span className="ml-2 font-normal normal-case tracking-normal" style={{ color: 'var(--text-tertiary)' }}>— sin datos todavía</span>}
          </SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <KpiCard label="Runs"      value={String(runsN)} />
            <KpiCard
              label="Exitosos"
              value={pct(runsSuccess, runsN)}
              sub={`${runsSuccess} success`}
              accent={runsN > 0 ? (runsSuccess / runsN >= 0.9 ? 'green' : 'yellow') : undefined}
            />
            <KpiCard
              label="Errores"
              value={String(runsErrors)}
              accent={runsErrors > 0 ? 'red' : undefined}
            />
            <KpiCard
              label="Costo total"
              value={fmtUSD(seoCostPeriod)}
            />
          </div>
          {runsN > 0 && (
            <div className="mt-2 text-right">
              <Link href="/teams/seo" className="text-xs hover:underline" style={{ color: '#2563eb' }}>
                Ver equipo SEO →
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* ── Fila 3: Actividad reciente ───────────────────────────── */}
      <section>
        <SectionLabel>Actividad reciente</SectionLabel>

        {feedItems.length === 0 ? (
          <div
            className="rounded-xl p-10 border text-sm text-center"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}
          >
            Sin actividad en el período seleccionado.
          </div>
        ) : (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <table className="w-full text-xs">
              <thead>
                <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                  {['Hora', 'Tipo', 'Agente', 'Estado', 'Costo', 'Detalle / Link'].map(h => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {feedItems.map((item, i) => {
                  const isCall = item.type === 'call'
                  const statusColor =
                    item.status === 'resuelto' || isSuccess(item.status) ? '#15803d'
                    : item.status === 'escalado' || item.status === 'error' ? '#dc2626'
                    : 'var(--text-tertiary)'

                  return (
                    <tr
                      key={`${item.type}-${i}`}
                      style={{
                        borderTop:  i > 0 ? '1px solid var(--border)' : undefined,
                        background: i % 2 === 0 ? 'var(--bg)' : 'var(--surface)',
                      }}
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap" style={{ color: 'var(--text-tertiary)' }}>
                        {fmtTime(item.time)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                          style={{
                            background: isCall ? '#dbeafe' : '#f0fdf4',
                            color:      isCall ? '#1e40af' : '#15803d',
                          }}
                        >
                          {isCall ? 'llamada' : 'run'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-medium" style={{ color: 'var(--text-primary)' }}>
                        {item.label}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[10px]" style={{ color: statusColor }}>
                        {item.status}
                      </td>
                      <td className="px-4 py-2.5 font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {item.cost != null ? `$${item.cost.toFixed(4)}` : '—'}
                      </td>
                      <td className="px-4 py-2.5 max-w-[200px]">
                        {item.link ? (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:underline"
                          >
                            ElevenLabs ↗
                          </a>
                        ) : item.detail ? (
                          <span className="truncate block" style={{ color: 'var(--text-tertiary)' }}>
                            {item.detail}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Agents quick status ──────────────────────────────────── */}
      <section>
        <SectionLabel>Estado de agentes</SectionLabel>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {agents.map(agent => (
            <Link
              key={agent.id}
              href={`/agents/${agent.id}/performance`}
              className="flex items-center gap-2.5 p-3 rounded-xl border transition-colors hover:border-blue-200"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                style={{ background: '#2563eb' }}
              >
                {agent.icon_label ?? agent.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {agent.name}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <span
                    className="text-[9px] font-medium"
                    style={{
                      color: agent.status === 'live' ? '#15803d'
                        : agent.status === 'coming_soon' ? '#d97706'
                        : '#9ca3af',
                    }}
                  >
                    ●
                  </span>
                  <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                    {agent.status}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

    </div>
  )
}
