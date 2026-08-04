import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import PerformanceClient from './PerformanceClient'

// Agente consolidado transitorio — sus runs se comparten con los sub-agentes SEO
// hasta que cada uno empiece a logear por separado.
const LEGACY_SEO_AGENT = 'seo-agent'

export default async function AgentPerformancePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: agent } = await supabase
    .from('agents')
    .select('id, name, metrics_table, heartbeat_config')
    .eq('id', id)
    .single()

  if (!agent) notFound()

  const since30 = new Date(Date.now() - 30 * 86400000).toISOString()
  const isCX    = agent.metrics_table === 'cx_calls'
  const isRuns  = agent.metrics_table === 'agent_runs'

  const [cxResult, runsResult] = await Promise.all([
    isCX
      ? supabase.from('cx_calls').select('*').gte('called_at', since30).order('called_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    isRuns
      ? supabase.from('agent_runs').select('*').eq('agent_id', id).gte('run_at', since30).order('run_at', { ascending: false })
      : Promise.resolve({ data: [] }),
  ])

  let runRows: any[]      = (runsResult as any).data ?? []
  let consolidated        = false

  // Fallback: si este agente no tiene runs propios, usar los del agente consolidado
  if (isRuns && runRows.length === 0 && id !== LEGACY_SEO_AGENT) {
    const fallback = await supabase
      .from('agent_runs')
      .select('*')
      .eq('agent_id', LEGACY_SEO_AGENT)
      .gte('run_at', since30)
      .order('run_at', { ascending: false })
    runRows     = fallback.data ?? []
    consolidated = runRows.length > 0
  }

  return (
    <PerformanceClient
      agentId={id}
      metricsTable={agent.metrics_table}
      cxRows={(cxResult as any).data ?? []}
      runRows={runRows}
      consolidated={consolidated}
      hasHeartbeat={!!((agent as any).heartbeat_config as any)?.enabled}
    />
  )
}
