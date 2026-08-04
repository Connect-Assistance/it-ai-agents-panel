'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X } from 'lucide-react'

const SKILL_TYPES   = ['proceso', 'contexto', 'comportamiento', 'mixto']
const SKILL_CATS    = ['conversacional', 'operacional', 'analítico', 'marca']

type Skill = {
  id: string; name: string; description: string | null
  skill_type: string | null; skill_category: string | null
  when_to_activate: string | null; when_not_to_activate: string | null
  docs: string | null; version: string
  tools_referenced: string[] | null; related_skills: string[] | null
}

export default function SkillEditClient({ skill }: { skill: Skill }) {
  const router  = useRouter()
  const [form, setForm] = useState({
    name:                 skill.name,
    description:          skill.description ?? '',
    skill_type:           skill.skill_type ?? '',
    skill_category:       skill.skill_category ?? '',
    when_to_activate:     skill.when_to_activate ?? '',
    when_not_to_activate: skill.when_not_to_activate ?? '',
    version:              skill.version,
    docs:                 skill.docs ?? '',
    tools_referenced:     (skill.tools_referenced ?? []).join(', '),
    related_skills:       (skill.related_skills ?? []).join(', '),
  })
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState<string | null>(null)

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const inputStyle = {
    display: 'block', width: '100%', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: '8px',
    color: 'var(--text-primary)', padding: '7px 10px',
    fontSize: '13px', outline: 'none',
  }
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '11px', fontWeight: 600,
    textTransform: 'uppercase', letterSpacing: '0.05em',
    color: 'var(--text-tertiary)', marginBottom: '4px',
  }

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/skills/${skill.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:                 form.name,
          description:          form.description || null,
          skill_type:           form.skill_type || null,
          skill_category:       form.skill_category || null,
          when_to_activate:     form.when_to_activate || null,
          when_not_to_activate: form.when_not_to_activate || null,
          version:              form.version,
          docs:                 form.docs || null,
          tools_referenced: form.tools_referenced
            ? form.tools_referenced.split(',').map(s => s.trim()).filter(Boolean)
            : [],
          related_skills: form.related_skills
            ? form.related_skills.split(',').map(s => s.trim()).filter(Boolean)
            : [],
        }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      router.refresh()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">

      {/* Metadata section */}
      <div className="rounded-xl border p-5 space-y-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Metadata</h3>

        <div>
          <label style={labelStyle}>Nombre</label>
          <input value={form.name} onChange={e => set('name', e.target.value)} style={inputStyle} />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label style={labelStyle}>Tipo</label>
            <select value={form.skill_type} onChange={e => set('skill_type', e.target.value)} style={inputStyle}>
              <option value="">—</option>
              {SKILL_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Categoría</label>
            <select value={form.skill_category} onChange={e => set('skill_category', e.target.value)} style={inputStyle}>
              <option value="">—</option>
              {SKILL_CATS.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Versión</label>
            <input value={form.version} onChange={e => set('version', e.target.value)} style={inputStyle} />
          </div>
        </div>

        <div>
          <label style={labelStyle}>Descripción breve</label>
          <textarea value={form.description} onChange={e => set('description', e.target.value)}
            rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
        </div>
      </div>

      {/* Activation section */}
      <div className="rounded-xl border p-5 space-y-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Activación</h3>
        <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
          Estos campos alimentan el registry en el system prompt del agente.
          El trigger debe describir la situación del cliente, no lo que hace el skill.
        </p>

        <div>
          <label style={labelStyle}>Cuándo activar *</label>
          <textarea value={form.when_to_activate} onChange={e => set('when_to_activate', e.target.value)}
            rows={3} placeholder="Cuando el cliente solicita hablar con un humano, expresa frustración..."
            style={{ ...inputStyle, resize: 'vertical' }} />
        </div>

        <div>
          <label style={labelStyle}>Cuándo NO activar</label>
          <textarea value={form.when_not_to_activate} onChange={e => set('when_not_to_activate', e.target.value)}
            rows={2} placeholder="El cliente solo está haciendo una pregunta general..."
            style={{ ...inputStyle, resize: 'vertical' }} />
        </div>
      </div>

      {/* References section */}
      <div className="rounded-xl border p-5 space-y-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Referencias</h3>

        <div>
          <label style={labelStyle}>Tools que usa <span style={{ fontWeight: 400 }}>(IDs separados por coma)</span></label>
          <input value={form.tools_referenced} onChange={e => set('tools_referenced', e.target.value)}
            placeholder="el-transfer-call, hubspot-crm" style={inputStyle} />
        </div>

        <div>
          <label style={labelStyle}>Skills relacionados <span style={{ fontWeight: 400 }}>(IDs separados por coma)</span></label>
          <input value={form.related_skills} onChange={e => set('related_skills', e.target.value)}
            placeholder="cx-transferencia-llamada, sdr-manejo-objeciones" style={inputStyle} />
        </div>
      </div>

      {/* Docs / content section */}
      <div className="rounded-xl border p-5 space-y-3"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Contenido (SKILL.md)</h3>
          <span className="text-[10px] px-2 py-0.5 rounded"
            style={{ background: 'var(--bg)', color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}>
            Markdown
          </span>
        </div>
        <textarea value={form.docs} onChange={e => set('docs', e.target.value)}
          rows={20} placeholder="## Proceso&#10;&#10;1. Verificar..."
          style={{ ...inputStyle, resize: 'vertical', fontFamily: 'monospace', fontSize: '12px', lineHeight: '1.6' }} />
      </div>

      {error && (
        <div className="text-sm px-4 py-3 rounded-lg"
          style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
          {error}
        </div>
      )}

      <div className="flex items-center gap-3 pb-8">
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: saving ? '#93c5fd' : '#2563eb' }}>
          <Check size={13} />
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <button onClick={() => router.refresh()}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm"
          style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
          <X size={13} /> Cancelar
        </button>
      </div>
    </div>
  )
}
