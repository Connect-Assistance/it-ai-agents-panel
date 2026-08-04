import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id: agent_id } = await params
  const { tool_id, notes, scopes_granted } = await req.json()

  if (!tool_id) return NextResponse.json({ error: 'tool_id requerido' }, { status: 400 })

  const { error } = await supabase.from('agent_tools').upsert({
    agent_id,
    tool_id,
    notes:          notes ?? null,
    scopes_granted: scopes_granted ?? [],
    is_active:      true,
  }, { onConflict: 'agent_id,tool_id' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
