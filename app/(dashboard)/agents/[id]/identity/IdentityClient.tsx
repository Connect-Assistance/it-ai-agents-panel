'use client'

import { useState } from 'react'

// ── Types ────────────────────────────────────────────────────────────────────

type SubTab = 'soul' | 'instructions' | 'guardrails' | 'heartbeat' | 'compiled'

type Tool = {
  tool_id: string
  notes:   string | null
  tools: {
    id:           string
    name:         string
    description:  string | null
    input_schema: Record<string, any> | null
  } | null
}

type Skill = {
  skill_id: string
  notes:    string | null
  skills: {
    id:               string
    name:             string
    description:      string | null
    when_to_activate: string | null
  } | null
}

type HeartbeatConfig = {
  enabled:        boolean
  every:          string   // '15m' | '30m' | '1h' | '4h' | 'custom'
  cron:           string   // actual cron expression
  model:          string
  isolatedSession: boolean
  lightContext:   boolean
  ackToken:       string
  channel:        string   // '' | 'telegram' | 'slack' | 'webhook'
}

const DEFAULT_CONFIG: HeartbeatConfig = {
  enabled:         false,
  every:           '30m',
  cron:            '*/30 * * * *',
  model:           'claude-haiku-4-5',
  isolatedSession: true,
  lightContext:    true,
  ackToken:        'HEARTBEAT_OK',
  channel:         '',
}

const EVERY_OPTIONS = [
  { label: 'Cada 15 min',  value: '15m',  cron: '*/15 * * * *' },
  { label: 'Cada 30 min',  value: '30m',  cron: '*/30 * * * *' },
  { label: 'Cada hora',    value: '1h',   cron: '0 * * * *'    },
  { label: 'Cada 4 horas', value: '4h',   cron: '0 */4 * * *'  },
  { label: 'Custom',       value: 'custom', cron: ''            },
]

const MODEL_OPTIONS = [
  { label: 'Haiku (rápido, económico)',  value: 'claude-haiku-4-5'  },
  { label: 'Sonnet (balanceado)',        value: 'claude-sonnet-4-5' },
]

type Props = {
  agentId:  string
  runtime:  string
  initial: {
    soul:            string
    instructions:    string
    guardrails:      string
    systemPrompt:    string
    heartbeat:       string
    heartbeatConfig: HeartbeatConfig
  }
  promptVersion: number
  tools:  Tool[]
  skills: Skill[]
}

// ── Sub-tab config ────────────────────────────────────────────────────────────

const SUB_TABS: { key: SubTab; label: string; hint: string }[] = [
  { key: 'soul',         label: 'SOUL',         hint: 'Genera → # Personality · # Tone' },
  { key: 'instructions', label: 'Instrucciones', hint: 'Genera → # Environment · # Goal · # Error handling' },
  { key: 'guardrails',   label: 'Guardrails',    hint: 'Reglas críticas — una por línea' },
  { key: 'heartbeat',    label: '♡ Heartbeat',   hint: 'Checklist autónomo + schedule de ejecución' },
  { key: 'compiled',     label: 'Compilado',     hint: 'System prompt final — lo que recibe el agente' },
]

const PLACEHOLDERS: Record<string, string> = {
  soul: `# Personality\nSos el agente de servicio al cliente de Soda Seguros. Sos cálido, eficiente, y orientado a resolver.\n\n# Tone\nHablás de forma conversacional y directa. Máximo 2-3 oraciones por turno.`,
  instructions: `# Environment\nOperás en un canal de voz. El cliente no puede ver texto ni links.\n\n# Goal\nTu objetivo es resolver las consultas del cliente en la menor cantidad de turnos posible.\n\n# Error handling\nSi cualquier tool falla, reconocé el problema y ofrecé reintentar o transferir.`,
  guardrails: `Nunca compartás datos de póliza sin verificar identidad primero. Este paso es importante.\nNunca inventés coberturas, montos, o fechas — siempre consultá la tool.\nSi el cliente se torna agresivo, mantené la calma y ofrecé transferencia.`,
  heartbeat: `# Heartbeat Checklist\n\nExecutá las siguientes verificaciones:\n\n1. **Check de emails urgentes:**\n   - Revisá mensajes no leídos de las últimas 2 horas marcados como importantes.\n   - Ignorá newsletters y alertas automáticas.\n\n2. **Health check del sistema:**\n   - Verificá que los servicios críticos estén respondiendo.\n\n---\n\n### Response Rules\n- Si TODOS los checks pasan sin items urgentes, respondé ÚNICAMENTE con: \`HEARTBEAT_OK\`\n- Si ALGÚN check requiere atención, respondé con un resumen claro y conciso.`,
}

// ── Compile function ──────────────────────────────────────────────────────────

function assemblePrompt(
  soul:         string,
  instructions: string,
  guardrails:   string,
  tools:        Tool[],
  skills:       Skill[],
): string {
  const parts: string[] = []

  if (soul.trim())         parts.push(soul.trim())
  if (instructions.trim()) parts.push(instructions.trim())

  if (guardrails.trim()) {
    const g = guardrails.trim()
    parts.push(g.startsWith('#') ? g : `# Guardrails\n${g}`)
  }

  if (tools.length > 0) {
    const lines: string[] = [
      '# Tools',
      'Tenés acceso a las siguientes herramientas. Seguí exactamente las indicaciones de cada una.\n',
    ]
    tools.forEach(at => {
      const t = at.tools
      if (!t) return
      lines.push(`## ${t.name}`)
      if (t.description) lines.push(t.description)
      if (at.notes)      lines.push(`**Cuándo usar:** ${at.notes}`)
      const params = t.input_schema
      if (params) {
        const props = typeof params === 'object' && 'properties' in params
          ? (params as any).properties : params
        const entries = Object.entries(props ?? {})
        if (entries.length > 0) {
          lines.push('**Parámetros:**')
          entries.forEach(([key, val]: [string, any]) => {
            lines.push(`- ${key}: ${val?.description ?? ''}`)
          })
        }
      }
      lines.push('')
    })
    parts.push(lines.join('\n'))
  }

  if (skills.length > 0) {
    const lines: string[] = [
      '# Skills disponibles',
      'Tenés acceso a los siguientes skills. Cuando detectes la situación descrita, cargá y aplicá el skill correspondiente.\n',
    ]
    skills.forEach(as => {
      const s = as.skills
      if (!s) return
      lines.push(`## ${s.name}`)
      if (s.description) lines.push(s.description)
      const trigger = s.when_to_activate ?? as.notes
      if (trigger) lines.push(`**Activar cuando:** ${trigger}`)
      lines.push('')
    })
    parts.push(lines.join('\n'))
  }

  return parts.join('\n\n')
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function IdentityClient({
  agentId, runtime, initial, promptVersion: initialVersion, tools, skills,
}: Props) {
  const [activeTab, setActiveTab] = useState<SubTab>('soul')

  // Editable text fields
  const [soul,         setSoul]         = useState(initial.soul)
  const [instructions, setInstructions] = useState(initial.instructions)
  const [guardrails,   setGuardrails]   = useState(initial.guardrails)
  const [systemPrompt, setSystemPrompt] = useState(initial.systemPrompt)
  const [heartbeatDoc, setHeartbeatDoc] = useState(initial.heartbeat)
  const [version,      setVersion]      = useState(initialVersion)

  // Heartbeat config
  const [hbConfig, setHbConfig] = useState<HeartbeatConfig>({
    ...DEFAULT_CONFIG,
    ...initial.heartbeatConfig,
  })

  // Dirty tracking
  const [dirty, setDirty] = useState<Record<'soul' | 'instructions' | 'guardrails', boolean>>({
    soul: false, instructions: false, guardrails: false,
  })
  const [hbDirty,   setHbDirty]   = useState(false)

  // Loading states
  const [saving,      setSaving]      = useState(false)
  const [savingHb,    setSavingHb]    = useState(false)
  const [compiling,   setCompiling]   = useState(false)
  const [spawning,    setSpawning]    = useState(false)
  const [runningHb,   setRunningHb]   = useState(false)
  const [spawnResult, setSpawnResult] = useState<any>(null)
  const [hbResult,    setHbResult]    = useState<any>(null)
  const [feedback,    setFeedback]    = useState<{ type: 'ok' | 'error'; msg: string } | null>(null)

  const livePreview  = assemblePrompt(soul, instructions, guardrails, tools, skills)
  const anyDirty     = dirty.soul || dirty.instructions || dirty.guardrails
  const isElevenLabs = runtime === 'elevenlabs'

  // ── Helpers ──────────────────────────────────────────────────────────────────

  function markDirty(tab: 'soul' | 'instructions' | 'guardrails') {
    setDirty(prev => ({ ...prev, [tab]: true }))
    setFeedback(null)
  }

  function getFieldValue(tab: 'soul' | 'instructions' | 'guardrails') {
    if (tab === 'soul')         return soul
    if (tab === 'instructions') return instructions
    return guardrails
  }

  function setFieldValue(tab: 'soul' | 'instructions' | 'guardrails', val: string) {
    if (tab === 'soul')              setSoul(val)
    else if (tab === 'instructions') setInstructions(val)
    else                             setGuardrails(val)
    markDirty(tab)
  }

  function updateHbConfig(key: keyof HeartbeatConfig, val: any) {
    setHbConfig(prev => {
      const next = { ...prev, [key]: val }
      // Auto-update cron when every changes
      if (key === 'every') {
        const opt = EVERY_OPTIONS.find(o => o.value === val)
        if (opt && opt.value !== 'custom') next.cron = opt.cron
      }
      return next
    })
    setHbDirty(true)
  }

  // ── Save draft (soul/instructions/guardrails) ─────────────────────────────────

  async function handleSave(field: 'soul' | 'instructions' | 'guardrails') {
    setSaving(true); setFeedback(null)
    try {
      const res = await fetch(`/api/agents/${agentId}/identity`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: getFieldValue(field) }),
      })
      if (!res.ok) throw new Error((await res.json()).error ?? 'Error al guardar')
      setDirty(prev => ({ ...prev, [field]: false }))
      setFeedback({ type: 'ok', msg: 'Guardado' })
    } catch (e: any) {
      setFeedback({ type: 'error', msg: e.message })
    } finally { setSaving(false) }
  }

  // ── Save heartbeat ────────────────────────────────────────────────────────────

  async function handleSaveHeartbeat() {
    setSavingHb(true); setFeedback(null)
    try {
      const res = await fetch(`/api/agents/${agentId}/heartbeat`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heartbeat: heartbeatDoc, heartbeat_config: hbConfig }),
      })
      if (!res.ok) throw new Error((await res.json()).error ?? 'Error al guardar')
      setHbDirty(false)
      setFeedback({ type: 'ok', msg: 'Heartbeat guardado' })
    } catch (e: any) {
      setFeedback({ type: 'error', msg: e.message })
    } finally { setSavingHb(false) }
  }

  // ── Run heartbeat (manual) ────────────────────────────────────────────────────

  async function handleRunHeartbeat() {
    setRunningHb(true); setHbResult(null); setFeedback(null)
    try {
      const res = await fetch(`/api/agents/${agentId}/heartbeat/run`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error en heartbeat')
      setHbResult(data)
    } catch (e: any) {
      setFeedback({ type: 'error', msg: e.message })
    } finally { setRunningHb(false) }
  }

  // ── Compile ───────────────────────────────────────────────────────────────────

  async function handleCompile() {
    setCompiling(true); setFeedback(null)
    try {
      const res = await fetch(`/api/agents/${agentId}/identity/compile`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemPrompt: livePreview }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al compilar')
      setSystemPrompt(livePreview)
      setVersion(data.version ?? version + 1)
      const ghStatus = data.github === 'ok'
        ? (data.tag ? ` · GitHub ${data.tag}` : ' · GitHub ok')
        : data.errors ? ` · GitHub: ${data.errors[0]}` : ''
      setFeedback({ type: data.github === 'ok' ? 'ok' : 'error', msg: `v${data.version} guardada${ghStatus}` })
    } catch (e: any) {
      setFeedback({ type: 'error', msg: e.message })
    } finally { setCompiling(false) }
  }

  // ── Spawn ─────────────────────────────────────────────────────────────────────

  async function handleSpawn() {
    setSpawning(true); setSpawnResult(null)
    try {
      const res = await fetch('/api/v1/spawn', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent_id: agentId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error en spawn')
      setSpawnResult(data)
    } catch (e: any) {
      setFeedback({ type: 'error', msg: e.message })
    } finally { setSpawning(false) }
  }

  // ── Styles ────────────────────────────────────────────────────────────────────

  const inputStyle: React.CSSProperties = {
    background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '6px',
    color: 'var(--text-primary)', padding: '6px 10px', fontSize: '12px', outline: 'none', width: '100%',
  }
  const labelStyle: React.CSSProperties = {
    fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em',
    color: 'var(--text-tertiary)', marginBottom: '4px', display: 'block',
  }

  const activeTabCfg = SUB_TABS.find(t => t.key === activeTab)!

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="p-8 max-w-4xl space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Identity</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{activeTabCfg.hint}</p>
        </div>
        {feedback && (
          <span className="text-xs px-3 py-1.5 rounded-lg" style={{
            background: feedback.type === 'ok' ? '#f0fdf4' : '#fef2f2',
            color:      feedback.type === 'ok' ? '#15803d'  : '#dc2626',
            border:     `1px solid ${feedback.type === 'ok' ? '#bbf7d0' : '#fecaca'}`,
          }}>
            {feedback.type === 'ok' ? '✓' : '⚠'} {feedback.msg}
          </span>
        )}
      </div>

      {/* Sub-tab nav */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        {SUB_TABS.map(tab => {
          const isActive = activeTab === tab.key
          const isDirty  = tab.key !== 'compiled' && tab.key !== 'heartbeat'
            && dirty[tab.key as 'soul' | 'instructions' | 'guardrails']
          const isHbDirty = tab.key === 'heartbeat' && hbDirty
          return (
            <button key={tab.key}
              onClick={() => { setActiveTab(tab.key); setFeedback(null) }}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: isActive ? 'var(--bg)'          : 'transparent',
                color:      isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
                border:     isActive ? '1px solid var(--border)' : '1px solid transparent',
              }}>
              {tab.label}
              {(isDirty || isHbDirty) && (
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ background: '#f59e0b' }} title="Cambios sin guardar" />
              )}
            </button>
          )
        })}
      </div>

      {/* ── Editable tabs: SOUL / Instrucciones / Guardrails ── */}
      {(activeTab === 'soul' || activeTab === 'instructions' || activeTab === 'guardrails') && (
        <div className="space-y-3">
          {activeTab === 'guardrails' && (
            <div className="text-xs px-3 py-2 rounded-lg flex items-start gap-2"
              style={{ background: '#fff7ed', border: '1px solid #fed7aa', color: '#9a3412' }}>
              <span>⚠</span>
              <span>Los modelos están optimizados para prestar atención especial a esta sección.
                Una regla por línea. Agregá "Este paso es importante." al final de las críticas.</span>
            </div>
          )}
          <textarea
            value={getFieldValue(activeTab)}
            onChange={e => setFieldValue(activeTab, e.target.value)}
            placeholder={PLACEHOLDERS[activeTab]}
            spellCheck={false}
            className="w-full font-mono text-xs leading-relaxed resize-none rounded-xl p-5 outline-none"
            style={{
              background: '#0f172a',
              border: `1px solid ${dirty[activeTab] ? '#f59e0b' : 'var(--border)'}`,
              color: '#e2e8f0', minHeight: '420px', caretColor: '#60a5fa',
            }}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              {getFieldValue(activeTab).length} caracteres
            </span>
            <button onClick={() => handleSave(activeTab)} disabled={saving || !dirty[activeTab]}
              className="text-xs px-4 py-2 rounded-lg font-medium transition-colors"
              style={{
                background: dirty[activeTab] ? '#2563eb' : 'var(--surface)',
                color:      dirty[activeTab] ? 'white'   : 'var(--text-tertiary)',
                border: '1px solid var(--border)', opacity: saving ? 0.6 : 1,
                cursor: !dirty[activeTab] ? 'default' : 'pointer',
              }}>
              {saving ? 'Guardando...' : dirty[activeTab] ? 'Guardar borrador' : '✓ Guardado'}
            </button>
          </div>
        </div>
      )}

      {/* ── Heartbeat tab ── */}
      {activeTab === 'heartbeat' && (
        <div className="space-y-5">

          {/* Enabled + quick status */}
          <div className="flex items-center justify-between p-4 rounded-xl"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="flex items-center gap-3">
              <button
                onClick={() => updateHbConfig('enabled', !hbConfig.enabled)}
                className="relative w-10 h-5 rounded-full transition-colors"
                style={{ background: hbConfig.enabled ? '#2563eb' : '#d1d5db' }}>
                <span className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all"
                  style={{ left: hbConfig.enabled ? '22px' : '2px' }} />
              </button>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  {hbConfig.enabled ? 'Heartbeat activo' : 'Heartbeat inactivo'}
                </p>
                {hbConfig.enabled && (
                  <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                    Corre {EVERY_OPTIONS.find(o => o.value === hbConfig.every)?.label.toLowerCase() ?? hbConfig.every}
                  </p>
                )}
              </div>
            </div>
            <button onClick={handleRunHeartbeat} disabled={runningHb}
              className="text-xs px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5"
              style={{
                background: '#059669', color: 'white',
                opacity: runningHb ? 0.6 : 1, cursor: runningHb ? 'not-allowed' : 'pointer',
              }}>
              {runningHb ? 'Corriendo...' : '▶ Run ahora'}
            </button>
          </div>

          {/* Document editor */}
          <div>
            <label style={labelStyle}>Documento heartbeat</label>
            <p className="text-xs mb-2" style={{ color: 'var(--text-tertiary)' }}>
              Checklist que ejecuta el agente en cada tick. Referenciá skills y tools por nombre.
              Siempre carga el system prompt compilado como contexto base.
            </p>
            <textarea
              value={heartbeatDoc}
              onChange={e => { setHeartbeatDoc(e.target.value); setHbDirty(true) }}
              placeholder={PLACEHOLDERS.heartbeat}
              spellCheck={false}
              className="w-full font-mono text-xs leading-relaxed resize-none rounded-xl p-5 outline-none"
              style={{
                background: '#0f172a',
                border: `1px solid ${hbDirty ? '#f59e0b' : 'var(--border)'}`,
                color: '#e2e8f0', minHeight: '320px', caretColor: '#60a5fa',
              }}
            />
          </div>

          {/* Config */}
          <div className="rounded-xl p-4 space-y-4" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>Configuración de ejecución</p>

            <div className="grid grid-cols-2 gap-4">
              {/* Frequency */}
              <div>
                <label style={labelStyle}>Frecuencia</label>
                <select value={hbConfig.every} onChange={e => updateHbConfig('every', e.target.value)}
                  style={inputStyle}>
                  {EVERY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              {/* Custom cron */}
              {hbConfig.every === 'custom' && (
                <div>
                  <label style={labelStyle}>Cron expression</label>
                  <input value={hbConfig.cron} onChange={e => updateHbConfig('cron', e.target.value)}
                    placeholder="*/30 * * * *" style={{ ...inputStyle, fontFamily: 'monospace' }} />
                </div>
              )}

              {/* Model */}
              <div>
                <label style={labelStyle}>Modelo</label>
                <select value={hbConfig.model} onChange={e => updateHbConfig('model', e.target.value)}
                  style={inputStyle}>
                  {MODEL_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              {/* Ack token */}
              <div>
                <label style={labelStyle}>Ack token (silencio)</label>
                <input value={hbConfig.ackToken} onChange={e => updateHbConfig('ackToken', e.target.value)}
                  style={{ ...inputStyle, fontFamily: 'monospace' }} />
              </div>

              {/* Channel */}
              <div>
                <label style={labelStyle}>Canal de alertas</label>
                <select value={hbConfig.channel} onChange={e => updateHbConfig('channel', e.target.value)}
                  style={inputStyle}>
                  <option value="">Sin canal configurado</option>
                  <option value="telegram">Telegram</option>
                  <option value="slack">Slack</option>
                  <option value="webhook">Webhook</option>
                </select>
              </div>
            </div>

            {/* Toggles */}
            <div className="flex gap-6 pt-1">
              {([
                ['isolatedSession', 'Sesión aislada', 'No contamina el historial principal'],
                ['lightContext',    'Contexto liviano', 'Excluye archivos pesados del payload'],
              ] as [keyof HeartbeatConfig, string, string][]).map(([key, label, desc]) => (
                <label key={key} className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={!!hbConfig[key]}
                    onChange={e => updateHbConfig(key, e.target.checked)}
                    className="mt-0.5" />
                  <div>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
                    <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{desc}</p>
                  </div>
                </label>
              ))}
            </div>

            {/* Cron preview */}
            {hbConfig.enabled && (
              <div className="text-xs px-3 py-2 rounded-lg font-mono"
                style={{ background: '#0f172a', color: '#94a3b8', border: '1px solid #1e293b' }}>
                cron: <span style={{ color: '#60a5fa' }}>{hbConfig.cron || '—'}</span>
                {'  '}model: <span style={{ color: '#a78bfa' }}>{hbConfig.model}</span>
              </div>
            )}
          </div>

          {/* Heartbeat run result */}
          {hbResult && (
            <div className="rounded-xl border p-4 space-y-2"
              style={{ background: '#0f2718', borderColor: '#166534' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium" style={{ color: '#4ade80' }}>
                  ✓ Dry-run completado — modelo: {hbResult.payload?.model}
                </span>
                <button onClick={() => setHbResult(null)} className="text-xs" style={{ color: '#4ade80', opacity: 0.6 }}>✕</button>
              </div>
              <pre className="text-xs overflow-auto rounded-lg p-3"
                style={{ background: '#022c22', color: '#86efac', maxHeight: '200px' }}>
                {JSON.stringify(hbResult.payload, null, 2)}
              </pre>
            </div>
          )}

          {/* Save */}
          <div className="flex justify-end">
            <button onClick={handleSaveHeartbeat} disabled={savingHb || !hbDirty}
              className="text-xs px-4 py-2 rounded-lg font-medium"
              style={{
                background: hbDirty ? '#2563eb' : 'var(--surface)',
                color:      hbDirty ? 'white'   : 'var(--text-tertiary)',
                border: '1px solid var(--border)', opacity: savingHb ? 0.6 : 1,
                cursor: !hbDirty ? 'default' : 'pointer',
              }}>
              {savingHb ? 'Guardando...' : hbDirty ? 'Guardar heartbeat' : '✓ Guardado'}
            </button>
          </div>
        </div>
      )}

      {/* ── Compilado tab ── */}
      {activeTab === 'compiled' && (
        <div className="space-y-4">
          {anyDirty && (
            <div className="text-xs px-3 py-2 rounded-lg flex items-start gap-2"
              style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e' }}>
              <span>⚠</span>
              <span>Hay secciones con cambios sin guardar. Guardá cada sección antes de crear versión.</span>
            </div>
          )}

          {(tools.length > 0 || skills.length > 0) && (
            <div className="flex gap-3">
              {tools.length > 0 && (
                <div className="text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5"
                  style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <span style={{ color: '#2563eb' }}>⚙</span> {tools.length} tools incluidos
                </div>
              )}
              {skills.length > 0 && (
                <div className="text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5"
                  style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <span style={{ color: '#7c3aed' }}>◈</span> {skills.length} skills incluidos
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border font-mono text-xs leading-relaxed whitespace-pre-wrap overflow-auto p-5"
            style={{ background: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0', maxHeight: '55vh' }}>
            {livePreview || (
              <span style={{ color: '#475569' }}>Sin contenido — completá al menos SOUL e Instrucciones.</span>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="space-y-0.5">
              <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                Preview: {livePreview.length} caracteres · {livePreview.split('\n').length} líneas
              </div>
              {version > 0 && (
                <div className="text-xs font-medium" style={{ color: '#60a5fa' }}>Versión actual: v{version}</div>
              )}
              {systemPrompt && (
                <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                  Última guardada: {systemPrompt.length} caracteres
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleCompile} disabled={compiling || !livePreview.trim()}
                className="text-xs px-4 py-2 rounded-lg font-medium"
                style={{ background: '#2563eb', color: 'white', opacity: compiling || !livePreview.trim() ? 0.5 : 1 }}>
                {compiling ? 'Compilando...' : 'Crear versión'}
              </button>
              <button onClick={handleSpawn} disabled={spawning || !systemPrompt}
                className="text-xs px-4 py-2 rounded-lg font-medium"
                style={{ background: '#059669', color: 'white', opacity: spawning || !systemPrompt ? 0.5 : 1 }}>
                {spawning ? 'Generando...' : '▶ Test spawn'}
              </button>
              <button disabled
                title={isElevenLabs ? 'Próximamente — ElevenLabs sync (M7c)' : 'No aplica para este runtime'}
                className="text-xs px-4 py-2 rounded-lg"
                style={{ background: 'var(--surface)', color: 'var(--text-tertiary)', border: '1px solid var(--border)', opacity: 0.4, cursor: 'not-allowed' }}>
                {isElevenLabs ? 'Sync → ElevenLabs' : 'Sync → Runtime'}
              </button>
            </div>
          </div>

          {spawnResult && (
            <div className="rounded-xl border p-4 space-y-2" style={{ background: '#0f2718', borderColor: '#166534' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium" style={{ color: '#4ade80' }}>
                  ✓ Payload generado — runtime: {spawnResult.runtime} · {spawnResult.tools_count} tools
                </span>
                <button onClick={() => setSpawnResult(null)} className="text-xs" style={{ color: '#4ade80', opacity: 0.6 }}>✕</button>
              </div>
              <pre className="text-xs overflow-auto rounded-lg p-3"
                style={{ background: '#022c22', color: '#86efac', maxHeight: '240px' }}>
                {JSON.stringify(spawnResult.payload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
