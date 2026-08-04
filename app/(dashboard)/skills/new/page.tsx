'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

const SKILL_TYPES = ['proceso', 'contexto', 'comportamiento', 'mixto']
const SKILL_CATS  = ['conversacional', 'operacional', 'analítico', 'marca']

export default function NewSkillPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState<string | null>(null)

  const [form, setForm] = useState({
    id: '', name: '', description: '',
    skill_type: 'proceso', skill_category: 'operacional',
    when_to_activate: '', when_not_to_activate: '',
    version: '1.0', docs: '',
    tools_referenced: '', related_skills: '',
  })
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id:                   form.id.trim(),
          name:                 form.name.trim(),
          description:          form.description.trim() || null,
          skill_type:           form.skill_type || null,
          skill_category:       form.skill_category || null,
          when_to_activate:     form.when_to_activate.trim() || null,
          when_not_to_activate: form.when_not_to_activate.trim() || null,
          version:              form.version.trim() || '1.0',
          docs:                 form.docs.trim() || null,
          tools_referenced: form.tools_referenced
            ? form.tools_referenced.split(',').map(s => s.trim()).filter(Boolean)
            : [],
          related_skills: form.related_skills
            ? form.related_skills.split(',').map(s => s.trim()).filter(Boolean)
            : [],
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al crear skill')
      router.push(`/skills/${form.id.trim()}`)
    } catch (e: any) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <div className="p-8 max-w-2xl">
      <Link href="/skills" className="inline-flex items-center gap-1.5 text-xs mb-4"
        style={{ color: 'var(--text-tertiary)' }}>
        <ArrowLeft size={11} /> Skills
      </Link>
      <h1 className="text-xl font-semibold mb-6" style={{ color: 'var(--text-primary)' }}>Nuevo skill</h1>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Identity */}
        <div className="rounded-xl border p-5 space-y-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Identidad</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label style={labelStyle}>ID (slug) *</label>
              <input required value={form.id} onChange={e => set('id', e.target.value)}
                placeholder="cx-transferencia-llamada" pattern="^[a-z0-9_-]+$"
                title="Sólo minúsculas, números, guiones y guiones bajos"
                style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Nombre *</label>
              <input required value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="Manejo de transferencia de llamada" style={inputStyle} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label style={labelStyle}>Tipo</label>
              <select value={form.skill_type} onChange={e => set('skill_type', e.target.value)} style={inputStyle}>
                {SKILL_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Categoría</label>
              <select value={form.skill_category} onChange={e => set('skill_category', e.target.value)} style={inputStyle}>
                {SKILL_CATS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Versión</label>
              <input value={form.version} onChange={e => set('version', e.target.value)}
                placeholder="1.0" style={inputStyle} />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Descripción breve</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={2} placeholder="Protocolo para ejecutar una transferencia de llamada..."
              style={{ ...inputStyle, resize: 'vertical' }} />
          </div>
        </div>

        {/* Activation */}
        <div className="rounded-xl border p-5 space-y-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Activación</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
              Estos campos alimentan el registry del system prompt. Describí la situación del cliente, no lo que hace el skill.
            </p>
          </div>

          <div>
            <label style={labelStyle}>Cuándo activar *</label>
            <textarea required value={form.when_to_activate} onChange={e => set('when_to_activate', e.target.value)}
              rows={3} placeholder="Cuando el cliente solicita hablar con un humano..."
              style={{ ...inputStyle, resize: 'vertical' }} />
          </div>

          <div>
            <label style={labelStyle}>Cuándo NO activar</label>
            <textarea value={form.when_not_to_activate} onChange={e => set('when_not_to_activate', e.target.value)}
              rows={2} placeholder="El cliente solo está haciendo una pregunta general..."
              style={{ ...inputStyle, resize: 'vertical' }} />
          </div>
        </div>

        {/* References */}
        <div className="rounded-xl border p-5 space-y-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Referencias</h2>
          <div>
            <label style={labelStyle}>Tools que usa <span style={{ fontWeight: 400 }}>(IDs separados por coma)</span></label>
            <input value={form.tools_referenced} onChange={e => set('tools_referenced', e.target.value)}
              placeholder="el-transfer-call, hubspot-crm" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Skills relacionados <span style={{ fontWeight: 400 }}>(IDs separados por coma)</span></label>
            <input value={form.related_skills} onChange={e => set('related_skills', e.target.value)}
              placeholder="sdr-manejo-objeciones" style={inputStyle} />
          </div>
        </div>

        {/* Docs */}
        <div className="rounded-xl border p-5 space-y-3"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Contenido (SKILL.md)</h2>
            <span className="text-[10px] px-2 py-0.5 rounded"
              style={{ background: 'var(--bg)', color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}>
              Markdown · opcional al crear
            </span>
          </div>
          <textarea value={form.docs} onChange={e => set('docs', e.target.value)}
            rows={12} placeholder="## Proceso&#10;&#10;1. ..."
            style={{ ...inputStyle, resize: 'vertical', fontFamily: 'monospace', fontSize: '12px', lineHeight: '1.6' }} />
        </div>

        {error && (
          <div className="text-sm px-4 py-3 rounded-lg"
            style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
            {error}
          </div>
        )}

        <div className="flex items-center gap-3 pb-8">
          <button type="submit" disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white"
            style={{ background: saving ? '#93c5fd' : '#2563eb' }}>
            {saving ? 'Creando…' : 'Crear skill'}
          </button>
          <Link href="/skills" className="text-sm" style={{ color: 'var(--text-secondary)' }}>Cancelar</Link>
        </div>
      </form>
    </div>
  )
}
