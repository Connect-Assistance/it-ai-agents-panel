import { useEffect, useState } from 'react'
import { listJobBoard } from '@/lib/api'
import type { JobBoardRequisition } from '@/types'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { Badge } from '@/components/ui/Badge'
import { PendingBackendNotice } from '@/components/ui/EmptyState'

export function JobBoardList() {
  const [reqs, setReqs] = useState<JobBoardRequisition[]>([])

  useEffect(() => {
    listJobBoard().then(setReqs)
  }, [])

  const columns: Column<JobBoardRequisition>[] = [
    { header: 'Agente propuesto', cell: (r) => r.agent_name },
    { header: 'Estado', cell: (r) => <Badge>{r.status.replace('_', ' ')}</Badge> },
    { header: 'Owner', cell: (r) => r.owner ?? '—' },
    { header: 'Creado', cell: (r) => new Date(r.created_at).toLocaleDateString('es-CR') },
  ]

  return (
    <div>
      <PendingBackendNotice endpoint="GET /job-board" />
      <h1 style={{ fontSize: 20, fontWeight: 500, marginBottom: 16 }}>Job Board</h1>
      <DataTable columns={columns} rows={reqs} getRowKey={(r) => r.id} />
    </div>
  )
}
