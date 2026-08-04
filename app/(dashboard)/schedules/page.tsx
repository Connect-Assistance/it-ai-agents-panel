import { createClient } from '@/lib/supabase/server'
import SchedulesClient from './SchedulesClient'

export default async function SchedulesPage() {
  const supabase = await createClient()

  // All agents (for heartbeat rows + name lookup)
  const { data: agents } = await supabase
    .from('agents')
    .select('id,name,icon_label,heartbeat_config')
    .order('name')

  // All additional schedules (no join — lookup agent below)
  const { data: schedules } = await supabase
    .from('agent_schedules')
    .select('id,agent_id,name,cron_expression,channel,enabled,last_run_at,next_run_at,last_status,run_count,created_at')
    .order('created_at', { ascending: false })

  // Last heartbeat run per agent — limit to recent 200 rows
  const { data: lastHbRuns } = await supabase
    .from('agent_run_logs')
    .select('agent_id,run_at,status')
    .eq('run_type', 'heartbeat')
    .order('run_at', { ascending: false })
    .limit(200)

  // Index: agentId → agent
  const agentMap: Record<string, { name: string; icon_label: string | null; heartbeat_config: any }> = {}
  for (const a of agents ?? []) agentMap[a.id] = a

  // Index: agentId → last hb run
  const lastHbByAgent: Record<string, { run_at: string; status: string }> = {}
  for (const row of lastHbRuns ?? []) {
    if (!lastHbByAgent[row.agent_id]) {
      lastHbByAgent[row.agent_id] = { run_at: row.run_at, status: row.status }
    }
  }

  // Heartbeat rows
  const heartbeatRows = (agents ?? [])
    .filter(a => a.heartbeat_config?.enabled)
    .map(a => ({
      id:          `hb-${a.id}`,
      type:        'heartbeat' as const,
      agent_id:    a.id,
      agent_name:  a.name,
      agent_icon:  a.icon_label,
      name:        'Heartbeat',
      cron:        a.heartbeat_config?.cron ?? '',
      every:       a.heartbeat_config?.every ?? null,
      channel:     a.heartbeat_config?.channel ?? null,
      enabled:     true,
      last_run_at: lastHbByAgent[a.id]?.run_at ?? null,
      last_status: lastHbByAgent[a.id]?.status ?? null,
      next_run_at: null as string | null,
      run_count:   null as number | null,
    }))

  // Schedule rows
  const scheduleRows = (schedules ?? []).map(s => ({
    id:          s.id,
    type:        'schedule' as const,
    agent_id:    s.agent_id,
    agent_name:  agentMap[s.agent_id]?.name ?? s.agent_id,
    agent_icon:  agentMap[s.agent_id]?.icon_label ?? null,
    name:        s.name,
    cron:        s.cron_expression,
    every:       null as string | null,
    channel:     s.channel,
    enabled:     s.enabled,
    last_run_at: s.last_run_at,
    last_status: s.last_status,
    next_run_at: s.next_run_at,
    run_count:   s.run_count,
  }))

  return <SchedulesClient rows={[...heartbeatRows, ...scheduleRows]} />
}
