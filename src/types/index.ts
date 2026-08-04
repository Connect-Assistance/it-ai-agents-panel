// Espejo del schema real de Supabase (migrations/000_staging_baseline.sql + 010_restructure.sql
// + 015_heartbeat_schedules.sql). El backend (Azure Functions) es quien realmente los sirve —
// estos tipos documentan el contrato esperado mientras esa conexión está pendiente.

export type AgentStatus = 'planning' | 'active' | 'paused' | 'deprecated'
export type AgentChannel = 'voice' | 'internal' | 'email' | 'whatsapp'
export type AgentRuntime = 'elevenlabs' | 'claude-sdk' | 'cloud_run' | 'http' | string

export interface Agent {
  id: string
  client_id: string
  name: string
  description?: string | null
  channel?: AgentChannel | null
  status: AgentStatus
  owner?: string | null
  monthly_budget_usd?: number | null
  icon_label?: string | null
  icon_class?: string | null
  tech_stack?: string[]
  metrics_table?: string | null
  metrics_date_field?: string | null
  soul?: string | null
  instructions?: string | null
  system_prompt?: string | null
  prompt_version?: number | null
  model?: string | null
  heartbeat?: string | null
  heartbeat_config?: HeartbeatConfig | null
  created_at: string
  updated_at: string
}

export interface HeartbeatConfig {
  enabled?: boolean
  every?: string
  cron?: string
  model?: string
  isolatedSession?: boolean
  lightContext?: boolean
  ackToken?: string
  channel?: 'telegram' | 'slack' | 'webhook' | null
}

export interface AgentSchedule {
  id: string
  agent_id: string
  name: string
  description?: string | null
  cron_expression: string
  prompt: string
  channel?: 'telegram' | 'slack' | 'webhook' | null
  channel_config?: Record<string, unknown>
  enabled: boolean
  last_run_at?: string | null
  next_run_at?: string | null
  last_status?: 'ok' | 'alert' | 'error' | null
  run_count: number
}

export interface AgentRunLog {
  id: string
  agent_id: string
  schedule_id?: string | null
  run_type: 'heartbeat' | 'schedule' | 'manual'
  run_at: string
  status: 'ok' | 'alert' | 'error'
  output?: string | null
  model?: string | null
  tokens_used?: number | null
  duration_ms?: number | null
}

export type ToolType = 'acción' | 'integración'

export interface Tool {
  id: string
  name: string
  description?: string | null
  tool_type: ToolType
  category?: string | null
  provider?: string | null
  lives_on?: string | null
  auth_method?: string | null
  scopes_available?: string[]
  limitations?: string | null
  docs?: string | null
  input_schema?: Record<string, unknown> | null
  webhook_url?: string | null
}

export interface AgentTool {
  agent_id: string
  tool_id: string
  is_active: boolean
  scopes_granted?: string[]
  config_override?: Record<string, unknown> | null
  notes?: string | null
  tool?: Tool
}

export type SkillCategory = 'conversacional' | 'operacional' | 'analítico' | 'marca'

export interface Skill {
  id: string
  name: string
  skill_category?: SkillCategory | null
  version: string
  description?: string | null
  docs?: string | null
  updated_at: string
}

export type PlatformType = 'plataforma' | 'base_de_datos'
export type PlatformStatus = 'active' | 'planned' | 'inactive'

export interface Platform {
  id: string
  name: string
  description?: string | null
  platform_type: PlatformType
  provider?: string | null
  status: PlatformStatus
  docs_url?: string | null
  notes?: string | null
}

export type RunStatus = 'queued' | 'running' | 'waiting_hitl' | 'completed' | 'failed' | 'timed_out'

export interface AgentRun {
  run_id: string
  agent_id: string
  trigger_type: 'user_message' | 'schedule' | 'agent_call' | 'manual'
  acting_for?: string | null
  parent_run_id?: string | null
  status: RunStatus
  queued_at: string
  started_at?: string | null
  completed_at?: string | null
  input_tokens?: number | null
  output_tokens?: number | null
  cost_usd?: number | null
  error_message?: string | null
}

export interface JobBoardRequisition {
  id: string
  agent_name: string
  status: 'borrador' | 'en_revision' | 'aprobado' | 'en_construccion' | 'desplegado'
  owner?: string | null
  created_at: string
  jd?: string | null
  spec?: string | null
}

export interface PanelUser {
  email: string
  role: 'admin' | 'analyst'
  created_at: string
}
