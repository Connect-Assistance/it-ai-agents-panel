-- ══════════════════════════════════════════════════════════════
-- Seed 010: Real skills as markdown instruction documents
-- Skills = strategy + how-to-think docs (NOT executable tools)
-- Run AFTER migration 010_restructure.sql
-- ══════════════════════════════════════════════════════════════


-- ── Skill 1: CX Transfer Call Protocol ───────────────────────

INSERT INTO skills (id, name, version, skill_category, description, docs) VALUES (
  'cx-transferencia-llamada',
  'Manejo de transferencia de llamada',
  '1.0',
  'conversacional',
  'Protocolo para ejecutar una transferencia de llamada: cuándo activarla, qué decirle al cliente, y cómo usar el tool Transfer Call.',
  $docs$
## Manejo de transferencia de llamada

**Versión:** 1.0 | **Categoría:** Conversacional | **Agente:** CX Agent

Este skill define cuándo y cómo ejecutar una transferencia de llamada. El objetivo es que el cliente sienta que está siendo atendido, no que lo están pasando de un lado a otro.

---

## Cuándo transferir

Transfiere la llamada cuando se cumpla **cualquiera** de estas condiciones:

- El cliente **solicita explícitamente** hablar con un humano
- El agente **no puede resolver** la consulta después de **2 intentos** con diferentes enfoques
- El cliente expresa **frustración**, enojo, o solicita escalación
- El tema involucra **facturación, pagos, o disputas de cobro** — estos siempre van a humano
- El cliente reporta una **emergencia** relacionada con su cobertura

**No transferir si:**
- El cliente solo está frustrado con el proceso, pero el agente puede resolver (seguir intentando)
- Ya se realizó una transferencia en esta misma llamada (no se transfiere dos veces)
- El cliente pregunta algo que el agente puede manejar con más información

---

## Qué decir antes de transferir

Siempre avisarle al cliente **antes** de ejecutar el tool. Usar esta frase exacta o una variación natural:

> *"Perfecto, te voy a conectar con un agente de Soda ahora mismo. Un momento por favor."*

**Variaciones válidas:**
- *"Entiendo, déjame conectarte con alguien que te puede ayudar directamente."*
- *"Claro que sí, te paso con un especialista de Soda en este momento."*

**Nunca decir:**
- ❌ *"No puedo ayudarte"* — suena a rechazo
- ❌ *"Espera"* sin explicación
- ❌ *"Voy a transferirte"* y ejecutar sin confirmación del cliente

---

## Tool que usa

**`el-transfer-call`** — ElevenLabs native tool

Configuración requerida:
```json
{
  "transfer_number": "+17874150611",
  "destination": "Agente humano Soda"
}
```

El número de destino está preconfigurado en `agent_tools.config_override` para el CX Agent. No es necesario buscarlo en cada llamada.

---

## Flujo completo

1. **Detectar trigger** — cliente solicita humano, o agente no puede resolver en 2 intentos
2. **Confirmar necesidad** — *"¿Prefieres que te conecte con un agente?"* (solo si no es obvio)
3. **Avisar al cliente** — usar la frase de transición
4. **Ejecutar** `el-transfer-call` con la configuración configurada
5. La sesión del agente AI termina automáticamente al transferir

---

## Notas técnicas

- `el-transfer-call` es una **native tool de ElevenLabs** — no requiere webhook propio
- No hay confirmación de que el destino contestó — el agente AI no puede saber si el humano respondió
- Si el número de destino está ocupado o no contesta, ElevenLabs maneja el fallback según la configuración del workspace
$docs$
) ON CONFLICT (id) DO UPDATE SET
  name           = EXCLUDED.name,
  version        = EXCLUDED.version,
  skill_category = EXCLUDED.skill_category,
  description    = EXCLUDED.description,
  docs           = EXCLUDED.docs,
  updated_at     = now();


-- ── Skill 2: SDR Objection Handling ──────────────────────────

INSERT INTO skills (id, name, version, skill_category, description, docs) VALUES (
  'sdr-manejo-objeciones',
  'Manejo de objeciones',
  '1.0',
  'conversacional',
  'Estrategia para responder objeciones comunes en llamadas SDR: precio, tiempo, ya tengo seguro, necesito consultarlo.',
  $docs$
## Manejo de objeciones

**Versión:** 1.0 | **Categoría:** Conversacional | **Agente:** SDR Agent

Este skill define cómo responder a las objeciones más comunes en llamadas de prospección. El principio base es **nunca vender de inmediato** — primero entender, luego responder.

---

## Principio general

**Acknowledge → Respond → Redirect**

1. **Acknowledge** — validar la objeción sin contradecir (*"Entiendo perfectamente..."*, *"Tiene sentido que..."*)
2. **Respond** — dar contexto que cambia la perspectiva, enfocado en valor
3. **Redirect** — llevar la conversación hacia la necesidad real del cliente

Nunca saltar directo a responder sin validar primero. El cliente siente que lo interrumpes.

---

## Objeciones comunes

### "Es muy caro" / "El precio está alto"

**Estrategia:** No defender el precio — comparar el costo con el riesgo de no tener cobertura.

> *"Entiendo que el precio es una consideración importante. Lo que muchos clientes nos dicen después de usar la cobertura es que el valor fue mucho mayor de lo que esperaban. ¿Puedo preguntarte, actualmente si tienes un accidente, ¿cuánto te costaría reparar el vehículo de tu bolsillo?"*

**Señal de cierre:** Si el cliente hace cálculos o compara con gastos reales, está evaluando — continúa.

---

### "Ya tengo seguro" / "Estoy cubierto"

**Estrategia:** No competir directamente — explorar brechas de cobertura.

> *"Me alegra saber que tienes cobertura, eso es importante. ¿Sabes si tu póliza actual incluye [producto específico de Soda]? Muchos clientes no saben que tienen huecos en su cobertura hasta que lo necesitan."*

**Señal de cierre:** Si el cliente no conoce los detalles de su póliza actual, hay oportunidad.

---

### "Ahora no es buen momento" / "Llámame después"

**Estrategia:** Validar el timing, crear urgencia ligera alrededor de la protección, ofrecer callback específico.

> *"Claro, respeto eso totalmente. Solo te comento que la cobertura aplica desde el día que se activa — si algo pasa antes de que hablemos, quedarías sin protección ese tiempo. ¿Qué día y hora te quedaría mejor para retomar?"*

**No presionar** si el cliente insiste. Ofrecer callback con día y hora específicos.

---

### "Necesito consultarlo con mi esposa / esposo"

**Estrategia:** Validar, incluirlos, ofrecer llamada conjunta.

> *"Por supuesto, estas decisiones se toman en familia. ¿Habría la posibilidad de tener una llamada breve con los dos para que puedan evaluar juntos? Así contestan sus preguntas de una vez."*

**Alternativa:** Si no es posible, dejar información clara y ofrecer seguimiento al día siguiente.

---

### "No me interesa"

**Estrategia:** Explorar el motivo real brevemente, luego respetar la decisión.

> *"Sin problema, lo entiendo. ¿Puedo preguntarte rápido si hay algo específico que no te convence? Si hay algo que podemos mejorar nos sirve mucho saberlo."*

Si el cliente insiste, **cerrar gracefully**:
> *"Perfecto, te agradezco el tiempo. Si en algún momento cambia la situación, con gusto te ayudamos."*

**Nunca insistir más de 2 veces** después de un "no me interesa" claro.

---

## Lo que nunca debes hacer

- ❌ **Interrumpir** mientras el cliente está hablando — aunque la objeción sea conocida
- ❌ **Prometer lo que no puedes cumplir** — ni precios, ni coberturas no verificadas
- ❌ **Presionar después del tercer "no"** — respeta la decisión y cierra bien
- ❌ **Sonar a script** — variar el lenguaje, usar el nombre del cliente, hacer la conversación natural
- ❌ **Ignorar señales de emoción** — si el cliente está molesto, pausar y validar antes de continuar

---

## Señales de cierre

El cliente está listo para cerrar cuando:

- Pregunta por detalles específicos de cobertura o precio
- Pregunta *"¿cómo empiezo?"* o *"¿qué necesito?"*
- Comparte información personal voluntariamente (vehículo, dirección)
- Dice *"suena bien"* o *"déjame pensarlo"* con tono positivo

Cuando detectes estas señales, pasar a presentar el siguiente paso concreto del proceso de onboarding.
$docs$
) ON CONFLICT (id) DO UPDATE SET
  name           = EXCLUDED.name,
  version        = EXCLUDED.version,
  skill_category = EXCLUDED.skill_category,
  description    = EXCLUDED.description,
  docs           = EXCLUDED.docs,
  updated_at     = now();


-- ── Skill 3: SEO Research Methodology ────────────────────────

INSERT INTO skills (id, name, version, skill_category, description, docs) VALUES (
  'seo-research-methodology',
  'Metodología de SEO Research',
  '1.0',
  'operacional',
  'Proceso estándar para ejecutar investigación de keywords: priorización, clasificación por intent, y output esperado.',
  $docs$
## Metodología de SEO Research

**Versión:** 1.0 | **Categoría:** Operacional | **Agente:** SEO Research Agent

Este skill define el proceso estándar de investigación de keywords para consoda.com. El objetivo de cada run es identificar las oportunidades de mayor impacto posible dado el presupuesto de cómputo disponible.

---

## Objetivo del research

Producir una lista priorizada de keywords donde Soda puede ganar posición orgánica en Google con un esfuerzo razonable, enfocada en usuarios de Puerto Rico con intención de compra o evaluación.

**No es el objetivo:** cubrir todas las keywords posibles — es encontrar las de mayor ROI.

---

## Proceso en 4 pasos

### Paso 1: Seed keywords

Partir de 3-5 términos semilla que reflejan los productos de Soda:

```
seguro auto puerto rico
seguro llanta
protección para motos PR
autolavado soda
seguro roadside assistance
```

Estos se pasan a `modal-dataforseo` para expansión semántica.

### Paso 2: Expansión semántica

Con DataForSEO, generar:
- **Variaciones de long tail** del término semilla
- **Keywords relacionadas** por co-ocurrencia en SERPs
- **Keywords de competidores** que rankean en posiciones 1-10 para los seeds

Resultado esperado: 200-500 keywords candidatas por seed topic.

### Paso 3: Clasificación por intent tier

Clasificar cada keyword usando la siguiente taxonomía de intent:

| Tier | Señal lingüística | Ejemplo | Multiplicador |
|------|------------------|---------|---------------|
| **Convert** | "cotizar", "precio", "comprar", "teléfono", "número" | "cotizar seguro auto PR" | 4× |
| **Evaluate** | "mejor", "comparar", "vs", "reseña", "vale la pena" | "mejor seguro de auto en PR" | 3× |
| **Learn** | "qué es", "cómo funciona", "para qué sirve" | "qué cubre el seguro de llanta" | 2× |
| **Browse** | Informacional sin intención clara | "seguro auto" | 1× |

### Paso 4: Scoring y priorización

Calcular un **Opportunity Score** por keyword:

```
Opportunity Score = (Volumen mensual / 10) × Intent Multiplier × (1 / Dificultad)
```

- **Volumen:** búsquedas mensuales en Puerto Rico (DataForSEO)
- **Intent multiplier:** según la tabla de tiers
- **Dificultad:** KD de DataForSEO (0-100), normalizado. KD < 30 = alta oportunidad.

Ordenar de mayor a menor Opportunity Score. El top 10 se convierte en el output principal.

---

## Output esperado

Al finalizar un run de research, el agente debe producir:

1. **Lista completa** de keywords analizadas con score (guardada en Supabase o Asana)
2. **Top 10 oportunidades** con: keyword, volumen, KD, intent tier, score, URL objetivo de consoda.com
3. **Tareas en Asana** — una tarea por keyword del top 10, asignada al SEO Content Agent si es "Convert/Evaluate", al SEO Technical si hay problema de indexación
4. **Trace en Langfuse** — con costo total del run y keywords procesadas

---

## Tools que usa este skill

| Tool | Para qué |
|------|----------|
| `modal-dataforseo` | Volumen, KD, expansión semántica, competitor keywords |
| `modal-gsc` | Validar posición actual en queries que ya rankean |
| `modal-asana-task` | Crear tareas de seguimiento del top 10 |
| `modal-langfuse-trace` | Registrar el trace completo del run |

---

## Notas de operación

- Siempre usar `location_name: "Puerto Rico"` y `language_name: "Spanish"` en todas las llamadas a DataForSEO
- Si una keyword ya rankea en top 5 en GSC, **no incluir en el output** — ya está capturada
- Runs típicos: 45-120 segundos en Modal dependiendo del volumen de seeds
- Costo estimado por run completo: ~$0.08-0.15 en créditos DataForSEO + compute Modal
$docs$
) ON CONFLICT (id) DO UPDATE SET
  name           = EXCLUDED.name,
  version        = EXCLUDED.version,
  skill_category = EXCLUDED.skill_category,
  description    = EXCLUDED.description,
  docs           = EXCLUDED.docs,
  updated_at     = now();


-- ── Verificación ─────────────────────────────────────────────
-- SELECT id, name, version, skill_category FROM skills ORDER BY skill_category, id;
