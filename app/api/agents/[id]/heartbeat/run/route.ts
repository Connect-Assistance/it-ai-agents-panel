import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id } = await params

  // Fetch agent with heartbeat + compiled system prompt
  const { data: agent, error } = await supabase
    .from('agents')
    .select('id, name, system_prompt, heartbeat, heartbeat_config')
    .eq('id', id)
    .single()

  if (error || !agent) return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 })
  if (!agent.heartbeat?.trim()) return NextResponse.json({ error: 'Sin documento heartbeat' }, { status: 400 })

  const config: Record<string, any> = agent.heartbeat_config ?? {}
  const ackToken  = config.ackToken ?? 'HEARTBEAT_OK'
  const model     = config.model ?? 'claude-haiku-4-5'
  const runAt     = new Date().toISOString()

  // TODO: replace with real LLM call when runtime is wired
  // For now: dry-run returning the payload that would be sent
  const payload = {
    agent_id:       id,
    run_type:       'manual',
    system_prompt:  agent.system_prompt ?? '',
    heartbeat_doc:  agent.heartbeat,
    model,
    isolated:       config.isolatedSession ?? true,
    light_context:  config.lightContext    ?? true,
    ack_token:      ackToken,
  }

  // Log the run
  await supabase.from('agent_run_logs').insert({
    agent_id: id,
    run_type: 'manual',
    run_at:   runAt,
    status:   'ok',
    output:   `[dry-run] Payload generado — modelo: ${model}`,
    model,
  })

  return NextResponse.json({ ok: true, dry_run: true, payload })
}
