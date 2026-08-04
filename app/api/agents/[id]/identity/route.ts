import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

const ALLOWED_FIELDS = ['soul', 'instructions', 'guardrails'] as const
type IdentityField = (typeof ALLOWED_FIELDS)[number]

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient()

  // Auth check
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id } = await params
  const body: Record<string, string> = await req.json()

  // Validate: only allow identity fields, not system_prompt (that's compile's job)
  const updates: Partial<Record<IdentityField, string>> = {}
  for (const field of ALLOWED_FIELDS) {
    if (field in body) {
      if (typeof body[field] !== 'string') {
        return NextResponse.json({ error: `Campo inválido: ${field}` }, { status: 400 })
      }
      updates[field] = body[field]
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'Nada que actualizar' }, { status: 400 })
  }

  const { error } = await supabase
    .from('agents')
    .update(updates)
    .eq('id', id)

  if (error) {
    console.error('[identity PATCH]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
