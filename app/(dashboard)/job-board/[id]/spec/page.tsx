'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Check, Save, Lock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const SPEC_SECTIONS = [
  {
    key:   'arquitectura',
    label: '1 · Arquitectura de ejecución',
    hint:  'Modelo base, framework, modo de ejecución (Push/Pull). Cómo y dónde se ejecuta.',
    rows:  4,
  },
  {
    key:   'herramientas',
    label: '2 · Herramientas y accesos técnicos',
    hint:  'APIs, bases de datos, herramientas MCP. Credenciales necesarias y permisos mínimos requeridos.',
    rows:  5,
  },
  {
    key:   'prompt_sistema',
    label: '3 · Prompt de sistema (borrador)',
    hint:  'Identidad, objetivo principal, tono, restricciones duras. No es el prompt final — es el esqueleto.',
    rows:  6,
  },
  {
    key:   'flujo_logico',
    label: '4 · Flujo lógico',
    hint:  'Pasos que sigue el agente desde trigger hasta output. Puede ser pseudocódigo o prosa estructurada.',
    rows:  6,
  },
  {
    key:   'manejo_errores',
    label: '5 · Manejo de errores y casos edge',
    hint:  'Qué hace cuando algo falla, datos están sucios o la respuesta es ambigua.',
    rows:  4,
  },
  {
    key:   'integraciones',
    label: '6 · Integraciones y dependencias',
    hint:  'Otros agentes o sistemas de los que depende. Contratos de input/output.',
    rows:  3,
  },
  {
    key:   'infraestructura',
    label: '7 · Infraestructura y costo estimado',
    hint:  'Plataforma de deployment (Modal, Render, etc.), tokens estimados por ejecución, costo mensual proyectado.',
    rows:  3,
  },
  {
    key:   'observabilidad',
    label: '8 · Observabilidad y logging',
    hint:  'Qué se loguea, dónde, cómo se monitorea en producción. Alertas críticas.',
    rows:  3,
  },
  {
    key:   'plan_build',
    label: '9 · Plan de build',
    hint:  'Tareas de ingeniería en orden. Hitos y criterio de "listo para onboarding".',
    rows:  4,
  },
  {
    key:   'notas_tecnicas',
    label: '10 · Notas técnicas y decisiones',
    hint:  'Decisiones técnicas relevantes, alternativas descartadas, deuda técnica aceptada.',
    rows:  3,
  },
]

type SpecData = Record<string, string>

export default function AgentSpecPage() {
  const params   = useParams()
  const router   = useRouter()
  const supabase = createClient()
  const reqId    = params.id as string

  const [req, setReq]         = useState<any>(null)
  const [spec, setSpec]       = useState<SpecData>({})
  const [saving, setSaving]   = useState(false)
  const [saved, setSaved]     = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('agent_requisitions')
        .select('*')
        .eq('id', reqId)
        .single()

      if (data) {
        setReq(data)
        setSpec(data.spec_content ?? {})
      }
      setLoading(false)
    }
    load()
  }, [reqId])

  function set(key: string, value: string) {
    setSpec(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const sectionsDone = SPEC_SECTIONS.filter(s => (spec[s.key] ?? '').trim().length > 0).length
  const pct          = Math.round((sectionsDone / SPEC_SECTIONS.length) * 100)
  const allDone      = sectionsDone === SPEC_SECTIONS.length

  async function handleSave() {
    setSaving(true)
    await supabase
      .from('agent_requisitions')
      .update({
        spec_content: spec,
        spec_status:  'in_progress',
        updated_at:   new Date().toISOString(),
      })
      .eq('id', reqId)
    setSaving(false)
    setSaved(true)
  }

  async function handleApprove() {
    setSaving(true)
    await supabase
      .from('agent_requisitions')
      .update({
        spec_content: spec,
        spec_status:  'approved',
        updated_at:   new Date().toISOString(),
      })
      .eq('id', reqId)

    // Actualizar agente a status 'building'
    if (req?.agent_id) {
      await supabase
        .from('agents')
        .update({ status: 'building' })
        .eq('id', req.agent_id)
    }

    setSaving(false)
    router.push(`/job-board/${reqId}`)
  }

  if (loading) {
    return <div className="p-8 text-sm" style={{ color: 'var(--text-secondary)' }}>Cargando...</div>
  }

  if (!req) {
    return <div className="p-8 text-sm" style={{ color: 'var(--text-secondary)' }}>Posición no encontrada.</div>
  }

  // Guardia: JD debe estar aprobado para acceder al spec
  if (req.jd_status !== 'approved') {
    return (
      <div className="p-8 max-w-lg text-center">
        <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ background: 'var(--border)' }}>
          <Lock size={20} style={{ color: 'var(--text-tertiary)' }} />
        </div>
        <h2 className="text-base font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
          Agent Spec bloqueado
        </h2>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
          Completa y aprueba el Job Description primero.
        </p>
        <Link
          href={`/job-board/${reqId}/jd`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: '#2563eb', color: '#fff' }}
        >
          Ir al JD →
        </Link>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-2xl">

      {/* Back */}
      <Link
        href={`/job-board/${reqId}`}
        className="inline-flex items-center gap-1.5 text-sm mb-6 hover:opacity-70"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={14} />
        {req.title}
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-2">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Agent spec
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {req.title} · {sectionsDone}/{SPEC_SECTIONS.length} secciones
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 pt-1">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', background: 'transparent' }}
          >
            {saved ? <Check size={13} /> : <Save size={13} />}
            {saving ? 'Guardando...' : saved ? 'Guardado' : 'Guardar'}
          </button>
          <button
            onClick={handleApprove}
            disabled={!allDone || saving}
            title={!allDone ? `Faltan ${SPEC_SECTIONS.length - sectionsDone} secciones` : 'Aprobar spec → agent pasa a building'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{
              background: allDone ? '#15803d' : '#86efac',
              color: '#fff',
              cursor: allDone ? 'pointer' : 'not-allowed',
              opacity: saving ? 0.7 : 1,
            }}
          >
            <Check size={13} />
            Aprobar spec
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-8">
        <div className="flex justify-between text-xs mb-1.5" style={{ color: 'var(--text-tertiary)' }}>
          <span>{pct}% completado</span>
          <span>{SPEC_SECTIONS.length - sectionsDone} secciones restantes</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${pct}%`, background: pct === 100 ? '#15803d' : '#7c3aed' }}
          />
        </div>
        {allDone && (
          <p className="text-xs mt-2" style={{ color: '#15803d' }}>
            ✓ Spec completo — al aprobar el agente pasa a estado "building".
          </p>
        )}
      </div>

      {/* Sections */}
      <div className="space-y-8">
        {SPEC_SECTIONS.map((section, i) => {
          const filled = (spec[section.key] ?? '').trim().length > 0
          return (
            <div key={section.key}>
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold flex-shrink-0"
                  style={{
                    background: filled ? '#ede9fe' : 'var(--border)',
                    color:      filled ? '#7c3aed' : 'var(--text-tertiary)',
                  }}
                >
                  {filled ? '✓' : i + 1}
                </span>
                <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  {section.label}
                </label>
              </div>
              <p className="text-xs mb-2 ml-7" style={{ color: 'var(--text-tertiary)' }}>
                {section.hint}
              </p>
              <textarea
                value={spec[section.key] ?? ''}
                onChange={e => set(section.key, e.target.value)}
                rows={section.rows}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 resize-none"
                style={{
                  background:   'var(--surface)',
                  borderColor:  filled ? '#c4b5fd' : 'var(--border)',
                  color:        'var(--text-primary)',
                  '--tw-ring-color': '#7c3aed',
                } as React.CSSProperties}
              />
            </div>
          )
        })}
      </div>

      {/* Bottom actions */}
      <div className="flex items-center gap-3 mt-10 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm border"
          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', background: 'transparent' }}
        >
          <Save size={13} />
          {saving ? 'Guardando...' : 'Guardar progreso'}
        </button>
        <button
          onClick={handleApprove}
          disabled={!allDone || saving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium"
          style={{
            background: allDone ? '#15803d' : '#86efac',
            color: '#fff',
            cursor: allDone ? 'pointer' : 'not-allowed',
          }}
        >
          <Check size={13} />
          Aprobar spec → agent building
        </button>
      </div>
    </div>
  )
}
