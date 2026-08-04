const GITHUB_API = 'https://api.github.com'

function ghHeaders() {
  return {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  } as Record<string, string>
}

async function getFileSha(path: string): Promise<string | null> {
  const owner = process.env.GITHUB_OWNER
  const repo  = process.env.GITHUB_REPO
  const res = await fetch(`${GITHUB_API}/repos/${owner}/${repo}/contents/${path}`, {
    headers: ghHeaders(),
  })
  if (!res.ok) return null
  const data = await res.json()
  return (data as any).sha ?? null
}

// Returns the commit SHA of the new commit
export async function commitFile(
  path: string,
  content: string,
  message: string,
): Promise<string> {
  const owner = process.env.GITHUB_OWNER
  const repo  = process.env.GITHUB_REPO
  const sha   = await getFileSha(path)

  const body: Record<string, string> = {
    message,
    content: Buffer.from(content, 'utf8').toString('base64'),
  }
  if (sha) body.sha = sha

  const res = await fetch(`${GITHUB_API}/repos/${owner}/${repo}/contents/${path}`, {
    method:  'PUT',
    headers: ghHeaders(),
    body:    JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as any).message ?? `GitHub error ${res.status} on ${path}`)
  }

  const data = await res.json()
  return (data as any).commit?.sha ?? ''
}

export async function createTag(
  tagName: string,
  commitSha: string,
): Promise<void> {
  const owner = process.env.GITHUB_OWNER
  const repo  = process.env.GITHUB_REPO

  const res = await fetch(`${GITHUB_API}/repos/${owner}/${repo}/git/refs`, {
    method:  'POST',
    headers: ghHeaders(),
    body:    JSON.stringify({
      ref: `refs/tags/${tagName}`,
      sha: commitSha,
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as any).message ?? `Tag creation error ${res.status}`)
  }
}
