'use client'

import Link from 'next/link'
import AgentAvatar from '@/components/agents/AgentAvatar'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard, Bot, BookOpen, Wrench, Server, Users, LogOut, CalendarClock, CalendarDays,
  ArrowLeft, BarChart2, Info, Fingerprint, Cpu, Network, Brain,
  Users2, ChevronRight, Briefcase,
} from 'lucide-react'

type Agent = { id: string; name: string; icon_label: string | null; status: string }
type SidebarProps = { userEmail: string; agents: Agent[]; openPositionsCount?: number }

// Agent sidebar tabs (mirrors the old index.html tabs)
const AGENT_TABS = [
  { label: 'Performance',   slug: 'performance', icon: BarChart2 },
  { label: 'Overview',      slug: 'overview',    icon: Info },
  { label: 'Identity',    slug: 'identity',    icon: Fingerprint },
  { label: 'Tools',         slug: 'tools',       icon: Cpu },
  { label: 'Gateways',      slug: 'gateways',    icon: Network },
  { label: 'Skills',        slug: 'skills',      icon: Brain },
  { label: 'Schedules',     slug: 'schedules',   icon: CalendarDays },
]

// Main nav groups
const MAIN_NAV = [
  {
    section: null as string | null,
    items: [{ label: 'Dashboard', href: '/overview', icon: LayoutDashboard }],
  },
  {
    section: 'Equipos',
    items: [
      { label: 'CX Team',  href: '/teams/cx',  icon: Users2 },
      { label: 'SEO Team', href: '/teams/seo', icon: Users2 },
    ],
  },
  {
    section: 'Catálogo',
    items: [
      { label: 'Skills',      href: '/skills',    icon: BookOpen },
      { label: 'Tools & Int.', href: '/tools',   icon: Wrench },
    ],
  },
  {
    section: 'Infraestructura',
    items: [
      { label: 'Plataformas', href: '/platforms', icon: Server },
      { label: 'Schedules',   href: '/schedules',  icon: CalendarClock },
    ],
  },
  {
    section: 'Admin',
    items: [{ label: 'Usuarios', href: '/admin/users', icon: Users }],
  },
]

export default function Sidebar({
  userEmail,
  agents,
  openPositionsCount = 0,
}: SidebarProps) {
  const pathname = usePathname()
  const router   = useRouter()
  const supabase = createClient()

  // Detect agent context
  const agentMatch    = pathname.match(/^\/agents\/([^/]+)/)
  const activeAgentId = agentMatch?.[1]
  const activeAgent   = activeAgentId ? agents.find(a => a.id === activeAgentId) : null
  const isAgentCtx    = !!activeAgent

  // Is user on the full agents list?
  const isAgentsListPage = pathname === '/agents'

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  function navItem(
    label: string,
    href: string,
    Icon: React.ElementType,
    exact = false,
  ) {
    const active = exact
      ? pathname === href
      : pathname === href || pathname.startsWith(href + '/')
    return (
      <Link
        key={href}
        href={href}
        className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors"
        style={{
          color:      active ? 'var(--sidebar-active)'    : 'var(--sidebar-text)',
          background: active ? 'var(--sidebar-active-bg)' : 'transparent',
        }}
      >
        <Icon size={14} className="flex-shrink-0" />
        {label}
      </Link>
    )
  }

  return (
    <aside
      className="fixed top-0 left-0 h-full flex flex-col py-4"
      style={{
        width: 'var(--sidebar-w)',
        background: 'var(--sidebar-bg)',
        borderRight: '1px solid #1f2937',
      }}
    >
      {/* Logo */}
      <div className="px-4 mb-5">
        <Link href="/overview" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">S</span>
          </div>
          <div>
            <div className="text-xs font-semibold text-white leading-tight">Soda Intelligence</div>
            <div className="text-[10px] leading-tight" style={{ color: 'var(--sidebar-section)' }}>
              Control Panel
            </div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-2 overflow-y-auto">
        {isAgentCtx ? (
          /* ── AGENT CONTEXT: shows tabs ── */
          <div className="space-y-0.5">
            {/* Back button */}
            <Link
              href="/agents"
              className="flex items-center gap-1.5 px-2 py-1.5 mb-3 rounded-md text-xs transition-colors hover:bg-gray-800"
              style={{ color: 'var(--sidebar-section)' }}
            >
              <ArrowLeft size={11} />
              Agentes
            </Link>

            {/* Agent header */}
            <div className="px-2 pb-3 mb-1 border-b" style={{ borderColor: '#1f2937' }}>
              <AgentAvatar agentId={activeAgent!.id} size={36} style={{ marginBottom: '8px' }} />
              <div className="text-sm font-semibold text-white leading-snug mb-0.5">
                {activeAgent!.name}
              </div>
              {activeAgent!.status === 'live' && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                  style={{ background: '#dcfce7', color: '#15803d' }}>
                  live
                </span>
              )}
            </div>

            {/* Agent tabs */}
            {AGENT_TABS.map(({ label, slug, icon: Icon }) => {
              const href   = `/agents/${activeAgentId}/${slug}`
              const active = pathname === href || pathname.startsWith(href + '/')
              return (
                <Link
                  key={slug}
                  href={href}
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors"
                  style={{
                    color:      active ? 'var(--sidebar-active)'    : 'var(--sidebar-text)',
                    background: active ? 'var(--sidebar-active-bg)' : 'transparent',
                  }}
                >
                  <Icon size={14} className="flex-shrink-0" />
                  {label}
                </Link>
              )
            })}
          </div>
        ) : (
          /* ── MAIN NAV ── */
          <div className="space-y-0.5">
            {MAIN_NAV.map((group, gi) => (
              <div key={gi} className={gi > 0 ? 'mt-4' : ''}>
                {group.section && (
                  <div
                    className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider mb-1"
                    style={{ color: 'var(--sidebar-section)' }}
                  >
                    {group.section}
                  </div>
                )}
                {group.items.map(({ label, href, icon }) =>
                  navItem(label, href, icon, href === '/overview')
                )}

                {/* Job Board — after Dashboard, before Agents */}
                {gi === 0 && (
                  <div className="mt-1">
                    <Link
                      href="/job-board"
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors"
                      style={{
                        color:      pathname.startsWith('/job-board') ? 'var(--sidebar-active)'    : 'var(--sidebar-text)',
                        background: pathname.startsWith('/job-board') ? 'var(--sidebar-active-bg)' : 'transparent',
                      }}
                    >
                      <Briefcase size={14} className="flex-shrink-0" />
                      <span className="flex-1">Job board</span>
                      {openPositionsCount > 0 && (
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                          style={{ background: '#fef3c7', color: '#92400e' }}
                        >
                          {openPositionsCount}
                        </span>
                      )}
                    </Link>
                  </div>
                )}

                {/* Inject Agents section after main Dashboard (gi === 0) */}
                {gi === 0 && (
                  <div className="mt-4">
                    <div
                      className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider mb-1"
                      style={{ color: 'var(--sidebar-section)' }}
                    >
                      Agentes
                    </div>

                    {/* All agents link */}
                    <Link
                      href="/agents"
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors"
                      style={{
                        color:      isAgentsListPage ? 'var(--sidebar-active)'    : 'var(--sidebar-text)',
                        background: isAgentsListPage ? 'var(--sidebar-active-bg)' : 'transparent',
                      }}
                    >
                      <Bot size={14} className="flex-shrink-0" />
                      Ver todos
                    </Link>

                    {/* Agent shortcuts (up to 5) */}
                    {agents.slice(0, 5).map(agent => {
                      const active = pathname.startsWith(`/agents/${agent.id}/`)
                      return (
                        <Link
                          key={agent.id}
                          href={`/agents/${agent.id}/performance`}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors"
                          style={{
                            color:      active ? 'var(--sidebar-active)'    : 'var(--sidebar-text)',
                            background: active ? 'var(--sidebar-active-bg)' : 'transparent',
                          }}
                        >
                          <AgentAvatar agentId={agent.id} size={20} style={{ borderRadius: '4px' }} />
                          <span className="truncate">{agent.name}</span>
                        </Link>
                      )
                    })}

                    {/* Ver más */}
                    {agents.length > 5 && (
                      <Link
                        href="/agents"
                        className="flex items-center gap-1.5 px-2 py-1 mt-0.5 rounded-md text-xs transition-colors hover:bg-gray-800"
                        style={{ color: 'var(--sidebar-section)' }}
                      >
                        <ChevronRight size={11} />
                        Ver más ({agents.length - 5} más)
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </nav>

      {/* User / Sign out */}
      <div className="px-2 mt-4 border-t pt-3" style={{ borderColor: '#1f2937' }}>
        <div className="px-2 mb-1.5">
          <div className="text-xs truncate" style={{ color: 'var(--sidebar-text)' }}>
            {userEmail}
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2.5 w-full px-2 py-1.5 rounded-md text-sm transition-colors hover:bg-gray-800"
          style={{ color: 'var(--sidebar-section)' }}
        >
          <LogOut size={14} />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
