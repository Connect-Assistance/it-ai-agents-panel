# Soda Agent Platform — Arquitectura

> **Última actualización:** 2026-07-03 (Session 10+ — Next.js 15 migration; period toggles; dynamic queries; tools redesign; isSuccess helpers; SEO fallback)  
> **Status:** Documento vivo — refleja el estado actual del sistema y las decisiones de diseño tomadas

---

## Visión general

El Soda Agent Platform es el sistema operativo de agentes AI para Soda. Su objetivo es que **la configuración de cada agente viva en un lugar canónico y editable**, independiente del runtime que lo ejecute.

```
┌─────────────────────────────────────────────────────────────┐
│                    WHAT EXISTS TODAY                         │
│                                                             │
│  Control Panel (HTML/Vercel)                                │
│  ─────────────────────────────────────────────────────────  │
│  Supabase (config store)                                    │
│  ─────────────────────────────────────────────────────────  │
│  AI Runtime    │  Tools & Integraciones                     │
│  ElevenLabs    │  Modal functions / webhooks / APIs         │
│  Modal         │  HubSpot / DataForSEO / GSC / Asana        │
└─────────────────────────────────────────────────────────────┘
```

---

## Los 4 conceptos del catálogo

### Skills — documentos de instrucción
Un skill es un **documento markdown** que describe cómo el agente debe pensar y actuar en un dominio específico. No ejecuta nada directamente.

- **Ejemplos:** Manejo de objeciones SDR, Protocolo de transferencia CX, Metodología SEO Research
- **Atributos:** versión, categoría (conversacional / operacional / analítico / marca), markdown docs
- **Cómo se usa:** el agente carga el skill registry al inicio (nombre + descripción). Cuando lo necesita, fetcha el doc completo via `read_skill(skill_id)` — **carga lazy**

### Tools — capacidades ejecutables
Un tool es algo que el agente **puede llamar** para hacer algo. Se dividen en:

| Tipo | Qué es | Ejemplos |
|------|--------|----------|
| **Acción** | Tool que ejecuta una acción directa en el contexto del agente | `el-transfer-call`, `el-end-call`, `custom-customer-lookup`, `modal-screenshot` |
| **Integración** | Tool que conecta con una API o sistema externo | `modal-dataforseo`, `modal-gsc`, `hubspot-crm`, `modal-asana-task` |

### Platforms — infraestructura
Las plataformas son la **capa de infraestructura** donde viven y corren los agentes. Son visibilidad operacional, no configuración.

- **ElevenLabs** — runtime de voz (CX Agent, SDR Agent)
- **Modal** — cómputo serverless Python (SEO agents)
- **Render** — backend customer-facing (webhooks post-llamada)
- **Supabase** — base de datos del sistema
- **Twilio** — telefonía (números, llamadas)

### Agents — definición del agente
Cada agente tiene su `system_prompt`, sus `tools` asignados, y sus `skills` asignados. Todo esto vive en Supabase y es editable desde el control panel.

---

## Supabase como Config Store

**Supabase es la fuente de verdad** para todo lo que define a un agente: quién es, qué puede hacer, y cómo actúa.

```
soda-agents (proyecto Supabase)
├── agents           — definición de cada agente (system_prompt, model, platform, status)
├── tools            — catálogo de tools disponibles (tool_type, provider, lives_on)
├── agent_tools      — asignaciones agente↔tool (con config_override, is_active)
├── skills           — catálogo de skills (version, skill_category, docs markdown)
├── platforms        — catálogo de infraestructura (platform_type, status, docs_url)
├── agent_runs       — historial de runs del SEO agent
├── cx_calls         — historial de llamadas del CX agent
└── sdr_calls        — historial de llamadas del SDR agent
```

### Por qué Supabase (y no archivos)
- Editable desde el control panel sin tocar código ni hacer deploy
- Permite múltiples agentes compartir el mismo catálogo
- RLS nativa — anon key para read-only en el panel; write requiere auth
- Multi-tenant desde el inicio (`client_id` en tablas de observabilidad)

---

## Agent Runtime Pattern

### Cómo arranca un agente (target state)

```python
async def run(instruction: str, context: dict) -> dict:
    # 1. Cargar config desde Supabase
    agent_config = await supabase.from_("agents").select("*").eq("id", AGENT_ID).single()
    
    # 2. Cargar tool registry
    tools = await supabase.from_("agent_tools") \
        .select("tools(*)").eq("agent_id", AGENT_ID).eq("is_active", True)
    
    # 3. Cargar skill registry (solo nombre + descripción — lazy)
    skill_registry = await supabase.from_("agent_tools") \
        .select("skills(id, name, description)").eq("agent_id", AGENT_ID)
    
    # 4. Construir system prompt
    system = agent_config["system_prompt"] + build_skill_registry_section(skill_registry)
    
    # 5. Correr loop del agente
    return await agent_loop(system, tools, instruction, context)

async def read_skill(skill_id: str) -> str:
    """Built-in tool: carga el doc completo de un skill cuando el agente lo necesita."""
    skill = await supabase.from_("skills").select("docs").eq("id", skill_id).single()
    return skill["docs"]
```

### Estado actual vs target

| Componente | Estado actual | Target |
|---|---|---|
| SEO Agent config | Hardcodeado en Python | Desde Supabase |
| CX/SDR system prompt | En ElevenLabs UI | Supabase + sync a ElevenLabs |
| Tool assignments | `agent_tools` en Supabase (catálogo) | Cargado en runtime |
| Skill assignments | `agent_skills` + Supabase | Lazy-loaded via `read_skill` |
| Panel write | Read-only (anon key) | Edición autenticada (M7a) |

---

## ElevenLabs — enfoque especial

Los agentes de ElevenLabs (CX y SDR) **son gestionados dentro de la plataforma ElevenLabs**. No cargan config desde Supabase en runtime porque ElevenLabs maneja su propio ciclo.

**Flujo actual:**
```
ElevenLabs (fuente de verdad operacional) → post-call webhook → Render → Supabase (observabilidad)
```

**Flujo futuro con sync:**
```
Control Panel → Supabase → Edge Function (sync-to-elevenlabs) → ElevenLabs API
```

El control panel tendrá un botón "Sync → ElevenLabs" que haga el push cuando el system prompt o las tools cambian. Hasta que eso exista, los cambios se hacen directamente en ElevenLabs y se reflejan manualmente en Supabase.

---

## GitHub como Audit Trail

El control panel edita Supabase directamente. GitHub recibe auto-commits de los cambios de config para tener historial de versiones.

```
Panel UI (edita) → Supabase (fuente de verdad) → auto-commit → GitHub (historial)
                                                              ↑
                                              No para deployment — solo para audit trail
```

El agente **nunca lee de GitHub**. GitHub es solo history.

---

## Anthropic Managed Agents — capa complementaria

Los Managed Agents de Anthropic (abril 2026) son el **runtime + sesión**, no la config. Son capas independientes:

| Capa | Qué hace | Quién lo maneja |
|------|----------|-----------------|
| Config Store | Qué es el agente y qué puede hacer | Supabase + Control Panel |
| AI Runtime | Cómo corre, sesión durable, resilience | Managed Agents / Modal |
| Tools | Qué ejecuta | Webhooks / APIs / MCPs |

**Session** — log durable fuera del context window (el agente no pierde estado si el context se llena)  
**Harness** — ejecución desacoplada y restartable (si falla, se puede reanudar)  
**Sandbox** — entorno de ejecución aislado

Managed Agents **no cambia la arquitectura de config** — sigue siendo Supabase como config store. Solo cambia quién corre el agente.

---

## Arquitectura en 4 capas

```
┌──────────────────────────────────────────────────────────────┐
│  CAPA 1: EDICIÓN                                             │
│  Control Panel (Vercel)                                      │
│  • Vista de agentes, tools, skills, plataformas             │
│  • Editor de system prompt (M7b)                            │
│  • Asignación de tools/skills a agentes (M7a)               │
└──────────────────────┬───────────────────────────────────────┘
                       │ read/write (auth)
┌──────────────────────▼───────────────────────────────────────┐
│  CAPA 2: CONFIG STORE                                        │
│  Supabase (soda-agents project)                             │
│  • agents, tools, skills, platforms, agent_tools            │
│  • agent_runs, cx_calls, sdr_calls (observabilidad)         │
│  • RLS: anon → read-only; authenticated → write             │
└──────────────────────┬───────────────────────────────────────┘
                       │ load at runtime
┌──────────────────────▼───────────────────────────────────────┐
│  CAPA 3: AI RUNTIME                                          │
│  ElevenLabs — CX Agent, SDR Agent (voz)                     │
│  Modal — SEO Research, Technical, Content, Analytics        │
│  (futuro: Anthropic Managed Agents para sesiones durables)  │
└──────────────────────┬───────────────────────────────────────┘
                       │ calls
┌──────────────────────▼───────────────────────────────────────┐
│  CAPA 4: TOOLS & INTEGRACIONES                              │
│  Acciones: el-transfer-call, customer-lookup, lead-capture  │
│  Integraciones: DataForSEO, GSC, Asana, HubSpot, Langfuse  │
│  Infraestructura: Render (webhooks), Twilio (telefonía)     │
└──────────────────────────────────────────────────────────────┘
```

---

## Schema del catálogo (post migration 010)

### `skills`
```sql
id             TEXT PRIMARY KEY   -- 'cx-transferencia-llamada'
name           TEXT               -- 'Manejo de transferencia de llamada'
version        TEXT DEFAULT '1.0'
skill_category TEXT               -- 'conversacional' | 'operacional' | 'analítico' | 'marca'
description    TEXT               -- resumen de 1-2 líneas
docs           TEXT               -- markdown completo del skill
updated_at     TIMESTAMPTZ
```

### `tools`
```sql
id              TEXT PRIMARY KEY  -- 'el-transfer-call'
name            TEXT
description     TEXT
tool_type       TEXT              -- 'acción' | 'integración'
category        TEXT              -- 'voice' | 'crm' | 'analytics' | ...
provider        TEXT              -- 'elevenlabs' | 'custom' | 'google' | ...
lives_on        TEXT              -- 'elevenlabs' | 'modal' | 'render'
auth_method     TEXT              -- 'native' | 'webhook_secret' | 'api_key' | ...
scopes_available TEXT[]
limitations     TEXT
docs            TEXT              -- documentación adicional (opcional)
```

### `platforms`
```sql
id              TEXT PRIMARY KEY  -- 'platform-elevenlabs'
name            TEXT
platform_type   TEXT              -- 'plataforma' | 'base_de_datos'
provider        TEXT
description     TEXT
status          TEXT              -- 'active' | 'planned' | 'inactive'
docs_url        TEXT
```

### `agent_tools`
```sql
agent_id        TEXT REFERENCES agents(id)
tool_id         TEXT REFERENCES tools(id)
is_active       BOOLEAN DEFAULT TRUE
scopes_granted  TEXT[]
config_override JSONB             -- e.g. {"transfer_number": "+17874150611"}
notes           TEXT
```

---

## Templates de documentación

### Template: Tool

```markdown
## [Nombre del Tool]

**ID:** `tool-id`  
**Tipo:** acción | integración  
**Provider:** elevenlabs | modal | custom | google | ...  
**Vive en:** elevenlabs | modal | render  
**Auth:** native | webhook_secret | api_key | oauth | service_account  

### Qué hace
[Una oración. Qué ejecuta y qué retorna.]

### Cuándo usarlo
[Condiciones concretas que triggean este tool.]

### Scopes disponibles
- `scope_1` — qué permite
- `scope_2` — qué permite

### Limitaciones
[Qué no puede hacer, rate limits, dependencias.]

### Config de ejemplo
```json
{
  "endpoint": "https://...",
  "key": "valor"
}
```
```

### Template: Skill

```markdown
## [Nombre del Skill]

**Versión:** 1.0  
**Categoría:** conversacional | operacional | analítico | marca  
**Agente(s):** [qué agentes usan este skill]

### Propósito
[Qué comportamiento o conocimiento aporta este skill al agente.]

---

## [Sección principal: protocolo / metodología / estrategia]
[Contenido sustantivo del skill en markdown.]

## Tools que usa
| Tool | Para qué |
|------|----------|
| `tool-id` | descripción |

## Notas
[Detalles operacionales, edge cases, cosas a evitar.]
```

---

## Estado del catálogo — junio 2026

### Skills (3)
| ID | Nombre | Categoría | Agente |
|----|--------|-----------|--------|
| `cx-transferencia-llamada` | Manejo de transferencia de llamada | conversacional | CX Agent |
| `sdr-manejo-objeciones` | Manejo de objeciones | conversacional | SDR Agent |
| `seo-research-methodology` | Metodología de SEO Research | operacional | SEO Research |

### Tools (17+)
**Acciones (8):** el-transfer-call, el-end-call, el-language-detection, el-sms, custom-customer-lookup, custom-appointment, custom-lead-capture, modal-screenshot

**Integraciones (9+):** modal-dataforseo, modal-gsc, modal-content-gen, modal-asana-task, modal-langfuse-trace, modal-gsc-sitemap, claude-llm, pagespeed-api, hubspot-crm, asana-mcp, dataforseo, gsc-api, site-crawler, webflow-cms

### Plataformas (5)
platform-elevenlabs, platform-modal, platform-render, platform-supabase, platform-twilio

---

## Estado actual del Control Panel (julio 2026)

### Stack
- **Framework:** Next.js 15 App Router (migrado desde index.html — junio/julio 2026)
- **Data:** Supabase vía `@supabase/ssr` con `createServerClient`
- **Auth:** Supabase magic link
- **Deploy:** Vercel (auto-deploy en push a main)
- **Pattern:** Server Components fetcha 30d → Client Components filtran con `useMemo` (Hoy/7d/30d)

### Vistas construidas
| Ruta | Tipo | Estado |
|------|------|--------|
| `/overview` | Server + Client | ✅ Con toggle Hoy/7d/30d |
| `/agents/[id]/performance` | Server + Client | ✅ Con toggle + SEO fallback |
| `/agents/[id]/tools` | Server only | ✅ Card layout framework-aligned |
| `/agents/[id]/skills` | Server only | ⏳ Rediseño pendiente |
| `/agents/[id]/gateways` | Server only | ✅ |
| `/teams/cx` | Server + Client | ✅ Con toggle, dinámico por metrics_table |
| `/teams/seo` | Server + Client | ✅ Con toggle, dinámico por metrics_table |

### Helpers normalizados
```typescript
function isSuccess(s) { return s === 'success' || s === 'completed' }
function isError(s)   { return s === 'error'   || s === 'failed'    }
```

### Queries dinámicas por metrics_table
- CX team: `WHERE metrics_table = 'cx_calls'`
- SEO team: `WHERE metrics_table = 'agent_runs'`
- Sin hardcoded agent IDs — nuevo agente = INSERT en tabla `agents`

---

## Próximos pasos

### Inmediatos
| Tarea | Detalle |
|-------|---------|
| Git commit + push | Todos los archivos de la migración Next.js |
| Fix metrics_table null | `claims-agent` y `sdr-agent` tienen `metrics_table = null` — SQL en Supabase |
| Skills tab redesign | Esperar guidelines doc; misma estructura card que tools |
| Overview Negocio/Técnico | Nuevas cols en tabla `agents` para JD fields (responsabilidades, KPIs) |

### Milestone 7 — Catálogo editable desde el panel
| Sub-milestone | Qué construye | Unlocks |
|---|---|---|
| **M7a** | RLS write policies + UI: crear/editar skills, asignar a agentes, toggle active | Panel como herramienta de gestión real |
| **M7b** | Editor de system prompt en agent detail tab | Config completa de agentes desde el panel |
| **M7c** | Supabase Edge Function `sync-to-elevenlabs` | Panel como fuente de verdad para agentes ElevenLabs |
| **M7d** | Botón Sync en agent detail panel | Push de cambios a ElevenLabs con un click |
| **M7e** | SEO agent: cargar config desde Supabase en runtime | `run(instruction, context)` estándar, lazy skill loading |

---

## Decisiones de diseño registradas

| Decisión | Qué elegimos | Por qué |
|---|---|---|
| Skills = docs, no code | Markdown en campo `docs` de la DB | Editable desde panel; el agente lee el texto |
| Lazy skill loading | Registry al inicio, doc completo solo cuando lo necesita | Evita tokens innecesarios en el context |
| ElevenLabs gestionado en ElevenLabs | Sync a Supabase para visibilidad | ElevenLabs no puede cargar config externamente |
| Platforms como entidad separada | Tabla `platforms`, no en tools | Son infraestructura, no capacidades ejecutables |
| Tool filter tabs (no subcategorías) | Client-side filter con `_toolsAllRows` cache | Simple, sin queries extra, misma velocidad |
| Option A para skill docs | Todo en `docs` field (no tabla separada) | Suficiente para skills simples; Option B cuando hay múltiples attachments |
| GitHub como audit trail | Auto-commit en writes del panel | No para deployment — solo historial de cambios |
| Managed Agents = runtime, no config | Capas independientes | Cambiar el runtime no afecta la config y viceversa |

---

*Created: 2026-06-18 | Project: soda-intelligence-stack*
