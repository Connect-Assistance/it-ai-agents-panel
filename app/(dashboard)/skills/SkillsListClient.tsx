'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { BookOpen, Search, X } from 'lucide-react'

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  conversacional: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  operacional:    { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  analítico:      { bg: '#faf5ff', text: '#7e22ce', border: '#e9d5ff' },
  marca:          { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa' },
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  proceso:        { bg: '#eff6ff', text: '#1d4ed8' },
  contexto:       { bg: '#f0fdf4', text: '#15803d' },
  comportamiento: { bg: '#faf5ff', text: '#7e22ce' },
  mixto:          { bg: '#fff7ed', text: '#c2410c' },
}

const SKILL_TYPES    = ['proceso', 'contexto', 'comportamiento', 'mixto']

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-PR', { year: 'numeric', month: 'short', day: 'numeric' })
}

type Skill = {
  id: string; name: string; description: string | null
  skill_category: string | null; skill_type: string | null
  when_to_activate: string | null; version: string | null; updated_at: string | null
}

export default function SkillsListClient({ skills }: { skills: Skill[] }) {
  const [query,       setQuery]       = useState('')
  const [typeFilter,  setTypeFilter]  = useState<string | null>(null)
  const [catFilter,   setCatFilter]   = useState<string | null>(null)

  const categories = useMemo(() =>
    Array.from(new Set(skills.map(s => s.skill_category).filter(Boolean))) as string[], [skills])

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    return skills.filter(s => {
      if (typeFilter && s.skill_type !== typeFilter) return false
      if (catFilter  && s.skill_category !== catFilter) return false
      if (q && !s.name.toLowerCase().includes(q) &&
               !(s.description ?? '').toLowerCase().includes(q) &&
               !(s.when_to_activate ?? '').toLowerCase().includes(q)) return false
      return true
    })
  }, [skills, query, typeFilter, catFilter])

  const grouped = useMemo(() =>
    filtered.reduce<Record<string, Skill[]>>((acc, skill) => {
      const cat = skill.skill_category ?? 'sin categoría'
      if (!acc[cat]) acc[cat] = []
      acc[cat].push(skill)
      return acc
    }, {}), [filtered])

  const hasFilters = query || typeFilter || catFilter

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Skills</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {filtered.length} de {skills.length} documentos de instrucción
          </p>
        </div>
        <Link href="/skills/new"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white"
          style={{ background: '#2563eb' }}>
          + Nuevo skill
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
            placeholder="Buscar por nombre, descripción o trigger..."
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
          {SKILL_TYPES.map(t => {
            const tc = TYPE_COLORS[t]
            const active = typeFilter === t
            return (
              <button key={t} onClick={() => setTypeFilter(active ? null : t)}
                className="text-xs px-3 py-1 rounded-full font-medium transition-all"
                style={{
                  background: active ? tc.bg   : 'var(--surface)',
                  color:      active ? tc.text  : 'var(--text-tertiary)',
                  border:     `1px solid ${active ? tc.text + '40' : 'var(--border)'}`,
                }}>
                {t}
              </button>
            )
          })}

          {categories.length > 0 && (
            <span className="w-px h-5 self-center" style={{ background: 'var(--border)' }} />
          )}

          {/* Category filters */}
          {categories.map(cat => {
            const cc = CATEGORY_COLORS[cat] ?? { bg: '#f3f4f6', text: '#6b7280', border: '#e5e7eb' }
            const active = catFilter === cat
            return (
              <button key={cat} onClick={() => setCatFilter(active ? null : cat)}
                className="text-xs px-3 py-1 rounded-full font-medium transition-all"
                style={{
                  background: active ? cc.bg   : 'var(--surface)',
                  color:      active ? cc.text  : 'var(--text-tertiary)',
                  border:     `1px solid ${active ? cc.border : 'var(--border)'}`,
                }}>
                {cat}
              </button>
            )
          })}

          {hasFilters && (
            <button onClick={() => { setQuery(''); setTypeFilter(null); setCatFilter(null) }}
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
          {Object.entries(grouped).map(([category, catSkills]) => {
            const colors = CATEGORY_COLORS[category] ?? { bg: '#f9fafb', text: '#374151', border: '#e5e7eb' }
            return (
              <section key={category}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}>
                    {category}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                    {catSkills.length} {catSkills.length === 1 ? 'skill' : 'skills'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {catSkills.map(skill => {
                    const tc = TYPE_COLORS[skill.skill_type ?? ''] ?? { bg: '#f3f4f6', text: '#6b7280' }
                    return (
                      <Link key={skill.id} href={`/skills/${skill.id}`}
                        className="flex items-start gap-4 p-4 rounded-xl border transition-colors hover:border-blue-200"
                        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                          style={{ background: colors.bg, color: colors.text }}>
                          <BookOpen size={15} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                              {skill.name}
                            </span>
                            {skill.skill_type && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                                style={{ background: tc.bg, color: tc.text }}>
                                {skill.skill_type}
                              </span>
                            )}
                            <span className="text-[10px] font-mono" style={{ color: 'var(--text-tertiary)' }}>
                              v{skill.version}
                            </span>
                          </div>
                          {skill.when_to_activate ? (
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                              <span style={{ color: 'var(--text-tertiary)' }}>Activar: </span>
                              {skill.when_to_activate}
                            </p>
                          ) : skill.description ? (
                            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{skill.description}</p>
                          ) : null}
                        </div>
                        <div className="text-[11px] flex-shrink-0 mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                          {skill.updated_at ? formatDate(skill.updated_at) : '—'}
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
