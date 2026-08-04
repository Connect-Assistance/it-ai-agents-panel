import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

type Ctx = { params: Promise<{ id: string; scheduleId: string }> }

export async function POST(_req: Request, { params }: Ctx) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id: agent_id, scheduleId } = await params

  // Fetch schedule + agent
  const [{ data: schedule }, { data: agent }] = await Promise.all([
    supabase.from('agent_schedules').select('*').eq('id', scheduleId).single(),
    supabase.from('agents').select('id,name,system_prompt,model').eq('id', agent_id).single(),
  ])

  if (!schedule) return NextResponse.json({ error: 'Schedule no encontrado' }, { status: 404 })
  if (!agent)   return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 })

  const startedAt = Date.now()

  // TODO: replace with real LLM call when runner is wired
  // For now: dry-run — returns what would be sent
  const dryRunPayload = {
    model:    agent.model ?? 'claude-haiku-4-5',
    messages: [{ role: 'user', content: schedule.prompt }],
    system:   agent.system_prompt ?? '',
  }

  const duration_ms = Date.now() - startedAt

  // Log the run
  await supabase.from('agent_run_logs').insert({
    agent_id,
    schedule_id: scheduleId,
    run_type:    'schedule',
    status:      'ok',
    output:      `[dry-run] Payload generado correctamente. Prompt: "${schedule.prompt.slice(0, 120)}${schedule.prompt.length > 120 ? '…' : ''}"`,
    model:       dryRunPayload.model,
    duration_ms,
  })

  // Update schedule last_run_at + last_status
  await supabase
    .from('agent_schedules')
    .update({ last_run_at: new Date().toISOString(), last_status: 'ok' })
    .eq('id', scheduleId)

  return NextResponse.json({
    ok: true,
    dry_run: true,
    payload: dryRunPayload,
    duration_ms,
  })
}
