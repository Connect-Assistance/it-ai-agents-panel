import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Check, Lock, Pencil } from 'lucide-react'

const TEAM_LABELS: Record<string, string> = {
  marketing:         'Marketing',
  'customer-facing': 'Customer facing',
  operations:        'Operations',
}

const JD_TOTAL_SECTIONS = 15

function StepDone({ label, sub, detail }: { label: string; sub: string; detail?: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ background: '#dcfce7' }}
        >
          <Check size={13} style={{ color: '#15803d' }} />
        </div>
        <div className="w-px flex-1 mt-1" style={{ background: 'var(--border)', minHeight: 32 }} />
      </div>
      <div className="pb-6 flex-1 min-w-0">
        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</div>
        <div className="text-xs mt-0.5 mb-2" style={{ color: 'var(--text-tertiary)' }}>{sub}</div>
        {detail}
      </div>
    </div>
  )
}

function StepActive({ label, sub, children }: { label: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ background: '#dbeafe' }}
        >
          <Pencil size={12} style={{ color: '#1d4ed8' }} />
        </div>
        <div className="w-px flex-1 mt-1" style={{ background: 'var(--border)', minHeight: 32 }} />
      </div>
      <div className="pb-6 flex-1 min-w-0">
        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</div>
        <div className="text-xs mt-0.5 mb-3" style={{ color: 'var(--text-tertiary)' }}>{sub}</div>
        {children}
      </div>
    </div>
  )
}

function StepLocked({ label, sub, isLast = false }: { label: string; sub: string; isLast?: boolean }) {
  return (
    <div className="flex gap-4 opacity-40">
      <div className="flex flex-col items-center">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 border"
          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
        >
          <Lock size={11} style={{ color: 'var(--text-tertiary)' }} />
        </div>
        {!isLast && (
          <div className="w-px flex-1 mt-1" style={{ background: 'var(--border)', minHeight: 32 }} />
        )}
      </div>
      <div className={`flex-1 min-w-0 ${isLast ? '' : 'pb-6'}`}>
        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{sub}</div>
      </div>
    </div>
  )
}

export default async function PositionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: req } = await supabase
    .from('agent_requisitions')
    .select('*')
    .eq('id', id)
    .single()

  if (!req) notFound()

  const jdPct = Math.round((req.jd_sections_done / JD_TOTAL_SECTIONS) * 100)

  return (
    <div className="p-8 max-w-3xl">

      {/* Back */}
      <Link
        href="/job-board"
        className="inline-flex items-center gap-1.5 text-sm mb-6 transition-colors hover:opacity-70"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={14} />
        Job board
      </Link>

      {/* Header */}
      <div className="flex items-start gap-4 mb-8">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-xl"
          style={{ background: '#fef9c3' }}
        >
          📋
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h1 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              {req.title}
            </h1>
            <span
              className="text-[10px] font-medium px-2 py-0.5 rounded-full"
              style={{ background: '#fef9c3', color: '#854d0e' }}
            >
              open position
            </span>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {TEAM_LABELS[req.team] ?? req.team ?? '—'}
            {req.proposed_supervisor ? ` · Supervisor: ${req.proposed_supervisor}` : ''}
            {req.submitted_by ? ` · Solicitado por ${req.submitted_by}` : ''}
          </p>
        </div>

        {/* CTA principal según estado del JD */}
        {req.jd_status === 'pending' && (
          <Link
            href={`/job-board/${req.id}/jd`}
            className="flex-shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: '#2563eb', color: '#fff' }}
          >
            Iniciar JD →
          </Link>
        )}
        {req.jd_status === 'in_progress' && (
          <Link
            href={`/job-board/${req.id}/jd`}
            className="flex-shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: '#2563eb', color: '#fff' }}
          >
            Continuar JD →
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div
        className="flex gap-0 border-b mb-8"
        style={{ borderColor: 'var(--border)' }}
      >
        {/* Tab: Proceso (always active on this page) */}
        <div
          className="px-4 py-2 text-sm"
          style={{
            color: 'var(--text-primary)',
            borderBottom: '2px solid #2563eb',
            fontWeight: 500,
            marginBottom: -1,
            cursor: 'default',
          }}
        >
          Proceso
        </div>

        {/* Tab: Job description */}
        {req.jd_status !== 'pending' ? (
          <Link
            href={`/job-board/${req.id}/jd`}
            className="px-4 py-2 text-sm hover:opacity-70"
            style={{
              color: 'var(--text-secondary)',
              borderBottom: '2px solid transparent',
              marginBottom: -1,
            }}
          >
            Job description
            {req.jd_status === 'approved' && (
              <Check size={10} className="inline ml-1" style={{ color: '#15803d' }} />
            )}
          </Link>
        ) : (
          <div
            className="px-4 py-2 text-sm opacity-40"
            style={{ color: 'var(--text-tertiary)', borderBottom: '2px solid transparent', marginBottom: -1 }}
          >
            Job description
          </div>
        )}

        {/* Tab: Agent spec */}
        {req.jd_status === 'approved' ? (
          <Link
            href={`/job-board/${req.id}/spec`}
            className="px-4 py-2 text-sm hover:opacity-70"
            style={{
              color: 'var(--text-secondary)',
              borderBottom: '2px solid transparent',
              marginBottom: -1,
            }}
          >
            Agent spec
            {req.spec_status === 'approved' && (
              <Check size={10} className="inline ml-1" style={{ color: '#15803d' }} />
            )}
          </Link>
        ) : (
          <div
            className="px-4 py-2 text-sm opacity-40"
            style={{ color: 'var(--text-tertiary)', borderBottom: '2px solid transparent', marginBottom: -1 }}
          >
            Agent spec
            <Lock size={10} className="inline ml-1" style={{ color: 'var(--text-tertiary)' }} />
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="max-w-lg">

        {/* Step 1: Requisition */}
        <StepDone
          label="Requisition aprobado"
          sub={`Aprobado por ${req.reviewed_by ?? 'Andrés'} · ${req.reviewed_at ? new Date(req.reviewed_at).toLocaleDateString('es-PR', { month: 'short', day: 'numeric' }) : ''}`}
          detail={
            <div
              className="rounded-lg p-3 text-xs space-y-2"
              style={{ background: 'var(--surface-muted, var(--surface))', border: '1px solid var(--border)' }}
            >
              {req.problem_solved && (
                <div>
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>Problema: </span>
                  <span style={{ color: 'var(--text-secondary)' }}>{req.problem_solved}</span>
                </div>
              )}
              {req.opportunity && (
                <div>
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>Oportunidad: </span>
                  <span style={{ color: 'var(--text-secondary)' }}>{req.opportunity}</span>
                </div>
              )}
              <div>
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>Qué hace: </span>
                <span style={{ color: 'var(--text-secondary)' }}>{req.what_it_does}</span>
              </div>
            </div>
          }
        />

        {/* Step 2: JD */}
        {req.jd_status === 'in_progress' ? (
          <StepActive
            label="Job description"
            sub={`Iniciado · ${req.jd_sections_done} de ${JD_TOTAL_SECTIONS} secciones completadas`}
          >
            <div className="space-y-2">
              <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{ background: 'var(--border)' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${jdPct}%`, background: '#2563eb' }}
                />
              </div>
              <div className="flex justify-between text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                <span>{jdPct}% completado</span>
                <span>{JD_TOTAL_SECTIONS - req.jd_sections_done} secciones restantes</span>
              </div>
            </div>
          </StepActive>
        ) : req.jd_status === 'approved' ? (
          <StepDone label="Job description aprobado" sub="Scope definido y firmado" />
        ) : (
          <StepActive
            label="Job description"
            sub="Listo para iniciar — el requisition fue aprobado"
          >
            <Link
              href={`/job-board/${req.id}/jd`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
              style={{ background: '#2563eb', color: '#fff' }}
            >
              Iniciar JD →
            </Link>
          </StepActive>
        )}

        {/* Step 3: Spec */}
        {req.jd_status === 'approved' ? (
          req.spec_status === 'approved' ? (
            <StepDone label="Agent spec aprobado" sub="Implementación técnica definida" />
          ) : (
            <StepActive label="Agent spec" sub="En progreso — ingeniería define la implementación" />
          )
        ) : (
          <StepLocked label="Agent spec" sub="Disponible cuando el JD esté aprobado" />
        )}

        {/* Step 4: Build */}
        <StepLocked label="Build & onboarding" sub="Disponible cuando el Spec esté aprobado" />

        {/* Step 5: Hired */}
        <StepLocked label="Hired" sub="Agente en producción con métricas de probatorio" isLast />
      </div>
    </div>
  )
}
