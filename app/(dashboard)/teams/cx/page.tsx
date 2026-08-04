import { createClient } from '@/lib/supabase/server'
import CXTeamClient from './CXTeamClient'

export default async function CXTeamPage() {
  const supabase = await createClient()
  const since30  = new Date(Date.now() - 30 * 86400000).toISOString()

  const [agentsRes, cxRes] = await Promise.all([
    supabase.from('agents').select('*').eq('metrics_table', 'cx_calls').order('name'),
    supabase.from('cx_calls').select('*').gte('called_at', since30).order('called_at', { ascending: false }),
  ])

  return (
    <CXTeamClient
      agents={agentsRes.data ?? []}
      calls={cxRes.data ?? []}
    />
  )
}
