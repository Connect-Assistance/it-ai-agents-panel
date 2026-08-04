# IT AI Agents Panel — Frontend

Panel de observabilidad y gestión para los agentes de IA de Connect (Antonio, SODA CX, KAI Academy, y los que sigan).

## Stack

- **Framework:** Vite + React 19 + TypeScript
- **Routing:** react-router-dom
- **Auth:** Firebase Auth (Google SSO, allowlist `@connect.inc`) — mismo proyecto que `connect-auth-api`
- **Hosting:** GitHub Pages, dominio custom `ai-agents-panel.connectlabs.tech`
- **Backend:** Azure Functions v4 — **PENDIENTE DE CONECTAR** (ver estado abajo)

## Estado actual — ⚠️ backend no conectado

Todo el frontend corre sobre **datos mock** (`src/lib/mockData.ts`). El archivo `src/lib/api.ts` es el
único punto de contacto con el backend — cada función tiene una rama `USE_MOCKS` y una rama real ya
escrita, comentada como pendiente.

**Para conectar el backend real:**

1. Desplegar el Function App (Azure Functions v4, Node.js 22) con los endpoints listados abajo
2. Definir `VITE_API_BASE_URL` en `.env.local` (o como secret de GitHub Actions para el deploy)
3. En `src/lib/api.ts`, cambiar `USE_MOCKS = false`
4. Nada más debería cambiar en las páginas — todas consumen las funciones de `api.ts`, no `fetch()` directo

### Endpoints que el backend debe exponer

| Método | Ruta | Usado por |
|---|---|---|
| GET | `/agents` | Overview, AgentsList, Teams |
| GET | `/agents/{id}` | AgentDetailLayout |
| POST | `/agents/{id}/identity/compile` | AgentIdentityTab |
| POST | `/agents/{id}/heartbeat/run` | AgentSchedulesTab |
| GET | `/agents/{id}/schedules` | AgentSchedulesTab |
| GET | `/agents/{id}/tools` | AgentToolsTab |
| GET | `/agents/{id}/skills` | AgentSkillsTab |
| GET | `/agents/{id}/runs` | AgentPerformanceTab |
| POST | `/v1/spawn` | (uso futuro) |
| GET | `/tools` | ToolsList |
| GET | `/skills` | SkillsList |
| GET | `/platforms` | Platforms |
| GET | `/job-board` | JobBoardList |
| GET | `/admin/users` | AdminUsers |
| POST | `/admin/invite` | AdminUsers |

Todos (salvo lecturas públicas si se decide) deben validar el header `Authorization: Bearer <firebase_id_token>`
y chequear permisos contra la base de auth de `connect-auth-api` (`applications`/`roles`/`role_permissions`),
con una fila nueva `app_id = "it-ai-agents-panel"`.

## Correr local

```bash
npm install
cp .env.example .env.local   # completar Firebase config
npm run dev
```

## Deploy

Push a `main` dispara `.github/workflows/deploy.yml` → build → GitHub Pages.
Requiere estos secrets en el repo (Settings → Secrets → Actions):
`VITE_API_BASE_URL`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.

El archivo `public/CNAME` ya apunta a `ai-agents-panel.connectlabs.tech` — falta el registro DNS
(`CNAME` → `<owner>.github.io`) y habilitar Pages en Settings → Pages → Source: GitHub Actions.

## Diseño

Dark (`#171717`/`#212121`), Geist, sin gradientes ni emojis — mismo lenguaje visual que
`ai-agents.connectlabs.tech`. Tipografía monoespaciada reservada para IDs y valores técnicos
(`agent_id`, `run_id`, cron expressions) para distinguir dato técnico de texto humano.
