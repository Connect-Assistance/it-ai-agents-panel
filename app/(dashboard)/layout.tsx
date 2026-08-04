import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Fetch agents for sidebar list
  const { data: agents } = await supabase
    .from('agents')
    .select('id, name, icon_label, status')
    .order('name')

  // Fetch open positions count for Job Board badge (approved/submitted, not yet hired)
  const { count: openPositionsCount } = await supabase
    .from('agent_requisitions')
    .select('*', { count: 'exact', head: true })
    .in('status', ['approved', 'submitted'])
    .is('agent_id', null)

  return (
    <div className="flex h-full">
      <Sidebar
        userEmail={user.email ?? ''}
        agents={agents ?? []}
        openPositionsCount={openPositionsCount ?? 0}
      />
      <main className="flex-1 overflow-auto" style={{ marginLeft: 'var(--sidebar-w)' }}>
        {children}
      </main>
    </div>
  )
}
