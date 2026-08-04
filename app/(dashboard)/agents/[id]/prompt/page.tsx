import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

export default async function AgentPromptPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: agent } = await supabase
    .from('agents')
    .select('id, name, system_prompt')
    .eq('id', id)
    .single()

  if (!agent) notFound()

  return (
    <div className="p-8 max-w-4xl space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
          System Prompt
        </h2>
        <button
          disabled
          className="text-xs px-3 py-1.5 rounded-lg border opacity-40 cursor-not-allowed"
          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          title="Editor próximamente (M7b)"
        >
          Editar
        </button>
      </div>

      {agent.system_prompt ? (
        <div
          className="rounded-xl p-5 border font-mono text-xs leading-relaxed whitespace-pre-wrap overflow-auto"
          style={{
            background: '#1f2937',
            borderColor: '#374151',
            color: '#e5e7eb',
            maxHeight: '70vh',
          }}
        >
          {agent.system_prompt}
        </div>
      ) : (
        <div
          className="rounded-xl p-12 border text-sm text-center space-y-2"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}
        >
          <div className="text-3xl opacity-20">≡</div>
          <div className="font-medium">Sin system prompt configurado</div>
          <div className="text-xs">Editable desde agents.system_prompt en Supabase.</div>
        </div>
      )}
    </div>
  )
}
