import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import AgentAvatar from '@/components/agents/AgentAvatar'

type Agent = {
  id: string
  name: string
  description: string
  channel: string
  status: string
  model: string
  icon_label: string
  tech_stack: string[]
  monthly_budget_usd: number
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  live:        { label: 'live',        bg: '#dcfce7', text: '#15803d' },
  coming_soon: { label: 'coming soon', bg: '#fef9c3', text: '#a16207' },
  building:    { label: 'building',    bg: '#ede9fe', text: '#7c3aed' },
  planning:    { label: 'planning',    bg: '#f3f4f6', text: '#6b7280' },
  archived:    { label: 'archived',    bg: '#f3f4f6', text: '#9ca3af' },
}

const CHANNEL_LABELS: Record<string, string> = {
  voice:    '🎙 Voz',
  internal: '⚙️ Interno',
  email:    '✉️ Email',
  whatsapp: '💬 WhatsApp',
}

const STATUS_ORDER = ['live', 'coming_soon', 'building', 'planning', 'archived']

export default async function AgentsPage() {
  const supabase = await createClient()
  const { data: agents } = await supabase
    .from('agents')
    .select('id,name,description,channel,status,model,icon_label,tech_stack,monthly_budget_usd')
    .neq('status', 'archived')
    .order('name')

  const sorted = (agents ?? []).sort(
    (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
  )

  return (
    <div className="p-8 max-w-5xl">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Agentes
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {sorted.length} agentes activos
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {sorted.map(agent => {
          const statusCfg = STATUS_CONFIG[agent.status] ?? STATUS_CONFIG.planning

          return (
            <Link
              key={agent.id}
              href={`/agents/${agent.id}`}
              className="flex items-start gap-3 p-4 rounded-xl border transition-colors hover:border-blue-200"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              {/* Icon */}
              <AgentAvatar agentId={agent.id} size={40} />

              <div className="flex-1 min-w-0">
                {/* Name + status */}
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                    {agent.name}
                  </span>
                  <span
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded-full flex-shrink-0"
                    style={{ background: statusCfg.bg, color: statusCfg.text }}
                  >
                    {statusCfg.label}
                  </span>
                </div>

                {/* Description */}
                <p
                  className="text-xs leading-relaxed mb-2"
                  style={{
                    color: 'var(--text-secondary)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  } as React.CSSProperties}
                >
                  {agent.description}
                </p>

                {/* Meta row */}
                <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                  {agent.channel && <span>{CHANNEL_LABELS[agent.channel] ?? agent.channel}</span>}
                  {agent.model && (
                    <>
                      <span style={{ color: 'var(--border)' }}>·</span>
                      <span className="font-mono">{agent.model}</span>
                    </>
                  )}
                  {agent.monthly_budget_usd && (
                    <>
                      <span style={{ color: 'var(--border)' }}>·</span>
                      <span>${agent.monthly_budget_usd}/mo</span>
                    </>
                  )}
                </div>

                {/* Tech stack */}
                {agent.tech_stack?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {agent.tech_stack.map((t: string) => (
                      <span
                        key={t}
                        className="text-[10px] px-1.5 py-0.5 rounded"
                        style={{ background: '#f3f4f6', color: 'var(--text-tertiary)' }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
