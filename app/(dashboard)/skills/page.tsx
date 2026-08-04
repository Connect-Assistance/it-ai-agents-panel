import { createClient } from '@/lib/supabase/server'
import SkillsListClient from './SkillsListClient'

export default async function SkillsPage() {
  const supabase = await createClient()
  const { data: skills } = await supabase
    .from('skills')
    .select('id,name,description,skill_category,skill_type,when_to_activate,version,updated_at')
    .order('skill_category')
    .order('name')

  return <SkillsListClient skills={skills ?? []} />
}
