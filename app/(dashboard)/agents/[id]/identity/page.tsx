import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import IdentityClient from './IdentityClient'

export default async function AgentIdentityPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [agentRes, toolsRes, skillsRes] = await Promise.all([
    supabase
      .from('agents')
      .select('id, name, soul, instructions, guardrails, system_prompt, runtime, prompt_version, heartbeat, heartbeat_config')
      .eq('id', id)
      .single(),

    supabase
      .from('agent_tools')
      .select('tool_id, notes, is_active, tools(id, name, description, input_schema)')
      .eq('agent_id', id)
      .eq('is_active', true),

    supabase
      .from('agent_skills')
      .select('skill_id, notes, enabled, skills(id, name, description, when_to_activate)')
      .eq('agent_id', id)
      .eq('enabled', true),
  ])

  if (!agentRes.data) notFound()

  const agent = agentRes.data

  return (
    <IdentityClient
      agentId={id}
      runtime={agent.runtime ?? 'unknown'}
      initial={{
        soul:            agent.soul          ?? '',
        instructions:    agent.instructions  ?? '',
        guardrails:      agent.guardrails    ?? '',
        systemPrompt:    agent.system_prompt ?? '',
        heartbeat:       agent.heartbeat     ?? '',
        heartbeatConfig: agent.heartbeat_config ?? {},
      }}
      promptVersion={agent.prompt_version ?? 0}
      tools={(toolsRes.data ?? []) as any}
      skills={(skillsRes.data ?? []) as any}
    />
  )
}
