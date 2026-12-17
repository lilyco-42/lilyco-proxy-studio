"""Dedicated campus API. Use the shared ledger files, never HTTP to the legacy website."""
import os
import sys
import re
from pathlib import Path
sys.path.append('/opt/studio-billing')
if not os.environ.get('BILLING_SECRET') or os.environ['BILLING_SECRET']=='change-me':
    raise RuntimeError('Missing shared signing configuration')
import ledger_api as ledger
import alipay_web
import stripe_gateway
from fastapi import FastAPI
from fastapi.routing import APIRoute

base = 'https://lilyco42.top/campus'
alipay_web.NOTIFY = base + '/api/payments/alipay/notify'
alipay_web.RETURN = base + '/account.html#topup'
stripe_gateway.SUCCESS_URL = base + '/account.html'
stripe_gateway.CANCEL_URL = base + '/account.html#topup'

app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
app.exception_handlers.update(ledger.app.exception_handlers)
public = re.compile(
    r'/api/(?:login|register(?:/challenge)?|me|points(?:/(?:consume|purchase|topup))?|redeem|'
    r'paodou/entitlement|routes(?:/(?:schools|mine|\{route_id\}(?:/(?:preview|like|download|buy))?))?|'
    r'payments/(?:alipay(?:/topups|/notify|/orders/\{number\}/check)?|'
    r'stripe(?:/intents|/webhook|/orders/\{number\}/check)?|'
    r'afdian(?:/intents|/webhook|/intents/\{code\}/check)?))'
)
for route in ledger.app.routes:
    if isinstance(route, APIRoute) and public.fullmatch(route.path):
        app.router.routes.append(route)
paths = {r.path for r in app.routes}
required = {'/api/'+p for p in ('register','register/challenge','login','me','points/purchase',
    'paodou/entitlement','routes','routes/{route_id}/buy','payments/alipay/notify',
    'payments/stripe/webhook','payments/afdian/webhook','payments/alipay/topups')}
if required - paths:
    raise RuntimeError('Missing handlers: '+str(required-paths))
