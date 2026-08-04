import { createClient } from '@/lib/supabase/server'
import SEOTeamClient from './SEOTeamClient'

export default async function SEOTeamPage() {
  const supabase = await createClient()
  const since30  = new Date(Date.now() - 30 * 86400000).toISOString()

  const agentsRes = await supabase
    .from('agents')
    .select('*')
    .eq('metrics_table', 'agent_runs')
    .order('name')

  const agents: any[]  = agentsRes.data ?? []
  const seoAgentIds    = agents.map((a: any) => a.id)

  const runsRes = seoAgentIds.length > 0
    ? await supabase
        .from('agent_runs')
        .select('*')
        .in('agent_id', seoAgentIds)
        .gte('run_at', since30)
        .order('run_at', { ascending: false })
    : { data: [] }

  return (
    <SEOTeamClient
      agents={agents}
      runs={(runsRes as any).data ?? []}
    />
  )
}
