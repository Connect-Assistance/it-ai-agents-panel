import { useEffect, useState } from 'react'
import { listSkills } from '@/lib/api'
import type { Skill } from '@/types'
import { CardGrid, Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { PendingBackendNotice } from '@/components/ui/EmptyState'

export function SkillsList() {
  const [skills, setSkills] = useState<Skill[]>([])

  useEffect(() => {
    listSkills().then(setSkills)
  }, [])

  return (
    <div>
      <PendingBackendNotice endpoint="GET /skills" />
      <h1 style={{ fontSize: 20, fontWeight: 500, marginBottom: 16 }}>Skills</h1>
      <CardGrid>
        {skills.map((skill) => (
          <Card key={skill.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{skill.name}</div>
              <Badge>{skill.skill_category}</Badge>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>{skill.description}</p>
            <div className="mono" style={{ fontSize: 11 }}>{skill.id} · v{skill.version}</div>
          </Card>
        ))}
      </CardGrid>
    </div>
  )
}
