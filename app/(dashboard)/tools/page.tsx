import { createClient } from '@/lib/supabase/server'
import ToolsListClient from './ToolsListClient'

export default async function ToolsPage() {
  const supabase = await createClient()
  const { data: tools, error } = await supabase
    .from('tools')
    .select('id,name,description,category,provider,tool_type,lives_on')
    .order('tool_type')
    .order('provider')
    .order('name')

  if (error) console.error('[tools/page]', error.message)

  return <ToolsListClient tools={tools ?? []} />
}
