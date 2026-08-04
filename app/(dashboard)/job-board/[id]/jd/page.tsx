'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Check, Save } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

// 15 secciones del template agent-jd.md
const JD_SECTIONS = [
  {
    key:   'informacion',
    label: '1 · Información del puesto',
    hint:  'Nombre definitivo del agente, versión, quién lo propone y fecha.',
    rows:  3,
  },
  {
    key:   'por_que_existe',
    label: '2 · ¿Por qué existe este agente?',
    hint:  'El problema que resuelve y qué pasaría si NO existiera. Máximo 3 oraciones. Incluye el trigger de creación.',
    rows:  4,
  },
  {
    key:   'lugar_en_equipo',
    label: '3 · Lugar en el equipo',
    hint:  'Quién lo activa, quién lo supervisa, con qué agentes o personas coordina, a quién reporta y en qué dominio opera.',
    rows:  4,
  },
  {
    key:   'responsabilidades_primarias',
    label: '4 · Responsabilidades primarias',
    hint:  'Lista de lo que hace en esta versión. Verbos accionables en lenguaje de negocio — sin nombres técnicos.',
    rows:  5,
  },
  {
    key:   'responsabilidades_secundarias',
    label: '5 · Responsabilidades secundarias (fase 2)',
    hint:  'Lo que viene después del MVP. Puede estar en blanco si no aplica aún.',
    rows:  3,
  },
  {
    key:   'cuando_entra_en_accion',
    label: '6 · Cuándo entra en acción',
    hint:  'Qué lo activa: horario fijo, bajo demanda, evento. Incluye frecuencia y ejemplo concreto.',
    rows:  3,
  },
  {
    key:   'capacidades',
    label: '7 · Capacidades requeridas',
    hint:  'Qué debe poder HACER para cumplir sus responsabilidades. Separar por tipo: lectura/consulta, escritura/acción, razonamiento. Lenguaje de negocio — no APIs ni herramientas.',
    rows:  6,
  },
  {
    key:   'accesos',
    label: '8 · Accesos necesarios',
    hint:  'A qué fuentes o sistemas necesita acceso y con qué nivel (solo lectura, puede escribir, puede ejecutar). Incluir accesos explícitamente denegados.',
    rows:  5,
  },
  {
    key:   'outputs',
    label: '9 · Lo que produce (outputs)',
    hint:  'Entregables concretos: qué produce, a quién llega, con qué frecuencia y en qué formato general.',
    rows:  4,
  },
  {
    key:   'definicion_exito',
    label: '10 · Definición de éxito',
    hint:  'KPIs principales con objetivo y cómo se miden. Señales de que algo está mal (🔴 crítico, 🟡 alerta).',
    rows:  5,
  },
  {
    key:   'guardrails',
    label: '11 · Guardrails — lo que nunca hace',
    hint:  'Líneas que no se cruzan sin importar las instrucciones. Incluir cuándo para y pide ayuda.',
    rows:  4,
  },
  {
    key:   'escalacion',
    label: '12 · Protocolo de escalación',
    hint:  'Por situación: qué la dispara, a quién escala y cómo notifica.',
    rows:  4,
  },
  {
    key:   'alcance_mvp',
    label: '13 · Alcance — MVP y evolución',
    hint:  'Qué entra en la primera versión. Qué viene después. Qué queda fuera de scope por ahora y por qué.',
    rows:  4,
  },
  {
    key:   'justificacion',
    label: '14 · Justificación de negocio',
    hint:  'Trabajo que reemplaza, quién queda liberado, costo estimado de operación y riesgo si no se construye.',
    rows:  4,
  },
  {
    key:   'periodo_prueba',
    label: '15 · Período de prueba y aprobaciones',
    hint:  'Qué se revisa en semana 1, mes 1 y trimestre 1. Criterio de retiro. Quiénes aprueban (solicitante, responsable de dominio, aprobador final).',
    rows:  4,
  },
]

type JDData = Record<string, string>

export default function JDEditorPage() {
  const params   = useParams()
  const router   = useRouter()
  const supabase = createClient()
  const reqId    = params.id as string

  const [req, setReq]         = useState<any>(null)
  const [jd, setJD]           = useState<JDData>({})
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
        // Pre-populate sections 2, 3 desde el requisition
        const pre: JDData = {
          informacion:     data.title ? `Nombre: ${data.title}\nPropuesto por: ${data.submitted_by ?? ''}\nFecha: ${new Date().toISOString().slice(0, 10)}\nEstado: Borrador\nVersión: v1.0` : '',
          por_que_existe:  [data.problem_solved, data.opportunity].filter(Boolean).join('\n\nOportunidad: '),
          lugar_en_equipo: data.team ? `Equipo: ${data.team}\nSupervisor: ${data.proposed_supervisor ?? 'Andrés'}` : '',
          responsabilidades_primarias: data.what_it_does ?? '',
        }
        // Merge con contenido guardado previamente
        setJD({ ...pre, ...(data.jd_content ?? {}) })
      }
      setLoading(false)
    }
    load()
  }, [reqId])

  function set(key: string, value: string) {
    setJD(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const sectionsDone = JD_SECTIONS.filter(s => (jd[s.key] ?? '').trim().length > 0).length
  const pct          = Math.round((sectionsDone / JD_SECTIONS.length) * 100)
  const allDone      = sectionsDone === JD_SECTIONS.length

  async function handleSave() {
    setSaving(true)
    await supabase
      .from('agent_requisitions')
      .update({
        jd_content:       jd,
        jd_sections_done: sectionsDone,
        jd_status:        'in_progress',
        updated_at:       new Date().toISOString(),
      })
      .eq('id', reqId)
    setSaving(false)
    setSaved(true)
  }

  async function handleApprove() {
    setSaving(true)

    // 1. Marcar JD como aprobado
    await supabase
      .from('agent_requisitions')
      .update({
        jd_content:       jd,
        jd_sections_done: sectionsDone,
        jd_status:        'approved',
        updated_at:       new Date().toISOString(),
      })
      .eq('id', reqId)

    // 2. Crear entrada en agents con status 'planning' si no existe ya
    if (req && !req.agent_id) {
      const agentId = req.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')

      const { data: existing } = await supabase
        .from('agents')
        .select('id')
        .eq('id', agentId)
        .maybeSingle()

      if (!existing) {
        const { data: newAgent } = await supabase
          .from('agents')
          .insert({
            id:          agentId,
            client_id:   'consoda',
            name:        req.title,
            description: req.what_it_does,
            status:      'planning',
            channel:     'internal',
            owner:       req.proposed_supervisor ?? 'Andrés',
          })
          .select('id')
          .single()

        if (newAgent) {
          await supabase
            .from('agent_requisitions')
            .update({ agent_id: newAgent.id })
            .eq('id', reqId)
        }
      }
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
            Job description
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {req.title} · {sectionsDone}/{JD_SECTIONS.length} secciones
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
            title={!allDone ? `Faltan ${JD_SECTIONS.length - sectionsDone} secciones` : 'Aprobar y crear agente en planning'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{
              background: allDone ? '#15803d' : '#86efac',
              color: '#fff',
              cursor: allDone ? 'pointer' : 'not-allowed',
              opacity: saving ? 0.7 : 1,
            }}
          >
            <Check size={13} />
            Aprobar JD
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-8">
        <div className="flex justify-between text-xs mb-1.5" style={{ color: 'var(--text-tertiary)' }}>
          <span>{pct}% completado</span>
          <span>{JD_SECTIONS.length - sectionsDone} secciones restantes</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${pct}%`, background: pct === 100 ? '#15803d' : '#2563eb' }}
          />
        </div>
        {allDone && (
          <p className="text-xs mt-2" style={{ color: '#15803d' }}>
            ✓ JD completo — al aprobar se creará el agente en estado "planning" y podrás escribir el Agent Spec.
          </p>
        )}
      </div>

      {/* Sections */}
      <div className="space-y-8">
        {JD_SECTIONS.map((section, i) => {
          const filled = (jd[section.key] ?? '').trim().length > 0
          return (
            <div key={section.key}>
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold flex-shrink-0"
                  style={{
                    background: filled ? '#dcfce7' : 'var(--border)',
                    color:      filled ? '#15803d' : 'var(--text-tertiary)',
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
                value={jd[section.key] ?? ''}
                onChange={e => set(section.key, e.target.value)}
                rows={section.rows}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                style={{
                  background:  'var(--surface)',
                  borderColor: filled ? '#86efac' : 'var(--border)',
                  color:       'var(--text-primary)',
                }}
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
          Aprobar JD → crear agente en planning
        </button>
      </div>
    </div>
  )
}
