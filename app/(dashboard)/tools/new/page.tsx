'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'

const TOOL_TYPES   = ['acción', 'integración', 'consulta', 'native']
const CATEGORIES   = ['voice', 'crm', 'analytics', 'llm', 'storage', 'seo', 'cms', 'tasks', 'tracing', 'observability', 'content', 'productivity', 'utility', 'otro']
const CONN_TYPES   = ['webhook', 'mcp', 'native']
const AUTH_METHODS = ['none', 'api_key', 'oauth', 'service_account', 'native', 'webhook_secret']
const PARAM_TYPES  = ['string', 'number', 'boolean', 'array', 'object']

type SchemaField = { name: string; type: string; description: string; required: boolean }
type OutputField = { name: string; type: string; description: string }

function fieldsToSchema(fields: SchemaField[]) {
  if (fields.length === 0) return null
  const properties: Record<string, any> = {}
  const required: string[] = []
  for (const f of fields) {
    if (!f.name) continue
    properties[f.name] = { type: f.type, description: f.description }
    if (f.required) required.push(f.name)
  }
  return { type: 'object', properties, ...(required.length ? { required } : {}) }
}

function outputFieldsToSchema(fields: OutputField[]) {
  if (fields.length === 0) return null
  const properties: Record<string, any> = {}
  for (const f of fields) {
    if (!f.name) continue
    properties[f.name] = { type: f.type, description: f.description }
  }
  return { type: 'object', properties }
}

export default function NewToolPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState<string | null>(null)

  const [form, setForm] = useState({
    id: '', name: '', description: '', tool_type: 'acción', category: 'otro',
    provider: '', lives_on: '', limitations: '', docs_url: '',
    connection_type: 'webhook', webhook_url: '', mcp_server: '', mcp_tool_name: '',
    auth_method: 'api_key', scopes_available: '',
  })
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const [inputFields,  setInputFields]  = useState<SchemaField[]>([])
  const [outputFields, setOutputFields] = useState<OutputField[]>([])

  function addInputField()  { setInputFields(fs => [...fs, { name: '', type: 'string', description: '', required: false }]) }
  function addOutputField() { setOutputFields(fs => [...fs, { name: '', type: 'string', description: '' }]) }

  const inputStyle = {
    background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '6px',
    color: 'var(--text-primary)', padding: '5px 8px', fontSize: '12px', outline: 'none', width: '100%',
  }
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase',
    letterSpacing: '0.05em', color: 'var(--text-tertiary)', marginBottom: '4px',
  }
  const blockInputStyle = { ...inputStyle, display: 'block', padding: '7px 10px', fontSize: '13px' }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const body: Record<string, any> = {
        id:              form.id.trim(),
        name:            form.name.trim(),
        description:     form.description.trim() || null,
        tool_type:       form.tool_type || null,
        category:        form.category || null,
        provider:        form.provider.trim() || null,
        lives_on:        form.lives_on.trim() || null,
        limitations:     form.limitations.trim() || null,
        docs_url:        form.docs_url.trim() || null,
        connection_type: form.connection_type || null,
        auth_method:     form.auth_method || null,
        scopes_available: form.scopes_available
          ? form.scopes_available.split(',').map(s => s.trim()).filter(Boolean)
          : [],
      }
      if (form.connection_type === 'webhook') body.webhook_url = form.webhook_url.trim() || null
      if (form.connection_type === 'mcp') {
        body.mcp_server    = form.mcp_server.trim() || null
        body.mcp_tool_name = form.mcp_tool_name.trim() || null
      }

      const inSchema  = fieldsToSchema(inputFields)
      const outSchema = outputFieldsToSchema(outputFields)
      if (inSchema)  body.input_schema  = inSchema
      if (outSchema) body.output_schema = outSchema

      const res = await fetch('/api/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al crear tool')
      router.push(`/tools/${body.id}`)
    } catch (e: any) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <div className="p-8 max-w-2xl">
      <Link href="/tools" className="inline-flex items-center gap-1.5 text-xs mb-4"
        style={{ color: 'var(--text-tertiary)' }}>
        <ArrowLeft size={11} /> Tools
      </Link>
      <h1 className="text-xl font-semibold mb-6" style={{ color: 'var(--text-primary)' }}>Nueva tool</h1>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Identity */}
        <div className="rounded-xl border p-5 space-y-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Identidad</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label style={labelStyle}>ID (slug) *</label>
              <input required value={form.id} onChange={e => set('id', e.target.value)}
                placeholder="get_policy_info" pattern="^[a-z0-9_-]+"
                style={blockInputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Nombre *</label>
              <input required value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="Get Policy Info" style={blockInputStyle} />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Descripción</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={2} style={{ ...blockInputStyle, resize: 'vertical' as const }} />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label style={labelStyle}>Tipo</label>
              <select value={form.tool_type} onChange={e => set('tool_type', e.target.value)} style={blockInputStyle}>
                {TOOL_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Categoría</label>
              <select value={form.category} onChange={e => set('category', e.target.value)} style={blockInputStyle}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Provider</label>
              <input value={form.provider} onChange={e => set('provider', e.target.value)}
                placeholder="elevenlabs" style={blockInputStyle} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label style={labelStyle}>Lives on</label>
              <input value={form.lives_on} onChange={e => set('lives_on', e.target.value)}
                placeholder="api.example.com" style={blockInputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Docs URL</label>
              <input value={form.docs_url} onChange={e => set('docs_url', e.target.value)}
                placeholder="https://docs.example.com" style={blockInputStyle} />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Limitaciones</label>
            <input value={form.limitations} onChange={e => set('limitations', e.target.value)}
              placeholder="Rate limit: 100 req/min. Solo lectura." style={blockInputStyle} />
          </div>
        </div>

        {/* Connection */}
        <div className="rounded-xl border p-5 space-y-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Conexión</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label style={labelStyle}>Tipo de conexión</label>
              <select value={form.connection_type} onChange={e => set('connection_type', e.target.value)} style={blockInputStyle}>
                {CONN_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Auth method</label>
              <select value={form.auth_method} onChange={e => set('auth_method', e.target.value)} style={blockInputStyle}>
                {AUTH_METHODS.map(a => <option key={a}>{a}</option>)}
              </select>
            </div>
          </div>

          {form.connection_type === 'webhook' && (
            <div>
              <label style={labelStyle}>Webhook URL</label>
              <input value={form.webhook_url} onChange={e => set('webhook_url', e.target.value)}
                placeholder="https://api.example.com/tool" style={blockInputStyle} />
            </div>
          )}

          {form.connection_type === 'mcp' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label style={labelStyle}>MCP server</label>
                <input value={form.mcp_server} onChange={e => set('mcp_server', e.target.value)}
                  placeholder="mcp://example" style={blockInputStyle} />
              </div>
              <div>
                <label style={labelStyle}>MCP tool name</label>
                <input value={form.mcp_tool_name} onChange={e => set('mcp_tool_name', e.target.value)}
                  placeholder="get_policy" style={blockInputStyle} />
              </div>
            </div>
          )}

          <div>
            <label style={labelStyle}>Scopes disponibles <span style={{ fontWeight: 400 }}>(comma-separated)</span></label>
            <input value={form.scopes_available} onChange={e => set('scopes_available', e.target.value)}
              placeholder="read:policies, write:notes" style={blockInputStyle} />
          </div>
        </div>

        {/* Input schema */}
        <div className="rounded-xl border p-5 space-y-3"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Inputs</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                Parámetros que el agente pasa al tool (input_schema para Claude SDK)
              </p>
            </div>
            <button type="button" onClick={addInputField}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg"
              style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
              <Plus size={11} /> Agregar campo
            </button>
          </div>

          {inputFields.length === 0 ? (
            <p className="text-xs py-3 text-center" style={{ color: 'var(--text-tertiary)' }}>
              Sin campos definidos todavía
            </p>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 px-1">
                {['Nombre', 'Tipo', 'Descripción', 'Req', ''].map(h => (
                  <span key={h} className="text-[10px] uppercase tracking-wider font-semibold col-span-3 last:col-span-1"
                    style={{ color: 'var(--text-tertiary)' }}>{h}</span>
                ))}
              </div>
              {inputFields.map((f, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <input value={f.name} placeholder="param_name"
                    onChange={e => setInputFields(fs => fs.map((ff, ii) => ii === i ? { ...ff, name: e.target.value } : ff))}
                    className="col-span-3" style={inputStyle} />
                  <select value={f.type}
                    onChange={e => setInputFields(fs => fs.map((ff, ii) => ii === i ? { ...ff, type: e.target.value } : ff))}
                    className="col-span-3" style={inputStyle}>
                    {PARAM_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                  <input value={f.description} placeholder="Descripción..."
                    onChange={e => setInputFields(fs => fs.map((ff, ii) => ii === i ? { ...ff, description: e.target.value } : ff))}
                    className="col-span-3" style={inputStyle} />
                  <div className="col-span-2 flex justify-center">
                    <input type="checkbox" checked={f.required}
                      onChange={e => setInputFields(fs => fs.map((ff, ii) => ii === i ? { ...ff, required: e.target.checked } : ff))} />
                  </div>
                  <button type="button" onClick={() => setInputFields(fs => fs.filter((_, ii) => ii !== i))}
                    className="col-span-1 flex justify-center" style={{ color: '#ef4444' }}>
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Output schema */}
        <div className="rounded-xl border p-5 space-y-3"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Outputs</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                Campos que devuelve el tool (documentación + output_schema)
              </p>
            </div>
            <button type="button" onClick={addOutputField}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg"
              style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
              <Plus size={11} /> Agregar campo
            </button>
          </div>

          {outputFields.length === 0 ? (
            <p className="text-xs py-3 text-center" style={{ color: 'var(--text-tertiary)' }}>
              Sin campos definidos todavía
            </p>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 px-1">
                {['Nombre', 'Tipo', 'Descripción', ''].map(h => (
                  <span key={h} className={`text-[10px] uppercase tracking-wider font-semibold ${h === '' ? 'col-span-1' : 'col-span-3'}`}
                    style={{ color: 'var(--text-tertiary)' }}>{h}</span>
                ))}
              </div>
              {outputFields.map((f, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <input value={f.name} placeholder="field_name"
                    onChange={e => setOutputFields(fs => fs.map((ff, ii) => ii === i ? { ...ff, name: e.target.value } : ff))}
                    className="col-span-3" style={inputStyle} />
                  <select value={f.type}
                    onChange={e => setOutputFields(fs => fs.map((ff, ii) => ii === i ? { ...ff, type: e.target.value } : ff))}
                    className="col-span-3" style={inputStyle}>
                    {PARAM_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                  <input value={f.description} placeholder="Descripción..."
                    onChange={e => setOutputFields(fs => fs.map((ff, ii) => ii === i ? { ...ff, description: e.target.value } : ff))}
                    className="col-span-5" style={inputStyle} />
                  <button type="button" onClick={() => setOutputFields(fs => fs.filter((_, ii) => ii !== i))}
                    className="col-span-1 flex justify-center" style={{ color: '#ef4444' }}>
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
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
            {saving ? 'Creando…' : 'Crear tool'}
          </button>
          <Link href="/tools" className="text-sm" style={{ color: 'var(--text-secondary)' }}>Cancelar</Link>
        </div>
      </form>
    </div>
  )
}
