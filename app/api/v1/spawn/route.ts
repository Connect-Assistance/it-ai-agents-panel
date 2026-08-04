import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { agent_id } = await req.json()
  if (!agent_id) return NextResponse.json({ error: 'agent_id requerido' }, { status: 400 })

  // Load agent + active tools
  const [agentRes, toolsRes] = await Promise.all([
    supabase
      .from('agents')
      .select('id, name, runtime, system_prompt')
      .eq('id', agent_id)
      .single(),
    supabase
      .from('agent_tools')
      .select('tool_id, notes, tools(id, name, description, input_schema, webhook_url)')
      .eq('agent_id', agent_id)
      .eq('is_active', true),
  ])

  if (!agentRes.data) {
    return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 })
  }

  const agent = agentRes.data
  const tools = toolsRes.data ?? []

  if (!agent.system_prompt) {
    return NextResponse.json(
      { error: 'El agente no tiene system_prompt compilado. Andá a Identity → Compilado → Crear versión.' },
      { status: 400 },
    )
  }

  // Build runtime-specific payload
  let payload: Record<string, any>

  if (agent.runtime === 'elevenlabs') {
    payload = {
      // EL agent_id goes here when available (stored as el_agent_id in agents table)
      overrides: {
        agent: {
          prompt: { prompt: agent.system_prompt },
        },
      },
    }
  } else if (agent.runtime === 'claude-sdk') {
    payload = {
      model: 'claude-opus-4-5',
      system: agent.system_prompt,
      tools: tools.map(at => {
        const t = (at as any).tools
        return {
          name:        t?.name ?? at.tool_id,
          description: t?.description ?? '',
          input_schema: t?.input_schema ?? { type: 'object', properties: {} },
        }
      }),
      messages: [],
    }
  } else {
    payload = {
      system_prompt: agent.system_prompt,
      runtime: agent.runtime,
    }
  }

  return NextResponse.json({
    ok:        true,
    agent_id:  agent.id,
    name:      agent.name,
    runtime:   agent.runtime,
    tools_count: tools.length,
    dry_run:   true,   // flip to false when wiring real EL/Claude SDK calls
    payload,
  })
}
