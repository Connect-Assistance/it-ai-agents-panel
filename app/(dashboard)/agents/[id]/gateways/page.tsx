import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

const GW_LABELS: Record<string, string> = {
  phone_inbound: 'phone inbound',
  webhook:       'webhook',
  backend_job:   'backend job',
  api:           'api',
}

const GW_COLORS: Record<string, { bg: string; text: string }> = {
  phone_inbound: { bg: '#dbeafe', text: '#1e40af' },
  webhook:       { bg: '#fef9c3', text: '#92400e' },
  backend_job:   { bg: '#f3e8ff', text: '#6d28d9' },
  api:           { bg: '#f0fdf4', text: '#15803d' },
}

export default async function AgentGatewaysPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [agentRes, gwRes] = await Promise.all([
    supabase.from('agents').select('id').eq('id', id).single(),
    supabase
      .from('agent_gateways')
      .select('*')
      .eq('agent_id', id)
      .order('created_at'),
  ])

  if (!agentRes.data) notFound()

  const gateways: any[] = gwRes.data ?? []

  return (
    <div className="p-8 max-w-4xl space-y-4">
      <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
        Gateways
      </h2>

      {gateways.length === 0 ? (
        <div className="rounded-xl p-10 border text-sm text-center" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-tertiary)' }}>
          Sin gateways configurados
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                {['Tipo', 'Nombre', 'Proveedor', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gateways.map((gw: any, i: number) => {
                const color = GW_COLORS[gw.type] ?? { bg: '#f3f4f6', text: '#6b7280' }
                return (
                  <tr
                    key={gw.id}
                    style={{ borderTop: i > 0 ? '1px solid var(--border)' : undefined, background: i % 2 === 0 ? 'var(--bg)' : 'var(--surface)' }}
                  >
                    <td className="px-4 py-3">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded" style={{ background: color.bg, color: color.text }}>
                        {GW_LABELS[gw.type] ?? gw.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                      {gw.name}
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                      {gw.provider ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      {gw.status === 'active' ? (
                        <span className="text-xs font-medium" style={{ color: '#15803d' }}>● active</span>
                      ) : (
                        <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>● inactive</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
