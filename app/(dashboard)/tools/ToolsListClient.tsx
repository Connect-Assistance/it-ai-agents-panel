'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Wrench, Zap, Plug, Search, X } from 'lucide-react'

const TYPE_CONFIG: Record<string, { label: string; bg: string; text: string; border: string }> = {
  'acción':      { label: 'Acción',      bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  'integración': { label: 'Integración', bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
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

const TOOL_TYPES = ['acción', 'integración']

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-PR', { year: 'numeric', month: 'short', day: 'numeric' })
}

type Tool = {
  id: string
  name: string
  description: string | null
  category: string | null
  provider: string | null
  tool_type: string | null
  lives_on: string | null

}

export default function ToolsListClient({ tools }: { tools: Tool[] }) {
  const [query,          setQuery]          = useState('')
  const [typeFilter,     setTypeFilter]     = useState<string | null>(null)
  const [providerFilter, setProviderFilter] = useState<string | null>(null)

  const providers = useMemo(() =>
    Array.from(new Set(tools.map(t => t.provider).filter(Boolean))) as string[], [tools])

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    return tools.filter(t => {
      if (typeFilter     && t.tool_type !== typeFilter)     return false
      if (providerFilter && t.provider  !== providerFilter) return false
      if (q && !t.name.toLowerCase().includes(q) &&
               !(t.description ?? '').toLowerCase().includes(q) &&
               !(t.category ?? '').toLowerCase().includes(q) &&
               !(t.provider ?? '').toLowerCase().includes(q)) return false
      return true
    })
  }, [tools, query, typeFilter, providerFilter])

  const grouped = useMemo(() =>
    filtered.reduce<Record<string, Tool[]>>((acc, tool) => {
      const type = tool.tool_type ?? 'otro'
      if (!acc[type]) acc[type] = []
      acc[type].push(tool)
      return acc
    }, {}), [filtered])

  const hasFilters = query || typeFilter || providerFilter

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Tools</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {filtered.length} de {tools.length} herramientas en el catálogo
          </p>
        </div>
        <Link
          href="/tools/new"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white"
          style={{ background: '#2563eb' }}
        >
          + Nueva tool
        </Link>
      </div>

      {/* Search + filters */}
      <div className="space-y-3 mb-6">
        {/* Search input */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-tertiary)' }} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar por nombre, descripción o proveedor..."
            className="w-full pl-9 pr-9 py-2 rounded-xl text-sm outline-none"
            style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              color: 'var(--text-primary)',
            }}
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-tertiary)' }}>
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 flex-wrap">
          {/* Type filters */}
          {TOOL_TYPES.map(t => {
            const tc = TYPE_CONFIG[t] ?? { bg: '#f3f4f6', text: '#6b7280', border: '#e5e7eb' }
            const active = typeFilter === t
            return (
              <button key={t} onClick={() => setTypeFilter(active ? null : t)}
                className="text-xs px-3 py-1 rounded-full font-medium transition-all"
                style={{
                  background: active ? tc.bg   : 'var(--surface)',
                  color:      active ? tc.text  : 'var(--text-tertiary)',
                  border:     `1px solid ${active ? tc.border : 'var(--border)'}`,
                }}>
                {tc.label}
              </button>
            )
          })}

          {providers.length > 0 && (
            <span className="w-px h-5 self-center" style={{ background: 'var(--border)' }} />
          )}

          {/* Provider filters */}
          {providers.map(provider => {
            const color = PROVIDER_COLORS[provider] ?? '#6b7280'
            const active = providerFilter === provider
            return (
              <button key={provider} onClick={() => setProviderFilter(active ? null : provider)}
                className="text-xs px-3 py-1 rounded-full font-medium transition-all flex items-center gap-1.5"
                style={{
                  background: active ? color + '18' : 'var(--surface)',
                  color:      active ? color         : 'var(--text-tertiary)',
                  border:     `1px solid ${active ? color + '50' : 'var(--border)'}`,
                }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                {provider}
              </button>
            )
          })}

          {hasFilters && (
            <button
              onClick={() => { setQuery(''); setTypeFilter(null); setProviderFilter(null) }}
              className="text-xs px-3 py-1 rounded-full"
              style={{ color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}>
              × Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-xl p-10 border text-sm text-center"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
          Sin resultados para los filtros aplicados.
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([type, typeTools]) => {
            const cfg = TYPE_CONFIG[type] ?? { label: type, bg: '#f9fafb', text: '#374151', border: '#e5e7eb' }
            const Icon = type === 'integración' ? Plug : type === 'acción' ? Zap : Wrench

            return (
              <section key={type}>
                <div className="flex items-center gap-2 mb-3">
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-1"
                    style={{ background: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}` }}
                  >
                    <Icon size={10} />
                    {cfg.label}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                    {typeTools.length} {typeTools.length === 1 ? 'tool' : 'tools'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {typeTools.map(tool => {
                    const providerColor = PROVIDER_COLORS[tool.provider ?? ''] ?? '#6b7280'
                    return (
                      <Link
                        key={tool.id}
                        href={`/tools/${tool.id}`}
                        className="flex items-center gap-4 p-4 rounded-xl border transition-colors hover:border-blue-200"
                        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                      >
                        {/* Provider dot */}
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ background: providerColor }}
                        />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                            <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                              {tool.name}
                            </span>
                            <span
                              className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                              style={{ background: '#f3f4f6', color: 'var(--text-tertiary)' }}
                            >
                              {tool.id}
                            </span>
                          </div>
                          {tool.description && (
                            <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                              {tool.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 flex-shrink-0 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                          {tool.provider && (
                            <span className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full" style={{ background: providerColor }} />
                              {tool.provider}
                            </span>
                          )}
                          {tool.lives_on && (
                            <>
                              <span style={{ color: 'var(--border)' }}>·</span>
                              <span>{tool.lives_on}</span>
                            </>
                          )}
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
