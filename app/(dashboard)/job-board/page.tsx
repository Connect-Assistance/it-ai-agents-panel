import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Plus, Clock, CheckCircle2, Circle } from 'lucide-react'

type Requisition = {
  id: string
  title: string
  what_it_does: string
  problem_solved: string | null
  opportunity: string | null
  team: string | null
  priority: string
  status: string
  jd_status: string
  jd_sections_done: number
  submitted_by: string | null
  submitted_at: string | null
  agent_id: string | null
}

const PRIORITY_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  urgent:  { label: 'urgente',       bg: '#fef2f2', text: '#b91c1c' },
  quarter: { label: 'este quarter',  bg: '#fef9c3', text: '#854d0e' },
  backlog: { label: 'backlog',       bg: '#f3f4f6', text: '#6b7280' },
}

const TEAM_LABELS: Record<string, string> = {
  marketing:        'Marketing',
  'customer-facing': 'Customer facing',
  operations:       'Operations',
}

const JD_STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  pending:     { label: 'JD pendiente',   bg: '#f3f4f6', text: '#6b7280' },
  in_progress: { label: 'JD en progreso', bg: '#dbeafe', text: '#1d4ed8' },
  approved:    { label: 'JD aprobado',    bg: '#dcfce7', text: '#15803d' },
}

export default async function JobBoardPage() {
  const supabase = await createClient()

  const { data: requisitions } = await supabase
    .from('agent_requisitions')
    .select('id,title,what_it_does,problem_solved,opportunity,team,priority,status,jd_status,jd_sections_done,submitted_by,submitted_at,agent_id')
    .neq('status', 'declined')
    .neq('status', 'converted')
    .order('created_at', { ascending: false })

  const open   = (requisitions ?? []).filter(r => r.status === 'approved' || r.status === 'submitted')
  const drafts = (requisitions ?? []).filter(r => r.status === 'draft')

  return (
    <div className="p-8 max-w-4xl">

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Job board
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {open.length} posición{open.length !== 1 ? 'es' : ''} abierta{open.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link
          href="/job-board/new"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
          style={{ background: '#2563eb', color: '#fff' }}
        >
          <Plus size={14} />
          Nueva solicitud
        </Link>
      </div>

      {/* Open Positions */}
      {open.length > 0 && (
        <section className="mb-8">
          <div
            className="text-[10px] font-semibold uppercase tracking-wider mb-3"
            style={{ color: 'var(--text-tertiary)' }}
          >
            Posiciones abiertas
          </div>
          <div className="space-y-2">
            {open.map(req => {
              const priority = PRIORITY_CONFIG[req.priority] ?? PRIORITY_CONFIG.backlog
              const jdStatus = JD_STATUS_CONFIG[req.jd_status] ?? JD_STATUS_CONFIG.pending

              return (
                <Link
                  key={req.id}
                  href={`/job-board/${req.id}`}
                  className="flex items-start gap-4 p-4 rounded-xl border transition-colors hover:border-blue-200 block"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  {/* Icon */}
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 text-lg"
                    style={{ background: '#fef9c3' }}
                  >
                    📋
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                        {req.title}
                      </span>
                      <span
                        className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                        style={{ background: jdStatus.bg, color: jdStatus.text }}
                      >
                        {jdStatus.label}
                      </span>
                    </div>

                    <p
                      className="text-xs mb-2 leading-relaxed"
                      style={{
                        color: 'var(--text-secondary)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      } as React.CSSProperties}
                    >
                      {req.what_it_does}
                    </p>

                    <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                      {req.team && <span>{TEAM_LABELS[req.team] ?? req.team}</span>}
                      <span style={{ color: 'var(--border)' }}>·</span>
                      <span
                        className="px-1.5 py-0.5 rounded-full"
                        style={{ background: priority.bg, color: priority.text }}
                      >
                        {priority.label}
                      </span>
                      {req.jd_status === 'in_progress' && (
                        <>
                          <span style={{ color: 'var(--border)' }}>·</span>
                          <span>{req.jd_sections_done}/15 secciones</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Status dot */}
                  <div className="flex-shrink-0 pt-0.5">
                    <Circle size={8} fill="#f59e0b" stroke="none" />
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Drafts */}
      {drafts.length > 0 && (
        <section className="mb-8">
          <div
            className="text-[10px] font-semibold uppercase tracking-wider mb-3"
            style={{ color: 'var(--text-tertiary)' }}
          >
            Borradores
          </div>
          <div className="space-y-2">
            {drafts.map(req => (
              <Link
                key={req.id}
                href={`/job-board/${req.id}`}
                className="flex items-center gap-4 p-3 rounded-xl border transition-colors hover:border-blue-200"
                style={{ background: 'var(--surface)', borderColor: 'var(--border)', opacity: 0.65 }}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-base"
                  style={{ background: '#f3f4f6' }}
                >
                  📝
                </div>
                <span className="text-sm flex-1" style={{ color: 'var(--text-secondary)' }}>
                  {req.title}
                </span>
                <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>borrador</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {open.length === 0 && drafts.length === 0 && (
        <div className="text-center py-20">
          <div className="text-4xl mb-4">📋</div>
          <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            No hay posiciones abiertas
          </div>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
            Cuando alguien del equipo necesite un agente, lo podrá pedir aquí.
          </p>
          <Link
            href="/job-board/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: '#2563eb', color: '#fff' }}
          >
            <Plus size={14} />
            Primera solicitud
          </Link>
        </div>
      )}
    </div>
  )
}
