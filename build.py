#!/usr/bin/env python3
"""
Genera la web de Noba en español e inglés dentro de la carpeta dist/.

Uso:
    pip install jinja2 markdown
    python build.py

GitHub Actions ejecuta este mismo script en cada `git push`, así que
normalmente no hace falta lanzarlo a mano (solo para ver la web en local).
"""
import json
import os
import posixpath
import re
import shutil
from datetime import date

import markdown
import base64
import hashlib
from jinja2 import Environment, FileSystemLoader, pass_context
from markupsafe import Markup

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')
LANGS = ['es', 'en']

CONFIG = json.load(open(os.path.join(ROOT, 'config.json'), encoding='utf-8'))

# --------------------------------------------------------------------------
# Páginas: id, plantilla y dirección en cada idioma
# --------------------------------------------------------------------------
PAGES = [
    {'id': 'home', 'tpl': 'pages/home.html', 'path': {'es': '', 'en': 'en/'}},
    {'id': 'web', 'tpl': 'pages/web.html', 'path': {'es': 'web-y-apps/', 'en': 'en/web-and-apps/'}},
    {'id': 'audiovisual', 'tpl': 'pages/audiovisual.html', 'path': {'es': 'audiovisual/', 'en': 'en/video/'}},
    {'id': 'marketing', 'tpl': 'pages/marketing.html', 'path': {'es': 'marketing/', 'en': 'en/marketing/'}},
    {'id': 'proyecto', 'tpl': 'pages/proyecto.html', 'path': {'es': 'proyecto/', 'en': 'en/project/'}},
    {'id': 'sobre', 'tpl': 'pages/sobre.html', 'path': {'es': 'sobre-noba/', 'en': 'en/about/'}},
    {'id': 'plantillas', 'tpl': 'pages/plantillas.html', 'path': {'es': 'plantillas/', 'en': 'en/templates/'}},
    {'id': 'blog', 'tpl': 'pages/blog.html', 'path': {'es': 'blog/', 'en': 'en/blog/'}},
    {'id': 'aviso', 'tpl': 'pages/legal.html', 'path': {'es': 'aviso-legal/', 'en': 'en/legal-notice/'}, 'doc': 'aviso'},
    {'id': 'privacidad', 'tpl': 'pages/legal.html', 'path': {'es': 'privacidad/', 'en': 'en/privacy/'}, 'doc': 'privacidad'},
    {'id': 'cookies', 'tpl': 'pages/legal.html', 'path': {'es': 'cookies/', 'en': 'en/cookies/'}, 'doc': 'cookies'},
]

# Plantillas de sector (demos, en español)
DEMOS = json.load(open(os.path.join(SRC, 'data', 'demos.json'), encoding='utf-8'))
for d in DEMOS:
    PAGES.append({'id': 'demo-' + d['id'], 'tpl': 'demos/' + d['id'] + '.html',
                  'path': {'es': 'plantillas/' + d['id'] + '/', 'en': 'plantillas/' + d['id'] + '/'},
                  'demo': d, 'single': True})


# --------------------------------------------------------------------------
# Blog: src/blog/<idioma>/<archivo>.md con cabecera simple
# --------------------------------------------------------------------------
_VERSIONS = {}


def file_version(path):
    if path not in _VERSIONS:
        with open(os.path.join(ROOT, 'static', path), 'rb') as f:
            _VERSIONS[path] = hashlib.sha256(f.read()).hexdigest()[:10]
    return _VERSIONS[path]


def read_posts():
    posts = {l: [] for l in LANGS}
    for lang in LANGS:
        folder = os.path.join(SRC, 'blog', lang)
        for name in sorted(os.listdir(folder)):
            if not name.endswith('.md'):
                continue
            raw = open(os.path.join(folder, name), encoding='utf-8').read()
            meta, body = {}, raw
            m = re.match(r'^---\n(.*?)\n---\n(.*)$', raw, re.S)
            if m:
                for line in m.group(1).splitlines():
                    if ':' in line:
                        k, v = line.split(':', 1)
                        meta[k.strip()] = v.strip()
                body = m.group(2)
            html = markdown.markdown(body, extensions=['extra'])
            words = len(re.sub(r'<[^>]+>', ' ', html).split())
            posts[lang].append({
                'key': meta.get('key', name[:-3]),
                'slug': meta.get('slug', name[:-3]),
                'title': meta.get('title', name),
                'excerpt': meta.get('excerpt', ''),
                'date': meta.get('date', ''),
                'tag': meta.get('tag', ''),
                'html': html,
                'minutes': max(1, round(words / 220)),
            })
        posts[lang].sort(key=lambda p: p['date'], reverse=True)
    return posts


POSTS = read_posts()
for lang in LANGS:
    for p in POSTS[lang]:
        base = 'blog/' if lang == 'es' else 'en/blog/'
        PAGES.append({'id': 'post-' + p['key'], 'tpl': 'pages/post.html',
                      'path': {lang: base + p['slug'] + '/'}, 'post': p, 'only': lang})

# Rellenar la dirección del otro idioma en los artículos traducidos
by_key = {}
for pg in PAGES:
    if pg['id'].startswith('post-'):
        by_key.setdefault(pg['id'], {}).update(pg['path'])
for pg in PAGES:
    if pg['id'].startswith('post-'):
        pg['alt'] = by_key[pg['id']]

PAGE_BY_ID = {}
for pg in PAGES:
    PAGE_BY_ID.setdefault(pg['id'], {}).update(pg['path'])


# --------------------------------------------------------------------------
# Utilidades para las plantillas
# --------------------------------------------------------------------------
def rel(from_path, to_path):
    """Ruta relativa entre dos carpetas del sitio (funciona con o sin dominio propio)."""
    from_dir = '/' + from_path
    to = '/' + to_path
    r = posixpath.relpath(to, from_dir) if to_path else posixpath.relpath('/', from_dir)
    if r == '.':
        return './'
    if to_path == '' or to_path.endswith('/'):
        return r.rstrip('/') + '/'
    return r


def make_env():
    env = Environment(loader=FileSystemLoader(os.path.join(SRC, 'templates')), autoescape=True,
                      trim_blocks=True, lstrip_blocks=True)

    @pass_context
    def t(ctx, es, en=None):
        return Markup(es if ctx['lang'] == 'es' or en is None else en)

    @pass_context
    def url(ctx, page_id, lang=None, anchor=''):
        lang = lang or ctx['lang']
        paths = PAGE_BY_ID[page_id]
        target = paths.get(lang) or paths.get('es')
        return rel(ctx['page_path'], target) + (('#' + anchor) if anchor else '')

    @pass_context
    def asset(ctx, path):
        # Los .js y .css llevan una marca de versión (?v=...) para que el navegador
        # descargue siempre la copia nueva después de cada cambio.
        out = rel(ctx['page_path'], path)
        if path.endswith(('.js', '.css')):
            out += '?v=' + file_version(path)
        return out

    env.globals.update(t=t, url=url, asset=asset, config=CONFIG, demos=DEMOS, year=date.today().year)
    return env


def write(path, content):
    full = os.path.join(DIST, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8') as f:
        f.write(content)


# --------------------------------------------------------------- Seguridad
def check_config():
    """Comprueba config.json antes de generar la web: un valor raro no debe colarse en la página."""
    errors = []
    c = CONFIG
    if c.get('email') and not re.fullmatch(r'[^@\s<>"\']+@[^@\s<>"\']+\.[A-Za-z]{2,}', c['email']):
        errors.append('email no válido')
    if c.get('whatsapp') and not re.fullmatch(r'\d{8,15}', c['whatsapp']):
        errors.append('whatsapp: solo números con prefijo de país, por ejemplo 34600111222')
    if c.get('web3formsKey') and not re.fullmatch(r'[A-Za-z0-9-]{20,64}', c['web3formsKey']):
        errors.append('web3formsKey no válida')
    if c.get('bookingUrl') and not re.fullmatch(r'https://[^\s<>"\']+', c['bookingUrl']):
        errors.append('bookingUrl debe empezar por https://')
    a = c.get('analytics') or {}
    if a.get('provider') not in ('', None, 'cloudflare', 'goatcounter', 'umami'):
        errors.append('analytics.provider: usa cloudflare, goatcounter, umami o déjalo vacío')
    if a.get('id') and not re.fullmatch(r'[A-Za-z0-9_-]{1,80}', a['id']):
        errors.append('analytics.id no válido')
    if not re.fullmatch(r'https://[^\s<>"\']+', c.get('siteUrl', '')):
        errors.append('siteUrl debe empezar por https://')
    if errors:
        raise SystemExit('Error en config.json:\n  - ' + '\n  - '.join(errors))


ANALYTICS_HOSTS = {
    'cloudflare': (['https://static.cloudflareinsights.com'], ['https://cloudflareinsights.com']),
    'goatcounter': (['https://gc.zgo.at'], ['https://*.goatcounter.com']),
    'umami': (['https://cloud.umami.is'], ['https://cloud.umami.is', 'https://api-gateway.umami.dev']),
}
INLINE_SCRIPT = re.compile(r'<script(?![^>]*\bsrc=)(?![^>]*type="application/(?:ld\+)?json")[^>]*>(.*?)</script>', re.S)


def harden(html):
    """Añade la política de seguridad de contenidos (CSP) con la huella de cada script en línea."""
    hashes = sorted({"'sha256-" + base64.b64encode(hashlib.sha256(m.group(1).encode('utf-8')).digest()).decode() + "'"
                     for m in INLINE_SCRIPT.finditer(html)})
    a = CONFIG.get('analytics') or {}
    a_script, a_connect = ANALYTICS_HOSTS.get(a.get('provider') or '', ([], [])) if a.get('id') else ([], [])
    policy = '; '.join([
        "default-src 'self'",
        "script-src 'self' " + ' '.join(hashes + a_script),
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: blob:" + (' https://*.goatcounter.com' if a.get('provider') == 'goatcounter' else ''),
        "connect-src 'self' https://api.web3forms.com " + ' '.join(a_connect),
        "media-src 'self'",
        "worker-src 'self' blob:",
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self' https://api.web3forms.com",
        "manifest-src 'self'",
    ])
    policy = re.sub(r'\s+;', ';', policy).strip()
    meta = (f'<meta http-equiv="Content-Security-Policy" content="{policy}">\n'
            '  <meta name="referrer" content="strict-origin-when-cross-origin">\n'
            '  <meta http-equiv="X-Content-Type-Options" content="nosniff">')
    return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  ' + meta, 1)


def public_config():
    keys = ['email', 'whatsapp', 'web3formsKey', 'bookingUrl']
    return {k: CONFIG.get(k, '') for k in keys}


def main():
    check_config()
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    shutil.copytree(os.path.join(ROOT, 'static'), DIST)
    env = make_env()
    data = {}
    for name in os.listdir(os.path.join(SRC, 'data')):
        if name.endswith('.json'):
            data[name[:-5]] = json.load(open(os.path.join(SRC, 'data', name), encoding='utf-8'))

    sitemap = []
    for pg in PAGES:
        langs = [pg['only']] if pg.get('only') else (['es'] if pg.get('single') else LANGS)
        for lang in langs:
            path = pg['path'][lang]
            alt = pg.get('alt') or pg['path']
            ctx = {
                'lang': lang, 'page': pg, 'page_id': pg['id'], 'page_path': path,
                'alt_url': {l: rel(path, alt[l]) for l in LANGS if l in alt},
                'abs_url': {l: CONFIG['siteUrl'].rstrip('/') + '/' + alt[l] for l in LANGS if l in alt},
                'posts': POSTS[lang], 'data': data, 'public_config': public_config(),
                'post': pg.get('post'), 'demo': pg.get('demo'), 'doc': pg.get('doc'),
            }
            html = env.get_template(pg['tpl']).render(**ctx)
            write(path + 'index.html', harden(html))
            sitemap.append((path, alt))

    # 404 (rutas absolutas porque GitHub la sirve desde cualquier dirección)
    html = env.get_template('pages/404.html').render(lang='es', page={'id': '404'}, page_id='404',
                                                     page_path='', alt_url={}, abs_url={}, posts=[],
                                                     data=data, public_config=public_config(),
                                                     base=CONFIG['basePath'])
    write('404.html', harden(html))

    base = CONFIG['siteUrl'].rstrip('/') + '/'
    seen, urls = set(), []
    for path, alt in sitemap:
        if path in seen:
            continue
        seen.add(path)
        links = ''.join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{base}{alt[l]}"/>' for l in LANGS if l in alt)
        urls.append(f'<url><loc>{base}{path}</loc>{links}</url>')
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + '\n'.join(urls) + '\n</urlset>\n')
    write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n')
    print(f'Web generada en dist/ ({len(seen)} páginas)')


if __name__ == '__main__':
    main()
