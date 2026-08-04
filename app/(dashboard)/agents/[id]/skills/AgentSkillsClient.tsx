'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, X, Pencil, Check, Trash2, Search, ChevronRight } from 'lucide-react'

type Skill = {
  id: string; name: string; description: string | null
  skill_type: string | null; skill_category: string | null
  when_to_activate: string | null
}

type AgentSkill = {
  skill_id: string; enabled: boolean; notes: string | null; config: any
  skills: Skill | null
}

type Props = {
  agentId:     string
  agentSkills: AgentSkill[]
  catalog:     Skill[]
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  proceso:        { bg: '#dbeafe', text: '#1e40af' },
  contexto:       { bg: '#dcfce7', text: '#15803d' },
  comportamiento: { bg: '#f3e8ff', text: '#6b21a8' },
  mixto:          { bg: '#fed7aa', text: '#9a3412' },
}

const CAT_COLORS: Record<string, { bg: string; text: string }> = {
  conversacional: { bg: '#eff6ff', text: '#1d4ed8' },
  operacional:    { bg: '#f0fdf4', text: '#15803d' },
  analítico:      { bg: '#faf5ff', text: '#7e22ce' },
  marca:          { bg: '#fff7ed', text: '#c2410c' },
}

export default function AgentSkillsClient({ agentId, agentSkills: initial, catalog }: Props) {
  const [skills,     setSkills]     = useState<AgentSkill[]>(initial)
  const [showPicker, setShowPicker] = useState(false)
  const [pickerQ,    setPickerQ]    = useState('')
  // pending = skill selected in picker, waiting for notes confirmation
  const [pending,    setPending]    = useState<Skill | null>(null)
  const [pendingNote, setPendingNote] = useState('')
  const [editingId,  setEditingId]  = useState<string | null>(null)
  const [saving,     setSaving]     = useState<string | null>(null)
  const [feedback,   setFeedback]   = useState<{ type: 'ok' | 'error'; msg: string } | null>(null)
  const [drafts,     setDrafts]     = useState<Record<string, string>>({})

  const assignedIds = new Set(skills.map(s => s.skill_id))
  const unassigned  = catalog.filter(s => !assignedIds.has(s.id))

  const filteredPicker = useMemo(() => {
    const q = pickerQ.toLowerCase().trim()
    if (!q) return unassigned
    return unassigned.filter(s =>
      s.name.toLowerCase().includes(q) ||
      (s.description ?? '').toLowerCase().includes(q) ||
      (s.when_to_activate ?? '').toLowerCase().includes(q) ||
      (s.skill_category ?? '').toLowerCase().includes(q)
    )
  }, [unassigned, pickerQ])

  const enabled  = skills.filter(s => s.enabled !== false)
  const disabled = skills.filter(s => s.enabled === false)
  const ordered  = [...enabled, ...disabled]

  function toast(type: 'ok' | 'error', msg: string) {
    setFeedback({ type, msg })
    setTimeout(() => setFeedback(null), 3000)
  }

  function selectPending(skill: Skill) {
    setPending(skill)
    setPendingNote('')
  }

  function cancelPending() {
    setPending(null)
    setPendingNote('')
  }

  function startEdit(skill_id: string) {
    const s = skills.find(s => s.skill_id === skill_id)!
    setDrafts(d => ({ ...d, [skill_id]: s.notes ?? '' }))
    setEditingId(skill_id)
  }

  async function saveNotes(skill_id: string) {
    setSaving(skill_id)
    try {
      const res = await fetch(`/api/agents/${agentId}/skills/${skill_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: drafts[skill_id] }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setSkills(ss => ss.map(s => s.skill_id === skill_id ? { ...s, notes: drafts[skill_id] } : s))
      setEditingId(null)
      toast('ok', 'Guardado')
    } catch (e: any) {
      toast('error', e.message)
    } finally {
      setSaving(null)
    }
  }

  async function toggleEnabled(skill_id: string, current: boolean) {
    setSaving(skill_id)
    try {
      await fetch(`/api/agents/${agentId}/skills/${skill_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !current }),
      })
      setSkills(ss => ss.map(s => s.skill_id === skill_id ? { ...s, enabled: !current } : s))
    } finally {
      setSaving(null)
    }
  }

  async function removeSkill(skill_id: string) {
    if (!confirm('¿Remover este skill del agente?')) return
    setSaving(skill_id)
    try {
      const res = await fetch(`/api/agents/${agentId}/skills/${skill_id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error((await res.json()).error)
      setSkills(ss => ss.filter(s => s.skill_id !== skill_id))
      toast('ok', 'Skill removido')
    } catch (e: any) {
      toast('error', e.message)
    } finally {
      setSaving(null)
    }
  }

  async function confirmAdd() {
    if (!pending) return
    setSaving(pending.id)
    try {
      const res = await fetch(`/api/agents/${agentId}/skills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skill_id: pending.id, notes: pendingNote.trim() || null }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setSkills(ss => [...ss, {
        skill_id: pending.id, enabled: true,
        notes: pendingNote.trim() || null, config: null, skills: pending,
      }])
      setPending(null)
      setPendingNote('')
      setShowPicker(false)
      setPickerQ('')
      toast('ok', `${pending.name} agregado`)
    } catch (e: any) {
      toast('error', e.message)
    } finally {
      setSaving(null)
    }
  }

  const inputStyle = {
    display: 'block', width: '100%', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: '6px',
    color: 'var(--text-primary)', padding: '5px 8px', fontSize: '12px', outline: 'none',
  }

  return (
    <div className="p-8 max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Skills</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
            {enabled.length} habilitados · {disabled.length} deshabilitados
          </p>
        </div>
        <div className="flex items-center gap-2">
          {feedback && (
            <span className="text-xs px-2.5 py-1.5 rounded-lg"
              style={{
                background: feedback.type === 'ok' ? '#f0fdf4' : '#fef2f2',
                color:      feedback.type === 'ok' ? '#15803d'  : '#dc2626',
                border:     `1px solid ${feedback.type === 'ok' ? '#bbf7d0' : '#fecaca'}`,
              }}>
              {feedback.type === 'ok' ? '✓' : '⚠'} {feedback.msg}
            </span>
          )}
          <button onClick={() => { setShowPicker(p => !p); setPickerQ(''); cancelPending() }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white"
            style={{ background: '#2563eb' }}>
            <Plus size={13} /> Agregar skill
          </button>
        </div>
      </div>

      {/* Picker */}
      {showPicker && (
        <div className="rounded-xl border overflow-hidden"
          style={{ background: 'var(--surface)', borderColor: pending ? '#2563eb' : 'var(--border)' }}>

          {/* ── Confirm panel (shown when a skill is selected) ── */}
          {pending ? (
            <div className="p-4 space-y-3">
              {/* Selected skill header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button onClick={cancelPending} className="text-xs flex items-center gap-1"
                    style={{ color: 'var(--text-tertiary)' }}>
                    ← volver
                  </button>
                  <span style={{ color: 'var(--border)' }}>|</span>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {pending.name}
                  </span>
                  {pending.skill_type && (() => {
                    const tc = TYPE_COLORS[pending.skill_type] ?? { bg: '#f3f4f6', text: '#6b7280' }
                    return (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                        style={{ background: tc.bg, color: tc.text }}>{pending.skill_type}</span>
                    )
                  })()}
                </div>
                <button onClick={() => { setShowPicker(false); cancelPending() }}
                  style={{ color: 'var(--text-tertiary)' }}>
                  <X size={14} />
                </button>
              </div>

              {/* when_to_activate as context */}
              {pending.when_to_activate && (
                <div className="text-xs px-3 py-2 rounded-lg"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <span style={{ color: 'var(--text-tertiary)' }}>Activar por defecto: </span>
                  {pending.when_to_activate}
                </div>
              )}

              {/* Notes field */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5"
                  style={{ color: 'var(--text-tertiary)' }}>
                  Notas para este agente <span style={{ fontWeight: 400 }}>(opcional)</span>
                </label>
                <textarea
                  autoFocus
                  value={pendingNote}
                  onChange={e => setPendingNote(e.target.value)}
                  rows={3}
                  placeholder="Ej: Usar este skill únicamente cuando el cliente esté en el flujo de cotización activo..."
                  style={{ ...inputStyle, resize: 'vertical' }}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) confirmAdd() }}
                />
                <p className="text-[10px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                  ⌘↵ para confirmar
                </p>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2">
                <button onClick={cancelPending}
                  className="px-3 py-1.5 rounded-lg text-sm"
                  style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  Cancelar
                </button>
                <button onClick={confirmAdd} disabled={saving === pending.id}
                  className="px-4 py-1.5 rounded-lg text-sm font-medium text-white flex items-center gap-1.5"
                  style={{ background: saving === pending.id ? '#93c5fd' : '#2563eb' }}>
                  <Check size={13} />
                  {saving === pending.id ? 'Agregando…' : 'Confirmar y agregar'}
                </button>
              </div>
            </div>
          ) : (
            /* ── Skill list ── */
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Catálogo — {unassigned.length} disponibles
                </p>
                <button onClick={() => setShowPicker(false)} style={{ color: 'var(--text-tertiary)' }}>
                  <X size={14} />
                </button>
              </div>

              {unassigned.length > 3 && (
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-tertiary)' }} />
                  <input
                    value={pickerQ}
                    onChange={e => setPickerQ(e.target.value)}
                    placeholder="Filtrar skills..."
                    className="w-full pl-8 pr-8 py-1.5 rounded-lg text-xs outline-none"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                  />
                  {pickerQ && (
                    <button onClick={() => setPickerQ('')} className="absolute right-2.5 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--text-tertiary)' }}>
                      <X size={12} />
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-1.5 max-h-72 overflow-y-auto">
                {filteredPicker.length === 0 ? (
                  <p className="text-xs text-center py-4" style={{ color: 'var(--text-tertiary)' }}>
                    {pickerQ ? 'Sin coincidencias.' : 'Todos los skills ya están asignados.'}
                  </p>
                ) : filteredPicker.map(s => {
                    const tc = TYPE_COLORS[s.skill_type ?? ''] ?? { bg: '#f3f4f6', text: '#6b7280' }
                    return (
                      <button key={s.id} onClick={() => selectPending(s)}
                        className="w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors hover:border-blue-200"
                        style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{s.name}</span>
                            {s.skill_type && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                                style={{ background: tc.bg, color: tc.text }}>{s.skill_type}</span>
                            )}
                          </div>
                          {s.when_to_activate && (
                            <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                              {s.when_to_activate}
                            </p>
                          )}
                        </div>
                        <ChevronRight size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                      </button>
                    )
                  })
                }
              </div>
            </div>
          )}
        </div>
      )}

      {/* Skill list */}
      {ordered.length === 0 ? (
        <div className="rounded-xl p-10 border text-sm text-center"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
          Sin skills configurados — usá "Agregar skill" para asignar del catálogo.
        </div>
      ) : (
        <div className="space-y-3">
          {ordered.map(as => {
            const skill    = as.skills ?? {} as any
            const isEnabled = as.enabled !== false
            const isEditing = editingId === as.skill_id
            const isSaving  = saving === as.skill_id
            const tc  = TYPE_COLORS[skill.skill_type ?? ''] ?? { bg: '#f3f4f6', text: '#6b7280' }
            const cc  = CAT_COLORS[skill.skill_category ?? ''] ?? { bg: '#f3f4f6', text: '#6b7280' }

            return (
              <div key={as.skill_id} className="rounded-xl border p-5 space-y-3"
                style={{
                  background: 'var(--surface)',
                  borderColor: isEditing ? '#2563eb' : 'var(--border)',
                  opacity: isEnabled ? 1 : 0.6,
                }}>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link href={`/skills/${as.skill_id}`}
                      className="font-semibold text-sm hover:underline"
                      style={{ color: 'var(--text-primary)' }}>
                      {skill.name ?? as.skill_id}
                    </Link>
                    {skill.skill_type && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                        style={{ background: tc.bg, color: tc.text }}>{skill.skill_type}</span>
                    )}
                    {skill.skill_category && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full"
                        style={{ background: cc.bg, color: cc.text }}>{skill.skill_category}</span>
                    )}
                    {!isEnabled && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full"
                        style={{ background: '#fee2e2', color: '#dc2626' }}>deshabilitado</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button onClick={() => toggleEnabled(as.skill_id, isEnabled)} disabled={!!isSaving}
                      className="text-xs px-2.5 py-1 rounded-lg"
                      style={{
                        background: isEnabled ? '#dcfce7' : '#f3f4f6',
                        color:      isEnabled ? '#15803d' : '#6b7280',
                        border: '1px solid transparent',
                      }}>
                      {isEnabled ? 'habilitado' : 'deshabilitado'}
                    </button>

                    {isEditing ? (
                      <>
                        <button onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg"
                          style={{ border: '1px solid var(--border)', color: 'var(--text-tertiary)' }}>
                          <X size={12} />
                        </button>
                        <button onClick={() => saveNotes(as.skill_id)} disabled={!!isSaving}
                          className="p-1.5 rounded-lg text-white" style={{ background: '#2563eb' }}>
                          <Check size={12} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEdit(as.skill_id)}
                          className="p-1.5 rounded-lg"
                          style={{ border: '1px solid var(--border)', color: 'var(--text-tertiary)' }}>
                          <Pencil size={12} />
                        </button>
                        <button onClick={() => removeSkill(as.skill_id)}
                          className="p-1.5 rounded-lg"
                          style={{ border: '1px solid var(--border)', color: '#ef4444' }}>
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {skill.when_to_activate && !isEditing && (
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span style={{ color: 'var(--text-tertiary)' }}>Activar: </span>
                    {skill.when_to_activate}
                  </p>
                )}

                {isEditing ? (
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1"
                      style={{ color: 'var(--text-tertiary)' }}>
                      Notas — contexto específico para este agente
                    </label>
                    <textarea value={drafts[as.skill_id] ?? ''} rows={3}
                      onChange={e => setDrafts(d => ({ ...d, [as.skill_id]: e.target.value }))}
                      placeholder="Usá este skill cuando el cliente esté en flujo de cotización..."
                      style={{ ...inputStyle, resize: 'vertical' }} />
                  </div>
                ) : as.notes ? (
                  <div className="text-xs px-3 py-2 rounded-lg flex gap-1.5"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    <span style={{ color: 'var(--text-tertiary)' }}>📝</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{as.notes}</span>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
