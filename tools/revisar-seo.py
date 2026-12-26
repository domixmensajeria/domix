"""Revisa lo publicado en dist: cada página con ficha propia, sin repetidos y con su imagen."""
import glob, html, json, os, re, sys
mal = []
vistos = {}
total = 0
for app in ('cliente', 'negocios', 'operadores', 'panel'):
    base = f'apps/{app}/dist'
    sitio = None
    for f in glob.glob(base + '/**/*.html', recursive=True):
        t = open(f, encoding='utf8').read()
        g = lambda r: (lambda m: html.unescape(m[1]) if m else '')(re.search(r, t))
        titulo, desc = g(r'<title>([^<]*)'), g(r'name="description"\s+content="([^"]*)')
        can, img, rob = g(r'rel="canonical" href="([^"]*)'), g(r'og:image"\s+content="([^"]*)'), g(r'name="robots"\s+content="([^"]*)')
        n = f'{app}{f[len(base):]}'.replace('\\', '/')
        total += 1
        publica = rob.startswith('index')
        if t.count('<title>') != 1 or t.count('rel="canonical"') != 1: mal.append(f'{n}: etiquetas repetidas')
        if not os.path.exists(base + re.sub(r'https://[^/]+', '', img)): mal.append(f'{n}: sin imagen {img}')
        if len(titulo) > 70 or len(titulo) < 12: mal.append(f'{n}: título de {len(titulo)}')
        if publica:
            if not 70 <= len(desc) <= 165: mal.append(f'{n}: descripción de {len(desc)}')
            propia = '/trabaja' not in n
            for k in ((titulo, 't'), (desc, 'd'), (can, 'c'), (img, 'i')):
                if propia and k in vistos: mal.append(f'{n}: repite {k[1]} de {vistos[k]}')
                vistos[k] = n
            ld = re.findall(r'<script type="application/ld\+json">(.*?)</script>', t, re.S)
            if len(ld) != 1: mal.append(f'{n}: {len(ld)} bloques de datos')
            else: json.loads(ld[0])
            if '<noscript><main><h1>' not in t and not re.search(r'<div id="root"><div.*<h1', t, re.S): mal.append(f'{n}: sin texto')
print(total, 'páginas,', len(mal), 'problemas')
print('\n'.join(mal))
sys.exit(bool(mal))
