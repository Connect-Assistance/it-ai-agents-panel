import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import AgentSkillsClient from './AgentSkillsClient'

export default async function AgentSkillsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const [agentRes, agentSkillsRes, catalogRes] = await Promise.all([
    supabase.from('agents').select('id').eq('id', id).single(),
    supabase
      .from('agent_skills')
      .select('skill_id, enabled, notes, config, skills(id, name, description, skill_type, skill_category, when_to_activate)')
      .eq('agent_id', id),
    supabase
      .from('skills')
      .select('id, name, description, skill_type, skill_category, when_to_activate')
      .order('skill_category')
      .order('name'),
  ])

  if (!agentRes.data) notFound()

  return (
    <AgentSkillsClient
      agentId={id}
      agentSkills={(agentSkillsRes.data ?? []) as any}
      catalog={(catalogRes.data ?? []) as any}
    />
  )
}
