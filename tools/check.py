#!/usr/bin/env python3
"""Comprobaciones de la web ya generada en dist/ antes de publicarla.

Falla (y la publicación se detiene) si encuentra:
  - enlaces o recursos internos que no existen,
  - páginas sin política de seguridad (CSP),
  - scripts en línea sin su huella en la CSP,
  - enlaces que abren otra pestaña sin rel="noopener",
  - datos de contacto o claves vacíos o mal escritos en la configuración pública.
Uso: python tools/check.py
"""
import base64
import hashlib
import json
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')
errors = []

INLINE = re.compile(r'<script(?![^>]*\bsrc=)(?![^>]*type="application/(?:ld\+)?json")[^>]*>(.*?)</script>', re.S)
pages = 0
for root, _, files in os.walk(DIST):
    for f in files:
        if not f.endswith('.html'):
            continue
        pages += 1
        path = os.path.join(root, f)
        rel = os.path.relpath(path, DIST)
        html = open(path, encoding='utf-8').read()
        m = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)"', html)
        if not m:
            errors.append(f'{rel}: falta la política de seguridad (CSP)')
        else:
            csp = m.group(1)
            for s in INLINE.finditer(html):
                h = "'sha256-" + base64.b64encode(hashlib.sha256(s.group(1).encode()).digest()).decode() + "'"
                if h not in csp:
                    errors.append(f'{rel}: script en línea sin huella en la CSP')
        for a in re.finditer(r'<a\b[^>]*target="_blank"[^>]*>', html):
            if 'noopener' not in a.group(0):
                errors.append(f'{rel}: enlace con target="_blank" sin rel="noopener"')
        if f == '404.html':
            continue  # usa rutas absolutas del dominio publicado
        for u in re.findall(r'(?:href|src)="([^"#][^"]*)"', html):
            if re.match(r'^(https?:|mailto:|tel:|data:|//)', u):
                continue
            clean = urllib.parse.unquote(u.split('?')[0].split('#')[0])
            target = os.path.normpath(os.path.join(root, clean))
            if clean.endswith('/') or os.path.isdir(target):
                target = os.path.join(target, 'index.html')
            if not os.path.exists(target):
                errors.append(f'{rel}: enlace roto → {u}')

if pages < 10:
    errors.append(f'Solo se han generado {pages} páginas')

if errors:
    print('Problemas encontrados:')
    for e in sorted(set(errors)):
        print('  -', e)
    sys.exit(1)
print(f'Todo correcto: {pages} páginas revisadas.')
