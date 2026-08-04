import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

function fmtDay(iso: string) {
  return new Date(iso).toLocaleDateString('es-PR', { year: 'numeric', month: 'short', day: 'numeric' })
}

export default async function AgentOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: agent } = await supabase
    .from('agents')
    .select('*')
    .eq('id', id)
    .single()

  if (!agent) notFound()

  const meta = [
    { label: 'Modelo',       value: agent.model },
    { label: 'Canal',        value: agent.channel },
    { label: 'Presupuesto',  value: agent.monthly_budget_usd ? `$${agent.monthly_budget_usd}/mes` : null },
    { label: 'Owner',        value: agent.owner },
    { label: 'Status',       value: agent.status },
    { label: 'Creado',       value: agent.created_at ? fmtDay(agent.created_at) : null },
  ].filter(m => m.value)

  const STATUS_CONFIG: Record<string, { bg: string; text: string }> = {
    live:        { bg: '#dcfce7', text: '#15803d' },
    coming_soon: { bg: '#fef9c3', text: '#a16207' },
    planning:    { bg: '#f3f4f6', text: '#6b7280' },
    archived:    { bg: '#f3f4f6', text: '#9ca3af' },
  }
  const statusCfg = STATUS_CONFIG[agent.status] ?? STATUS_CONFIG.planning

  return (
    <div className="p-8 max-w-4xl space-y-6">
      <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
        Overview
      </h2>

      {/* Description */}
      <div
        className="rounded-xl p-4 border text-sm leading-relaxed"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
      >
        {agent.description || 'Sin descripción.'}
      </div>

      {/* Meta grid */}
      <div className="grid grid-cols-3 gap-3">
        {meta.map(m => (
          <div
            key={m.label}
            className="rounded-xl p-4 border"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-tertiary)' }}>
              {m.label}
            </div>
            <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              {m.label === 'Status' ? (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: statusCfg.bg, color: statusCfg.text }}>
                  {m.value}
                </span>
              ) : (
                m.value
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Tech stack */}
      {agent.tech_stack?.length > 0 && (
        <div>
          <div className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
            Tech Stack
          </div>
          <div className="flex flex-wrap gap-2">
            {agent.tech_stack.map((t: string) => (
              <span
                key={t}
                className="text-sm px-3 py-1 rounded-full"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
