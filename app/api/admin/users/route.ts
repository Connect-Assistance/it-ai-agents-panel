import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'No autenticado', status: 401, supabase: null }

  const { data: me } = await supabase.from('panel_users').select('role').eq('id', user.id).single()
  if (me?.role !== 'admin') return { error: 'Acceso denegado', status: 403, supabase: null }

  return { error: null, status: 200, supabase }
}

// GET: list all users
export async function GET() {
  const { error, status, supabase } = await requireAdmin()
  if (error || !supabase) return NextResponse.json({ error }, { status })

  const { data: users } = await supabase.from('panel_users').select('*').order('created_at')
  return NextResponse.json({ users })
}

// PATCH: update role
export async function PATCH(req: Request) {
  const { error, status, supabase } = await requireAdmin()
  if (error || !supabase) return NextResponse.json({ error }, { status })

  const { id, role } = await req.json()
  await supabase.from('panel_users').update({ role }).eq('id', id)
  return NextResponse.json({ ok: true })
}

// DELETE: remove user
export async function DELETE(req: Request) {
  const { error, status, supabase } = await requireAdmin()
  if (error || !supabase) return NextResponse.json({ error }, { status })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

  await supabase.from('panel_users').delete().eq('id', id)
  return NextResponse.json({ ok: true })
}
