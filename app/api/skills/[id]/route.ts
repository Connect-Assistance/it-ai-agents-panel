import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

const ALLOWED = ['name','description','skill_type','skill_category','when_to_activate',
  'when_not_to_activate','docs','version','tools_referenced','related_skills'] as const

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id } = await params
  const body = await req.json()

  const updates: Record<string, any> = { updated_at: new Date().toISOString() }
  for (const field of ALLOWED) {
    if (field in body) updates[field] = body[field]
  }

  const { error } = await supabase.from('skills').update(updates).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
