import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { marked } from 'marked'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import SkillEditClient from './SkillEditClient'

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  conversacional: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  operacional:    { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  analítico:      { bg: '#faf5ff', text: '#7e22ce', border: '#e9d5ff' },
  marca:          { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa' },
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  proceso:        { bg: '#dbeafe', text: '#1e40af' },
  contexto:       { bg: '#dcfce7', text: '#15803d' },
  comportamiento: { bg: '#f3e8ff', text: '#6b21a8' },
  mixto:          { bg: '#fed7aa', text: '#9a3412' },
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-PR', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
}

export default async function SkillDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ edit?: string }>
}) {
  const { id } = await params
  const { edit } = await searchParams
  const supabase = await createClient()

  const { data: skill } = await supabase.from('skills').select('*').eq('id', id).single()
  if (!skill) notFound()

  const catColors  = CATEGORY_COLORS[skill.skill_category ?? ''] ?? { bg: '#f9fafb', text: '#374151', border: '#e5e7eb' }
  const typeColors = TYPE_COLORS[skill.skill_type ?? ''] ?? { bg: '#f3f4f6', text: '#6b7280' }
  const isEdit     = edit === '1'

  const htmlContent = (!isEdit && skill.docs)
    ? await marked(skill.docs, { async: false } as any)
    : null

  return (
    <div className="p-8 max-w-3xl">
      {/* Back */}
      <Link href="/skills" className="inline-flex items-center gap-1.5 text-sm mb-6"
        style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft size={13} /> Skills
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
            {skill.name}
          </h1>
          <div className="flex items-center gap-2 flex-wrap">
            {skill.skill_type && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: typeColors.bg, color: typeColors.text }}>
                {skill.skill_type}
              </span>
            )}
            {skill.skill_category && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: catColors.bg, color: catColors.text, border: `1px solid ${catColors.border}` }}>
                {skill.skill_category}
              </span>
            )}
            <span className="text-xs font-mono" style={{ color: 'var(--text-tertiary)' }}>v{skill.version}</span>
            {skill.updated_at && (
              <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                · {formatDate(skill.updated_at)}
              </span>
            )}
          </div>
        </div>
        {isEdit ? (
          <Link href={`/skills/${id}`}
            className="text-xs px-3 py-1.5 rounded-lg"
            style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
            ← Ver
          </Link>
        ) : (
          <Link href={`/skills/${id}?edit=1`}
            className="text-xs px-3 py-1.5 rounded-lg font-medium text-white"
            style={{ background: '#2563eb' }}>
            Editar
          </Link>
        )}
      </div>

      {isEdit ? (
        <SkillEditClient skill={skill} />
      ) : (
        <div className="space-y-5">
          {/* Activation box */}
          {skill.when_to_activate && (
            <div className="rounded-xl border p-4 space-y-3"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider mb-1"
                  style={{ color: 'var(--text-tertiary)' }}>Cuándo activar</p>
                <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{skill.when_to_activate}</p>
              </div>
              {skill.when_not_to_activate && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider mb-1"
                    style={{ color: 'var(--text-tertiary)' }}>Cuándo NO activar</p>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{skill.when_not_to_activate}</p>
                </div>
              )}
            </div>
          )}

          {/* References */}
          {((skill.tools_referenced?.length > 0) || (skill.related_skills?.length > 0)) && (
            <div className="rounded-xl border p-4 space-y-3"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
              {skill.tools_referenced?.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider mb-2"
                    style={{ color: 'var(--text-tertiary)' }}>Tools que usa</p>
                  <div className="flex flex-wrap gap-1.5">
                    {skill.tools_referenced.map((t: string) => (
                      <Link key={t} href={`/tools/${t}`}
                        className="text-[11px] font-mono px-2 py-0.5 rounded hover:underline"
                        style={{ background: '#eff6ff', color: '#1d4ed8' }}>
                        {t}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {skill.related_skills?.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider mb-2"
                    style={{ color: 'var(--text-tertiary)' }}>Skills relacionados</p>
                  <div className="flex flex-wrap gap-1.5">
                    {skill.related_skills.map((s: string) => (
                      <Link key={s} href={`/skills/${s}`}
                        className="text-[11px] px-2 py-0.5 rounded hover:underline"
                        style={{ background: '#f3f4f6', color: '#374151' }}>
                        {s}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          {skill.description && (
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {skill.description}
            </p>
          )}

          {/* Markdown content */}
          <hr style={{ borderColor: 'var(--border)' }} />
          {htmlContent ? (
            <div className="prose-skill" dangerouslySetInnerHTML={{ __html: htmlContent }} />
          ) : (
            <p className="text-sm italic py-8 text-center" style={{ color: 'var(--text-tertiary)' }}>
              Sin contenido todavía —{' '}
              <Link href={`/skills/${id}?edit=1`} style={{ color: '#2563eb' }}>agregar</Link>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
