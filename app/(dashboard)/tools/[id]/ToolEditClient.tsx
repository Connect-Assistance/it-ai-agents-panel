'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, X, Check, Plus, Trash2 } from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────────

type InputField = {
  name:        string
  type:        'string' | 'number' | 'boolean' | 'array' | 'object'
  description: string
  required:    boolean
}

type OutputField = {
  name:        string
  type:        string
  description: string
}

type Tool = {
  id:               string
  name:             string
  description:      string | null
  tool_type:        string | null
  category:         string | null
  provider:         string | null
  lives_on:         string | null
  auth_method:      string | null
  scopes_available: string[] | null
  limitations:      string | null
  docs_url:         string | null
  webhook_url:      string | null
  connection_type:  string | null
  mcp_server:       string | null
  mcp_tool_name:    string | null
  input_schema:     any
  output_schema:    any
  parameters:       any
}

function schemaToFields(schema: any): InputField[] {
  if (!schema?.properties) return []
  const required: string[] = schema.required ?? []
  return Object.entries(schema.properties).map(([name, val]: [string, any]) => ({
    name,
    type:        val.type ?? 'string',
    description: val.description ?? '',
    required:    required.includes(name),
  }))
}

function fieldsToSchema(fields: InputField[]): Record<string, any> {
  const properties: Record<string, any> = {}
  const required: string[] = []
  fields.forEach(f => {
    if (!f.name.trim()) return
    properties[f.name] = { type: f.type, description: f.description }
    if (f.required) required.push(f.name)
  })
  return { type: 'object', properties, required }
}

function outputSchemaToFields(schema: any): OutputField[] {
  if (!schema?.properties) return []
  return Object.entries(schema.properties).map(([name, val]: [string, any]) => ({
    name,
    type:        val.type ?? 'string',
    description: val.description ?? '',
  }))
}

function outputFieldsToSchema(fields: OutputField[]): Record<string, any> {
  const properties: Record<string, any> = {}
  fields.forEach(f => {
    if (!f.name.trim()) return
    properties[f.name] = { type: f.type, description: f.description }
  })
  return { type: 'object', properties }
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ToolEditClient({ tool: initial }: { tool: Tool }) {
  const router  = useRouter()
  const [edit,  setEdit]    = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null)

  // Editable fields
  const [name,        setName]        = useState(initial.name)
  const [description, setDescription] = useState(initial.description ?? '')
  const [toolType,    setToolType]    = useState(initial.tool_type ?? '')
  const [category,    setCategory]    = useState(initial.category ?? '')
  const [provider,    setProvider]    = useState(initial.provider ?? '')
  const [livesOn,     setLivesOn]     = useState(initial.lives_on ?? '')
  const [authMethod,  setAuthMethod]  = useState(initial.auth_method ?? 'none')
  const [limitations, setLimitations] = useState(initial.limitations ?? '')
  const [docsUrl,     setDocsUrl]     = useState(initial.docs_url ?? '')
  const [scopesRaw,   setScopesRaw]   = useState((initial.scopes_available ?? []).join(', '))

  // Connection
  const [connType,    setConnType]    = useState(initial.connection_type ?? 'webhook')
  const [webhookUrl,  setWebhookUrl]  = useState(initial.webhook_url ?? '')
  const [mcpServer,   setMcpServer]   = useState(initial.mcp_server ?? '')
  const [mcpToolName, setMcpToolName] = useState(initial.mcp_tool_name ?? '')

  // Input schema builder
  const rawInputSchema = initial.input_schema ?? initial.parameters
  const [inputFields, setInputFields] = useState<InputField[]>(schemaToFields(rawInputSchema))

  // Output schema builder
  const [outputFields, setOutputFields] = useState<OutputField[]>(outputSchemaToFields(initial.output_schema))

  function addInputField() {
    setInputFields(f => [...f, { name: '', type: 'string', description: '', required: false }])
  }

  function removeInputField(i: number) {
    setInputFields(f => f.filter((_, idx) => idx !== i))
  }

  function updateInputField(i: number, key: keyof InputField, val: any) {
    setInputFields(f => f.map((field, idx) => idx === i ? { ...field, [key]: val } : field))
  }

  function addOutputField() {
    setOutputFields(f => [...f, { name: '', type: 'string', description: '' }])
  }

  function removeOutputField(i: number) {
    setOutputFields(f => f.filter((_, idx) => idx !== i))
  }

  function updateOutputField(i: number, key: keyof OutputField, val: string) {
    setOutputFields(f => f.map((field, idx) => idx === i ? { ...field, [key]: val } : field))
  }

  async function handleSave() {
    setSaving(true)
    setFeedback(null)
    try {
      const input_schema  = fieldsToSchema(inputFields)
      const output_schema = outputFieldsToSchema(outputFields)
      const scopes_available = scopesRaw.split(',').map(s => s.trim()).filter(Boolean)

      const payload = {
        name, description, tool_type: toolType, category, provider,
        lives_on: livesOn, auth_method: authMethod, limitations, docs_url: docsUrl,
        scopes_available, connection_type: connType,
        webhook_url:   connType === 'webhook' ? webhookUrl : null,
        mcp_server:    connType === 'mcp'     ? mcpServer  : null,
        mcp_tool_name: connType === 'mcp'     ? mcpToolName : null,
        input_schema,
        output_schema,
      }

      const res = await fetch(`/api/tools/${initial.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      })
      if (!res.ok) throw new Error((await res.json()).error ?? 'Error al guardar')
      setFeedback({ type: 'ok', msg: 'Guardado' })
      setEdit(false)
      router.refresh()
    } catch (e: any) {
      setFeedback({ type: 'error', msg: e.message })
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = {
    background:  'var(--bg)',
    border:      '1px solid var(--border)',
    borderRadius: '6px',
    color:       'var(--text-primary)',
    padding:     '6px 10px',
    fontSize:    '13px',
    outline:     'none',
    width:       '100%',
  }

  const labelStyle = {
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
    color: 'var(--text-tertiary)',
    marginBottom: '4px',
    display: 'block',
  }

  const TYPE_OPTIONS = ['string', 'number', 'boolean', 'array', 'object']

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          {feedback && (
            <span className="text-xs px-3 py-1.5 rounded-lg"
              style={{
                background: feedback.type === 'ok' ? '#f0fdf4' : '#fef2f2',
                color:      feedback.type === 'ok' ? '#15803d'  : '#dc2626',
                border:     `1px solid ${feedback.type === 'ok' ? '#bbf7d0' : '#fecaca'}`,
              }}>
              {feedback.type === 'ok' ? '✓' : '⚠'} {feedback.msg}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {edit ? (
            <>
              <button onClick={() => { setEdit(false); setFeedback(null) }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
                <X size={13} /> Cancelar
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white"
                style={{ background: '#2563eb', opacity: saving ? 0.6 : 1 }}>
                <Check size={13} /> {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </>
          ) : (
            <button onClick={() => setEdit(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
              <Pencil size={13} /> Editar
            </button>
          )}
        </div>
      </div>

      <div className="space-y-8">

        {/* ── Identidad ── */}
        <section>
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Identidad</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label style={labelStyle}>Nombre</label>
              {edit ? <input value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
                : <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{name}</p>}
            </div>
            <div>
              <label style={labelStyle}>ID</label>
              <p className="text-xs font-mono px-2 py-1.5 rounded" style={{ background: '#f3f4f6', color: 'var(--text-secondary)', display: 'inline-block' }}>{initial.id}</p>
            </div>
            <div className="col-span-2">
              <label style={labelStyle}>Descripción</label>
              {edit
                ? <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
                : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{description || '—'}</p>}
            </div>
            <div>
              <label style={labelStyle}>Tipo</label>
              {edit
                ? <select value={toolType} onChange={e => setToolType(e.target.value)} style={inputStyle}>
                    {['acción', 'integración', 'consulta', 'native'].map(t => <option key={t}>{t}</option>)}
                  </select>
                : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{toolType || '—'}</p>}
            </div>
            <div>
              <label style={labelStyle}>Categoría</label>
              {edit
                ? <input value={category} onChange={e => setCategory(e.target.value)} style={inputStyle} />
                : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{category || '—'}</p>}
            </div>
            <div>
              <label style={labelStyle}>Provider</label>
              {edit
                ? <input value={provider} onChange={e => setProvider(e.target.value)} style={inputStyle} />
                : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{provider || '—'}</p>}
            </div>
            <div>
              <label style={labelStyle}>Corre en</label>
              {edit
                ? <input value={livesOn} onChange={e => setLivesOn(e.target.value)} placeholder="elevenlabs, claude-sdk, modal..." style={inputStyle} />
                : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{livesOn || '—'}</p>}
            </div>
            <div className="col-span-2">
              <label style={labelStyle}>Limitaciones</label>
              {edit
                ? <input value={limitations} onChange={e => setLimitations(e.target.value)} style={inputStyle} />
                : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{limitations || '—'}</p>}
            </div>
            <div>
              <label style={labelStyle}>Docs URL</label>
              {edit
                ? <input value={docsUrl} onChange={e => setDocsUrl(e.target.value)} style={inputStyle} />
                : docsUrl ? <a href={docsUrl} target="_blank" rel="noopener noreferrer" className="text-sm" style={{ color: '#2563eb' }}>{docsUrl}</a>
                  : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>—</p>}
            </div>
          </div>
        </section>

        <hr style={{ borderColor: 'var(--border)' }} />

        {/* ── Conexión ── */}
        <section>
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Conexión</h2>
          <div className="space-y-4">
            <div>
              <label style={labelStyle}>Tipo de conexión</label>
              {edit
                ? <select value={connType} onChange={e => setConnType(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
                    {['webhook', 'mcp', 'native'].map(t => <option key={t}>{t}</option>)}
                  </select>
                : <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: '#f3f4f6', color: 'var(--text-secondary)' }}>{connType || 'webhook'}</span>}
            </div>

            {(connType === 'webhook') && (
              <div>
                <label style={labelStyle}>Webhook URL</label>
                {edit
                  ? <input value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)} placeholder="https://..." style={inputStyle} />
                  : <p className="text-sm font-mono" style={{ color: 'var(--text-secondary)' }}>{webhookUrl || '—'}</p>}
              </div>
            )}

            {(connType === 'mcp') && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label style={labelStyle}>MCP Server</label>
                  {edit
                    ? <input value={mcpServer} onChange={e => setMcpServer(e.target.value)} placeholder="soda-tools" style={inputStyle} />
                    : <p className="text-sm font-mono" style={{ color: 'var(--text-secondary)' }}>{mcpServer || '—'}</p>}
                </div>
                <div>
                  <label style={labelStyle}>Tool name en MCP</label>
                  {edit
                    ? <input value={mcpToolName} onChange={e => setMcpToolName(e.target.value)} placeholder="get_policy_info" style={inputStyle} />
                    : <p className="text-sm font-mono" style={{ color: 'var(--text-secondary)' }}>{mcpToolName || '—'}</p>}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label style={labelStyle}>Auth method</label>
                {edit
                  ? <select value={authMethod} onChange={e => setAuthMethod(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
                      {['none', 'api_key', 'oauth', 'service_account', 'native'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  : <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: '#f3f4f6', color: 'var(--text-secondary)' }}>{authMethod || '—'}</span>}
              </div>
              <div>
                <label style={labelStyle}>Scopes disponibles <span style={{ fontWeight: 400 }}>(separados por coma)</span></label>
                {edit
                  ? <input value={scopesRaw} onChange={e => setScopesRaw(e.target.value)} placeholder="read:policies, write:notes" style={inputStyle} />
                  : <div className="flex gap-1 flex-wrap">{(initial.scopes_available ?? []).map(s => (
                      <span key={s} className="text-xs font-mono px-2 py-0.5 rounded" style={{ background: '#f3f4f6', color: '#374151' }}>{s}</span>
                    ))}</div>}
              </div>
            </div>
          </div>
        </section>

        <hr style={{ borderColor: 'var(--border)' }} />

        {/* ── Inputs ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Inputs</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Parámetros que el agente pasa al tool. Se compila como input_schema para el SDK.</p>
            </div>
            {edit && (
              <button onClick={addInputField}
                className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                <Plus size={11} /> Agregar campo
              </button>
            )}
          </div>

          {inputFields.length === 0
            ? <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>Sin inputs definidos.</p>
            : (
              <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                <table className="w-full text-xs">
                  <thead>
                    <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                      {['Nombre', 'Tipo', 'Descripción', 'Requerido', ''].map(h => (
                        <th key={h} className="text-left px-3 py-2" style={{ color: 'var(--text-tertiary)', fontWeight: 600 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {inputFields.map((f, i) => (
                      <tr key={i} style={{ borderBottom: i < inputFields.length - 1 ? '1px solid var(--border)' : 'none' }}>
                        <td className="px-3 py-2">
                          {edit
                            ? <input value={f.name} onChange={e => updateInputField(i, 'name', e.target.value)}
                                placeholder="field_name" style={{ ...inputStyle, fontFamily: 'monospace', width: '130px' }} />
                            : <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{f.name}</span>}
                        </td>
                        <td className="px-3 py-2">
                          {edit
                            ? <select value={f.type} onChange={e => updateInputField(i, 'type', e.target.value)}
                                style={{ ...inputStyle, width: '100px' }}>
                                {TYPE_OPTIONS.map(t => <option key={t}>{t}</option>)}
                              </select>
                            : <span className="font-mono px-1.5 py-0.5 rounded text-[11px]" style={{ background: '#f3f4f6', color: '#374151' }}>{f.type}</span>}
                        </td>
                        <td className="px-3 py-2" style={{ minWidth: '200px' }}>
                          {edit
                            ? <input value={f.description} onChange={e => updateInputField(i, 'description', e.target.value)}
                                placeholder="Descripción..." style={inputStyle} />
                            : <span style={{ color: 'var(--text-secondary)' }}>{f.description || '—'}</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {edit
                            ? <input type="checkbox" checked={f.required} onChange={e => updateInputField(i, 'required', e.target.checked)} />
                            : <span>{f.required ? '✓' : '—'}</span>}
                        </td>
                        <td className="px-3 py-2">
                          {edit && (
                            <button onClick={() => removeInputField(i)} style={{ color: '#ef4444' }}>
                              <Trash2 size={13} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </section>

        <hr style={{ borderColor: 'var(--border)' }} />

        {/* ── Outputs ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Outputs</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Qué devuelve el tool. Solo documentación — el agente lo usa para saber qué esperar.</p>
            </div>
            {edit && (
              <button onClick={addOutputField}
                className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                <Plus size={11} /> Agregar campo
              </button>
            )}
          </div>

          {outputFields.length === 0
            ? <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>Sin outputs definidos.</p>
            : (
              <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                <table className="w-full text-xs">
                  <thead>
                    <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                      {['Nombre', 'Tipo', 'Descripción', ''].map(h => (
                        <th key={h} className="text-left px-3 py-2" style={{ color: 'var(--text-tertiary)', fontWeight: 600 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {outputFields.map((f, i) => (
                      <tr key={i} style={{ borderBottom: i < outputFields.length - 1 ? '1px solid var(--border)' : 'none' }}>
                        <td className="px-3 py-2">
                          {edit
                            ? <input value={f.name} onChange={e => updateOutputField(i, 'name', e.target.value)}
                                placeholder="field_name" style={{ ...inputStyle, fontFamily: 'monospace', width: '130px' }} />
                            : <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{f.name}</span>}
                        </td>
                        <td className="px-3 py-2">
                          {edit
                            ? <select value={f.type} onChange={e => updateOutputField(i, 'type', e.target.value)}
                                style={{ ...inputStyle, width: '100px' }}>
                                {TYPE_OPTIONS.map(t => <option key={t}>{t}</option>)}
                              </select>
                            : <span className="font-mono px-1.5 py-0.5 rounded text-[11px]" style={{ background: '#f3f4f6', color: '#374151' }}>{f.type}</span>}
                        </td>
                        <td className="px-3 py-2" style={{ minWidth: '200px' }}>
                          {edit
                            ? <input value={f.description} onChange={e => updateOutputField(i, 'description', e.target.value)}
                                placeholder="Descripción..." style={inputStyle} />
                            : <span style={{ color: 'var(--text-secondary)' }}>{f.description || '—'}</span>}
                        </td>
                        <td className="px-3 py-2">
                          {edit && (
                            <button onClick={() => removeOutputField(i)} style={{ color: '#ef4444' }}>
                              <Trash2 size={13} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </section>
      </div>
    </div>
  )
}
