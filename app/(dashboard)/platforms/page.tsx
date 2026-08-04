import { createClient } from '@/lib/supabase/server'
import { ExternalLink, Database, Server } from 'lucide-react'

type Platform = {
  id: string
  name: string
  description: string
  platform_type: string
  provider: string
  status: string
  docs_url: string
}

const TYPE_CONFIG: Record<string, { label: string; icon: typeof Server; bg: string; text: string; border: string }> = {
  plataforma:    { label: 'Plataforma',    icon: Server,   bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  base_de_datos: { label: 'Base de datos', icon: Database, bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  active:   { label: 'activa',   bg: '#dcfce7', text: '#15803d' },
  planned:  { label: 'planned',  bg: '#fef9c3', text: '#a16207' },
  inactive: { label: 'inactiva', bg: '#f3f4f6', text: '#9ca3af' },
}

export default async function PlatformsPage() {
  const supabase = await createClient()
  const { data: platforms } = await supabase
    .from('platforms')
    .select('*')
    .order('platform_type')
    .order('name')

  const grouped = (platforms ?? []).reduce<Record<string, Platform[]>>((acc, p) => {
    const type = p.platform_type ?? 'plataforma'
    if (!acc[type]) acc[type] = []
    acc[type].push(p)
    return acc
  }, {})

  return (
    <div className="p-8 max-w-5xl">

      <div className="mb-8">
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Plataformas
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {platforms?.length ?? 0} plataformas e infraestructura
        </p>
      </div>

      <div className="space-y-8">
        {Object.entries(grouped).map(([type, typePlatforms]) => {
          const cfg = TYPE_CONFIG[type] ?? TYPE_CONFIG.plataforma
          const Icon = cfg.icon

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
                  {typePlatforms.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {typePlatforms.map(platform => {
                  const statusCfg = STATUS_CONFIG[platform.status] ?? STATUS_CONFIG.active

                  return (
                    <div
                      key={platform.id}
                      className="flex items-start gap-4 p-4 rounded-xl border"
                      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                      {/* Icon */}
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: cfg.bg, color: cfg.text }}
                      >
                        <Icon size={16} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                            {platform.name}
                          </span>
                          <span
                            className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                            style={{ background: statusCfg.bg, color: statusCfg.text }}
                          >
                            {statusCfg.label}
                          </span>
                          {platform.provider && (
                            <span className="text-[10px] font-mono" style={{ color: 'var(--text-tertiary)' }}>
                              {platform.provider}
                            </span>
                          )}
                        </div>
                        {platform.description && (
                          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {platform.description}
                          </p>
                        )}
                      </div>

                      {platform.docs_url && (
                        <a
                          href={platform.docs_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs flex-shrink-0 hover:opacity-70 transition-opacity"
                          style={{ color: 'var(--accent-blue)' }}
                        >
                          Docs <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
