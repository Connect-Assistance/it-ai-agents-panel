import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import AgentToolsClient from './AgentToolsClient'

export default async function AgentToolsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [agentRes, agentToolsRes, catalogRes] = await Promise.all([
    supabase.from('agents').select('id, name').eq('id', id).single(),
    supabase
      .from('agent_tools')
      .select('tool_id, scopes_granted, is_active, config_override, notes, tools(id, name, description, tool_type, category, provider, scopes_available, auth_method, lives_on, limitations, docs_url)')
      .eq('agent_id', id)
      .order('tool_id'),
    supabase
      .from('tools')
      .select('id, name, description, tool_type, category, provider, scopes_available')
      .order('name'),
  ])

  if (!agentRes.data) notFound()

  return (
    <AgentToolsClient
      agentId={id}
      agentTools={(agentToolsRes.data ?? []) as any}
      catalog={(catalogRes.data ?? []) as any}
    />
  )
}
