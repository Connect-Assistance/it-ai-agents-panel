#!/usr/bin/env python3
"""
Soda Intelligence — Daily Alert Check
Queries Supabase, checks agent metrics against thresholds, posts to Google Chat.

Run manually:        python alerts.py
Scheduled via:       GitHub Actions (.github/workflows/daily-alerts.yml)
"""

import os
from datetime import datetime, timezone, timedelta

import httpx
from supabase import create_client

# ── Config ────────────────────────────────────────────────────────────────────

SUPABASE_URL      = 'https://cvmvsmqstuylohroztyg.supabase.co'
SUPABASE_KEY      = os.environ['SUPABASE_SERVICE_ROLE_KEY']
GCHAT_WEBHOOK     = os.environ['GCHAT_WEBHOOK_URL']
CONTROL_PANEL_URL = os.environ.get('CONTROL_PANEL_URL', 'https://soda-control-panel.vercel.app')

# ── Thresholds ────────────────────────────────────────────────────────────────

CX_CONTAINMENT_MIN = 0.45   # alert if containment < 45%
CX_COST_SPIKE_MULT = 1.5    # alert if today's cost > 1.5× 7-day daily avg
SEO_ERROR_RATE_MAX = 0.20   # alert if SEO error rate > 20%

# ── Helpers ───────────────────────────────────────────────────────────────────

def sb():
    return create_client(SUPABASE_URL, SUPABASE_KEY)

def today_range():
    now   = datetime.now(timezone.utc)
    start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    return start.isoformat(), now.isoformat()

def days_ago(n):
    return (datetime.now(timezone.utc) - timedelta(days=n)).isoformat()

# ── CX checks ─────────────────────────────────────────────────────────────────

def check_cx(client):
    alerts = []
    start_today, end_today = today_range()

    res   = client.from_('cx_calls').select('resolved, cost_usd, called_at') \
                  .gte('called_at', start_today).lte('called_at', end_today).execute()
    today = res.data or []
    if not today:
        return alerts

    n           = len(today)
    resolved    = sum(1 for r in today if r.get('resolved'))
    containment = resolved / n
    today_cost  = sum(r.get('cost_usd') or 0 for r in today)

    if containment < CX_CONTAINMENT_MIN:
        alerts.append({
            'severity': '🔴',
            'agent':    'CX Agent',
            'metric':   'Containment bajo',
            'value':    f'{round(containment * 100)}%',
            'threshold': f'mínimo {round(CX_CONTAINMENT_MIN * 100)}%',
            'detail':   f'{resolved} de {n} llamadas resueltas sin escalar hoy',
        })

    # Cost spike vs 7-day daily average
    res7  = client.from_('cx_calls').select('called_at, cost_usd') \
                  .gte('called_at', days_ago(7)).lt('called_at', start_today).execute()
    past7 = res7.data or []

    if past7:
        day_costs = {}
        for r in past7:
            day = (r.get('called_at') or '')[:10]
            if day:
                day_costs[day] = day_costs.get(day, 0) + (r.get('cost_usd') or 0)
        avg_daily = sum(day_costs.values()) / len(day_costs) if day_costs else 0

        if avg_daily > 0 and today_cost > avg_daily * CX_COST_SPIKE_MULT:
            alerts.append({
                'severity': '🟡',
                'agent':    'CX Agent',
                'metric':   'Spike de costo',
                'value':    f'${today_cost:.4f} hoy',
                'threshold': f'> {CX_COST_SPIKE_MULT}× promedio (${avg_daily:.4f}/día)',
                'detail':   f'{round(today_cost / avg_daily, 1)}× el promedio de los últimos 7 días',
            })

    return alerts

# ── SEO checks ────────────────────────────────────────────────────────────────

def check_seo(client):
    alerts = []
    start_today, end_today = today_range()

    res   = client.from_('agent_runs').select('status, run_at') \
                  .gte('run_at', start_today).lte('run_at', end_today).execute()
    today = res.data or []
    if not today:
        return alerts

    n          = len(today)
    errors     = sum(1 for r in today if r.get('status') in ('error', 'failed'))
    error_rate = errors / n

    if error_rate > SEO_ERROR_RATE_MAX:
        alerts.append({
            'severity': '🔴',
            'agent':    'SEO Agent',
            'metric':   'Error rate alto',
            'value':    f'{round(error_rate * 100)}%',
            'threshold': f'máximo {round(SEO_ERROR_RATE_MAX * 100)}%',
            'detail':   f'{errors} de {n} runs con error hoy',
        })

    return alerts

# ── Google Chat ───────────────────────────────────────────────────────────────

def send_alerts(alerts):
    today_str = datetime.now(timezone.utc).strftime('%d %b, %H:%M UTC')
    lines = [f'*🚨 Soda Intelligence — {today_str}*\n']
    for a in alerts:
        lines.append(
            f"{a['severity']} *{a['agent']} — {a['metric']}*\n"
            f"  Valor: `{a['value']}`\n"
            f"  Umbral: `{a['threshold']}`\n"
            f"  {a['detail']}"
        )
    lines.append(f'\n👉 {CONTROL_PANEL_URL}')
    httpx.post(GCHAT_WEBHOOK, json={'text': '\n\n'.join(lines)}, timeout=10).raise_for_status()
    print(f'Sent {len(alerts)} alert(s)')

def send_all_clear():
    today_str = datetime.now(timezone.utc).strftime('%d %b')
    httpx.post(GCHAT_WEBHOOK, json={
        'text': f'✅ *Soda Intelligence — {today_str}*\nTodos los agentes dentro de parámetros.'
    }, timeout=10).raise_for_status()
    print('All clear sent')

# ── Main ──────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    client = sb()
    alerts = check_cx(client) + check_seo(client)
    if alerts:
        send_alerts(alerts)
    else:
        send_all_clear()
