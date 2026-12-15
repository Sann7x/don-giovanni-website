"""Build both versions of the Don Giovanni page from template.html.

  index.html        single file, photos and fonts embedded (for previews; works offline)
  site/             production version: index.html + assets/ (WebP in two sizes, self-hosted fonts)

Usage: python3 -I build.py <photos dir> <fonts dir> <out dir> [test]
  test: build test.html (single file) from test-template.html + test-page.js instead; index.html and site/ are left alone.
"""
import base64, hashlib, io, json, os, re, shutil, subprocess, sys
from PIL import Image

PHOTOS, FONTS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
HERE = os.path.dirname(os.path.abspath(__file__))
TEST = sys.argv[4:] == ['test']
SITE = 'https://www.don-giovanni-leipzig.de/'
tpl = open(os.path.join(HERE, 'test-template.html' if TEST else 'template.html'), encoding='utf-8').read()
tpl_raw = tpl
menu = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'menu.js')]))
headjs = open(os.path.join(HERE, 'headjs.js'), encoding='utf-8').read().strip()
pagejs = open(os.path.join(HERE, 'test-page.js' if TEST else 'page.js'), encoding='utf-8').read().strip()
# Smooth scrolling: Lenis (MIT, darkroom.engineering), vendored in source/vendor and inlined so the strict CSP still holds.
lenis = re.sub(r'//# sourceMappingURL=\S+', '', open(os.path.join(HERE, 'vendor', 'lenis.min.js'), encoding='utf-8').read()).strip()
def fill(tpl):
  tpl = tpl.replace('{{MENU}}', menu['carta']).replace('{{TOC}}', menu['toc']).replace('{{PICS}}', menu['pics']).replace('{{TEASER}}', menu.get('teaser', '')).replace('{{MCATS}}', menu.get('mcats', '')).replace('{{MIMGS}}', menu.get('mimgs', '')).replace('{{OTOC}}', menu.get('otoc', '')).replace('{{ORDER}}', menu.get('order', ''))
  if TEST:  # 3D pizza: bundled by source/pizza3d (npm run build), inlined so the single file works offline
      tpl = tpl.replace('{{PIZZA3D}}', open(os.path.join(HERE, 'pizza3d', 'pizza.min.js'), encoding='utf-8').read().strip().replace('</script', '<\\/script'))
      tpl = tpl.replace('{{GLB}}', base64.b64encode(open(os.path.join(HERE, 'blender', 'pizza.glb'), 'rb').read()).decode())   # Blender model (source/blender)
      tpl = tpl.replace('{{P3D}}', open(os.path.join(PHOTOS, 'p3d.html'), encoding='utf-8').read())   # photo layers from source/photo3d.py
  tpl = tpl.replace('{{HEADJS}}', headjs).replace('{{PAGEJS}}', pagejs)
  tpl = tpl.replace('{{LENIS}}', '/*! Lenis 1.3.4 | MIT License | darkroom.engineering */' + lenis.replace('</script', '<\\/script'))
  return tpl

# Pages: template.html is the shell (head, header, footer, menu sheet); source/pages/<name>.html fills <main>.
# Sub pages skip the preloader (html.sub) and point their in-page links back to the home page.
PAGES = ['index', 'haus', 'feiern', 'mitnehmen']
def page(name):
    body = open(os.path.join(HERE, 'pages', name + '.html'), encoding='utf-8').read()
    t = tpl_raw.replace('{{MAIN}}', body)
    if name != 'index':
        t = t.replace('<html lang="de"', '<html class="sub" lang="de"', 1)
        t = re.sub(r'href="#(speisekarte|besuch)"', r'href="index.html#\1"', t)
        t = t.replace('<a class="mark" href="#main"', '<a class="mark" href="index.html"')
    return fill(t)

FONT_FILES = {  # family, style, weight range, file (all SIL OFL 1.1)
    'serif-italic': ("Instrument Serif", 'italic', '400', 'instrument-serif-italic.woff2'),
    'sans': ("Inter Tight", 'normal', '400 600', 'inter-tight.woff2'),
}


def font_css(url_for):
    return '\n'.join(
        f"@font-face{{font-family:'{fam}';font-style:{st};font-weight:{wt};font-display:swap;src:url({url_for(k, f)}) format('woff2')}}"
        for k, (fam, st, wt, f) in FONT_FILES.items())

def load(p):
    return Image.open(os.path.join(PHOTOS, p.replace('/', '_')))

def sha(text):
    return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode('utf-8')).digest()).decode() + "'"

def finish(html, csp_base):
    styles = re.findall(r'<style>(.*?)</style>', html, re.S)
    scripts = re.findall(r'<script>(.*?)</script>', html, re.S)  # executable inline scripts only
    csp = (csp_base + "; style-src " + ' '.join(sha(x) for x in styles) +
           "; script-src " + ' '.join(sha(x) for x in scripts) +
           "; base-uri 'none'; form-action 'none'; object-src 'none'")
    html = html.replace('{{CSP}}', csp)
    assert '{{' not in html, re.findall(r'\{\{[^}]+\}\}', html)[:5]
    return html

def img_tags(html, resolve):
    """Give every <img> a src (+ srcset/sizes in production) and its intrinsic width/height."""
    def tag(m):
        t = m.group(0)
        p = re.search(r'\{\{IMG:([^}]+)\}\}', t).group(1)
        attrs = resolve(p, t)
        return re.sub(r'src="\{\{IMG:[^}]+\}\}"', attrs, t)
    html = re.sub(r'<img [^>]*\{\{IMG:[^}]+\}\}[^>]*>', tag, html)
    html = re.sub(r' data-sizes="[^"]*"', '', html)
    return html

# ---------- single-file preview ----------
cache = {}
def data_uri(p):
    if p not in cache:
        im = load(p); buf = io.BytesIO()
        if p.endswith('.webp'):  # pre-cut with alpha (cutout.py): embed as is
            cache[p] = ('data:image/webp;base64,' + base64.b64encode(open(os.path.join(PHOTOS, p), 'rb').read()).decode(), im.size)
            return cache[p]
        if p.endswith('.png'):
            im.thumbnail((200, 300)); im.save(buf, 'PNG', optimize=True); mime = 'image/png'
        else:
            w = 2000 if ('FraukeDirk_0666' in p or 'gastraum-brunnen' in p) else 1400
            im = im.convert('RGB'); im.thumbnail((w, w)); im.save(buf, 'JPEG', quality=76, optimize=True, progressive=True); mime = 'image/jpeg'
        cache[p] = (f'data:{mime};base64,' + base64.b64encode(buf.getvalue()).decode(), im.size)
    return cache[p]
def font_data(k, f):
    return 'data:font/woff2;base64,' + base64.b64encode(open(os.path.join(FONTS, f), 'rb').read()).decode()

for name in (['index'] if TEST else PAGES):
    tpl = page(name) if not TEST else fill(tpl_raw)
    pv = tpl.replace('{{FONTS}}', font_css(font_data))
    pv = pv.replace('{{OGIMAGE}}', '').replace('{{PRELOAD}}', '')
    pv = pv.replace('{{ICON}}', f'<link rel="icon" href="{data_uri("2019/07/logo_footer-transp_gold3-1.png")[0]}">')
    pv = img_tags(pv, lambda p, t: 'src="%s" width="%d" height="%d"' % (data_uri(p)[0], *data_uri(p)[1]))
    pv = finish(pv, "default-src 'none'; img-src data:; font-src data:" + ("; connect-src https://docs.google.com https://*.googleusercontent.com; frame-src https://maps.google.com https://www.google.com" if TEST else ''))
    open(os.path.join(OUT, 'test.html' if TEST else name + '.html'), 'w', encoding='utf-8').write(pv)
if TEST:
    print('test.html MB', round(len(pv) / 1e6, 2)); sys.exit()

# ---------- production site ----------
site = os.path.join(OUT, 'site'); shutil.rmtree(site, ignore_errors=True)
os.makedirs(os.path.join(site, 'assets/img')); os.makedirs(os.path.join(site, 'assets/fonts'))
for k, (_, _, _, f) in FONT_FILES.items():
    shutil.copy(os.path.join(FONTS, f), os.path.join(site, 'assets/fonts', k + '.woff2'))
made = {}
def slug(p):
    return re.sub(r'[^a-z0-9]+', '-', os.path.splitext(p.split('/')[-1])[0].lower()).strip('-')
def webp(p):
    if p in made: return made[p]
    im = load(p); name = slug(p)
    if p.endswith('.png'):
        im.thumbnail((200, 300)); fn = f'assets/img/{name}.png'
        im.save(os.path.join(site, fn), 'PNG', optimize=True)
        made[p] = ([(fn, im.size)], im.size); return made[p]
    im = im.convert('RGB'); widths = [800, 1280, 1920, 2560] if ('FraukeDirk_0666' in p or 'gastraum-brunnen' in p) else [640, 1280]
    out = []
    for w in widths:
        v = im.copy(); v.thumbnail((w, w)); fn = f'assets/img/{name}-{v.size[0]}.webp'
        v.save(os.path.join(site, fn), 'WEBP', quality=78, method=6); out.append((fn, v.size))
    made[p] = (out, out[-1][1]); return made[p]
def sizes_for(t):
    m = re.search(r'data-sizes="([^"]+)"', t)
    if m: return m.group(1)
    if 'fetchpriority' in t: return '100vw'
    return '(min-width: 1041px) 50vw, 100vw'
def prod_attrs(p, t):
    variants, (w, h) = webp(p)
    if len(variants) == 1:
        return 'src="%s" width="%d" height="%d"' % (variants[0][0], w, h)
    srcset = ', '.join(f'{fn} {sz[0]}w' for fn, sz in variants)
    return 'src="%s" srcset="%s" sizes="%s" width="%d" height="%d" decoding="async"' % (variants[-1][0], srcset, sizes_for(t), w, h)
# share image for link previews: 1200x630 crop of the hero
hero = load('2026/12/gastraum-brunnen.jpg').convert('RGB')
r = 1200 / hero.width; hero = hero.resize((1200, round(hero.height * r)))
top = (hero.height - 630) // 2; hero.crop((0, top, 1200, top + 630)).save(os.path.join(site, 'assets/img/share.jpg'), 'JPEG', quality=82, optimize=True)

for name in PAGES:
    tpl = page(name)
    pr = tpl.replace('{{FONTS}}', font_css(lambda k, f: f'assets/fonts/{k}.woff2'))
    pr = pr.replace('{{OGIMAGE}}', f'<meta property="og:image" content="{SITE}assets/img/share.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n')
    pr = pr.replace('{{PRELOAD}}', '<link rel="preload" href="assets/fonts/serif-italic.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="assets/fonts/sans.woff2" as="font" type="font/woff2" crossorigin>\n')
    pr = img_tags(pr, prod_attrs)
    pr = pr.replace('{{ICON}}', '<link rel="icon" href="%s">' % webp('2019/07/logo_footer-transp_gold3-1.png')[0][0][0])
    pr = finish(pr, "default-src 'self'; img-src 'self'; font-src 'self'")
    open(os.path.join(site, name + '.html'), 'w', encoding='utf-8').write(pr)

shutil.copy(os.path.join(HERE, 'htaccess.txt'), os.path.join(site, '.htaccess'))
shutil.copy(os.path.join(HERE, 'vendor', 'lenis-LICENSE.txt'), os.path.join(site, 'assets', 'lenis-LICENSE.txt'))
for f in ('instrument-serif-OFL.txt', 'inter-tight-OFL.txt'):  # SIL OFL 1.1 requires the licence to travel with the fonts
    shutil.copy(os.path.join(HERE, f), os.path.join(site, 'assets/fonts', f))

tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(site) for f in fs)
print('preview MB', round(len(pv) / 1e6, 2), '| site files', sum(len(fs) for _, _, fs in os.walk(site)), 'MB', round(tot / 1e6, 2), '| html KB', round(len(pr) / 1e3))
