import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  // Verify caller is admin
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { data: me } = await supabase.from('panel_users').select('role').eq('id', user.id).single()
  if (me?.role !== 'admin') return NextResponse.json({ error: 'Solo admins pueden invitar usuarios' }, { status: 403 })

  const { email, role, full_name } = await req.json()
  if (!email || !role) return NextResponse.json({ error: 'Email y rol son requeridos' }, { status: 400 })

  // Use service_role client to invite
  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: invited, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(email)
  if (inviteErr) return NextResponse.json({ error: inviteErr.message }, { status: 400 })

  // Insert into panel_users
  const { error: insertErr } = await adminClient.from('panel_users').insert({
    id: invited.user.id,
    email,
    role,
    full_name: full_name ?? null,
  })

  if (insertErr) return NextResponse.json({ error: insertErr.message }, { status: 400 })

  return NextResponse.json({ ok: true })
}
