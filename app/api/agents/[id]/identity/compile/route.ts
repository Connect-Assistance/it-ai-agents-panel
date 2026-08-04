import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { commitFile, createTag } from '@/lib/github'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const { id } = await params
  const { systemPrompt } = await req.json()

  if (typeof systemPrompt !== 'string' || systemPrompt.trim().length === 0) {
    return NextResponse.json({ error: 'systemPrompt requerido' }, { status: 400 })
  }

  const compiled = systemPrompt.trim()

  // 1. Read current agent data (soul, instructions, current version)
  const { data: current } = await supabase
    .from('agents')
    .select('id, name, soul, instructions, prompt_version')
    .eq('id', id)
    .single()

  if (!current) {
    return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 })
  }

  const nextVersion = (current.prompt_version ?? 0) + 1

  // 2. Save compiled system_prompt + bump version in Supabase
  const { error } = await supabase
    .from('agents')
    .update({ system_prompt: compiled, prompt_version: nextVersion })
    .eq('id', id)

  if (error) {
    console.error('[identity/compile POST]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // 3. Commit files to GitHub
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ')
  const tagName   = `${id}-v${nextVersion}`
  const commitMsg = `feat(${id}): v${nextVersion} — ${timestamp}`

  const ghErrors: string[] = []
  let commitSha = ''

  // Commit each file — always commit even if empty (clears stale content)
  const files: [string, string][] = [
    [`${id}/SOUL.md`,          current.soul         ?? ''],
    [`${id}/AGENTS.md`,        current.instructions ?? ''],
    [`${id}/SYSTEM_PROMPT.md`, compiled],
  ]

  for (const [path, content] of files) {
    try {
      const sha = await commitFile(path, content, commitMsg)
      if (!commitSha && sha) commitSha = sha  // use first commit SHA for tag
    } catch (e: any) {
      ghErrors.push(e.message)
    }
  }

  // 4. Create version tag
  if (commitSha) {
    try {
      await createTag(tagName, commitSha)
    } catch (e: any) {
      ghErrors.push(`tag: ${e.message}`)
    }
  }

  return NextResponse.json({
    ok:      true,
    version: nextVersion,
    tag:     commitSha ? tagName : null,
    github:  ghErrors.length === 0 ? 'ok' : 'partial',
    errors:  ghErrors.length > 0 ? ghErrors : undefined,
  })
}
