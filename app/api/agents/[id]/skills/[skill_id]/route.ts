import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; skill_id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id: agent_id, skill_id } = await params
  const body = await req.json()

  const updates: Record<string, any> = {}
  if ('enabled' in body) updates.enabled = body.enabled
  if ('notes'   in body) updates.notes   = body.notes
  if ('config'  in body) updates.config  = body.config

  if (Object.keys(updates).length === 0)
    return NextResponse.json({ error: 'Nada que actualizar' }, { status: 400 })

  const { error } = await supabase
    .from('agent_skills')
    .update(updates)
    .eq('agent_id', agent_id)
    .eq('skill_id', skill_id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; skill_id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id: agent_id, skill_id } = await params
  const { error } = await supabase
    .from('agent_skills')
    .delete()
    .eq('agent_id', agent_id)
    .eq('skill_id', skill_id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
