import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import UsersClient from './UsersClient'

export default async function AdminUsersPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch my role server-side (session is available here)
  const { data: me } = await supabase
    .from('panel_users')
    .select('role')
    .eq('id', user.id)
    .single()

  const myRole = me?.role ?? null

  // Only admins can access this page
  if (myRole !== 'admin') {
    redirect('/overview')
  }

  // Fetch all users (admin can read all via RLS policy)
  const { data: users } = await supabase
    .from('panel_users')
    .select('*')
    .order('created_at')

  return <UsersClient initialUsers={users ?? []} myId={user.id} />
}
