import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { id: agent_id } = await params

  const { data, error } = await supabase
    .from('agent_schedules')
    .select('*')
    .eq('agent_id', agent_id)
    .order('created_at')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id: agent_id } = await params
  const body = await req.json()
  const { name, description, cron_expression, prompt, channel, channel_config, enabled } = body

  if (!name || !cron_expression || !prompt)
    return NextResponse.json({ error: 'name, cron_expression y prompt son requeridos' }, { status: 400 })

  const { data, error } = await supabase
    .from('agent_schedules')
    .insert({
      agent_id, name, description: description || null,
      cron_expression, prompt, channel: channel || null,
      channel_config: channel_config || {},
      enabled: enabled ?? true,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
