import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import ToolEditClient from './ToolEditClient'

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: tool }, { data: assignments }] = await Promise.all([
    supabase.from('tools').select('*').eq('id', id).single(),
    supabase
      .from('agent_tools')
      .select('agent_id, scopes_granted, is_active, notes, agents(name, status)')
      .eq('tool_id', id),
  ])

  if (!tool) notFound()

  return (
    <div className="p-8 max-w-3xl">
      <Link
        href="/tools"
        className="inline-flex items-center gap-1.5 text-sm mb-6 hover:opacity-70 transition-opacity"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={14} />
        Tools
      </Link>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
          {tool.name}
        </h1>
        <span className="text-xs font-mono px-2 py-0.5 rounded" style={{ background: '#f3f4f6', color: 'var(--text-tertiary)' }}>
          {tool.id}
        </span>
      </div>

      {/* Editable form */}
      <ToolEditClient tool={tool} />

      {/* Agents using this tool */}
      {assignments && assignments.length > 0 && (
        <>
          <hr style={{ borderColor: 'var(--border)' }} className="my-8" />
          <section>
            <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
              Agentes que usan este tool ({assignments.length})
            </h2>
            <div className="space-y-2">
              {assignments.map((a: any) => (
                <Link
                  key={a.agent_id}
                  href={`/agents/${a.agent_id}/tools`}
                  className="flex items-center justify-between p-3 rounded-lg border hover:border-blue-200 transition-colors"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <div>
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {(a.agents as any)?.name ?? a.agent_id}
                    </span>
                    {a.notes && (
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{a.notes}</p>
                    )}
                  </div>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                    style={{
                      background: a.is_active ? '#dcfce7' : '#f3f4f6',
                      color:      a.is_active ? '#15803d' : '#6b7280',
                    }}>
                    {a.is_active ? 'activo' : 'inactivo'}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
