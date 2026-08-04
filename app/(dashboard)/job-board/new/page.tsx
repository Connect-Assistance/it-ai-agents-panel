'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Send } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const TEAMS = [
  { value: 'marketing',        label: 'Marketing' },
  { value: 'customer-facing',  label: 'Customer facing' },
  { value: 'operations',       label: 'Operations' },
]

const PRIORITIES = [
  { value: 'urgent',  label: 'Urgente — este mes' },
  { value: 'quarter', label: 'Este quarter' },
  { value: 'backlog', label: 'Backlog' },
]

export default function NewRequisitionPage() {
  const router  = useRouter()
  const supabase = createClient()

  const [form, setForm] = useState({
    title:        '',
    what_it_does: '',
    problem_solved: '',
    opportunity:  '',
    team:         'marketing',
    priority:     'quarter',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState<string | null>(null)

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  // Validación: al menos uno de los dos campos narrativos requerido
  const hasNarrative = form.problem_solved.trim().length > 0 || form.opportunity.trim().length > 0
  const canSubmit    = form.title.trim() && form.what_it_does.trim() && hasNarrative && !submitting

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    setSubmitting(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()

    const { error: insertError } = await supabase
      .from('agent_requisitions')
      .insert({
        title:           form.title.trim(),
        what_it_does:    form.what_it_does.trim(),
        problem_solved:  form.problem_solved.trim() || null,
        opportunity:     form.opportunity.trim() || null,
        team:            form.team,
        priority:        form.priority,
        proposed_supervisor: 'Andrés',
        status:          'submitted',
        submitted_by:    user?.email ?? 'unknown',
        submitted_at:    new Date().toISOString(),
      })

    if (insertError) {
      setError('No se pudo enviar la solicitud. Intenta de nuevo.')
      setSubmitting(false)
      return
    }

    router.push('/job-board')
  }

  return (
    <div className="p-8 max-w-2xl">

      {/* Back */}
      <Link
        href="/job-board"
        className="inline-flex items-center gap-1.5 text-sm mb-8 transition-colors hover:opacity-70"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={14} />
        Job board
      </Link>

      <div className="mb-6">
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Nueva solicitud de agente
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          No se necesita saber nada técnico. Solo el caso de negocio.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Título */}
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Título tentativo <span style={{ color: '#b91c1c' }}>*</span>
          </label>
          <input
            type="text"
            value={form.title}
            onChange={e => set('title', e.target.value)}
            placeholder="ej: Agente de clasificación de reclamos"
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)',
            }}
            required
          />
        </div>

        {/* Qué necesitamos que haga */}
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            ¿Qué necesitamos que haga? <span style={{ color: '#b91c1c' }}>*</span>
          </label>
          <textarea
            value={form.what_it_does}
            onChange={e => set('what_it_does', e.target.value)}
            placeholder="2-3 oraciones en lenguaje de negocio, sin tecnicismos"
            rows={3}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)',
            }}
            required
          />
        </div>

        {/* Problema / Oportunidad */}
        <div
          className="rounded-xl border p-4 space-y-4"
          style={{ borderColor: 'var(--border)', background: 'var(--surface-muted, var(--surface))' }}
        >
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Completa al menos uno de los dos campos siguientes.
          </p>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Problema que resuelve
            </label>
            <textarea
              value={form.problem_solved}
              onChange={e => set('problem_solved', e.target.value)}
              placeholder="El dolor actual, cuantificado si es posible"
              rows={2}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Oportunidad que habilita
            </label>
            <textarea
              value={form.opportunity}
              onChange={e => set('opportunity', e.target.value)}
              placeholder="Qué se vuelve posible si este agente existe"
              rows={2}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Validation hint */}
          {!hasNarrative && (form.problem_solved !== '' || form.opportunity !== '') && (
            <p className="text-xs" style={{ color: '#b91c1c' }}>
              Completa al menos uno de los dos campos.
            </p>
          )}
        </div>

        {/* Team + Priority */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Equipo
            </label>
            <select
              value={form.team}
              onChange={e => set('team', e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
              }}
            >
              {TEAMS.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Prioridad
            </label>
            <select
              value={form.priority}
              onChange={e => set('priority', e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
              }}
            >
              {PRIORITIES.map(p => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Error */}
        {error && (
          <p className="text-xs px-3 py-2 rounded-lg" style={{ background: '#fef2f2', color: '#b91c1c' }}>
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          <Link
            href="/job-board"
            className="px-4 py-2 rounded-lg text-sm border transition-colors hover:opacity-70"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-opacity"
            style={{
              background: canSubmit ? '#2563eb' : '#93c5fd',
              color: '#fff',
              cursor: canSubmit ? 'pointer' : 'not-allowed',
            }}
          >
            <Send size={13} />
            {submitting ? 'Enviando...' : 'Enviar solicitud'}
          </button>
        </div>
      </form>
    </div>
  )
}
