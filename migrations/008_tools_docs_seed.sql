-- ══════════════════════════════════════════════════════════════
-- Seed 008: README docs para cada tool del catálogo
-- Run AFTER migration 007_docs_field.sql
-- ══════════════════════════════════════════════════════════════


UPDATE tools SET docs = $docs$
## Supabase CX Lookup

Acceso de lectura (y escritura controlada) a la base de datos del proyecto `soda-agents` en Supabase. Es el repositorio central de datos de clientes, subscripciones, y llamadas del CX Agent.

### Acciones disponibles

| Scope | Qué permite |
|-------|-------------|
| `query_table` | SELECT con filtros sobre cualquier tabla permitida |
| `read_row` | Leer una fila por ID o clave primaria |
| `insert_row` | Insertar registros nuevos (ej. nuevo evento de llamada) |
| `update_row` | Actualizar campos de una fila existente |
| `delete_row` | Eliminar fila — scope restringido, solo para limpieza |
| `call_rpc` | Ejecutar funciones RPC definidas en Supabase |

### Tablas principales

- `cx_calls` — Registro de llamadas: duración, transcripción, resultado
- `agents` — Inventario de agentes y su configuración
- `tools`, `skills` — Catálogo de capacidades
- `agent_tools`, `agent_skills` — Asignaciones agente ↔ herramienta

### Autenticación

Usa `service_role` key para operaciones de escritura. El anon key solo tiene SELECT habilitado vía RLS policies.

```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### Configuración en Render

El backend en Render accede con `service_role` para poder escribir post-call data. Las políticas RLS garantizan que el anon key (panel) solo puede leer.

### Notas

- Los cambios a `cx_calls` via `insert_row` disparan el webhook de observabilidad
- Nunca usar `delete_row` en producción sin backup previo
$docs$ WHERE id = 'supabase-cx';


UPDATE tools SET docs = $docs$
## Twilio Voice

Gestión de llamadas telefónicas: routing, transferencias, y números de teléfono. Actualmente Twilio está integrado dentro de ElevenLabs para el manejo de transferencias, no como integración directa.

### Acciones disponibles

| Scope | Qué permite |
|-------|-------------|
| `transfer_call` | Transferir llamada activa a otro número |
| `make_outbound` | Iniciar una llamada saliente (SDR, campañas) |
| `read_call_logs` | Leer historial de llamadas del número |
| `manage_numbers` | Configurar números comprados en Twilio |

### Estado actual

⚠️ Twilio se usa indirectamente vía ElevenLabs. El scope `transfer_call` se ejecuta a través del skill `el-transfer-call` (ElevenLabs native), que internamente usa la integración Twilio del workspace.

El scope `make_outbound` está **pendiente** — necesario para el SDR Agent cuando inicie campañas de llamadas salientes.

### Número actual

```
+1 (787) 415-0611  — Soda CX línea principal
```

### Para activar llamadas salientes

1. Adquirir número saliente en Twilio Console
2. Configurar TwiML App apuntando al webhook de ElevenLabs
3. Activar scope `make_outbound` en el SDR Agent

### Notas

- Los logs de Twilio se consultan vía Twilio Console o API
- No hay integración directa a Supabase — los call logs relevantes se guardan vía webhook de ElevenLabs
$docs$ WHERE id = 'twilio-voice';


UPDATE tools SET docs = $docs$
## ElevenLabs Conversational AI

Plataforma de agentes de voz en tiempo real. Maneja síntesis de voz, turn-taking, y el ciclo completo de una conversación. Es el runtime principal del CX Agent y SDR Agent.

### Acciones disponibles

| Scope | Qué permite |
|-------|-------------|
| `run_conversation` | Iniciar y gestionar una sesión de conversación |
| `read_transcripts` | Leer transcripciones de llamadas completadas |
| `send_webhook` | Enviar datos post-llamada al backend de Soda |
| `manage_voices` | Configurar voz, idioma, y personalidad del agente |

### Agentes activos

| Agent ID | Nombre en ElevenLabs | Número |
|----------|----------------------|--------|
| `cx-agent` | Soda CX | +1 (787) 415-0611 |
| `sdr-agent` | Soda SDR | Pendiente |

### Post-call webhook

Cada llamada completada dispara un POST a:
```
https://customer-facing-backend.onrender.com/webhooks/elevenlabs/post-call
```

El payload incluye: `call_id`, `duration_seconds`, `transcript`, `tool_calls`, `cost_credits`, `metadata`.

### Herramientas nativas disponibles

Los skills de tipo `native` (Transfer Call, End Call, Language Detection, Send SMS) son herramientas integradas de ElevenLabs que no requieren webhook propio.

### Notas

- Los agentes tienen un `agent_id` en ElevenLabs distinto al `id` en Supabase
- Las voces están configuradas por agente en el dashboard de ElevenLabs
- El contexto (system prompt) se puede actualizar sin redeploy desde el panel
$docs$ WHERE id = 'elevenlabs-voice';


UPDATE tools SET docs = $docs$
## CX Webhook (Render)

Endpoint HTTP que recibe los eventos post-llamada de ElevenLabs y los persiste en la tabla `cx_calls` de Supabase. Es el puente entre ElevenLabs y la base de datos de Soda.

### Acciones disponibles

| Scope | Qué permite |
|-------|-------------|
| `post_call_data` | Recibir y guardar datos de llamada completada |
| `read_call_history` | Consultar llamadas previas (para dedup, context) |

### Endpoint

```
POST https://customer-facing-backend.onrender.com/webhooks/elevenlabs/post-call
Content-Type: application/json
X-Webhook-Secret: {ELEVENLABS_WEBHOOK_SECRET}
```

### Payload recibido

```json
{
  "call_id": "string",
  "agent_id": "string",
  "start_time": "ISO8601",
  "end_time": "ISO8601",
  "duration_seconds": 120,
  "transcript": [...],
  "tool_calls": [...],
  "analysis": { "summary": "...", "success": true },
  "cost": { "credits": 45 }
}
```

### Mapeo a cx_calls

| Campo webhook | Columna Supabase |
|---------------|-----------------|
| `call_id` | `elevenlabs_call_id` |
| `agent_id` | `agent_id` |
| `duration_seconds` | `duration_seconds` |
| `transcript` | `transcript_json` |
| `analysis.summary` | `summary` |
| `cost.credits` | `cost_credits` |

### Seguridad

⚠️ La verificación HMAC del `X-Webhook-Secret` está **pendiente** (Task #16). Actualmente valida solo que el secret sea igual, no firma el body.

### Notas

- El servicio corre en Render (free tier — puede tener cold start de ~30s)
- Los errores de webhook se logean en los logs de Render
- Si el webhook falla, ElevenLabs reintenta 3 veces con backoff exponencial
$docs$ WHERE id = 'webhook-cx-render';


UPDATE tools SET docs = $docs$
## Modal Job Runner

Infraestructura de compute serverless para ejecutar funciones Python pesadas. Todos los agentes SEO (Research, Technical, Content, Analytics) corren en Modal.

### Acciones disponibles

| Scope | Qué permite |
|-------|-------------|
| `run_function` | Invocar una función Modal con parámetros |
| `read_logs` | Consultar logs de un run específico |
| `manage_schedules` | Crear/modificar cron jobs en Modal |
| `read_cost` | Consultar uso y costo de compute |

### Funciones desplegadas

| Función | Agente | Descripción |
|---------|--------|-------------|
| `seo_research_run` | SEO Research | Investigación de palabras clave vía DataForSEO |
| `seo_technical_run` | SEO Technical | Auditoría técnica + PageSpeed |
| `seo_content_run` | SEO Content | Generación de contenido con Claude |
| `seo_analytics_run` | SEO Analytics | Descarga de GSC + reporte semanal |

### Invocar una función

```python
import modal

app = modal.App.lookup("soda-seo-agents")
fn  = app.get_function("seo_research_run")
result = fn.remote(keywords=["seguro auto PR"], location="Puerto Rico")
```

### Variables de entorno requeridas

Todos los secretos están en el almacén de secretos de Modal bajo `soda-secrets`:
```
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
ANTHROPIC_API_KEY
DATAFORSEO_LOGIN
DATAFORSEO_PASSWORD
GSC_SERVICE_ACCOUNT_JSON
LANGFUSE_PUBLIC_KEY
LANGFUSE_SECRET_KEY
```

### Observabilidad

Cada run registra un trace en Langfuse vía el skill `modal-langfuse-trace`. Los costos de compute se consultan en el dashboard de Modal o via `modal app stats`.

### Notas

- Arranque en frío típico: 3-8 segundos
- Tiempo límite por defecto: 300 segundos (configurable por función)
- GPU disponible para funciones que lo requieran (no en uso actualmente)
$docs$ WHERE id = 'modal-runner';


UPDATE tools SET docs = $docs$
## Claude LLM (Anthropic)

Acceso a Claude vía Anthropic API para razonamiento, generación de contenido, y análisis. Usado principalmente por el SEO Content Agent para generar y reescribir contenido SEO-optimizado.

### Acciones disponibles

| Scope | Qué permite |
|-------|-------------|
| `complete` | Llamada síncrona a la API (texto completo) |
| `stream` | Respuesta en modo flujo (para respuestas largas) |
| `embed` | Generar embeddings de texto (búsqueda semántica) |

### Modelos en uso

| Modelo | Uso | Costo aprox. |
|--------|-----|-------------|
| `claude-opus-4` | Análisis complejo, razonamiento | $15 / 1M tokens entrada |
| `claude-sonnet-4` | Generación de contenido (por defecto) | $3 / 1M tokens entrada |
| `claude-haiku-4` | Tareas rápidas, clasificación | $0.25 / 1M tokens entrada |

### Uso típico (Agente SEO de Contenido)

```python
import anthropic

client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

response = client.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=2000,
    messages=[{
        "role": "user",
        "content": f"Reescribe esta página para la palabra clave '{keyword}': {current_content}"
    }]
)
```

### Límites y contexto

- Ventana de contexto: 200K tokens (Claude Opus/Sonnet 4)
- Límites de uso: nivel 2 (10K RPM, 4M TPM)
- Sin acceso a internet — todo el contexto debe estar en el prompt

### Observabilidad

Los costos de API se registran en Langfuse (tokens de entrada + salida por ejecución). Ver el panel de Langfuse para el desglose por agente.

### Notas

- La clave de API está en el almacén de secretos de Modal bajo `ANTHROPIC_API_KEY`
- No usar `embed` en producción aún — no hay base de datos vectorial configurada
$docs$ WHERE id = 'claude-llm';


UPDATE tools SET docs = $docs$
## Google PageSpeed API

Obtiene métricas de Core Web Vitals y scores de rendimiento para cualquier URL via Google PageSpeed Insights API. Usado por el SEO Technical Agent para auditorías de performance.

### Acciones disponibles

| Scope | Qué permite |
|-------|-------------|
| `fetch_scores` | Performance score (0-100) por URL |
| `fetch_vitals` | LCP, FID/INP, CLS, TTFB detallados |

### Métricas retornadas

| Métrica | Descripción | Umbral bueno |
|---------|-------------|-------------|
| LCP | Largest Contentful Paint | < 2.5s |
| INP | Interaction to Next Paint | < 200ms |
| CLS | Cumulative Layout Shift | < 0.1 |
| TTFB | Time to First Byte | < 800ms |
| Performance Score | Score general 0-100 | > 90 |

### Uso en Modal

```python
import requests

API_KEY = os.environ["GOOGLE_PAGESPEED_API_KEY"]
url     = "https://consoda.com/seguro-de-auto"

response = requests.get(
    "https://www.googleapis.com/pagespeedonline/v5/runPagespeed",
    params={
        "url": url,
        "strategy": "mobile",  # o "desktop"
        "key": API_KEY,
        "category": ["performance", "seo", "accessibility"]
    }
)
data = response.json()
score = data["lighthouseResult"]["categories"]["performance"]["score"] * 100
```

### Límites de uso

- Plan gratuito: 400 solicitudes/día, 25 solicitudes/100 segundos
- Para auditorías masivas (> 50 URLs) usar agrupación con pausa de 5s entre solicitudes

### Notas

- Los resultados varían según la carga del servidor de Google (hasta ±5 puntos)
- Siempre auditar en modo `mobile` — Google usa indexación por móvil primero
- La clave de API está en el almacén de secretos de Modal bajo `GOOGLE_PAGESPEED_API_KEY`
$docs$ WHERE id = 'pagespeed-api';


UPDATE tools SET docs = $docs$
## HubSpot CRM

Lectura y escritura de contactos, deals, y actividades en el CRM de Soda. Usado por el SDR Agent para capturar leads calificados después de una llamada.

### Acciones disponibles

| Scope | Qué permite |
|-------|-------------|
| `read_contact` | Buscar y leer datos de un contacto por email/teléfono |
| `create_contact` | Crear nuevo contacto con propiedades |
| `update_contact` | Actualizar propiedades de contacto existente |
| `create_deal` | Crear deal/oportunidad asociado a un contacto |
| `read_deal` | Consultar estado y propiedades de un deal |

### Estado actual

⚠️ **Pendiente de activar** — la integración OAuth no está completada. El SDR Agent captura los datos en `cx_calls.elevenlabs_data` temporalmente.

Para activar:
1. Crear una app privada en HubSpot (Settings → Integrations → Private Apps)
2. Scopes requeridos: `crm.objects.contacts.write`, `crm.objects.deals.write`
3. Guardar el Access Token en Render/Modal como `HUBSPOT_ACCESS_TOKEN`
4. Activar el scope `create_contact` en `agent_tools` para el SDR Agent

### Crear un contacto (cuando esté activo)

```python
import hubspot
from hubspot.crm.contacts import SimplePublicObjectInput

client = hubspot.Client.create(access_token=os.environ["HUBSPOT_ACCESS_TOKEN"])

contact = client.crm.contacts.basic_api.create(
    simple_public_object_input=SimplePublicObjectInput(properties={
        "firstname": "Juan",
        "lastname": "Pérez",
        "phone": "+17871234567",
        "product_interest__c": "Seguro RA",
        "bant_score__c": "8",
        "lead_source": "SDR Agent - Llamada"
    })
)
```

### Propiedades personalizadas requeridas

Estas propiedades deben crearse en HubSpot antes de activar:
- `product_interest__c` — Producto de interés (RA, Llanta, Moto, etc.)
- `bant_score__c` — Score de calificación BANT (0-10)
- `lead_source` — Fuente del lead

### Notas

- No usar `delete_contact` — HubSpot no tiene papelera, la eliminación es permanente
- El portal de HubSpot de Soda es el ID de portal definido en la configuración de la aplicación
$docs$ WHERE id = 'hubspot-crm';
