'use client'

import { useState, useMemo } from 'react'
import { Plus, X, Pencil, Check, Trash2, Search, ChevronRight } from 'lucide-react'

type Tool = {
  id: string; name: string; description: string | null
  tool_type: string | null; category: string | null; provider: string | null
  scopes_available: string[] | null
}

type AgentTool = {
  tool_id: string; notes: string | null; is_active: boolean
  scopes_granted: string[]; config_override: any
  tools: Tool | null
}

type Props = {
  agentId:    string
  agentTools: AgentTool[]
  catalog:    Tool[]
}

const TYPE_STYLE: Record<string, { bg: string; text: string }> = {
  'acción':      { bg: '#eff6ff', text: '#1d4ed8' },
  'integración': { bg: '#faf5ff', text: '#7e22ce' },
  'consulta':    { bg: '#f0fdf4', text: '#15803d' },
  'native':      { bg: '#fff7ed', text: '#c2410c' },
}

const PROVIDER_COLORS: Record<string, string> = {
  elevenlabs: '#6366f1',
  anthropic:  '#d97706',
  google:     '#2563eb',
  dataforseo: '#7c3aed',
  hubspot:    '#ea580c',
  asana:      '#ec4899',
  langfuse:   '#0891b2',
  modal:      '#374151',
}

export default function AgentToolsClient({ agentId, agentTools: initial, catalog }: Props) {
  const [tools,       setTools]      = useState<AgentTool[]>(initial)
  const [showPicker,  setShowPicker] = useState(false)
  const [pickerQ,     setPickerQ]    = useState('')
  const [pending,     setPending]    = useState<Tool | null>(null)
  const [pendingNote, setPendingNote] = useState('')
  const [editingId,   setEditingId]  = useState<string | null>(null)
  const [saving,      setSaving]     = useState<string | null>(null)
  const [feedback,    setFeedback]   = useState<{ type: 'ok' | 'error'; msg: string } | null>(null)
  const [drafts,      setDrafts]     = useState<Record<string, { notes: string; scopes: string }>>({})

  const assignedIds = new Set(tools.map(t => t.tool_id))
  const unassigned  = catalog.filter(t => !assignedIds.has(t.id))

  const filteredPicker = useMemo(() => {
    const q = pickerQ.toLowerCase().trim()
    if (!q) return unassigned
    return unassigned.filter(t =>
      t.name.toLowerCase().includes(q) ||
      (t.description ?? '').toLowerCase().includes(q) ||
      (t.provider ?? '').toLowerCase().includes(q) ||
      (t.category ?? '').toLowerCase().includes(q)
    )
  }, [unassigned, pickerQ])

  const active   = tools.filter(t => t.is_active !== false)
  const inactive = tools.filter(t => t.is_active === false)
  const ordered  = [...active, ...inactive]

  function toast(type: 'ok' | 'error', msg: string) {
    setFeedback({ type, msg })
    setTimeout(() => setFeedback(null), 3000)
  }

  function selectPending(tool: Tool) {
    setPending(tool)
    setPendingNote('')
  }

  function cancelPending() {
    setPending(null)
    setPendingNote('')
  }

  function startEdit(tool_id: string) {
    const t = tools.find(t => t.tool_id === tool_id)!
    setDrafts(d => ({ ...d, [tool_id]: { notes: t.notes ?? '', scopes: (t.scopes_granted ?? []).join(', ') } }))
    setEditingId(tool_id)
  }

  async function saveEdit(tool_id: string) {
    setSaving(tool_id)
    const draft = drafts[tool_id]
    const scopes_granted = draft.scopes.split(',').map(s => s.trim()).filter(Boolean)
    try {
      const res = await fetch(`/api/agents/${agentId}/tools/${tool_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: draft.notes, scopes_granted }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setTools(ts => ts.map(t => t.tool_id === tool_id ? { ...t, notes: draft.notes, scopes_granted } : t))
      setEditingId(null)
      toast('ok', 'Guardado')
    } catch (e: any) {
      toast('error', e.message)
    } finally {
      setSaving(null)
    }
  }

  async function toggleActive(tool_id: string, current: boolean) {
    setSaving(tool_id)
    try {
      await fetch(`/api/agents/${agentId}/tools/${tool_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !current }),
      })
      setTools(ts => ts.map(t => t.tool_id === tool_id ? { ...t, is_active: !current } : t))
    } finally {
      setSaving(null)
    }
  }

  async function removeTool(tool_id: string) {
    if (!confirm('¿Remover este tool del agente?')) return
    setSaving(tool_id)
    try {
      const res = await fetch(`/api/agents/${agentId}/tools/${tool_id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error((await res.json()).error)
      setTools(ts => ts.filter(t => t.tool_id !== tool_id))
      toast('ok', 'Tool removido')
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
      const res = await fetch(`/api/agents/${agentId}/tools`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool_id: pending.id, notes: pendingNote.trim() || null }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setTools(ts => [...ts, {
        tool_id: pending.id, notes: pendingNote.trim() || null, is_active: true,
        scopes_granted: [], config_override: null, tools: pending,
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
    background: 'var(--bg)', border: '1px solid var(--border)',
    borderRadius: '6px', color: 'var(--text-primary)',
    padding: '5px 8px', fontSize: '12px', outline: 'none', width: '100%',
  }

  return (
    <div className="p-8 max-w-4xl space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Tools &amp; permisos
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
            {active.length} activas · {inactive.length} inactivas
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
          <button
            onClick={() => { setShowPicker(p => !p); setPickerQ(''); cancelPending() }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: '#2563eb', color: 'white' }}
          >
            <Plus size={13} /> Agregar tool
          </button>
        </div>
      </div>

      {/* Picker */}
      {showPicker && (
        <div className="rounded-xl border overflow-hidden"
          style={{ background: 'var(--surface)', borderColor: pending ? '#2563eb' : 'var(--border)' }}>

          {/* ── Confirm panel ── */}
          {pending ? (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button onClick={cancelPending} className="text-xs"
                    style={{ color: 'var(--text-tertiary)' }}>
                    ← volver
                  </button>
                  <span style={{ color: 'var(--border)' }}>|</span>
                  <div className="flex items-center gap-2">
                    {pending.provider && (
                      <span className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: PROVIDER_COLORS[pending.provider] ?? '#9ca3af' }} />
                    )}
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {pending.name}
                    </span>
                    {pending.tool_type && (() => {
                      const ts = TYPE_STYLE[pending.tool_type] ?? { bg: '#f3f4f6', text: '#6b7280' }
                      return (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                          style={{ background: ts.bg, color: ts.text }}>{pending.tool_type}</span>
                      )
                    })()}
                  </div>
                </div>
                <button onClick={() => { setShowPicker(false); cancelPending() }}
                  style={{ color: 'var(--text-tertiary)' }}>
                  <X size={14} />
                </button>
              </div>

              {pending.description && (
                <div className="text-xs px-3 py-2 rounded-lg"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  {pending.description}
                </div>
              )}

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
                  placeholder="Ej: Usar este tool para consultar el estado de pólizas activas del cliente..."
                  style={{ ...inputStyle, resize: 'vertical' }}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) confirmAdd() }}
                />
                <p className="text-[10px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                  ⌘↵ para confirmar
                </p>
              </div>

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
            /* ── Tool list ── */
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Catálogo — {unassigned.length} tools disponibles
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
                    placeholder="Filtrar tools..."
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
                    {pickerQ ? 'Sin coincidencias.' : 'Todos los tools del catálogo ya están asignados.'}
                  </p>
                ) : filteredPicker.map(t => {
                    const ts = TYPE_STYLE[t.tool_type ?? ''] ?? { bg: '#f3f4f6', text: '#6b7280' }
                    const providerColor = PROVIDER_COLORS[t.provider ?? ''] ?? '#9ca3af'
                    return (
                      <button key={t.id} onClick={() => selectPending(t)}
                        className="w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors hover:border-blue-200"
                        style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                        <div className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ background: providerColor }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{t.name}</span>
                            {t.tool_type && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                                style={{ background: ts.bg, color: ts.text }}>{t.tool_type}</span>
                            )}
                            {t.provider && (
                              <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>{t.provider}</span>
                            )}
                          </div>
                          {t.description && (
                            <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{t.description}</p>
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

      {/* Tool list */}
      {ordered.length === 0 ? (
        <div className="rounded-xl p-10 border text-sm text-center"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
          Sin tools configurados — usá "Agregar tool" para asignar del catálogo.
        </div>
      ) : (
        <div className="space-y-3">
          {ordered.map(at => {
            const tool     = at.tools ?? {} as any
            const isActive = at.is_active !== false
            const isEditing = editingId === at.tool_id
            const isSaving  = saving === at.tool_id
            const ts = TYPE_STYLE[tool.tool_type ?? ''] ?? { bg: '#f3f4f6', text: '#6b7280' }
            const draft = drafts[at.tool_id]

            return (
              <div key={at.tool_id} className="rounded-xl border p-5 space-y-3"
                style={{
                  background: 'var(--surface)',
                  borderColor: isEditing ? '#2563eb' : 'var(--border)',
                  opacity: isActive ? 1 : 0.6,
                }}>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                      {tool.name ?? at.tool_id}
                    </span>
                    {tool.tool_type && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{ background: ts.bg, color: ts.text }}>{tool.tool_type}</span>
                    )}
                    {tool.provider && (
                      <span className="text-[10px] flex items-center gap-1" style={{ color: 'var(--text-tertiary)' }}>
                        <span className="w-1.5 h-1.5 rounded-full"
                          style={{ background: PROVIDER_COLORS[tool.provider] ?? '#9ca3af' }} />
                        {tool.provider}
                      </span>
                    )}
                    {!isActive && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{ background: '#fee2e2', color: '#dc2626' }}>inactiva</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button onClick={() => toggleActive(at.tool_id, isActive)} disabled={!!isSaving}
                      className="text-xs px-2.5 py-1 rounded-lg transition-colors"
                      style={{
                        background: isActive ? '#dcfce7' : '#f3f4f6',
                        color:      isActive ? '#15803d' : '#6b7280',
                        border: '1px solid transparent',
                      }}>
                      {isActive ? 'activo' : 'inactivo'}
                    </button>

                    {isEditing ? (
                      <>
                        <button onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg"
                          style={{ border: '1px solid var(--border)', color: 'var(--text-tertiary)' }}>
                          <X size={12} />
                        </button>
                        <button onClick={() => saveEdit(at.tool_id)} disabled={!!isSaving}
                          className="p-1.5 rounded-lg text-white"
                          style={{ background: '#2563eb' }}>
                          <Check size={12} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEdit(at.tool_id)}
                          className="p-1.5 rounded-lg"
                          style={{ border: '1px solid var(--border)', color: 'var(--text-tertiary)' }}>
                          <Pencil size={12} />
                        </button>
                        <button onClick={() => removeTool(at.tool_id)}
                          className="p-1.5 rounded-lg"
                          style={{ border: '1px solid var(--border)', color: '#ef4444' }}>
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {tool.description && (
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{tool.description}</p>
                )}

                {isEditing ? (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1"
                        style={{ color: 'var(--text-tertiary)' }}>
                        Notas — cuándo y cómo usarlo en este agente
                      </label>
                      <textarea value={draft?.notes ?? ''} rows={3}
                        onChange={e => setDrafts(d => ({ ...d, [at.tool_id]: { ...d[at.tool_id], notes: e.target.value } }))}
                        placeholder="Usá este tool cuando el cliente pregunte por información de su póliza..."
                        style={{ ...inputStyle, resize: 'vertical' }} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1"
                        style={{ color: 'var(--text-tertiary)' }}>
                        Scopes concedidos <span style={{ fontWeight: 400 }}>
                          (disponibles: {(tool.scopes_available ?? []).join(', ') || 'ninguno'})
                        </span>
                      </label>
                      <input value={draft?.scopes ?? ''}
                        onChange={e => setDrafts(d => ({ ...d, [at.tool_id]: { ...d[at.tool_id], scopes: e.target.value } }))}
                        placeholder="read:policies, write:notes"
                        style={inputStyle} />
                    </div>
                  </div>
                ) : (
                  <>
                    {at.notes && (
                      <div className="text-xs px-3 py-2 rounded-lg flex gap-1.5"
                        style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                        <span style={{ color: 'var(--text-tertiary)' }}>📝</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{at.notes}</span>
                      </div>
                    )}
                    {(at.scopes_granted?.length ?? 0) > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {at.scopes_granted.map(s => (
                          <span key={s} className="text-[11px] font-mono px-2 py-0.5 rounded"
                            style={{ background: '#dcfce7', color: '#15803d' }}>{s}</span>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
