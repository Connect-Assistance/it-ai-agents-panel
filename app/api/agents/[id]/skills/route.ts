import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id: agent_id } = await params
  const { skill_id } = await req.json()
  if (!skill_id) return NextResponse.json({ error: 'skill_id requerido' }, { status: 400 })

  const { error } = await supabase
    .from('agent_skills')
    .upsert({ agent_id, skill_id, enabled: true }, { onConflict: 'agent_id,skill_id' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
