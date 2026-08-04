'use client'

import { useState } from 'react'
import { Plus, X, Pencil, Check, Trash2, Calendar, Clock, ChevronDown, Play, Loader2 } from 'lucide-react'

type Schedule = {
  id: string
  agent_id: string
  name: string
  description: string | null
  cron_expression: string
  prompt: string
  channel: string | null
  channel_config: Record<string, unknown>
  enabled: boolean
  last_run_at: string | null
  next_run_at: string | null
  last_status: string | null
  run_count: number
  created_at: string
}

type Props = { agentId: string; schedules: Schedule[] }

const CRON_PRESETS = [
  { label: 'Cada 30 min',  value: '*/30 * * * *' },
  { label: 'Cada hora',    value: '0 * * * *'    },
  { label: 'Cada 4 horas', value: '0 */4 * * *'  },
  { label: 'Diario 9am',   value: '0 9 * * *'    },
  { label: 'Diario 6pm',   value: '0 18 * * *'   },
  { label: 'Lunes 9am',    value: '0 9 * * 1'    },
  { label: 'Custom',       value: 'custom'        },
]

const CHANNELS = [
  { value: '',         label: 'Sin canal (solo log)' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'slack',    label: 'Slack' },
  { value: 'webhook',  label: 'Webhook' },
]

const STATUS_STYLE: Record<string, { bg: string; text: string }> = {
  ok:    { bg: '#f0fdf4', text: '#15803d' },
  alert: { bg: '#fffbeb', text: '#b45309' },
  error: { bg: '#fef2f2', text: '#dc2626' },
}

function timeAgo(iso: string) {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (secs < 60)    return 'ahora'
  if (secs < 3600)  return `hace ${Math.floor(secs / 60)}m`
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)}h`
  return `hace ${Math.floor(secs / 86400)}d`
}

const BLANK = {
  name: '', description: '', cron_expression: '', cronPreset: '0 * * * *',
  prompt: '', channel: '', enabled: true,
}

export default function AgentSchedulesClient({ agentId, schedules: initial }: Props) {
  const [schedules, setSchedules] = useState<Schedule[]>(initial)
  const [showNew,   setShowNew]   = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving,    setSaving]    = useState(false)
  const [deleting,  setDeleting]  = useState<string | null>(null)
  const [running,   setRunning]   = useState<string | null>(null)
  const [runResult, setRunResult] = useState<{ id: string; output: string } | null>(null)
  const [feedback,  setFeedback]  = useState<{ type: 'ok' | 'error'; msg: string } | null>(null)
  const [form,      setForm]      = useState({ ...BLANK })

  function toast(type: 'ok' | 'error', msg: string) {
    setFeedback({ type, msg })
    setTimeout(() => setFeedback(null), 3500)
  }

  function setField(key: string, value: string | boolean) {
    setForm(f => ({ ...f, [key]: value }))
  }

  function openNew() {
    setForm({ ...BLANK })
    setEditingId(null)
    setShowNew(true)
  }

  function openEdit(s: Schedule) {
    const preset = CRON_PRESETS.find(p => p.value === s.cron_expression && p.value !== 'custom')
    setForm({
      name: s.name,
      description: s.description ?? '',
      cron_expression: s.cron_expression,
      cronPreset: preset ? s.cron_expression : 'custom',
      prompt: s.prompt,
      channel: s.channel ?? '',
      enabled: s.enabled,
    })
    setEditingId(s.id)
    setShowNew(true)
  }

  function cancelForm() {
    setShowNew(false)
    setEditingId(null)
    setForm({ ...BLANK })
  }

  function handlePreset(value: string) {
    setField('cronPreset', value)
    if (value !== 'custom') setField('cron_expression', value)
  }

  const cronValue = form.cronPreset === 'custom' ? form.cron_expression : form.cronPreset

  async function handleSubmit() {
    if (!form.name.trim())          return toast('error', 'El nombre es requerido')
    if (!cronValue.trim())          return toast('error', 'El cron es requerido')
    if (!form.prompt.trim())        return toast('error', 'El prompt es requerido')

    setSaving(true)
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        cron_expression: cronValue.trim(),
        prompt: form.prompt.trim(),
        channel: form.channel || null,
        enabled: form.enabled,
      }

      if (editingId) {
        // PATCH
        const res = await fetch(`/api/agents/${agentId}/schedules/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error((await res.json()).error)
        const updated = await res.json()
        setSchedules(ss => ss.map(s => s.id === editingId ? updated : s))
        toast('ok', 'Schedule actualizado')
      } else {
        // POST
        const res = await fetch(`/api/agents/${agentId}/schedules`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error((await res.json()).error)
        const created = await res.json()
        setSchedules(ss => [...ss, created])
        toast('ok', 'Schedule creado')
      }
      cancelForm()
    } catch (e: any) {
      toast('error', e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`¿Eliminar "${name}"?`)) return
    setDeleting(id)
    try {
      const res = await fetch(`/api/agents/${agentId}/schedules/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error((await res.json()).error)
      setSchedules(ss => ss.filter(s => s.id !== id))
      toast('ok', 'Schedule eliminado')
    } catch (e: any) {
      toast('error', e.message)
    } finally {
      setDeleting(null)
    }
  }

  async function handleRun(id: string, name: string) {
    setRunning(id)
    setRunResult(null)
    try {
      const res = await fetch(`/api/agents/${agentId}/schedules/${id}/run`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      // Update last_run_at + last_status in local state
      setSchedules(ss => ss.map(s => s.id === id
        ? { ...s, last_run_at: new Date().toISOString(), last_status: 'ok' }
        : s))
      setRunResult({ id, output: json.payload ? `Dry-run OK — modelo: ${json.payload.model}` : 'Ejecutado' })
      toast('ok', `"${name}" ejecutado`)
    } catch (e: any) {
      toast('error', e.message)
    } finally {
      setRunning(null)
    }
  }

  async function handleToggle(id: string, current: boolean) {
    try {
      const res = await fetch(`/api/agents/${agentId}/schedules/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !current }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setSchedules(ss => ss.map(s => s.id === id ? { ...s, enabled: !current } : s))
    } catch (e: any) {
      toast('error', e.message)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: '8px',
    color: 'var(--text-primary)', padding: '7px 10px',
    fontSize: '13px', outline: 'none',
  }

  return (
    <div className="p-8 max-w-4xl space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Scheduled Tasks
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
            Tareas adicionales que se disparan por cron — el heartbeat va en Identity.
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
          {!showNew && (
            <button onClick={openNew}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white"
              style={{ background: '#2563eb' }}>
              <Plus size={13} /> Nueva tarea
            </button>
          )}
        </div>
      </div>

      {/* Form (create or edit) */}
      {showNew && (
        <div className="rounded-xl border p-5 space-y-4"
          style={{ background: 'var(--surface)', borderColor: '#2563eb' }}>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {editingId ? 'Editar tarea' : 'Nueva tarea programada'}
            </h3>
            <button onClick={cancelForm} style={{ color: 'var(--text-tertiary)' }}>
              <X size={14} />
            </button>
          </div>

          {/* Name + description */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--text-tertiary)' }}>
                Nombre *
              </label>
              <input value={form.name} onChange={e => setField('name', e.target.value)}
                placeholder="Ej: Reporte semanal clientes" style={inputStyle} />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--text-tertiary)' }}>
                Descripción
              </label>
              <input value={form.description} onChange={e => setField('description', e.target.value)}
                placeholder="Para qué sirve esta tarea..." style={inputStyle} />
            </div>
          </div>

          {/* Cron */}
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--text-tertiary)' }}>
              Frecuencia *
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {CRON_PRESETS.map(p => (
                <button key={p.value}
                  onClick={() => handlePreset(p.value)}
                  className="text-xs px-3 py-1 rounded-full transition-all"
                  style={{
                    background: form.cronPreset === p.value ? '#eff6ff' : 'var(--bg)',
                    color:      form.cronPreset === p.value ? '#1d4ed8' : 'var(--text-tertiary)',
                    border:     `1px solid ${form.cronPreset === p.value ? '#bfdbfe' : 'var(--border)'}`,
                  }}>
                  {p.label}
                </button>
              ))}
            </div>
            {form.cronPreset === 'custom' && (
              <input value={form.cron_expression}
                onChange={e => setField('cron_expression', e.target.value)}
                placeholder="*/15 * * * *" style={{ ...inputStyle, fontFamily: 'monospace' }} />
            )}
            {cronValue && form.cronPreset !== 'custom' && (
              <code className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                {cronValue}
              </code>
            )}
          </div>

          {/* Prompt */}
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--text-tertiary)' }}>
              Prompt *
            </label>
            <textarea value={form.prompt} rows={4}
              onChange={e => setField('prompt', e.target.value)}
              placeholder="Instrucción que recibe el agente cuando se dispara esta tarea. Ej: Genera un resumen de los clientes que tuvieron interacciones esta semana y envíalo al canal de Slack."
              style={{ ...inputStyle, resize: 'vertical' }} />
          </div>

          {/* Channel + enabled */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--text-tertiary)' }}>
                Canal de salida
              </label>
              <div className="relative">
                <select value={form.channel} onChange={e => setField('channel', e.target.value)}
                  style={{ ...inputStyle, appearance: 'none', paddingRight: '28px' }}>
                  {CHANNELS.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-tertiary)' }} />
              </div>
            </div>
            <div className="flex flex-col justify-end">
              <button onClick={() => setField('enabled', !form.enabled)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm self-start"
                style={{
                  background: form.enabled ? '#dcfce7' : '#f3f4f6',
                  color:      form.enabled ? '#15803d' : '#6b7280',
                  border: '1px solid transparent',
                }}>
                <span className={`w-3 h-3 rounded-full ${form.enabled ? 'bg-green-500' : 'bg-gray-400'}`} />
                {form.enabled ? 'Habilitada' : 'Deshabilitada'}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={cancelForm}
              className="px-4 py-1.5 rounded-lg text-sm"
              style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
              Cancelar
            </button>
            <button onClick={handleSubmit} disabled={saving}
              className="px-4 py-1.5 rounded-lg text-sm font-medium text-white flex items-center gap-1.5"
              style={{ background: saving ? '#93c5fd' : '#2563eb' }}>
              <Check size={13} />
              {saving ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </div>
      )}

      {/* Schedule list */}
      {schedules.length === 0 && !showNew ? (
        <div className="rounded-xl p-10 border text-sm text-center"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
          Sin tareas programadas — creá una con "+ Nueva tarea".
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map(s => {
            const st = s.last_status ? STATUS_STYLE[s.last_status] : null
            return (
              <div key={s.id} className="rounded-xl border p-5"
                style={{ background: 'var(--surface)', borderColor: 'var(--border)', opacity: s.enabled ? 1 : 0.65 }}>

                {/* Row 1: name + actions */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Calendar size={13} style={{ color: '#6366f1', flexShrink: 0 }} />
                      <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                        {s.name}
                      </span>
                      {!s.enabled && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full"
                          style={{ background: '#f3f4f6', color: '#6b7280' }}>pausada</span>
                      )}
                      {st && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full"
                          style={{ background: st.bg, color: st.text }}>{s.last_status}</span>
                      )}
                    </div>
                    {s.description && (
                      <p className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>
                        {s.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                      <span className="flex items-center gap-1">
                        <Clock size={10} />
                        <code>{s.cron_expression}</code>
                      </span>
                      {s.channel && <span>→ {s.channel}</span>}
                      {s.last_run_at && <span>último run {timeAgo(s.last_run_at)}</span>}
                      {s.run_count > 0 && <span>{s.run_count} ejecuciones</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button onClick={() => handleToggle(s.id, s.enabled)}
                      className="text-xs px-2.5 py-1 rounded-lg"
                      style={{
                        background: s.enabled ? '#dcfce7' : '#f3f4f6',
                        color:      s.enabled ? '#15803d' : '#6b7280',
                        border: '1px solid transparent',
                      }}>
                      {s.enabled ? 'activa' : 'pausada'}
                    </button>
                    <button onClick={() => handleRun(s.id, s.name)} disabled={running === s.id}
                      title="Ejecutar ahora"
                      className="p-1.5 rounded-lg flex items-center"
                      style={{ border: '1px solid #bbf7d0', color: '#15803d', background: '#f0fdf4' }}>
                      {running === s.id ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                    </button>
                    <button onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg"
                      style={{ border: '1px solid var(--border)', color: 'var(--text-tertiary)' }}>
                      <Pencil size={12} />
                    </button>
                    <button onClick={() => handleDelete(s.id, s.name)} disabled={deleting === s.id}
                      className="p-1.5 rounded-lg"
                      style={{ border: '1px solid var(--border)', color: '#ef4444' }}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {/* Prompt preview */}
                <div className="mt-3 px-3 py-2 rounded-lg text-xs"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <span style={{ color: 'var(--text-tertiary)' }}>Prompt: </span>
                  {s.prompt.length > 180 ? s.prompt.slice(0, 180) + '…' : s.prompt}
                </div>
                {/* Run result */}
                {runResult?.id === s.id && (
                  <div className="mt-2 px-3 py-2 rounded-lg text-xs flex items-center gap-1.5"
                    style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d' }}>
                    <Check size={11} />
                    {runResult.output}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
