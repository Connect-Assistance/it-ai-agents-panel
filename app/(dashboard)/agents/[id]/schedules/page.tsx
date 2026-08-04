import { createClient } from '@/lib/supabase/server'
import AgentSchedulesClient from './AgentSchedulesClient'

export default async function AgentSchedulesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: schedules } = await supabase
    .from('agent_schedules')
    .select('*')
    .eq('agent_id', id)
    .order('created_at')

  return <AgentSchedulesClient agentId={id} schedules={schedules ?? []} />
}
