import { createClient } from '@/lib/supabase/server'
import OverviewClient from './OverviewClient'

export default async function OverviewPage() {
  const supabase = await createClient()
  const since30  = new Date(Date.now() - 30 * 86400000).toISOString()

  const [agentsRes, cxRes, runsRes] = await Promise.all([
    supabase
      .from('agents')
      .select('id, name, status, monthly_budget_usd, icon_label, channel, metrics_table'),
    supabase
      .from('cx_calls')
      .select('id, called_at, duration_secs, resolved, escalation_reason, escalation_type, customer_found, csat_score, cost_usd, intents_detected, elevenlabs_data')
      .gte('called_at', since30)
      .order('called_at', { ascending: false }),
    supabase
      .from('agent_runs')
      .select('id, agent_id, run_at, status, duration_ms, cost_usd, output_summary, error_message')
      .gte('run_at', since30)
      .order('run_at', { ascending: false }),
  ])

  return (
    <OverviewClient
      agents={agentsRes.data ?? []}
      cxCalls={cxRes.data ?? []}
      agentRuns={runsRes.data ?? []}
    />
  )
}
