-- ══════════════════════════════════════════════════════════════
-- Seed 007: Docs (markdown) para skills y tools
-- Run AFTER migration 007_docs_field.sql
-- ══════════════════════════════════════════════════════════════

UPDATE skills SET docs = $docs$
## Transfer Call

Transfiere la llamada activa a un número telefónico de destino. La llamada del agente termina y el cliente queda conectado con el destino.

### Cuándo se activa

El agente ejecuta este skill cuando detecta cualquiera de las siguientes condiciones:
- El cliente solicita hablar con un humano
- El problema requiere acceso a sistemas que el agente no tiene
- El agente no puede resolver la consulta después de 2 intentos
- El cliente expresa frustración o solicita escalación

### Configuración requerida

```json
{
  "transfer_number": "+1XXXXXXXXXX",
  "destination": "Nombre del destino (ej. Agente humano Soda)"
}
```

### Comportamiento

1. El agente avisa al cliente: *"Te voy a transferir con un agente ahora mismo"*
2. Se ejecuta la transferencia vía ElevenLabs native tool
3. La llamada del agente AI finaliza automáticamente
4. El cliente es conectado al número destino

### Notas

- Es una native tool de ElevenLabs — no requiere webhook
- El número de destino es configurable por agente
- No hay confirmación de que el destino contestó
$docs$ WHERE id = 'el-transfer-call';


UPDATE skills SET docs = $docs$
## End Call

Termina la llamada activa de forma controlada. El agente cierra la sesión de ElevenLabs y la llamada finaliza.

### Cuándo se activa

- La consulta fue resuelta satisfactoriamente
- El cliente indicó que no necesita más ayuda
- El agente detecta que el cliente colgó
- Timeout de inactividad (configurable)

### Comportamiento

1. El agente confirma la resolución: *"¿Hay algo más en lo que pueda ayudarte?"*
2. Si el cliente dice no, ejecuta End Call
3. La sesión ElevenLabs se cierra limpiamente
4. Se registra el evento en `cx_calls` con `resolved = true`

### Notas

- Es una native tool de ElevenLabs — no requiere configuración adicional
- Siempre debe precederse de una confirmación verbal
$docs$ WHERE id = 'el-end-call';


UPDATE skills SET docs = $docs$
## Customer Lookup

Consulta los datos del cliente en Meraki/Soda usando el número de teléfono de la llamada entrante. Retorna nombre, productos activos, y estado de cuenta.

### Cuándo se activa

Al inicio de cada llamada, el agente ejecuta este skill para personalizar la conversación con datos reales del cliente.

### Endpoint

```
POST /api/customer-lookup
Authorization: Bearer {token}

{
  "phone": "+1787XXXXXXX"
}
```

### Respuesta esperada

```json
{
  "found": true,
  "customer": {
    "name": "Juan Pérez",
    "account_id": "SDA-12345",
    "products": ["RA", "Llanta"],
    "status": "active",
    "balance": 0
  }
}
```

### Comportamiento si no encuentra al cliente

Si `found: false`, el agente continúa sin personalización y no menciona que no encontró la cuenta.

### Notas

- Requiere que el número de teléfono esté registrado en Meraki
- Latencia esperada: < 800ms
- Desplegado en Render: `customer-facing-backend`
$docs$ WHERE id = 'custom-customer-lookup';


UPDATE skills SET docs = $docs$
## DataForSEO Search

Ejecuta búsquedas de keywords, volumen de búsqueda, dificultad, y análisis de SERPs usando la API de DataForSEO. Es la principal fuente de datos para el SEO Research Agent.

### Casos de uso

- **Keyword research**: Volumen mensual, CPC, dificultad (0-100)
- **SERP analysis**: Top 10 resultados para una keyword objetivo
- **Related keywords**: Expansión semántica de un término semilla
- **Competitor keywords**: Qué keywords rankea un dominio específico

### Ejemplo de uso (Modal)

```python
from dataforseo_client import DataForSEOClient

client = DataForSEOClient(login=os.environ["DATAFORSEO_LOGIN"],
                          password=os.environ["DATAFORSEO_PASSWORD"])

results = client.keywords_data.google.search_volume.live([{
    "keywords": ["seguro de auto puerto rico", "cotizar seguro"],
    "location_name": "Puerto Rico",
    "language_name": "Spanish"
}])
```

### Intent tiers

Siempre clasificar el resultado con el intent tier correspondiente:

| Tier | Señal | Multiplicador |
|------|-------|---------------|
| Convert | "cotizar", "precio", "teléfono" | 4x |
| Evaluate | "mejor", "comparar", "vs" | 3x |
| Learn | "qué es", "cómo funciona" | 2x |
| Browse | Informacional sin intención clara | 1x |

### Notas

- Credenciales en variables de entorno de Modal: `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`
- Rate limit: 2,000 requests/día en el plan actual
- Siempre usar `location_name: "Puerto Rico"` y `language_name: "Spanish"`
$docs$ WHERE id = 'modal-dataforseo';


UPDATE skills SET docs = $docs$
## Google Search Console Pull

Descarga métricas de performance desde Google Search Console: impresiones, clics, CTR, y posición promedio por query y URL.

### Casos de uso

- Medir impacto de cambios SEO (antes/después)
- Identificar queries con alta impresión pero bajo CTR (oportunidades de title tag)
- Detectar caídas de ranking en páginas prioritarias
- Alimentar el reporte semanal del SEO Analytics Agent

### Ejemplo de uso (Modal)

```python
from google.oauth2 import service_account
from googleapiclient.discovery import build

credentials = service_account.Credentials.from_service_account_info(
    json.loads(os.environ["GSC_SERVICE_ACCOUNT_JSON"]),
    scopes=["https://www.googleapis.com/auth/webmasters.readonly"]
)

service = build("searchconsole", "v1", credentials=credentials)
response = service.searchanalytics().query(
    siteUrl="https://consoda.com",
    body={
        "startDate": "2026-01-01",
        "endDate": "2026-01-31",
        "dimensions": ["query", "page"],
        "rowLimit": 1000
    }
).execute()
```

### Notas

- Credenciales: `GSC_SERVICE_ACCOUNT_JSON` en Modal
- Solo acceso de lectura (readonly scope)
- Datos tienen delay de ~48 horas en GSC
- Propiedad configurada: `https://consoda.com`
$docs$ WHERE id = 'modal-gsc';


UPDATE skills SET docs = $docs$
## Lead Capture

Guarda los datos del prospecto calificado en HubSpot al finalizar una llamada SDR exitosa.

### Cuándo se activa

El SDR Agent ejecuta este skill cuando:
- El prospecto cumple los criterios BANT (Budget, Authority, Need, Timeline)
- El score de calificación es ≥ 6/10
- El prospecto dio permiso explícito para ser contactado

### Datos que captura

```json
{
  "name": "string",
  "phone": "string",
  "email": "string (opcional)",
  "product_interest": ["RA", "Llanta", "Moto"],
  "bant_score": 0-10,
  "notes": "string",
  "call_id": "string (referencia a cx_calls)"
}
```

### Estado actual

⚠️ **Pendiente de configurar** — el webhook de HubSpot no está activo. Los datos se están capturando temporalmente en `cx_calls.elevenlabs_data`.

### Próximos pasos

1. Crear webhook en HubSpot (CRM → Integraciones → Webhooks)
2. Configurar el `endpoint` en `agent_skills.config` para el SDR Agent
3. Activar el skill (`enabled = true`)
$docs$ WHERE id = 'custom-lead-capture';
