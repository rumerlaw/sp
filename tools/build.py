#!/usr/bin/env python3
"""Builds the app pages from the files in src/.

    python3 tools/build.py          write index.html (computer app) and docs/index.html (phone version)
    python3 tools/build.py --check  only check that both pages match src/ exactly (changes nothing)

How the code is laid out:
  src/page-desktop.html, src/page-phone.html   the page around the code (markers like {{APP}} are filled in)
  src/styles.css                               the look
  src/app/NN-*.js                              the app itself, in order (joined into one script)
  src/vendor/jszip-3.10.1.min.js               the zip library used to read and write .xlsx files (unchanged)
  src/desktop/register-offline.js              computer page: offline helper
  src/phone/config.js                          phone page: Dropbox app key and sign-in address, frame guard
  src/phone/register-offline.js                phone page: offline helper

The page's security policy only lets the exact scripts in the page run: their fingerprints (sha256)
are worked out here every time, so a changed or injected script is refused by the browser."""
import base64, glob, hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')

def read(rel):
    with open(os.path.join(SRC, rel), encoding='utf-8', newline='') as f:
        return f.read()

def app_code():
    parts = sorted(glob.glob(os.path.join(SRC, 'app', '[0-9][0-9]-*.js')))
    if not parts: sys.exit('build: no files in src/app')
    out = []
    for p in parts:
        with open(p, encoding='utf-8', newline='') as f: out.append(f.read())
    return '\n'.join(out)

def fill(template, parts):
    page = template
    for key, value in parts.items():
        marker = '{{' + key + '}}'
        if page.count(marker) != 1: sys.exit('build: %s appears %d times in the page' % (marker, page.count(marker)))
        page = page.replace(marker, value)
    left = re.findall(r'\{\{[A-Z_]+\}\}', page)
    if left != ['{{SCRIPT_HASHES}}']: sys.exit('build: unfilled markers %s' % left)
    scripts = re.findall(r'<script>(.*?)</script>', page, re.S)
    hashes = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode('utf-8')).digest()).decode() + "'" for s in scripts)
    return page.replace('{{SCRIPT_HASHES}}', hashes)

def build():
    common = {'JSZIP': read('vendor/jszip-3.10.1.min.js'), 'STYLES': read('styles.css'), 'APP': app_code()}
    desktop = fill(read('page-desktop.html'), dict(common, OFFLINE=read('desktop/register-offline.js')))
    phone = fill(read('page-phone.html'), dict(common, OFFLINE=read('phone/register-offline.js'), PHONE_CONFIG=read('phone/config.js')))
    return {'index.html': desktop, os.path.join('docs', 'index.html'): phone}

if __name__ == '__main__':
    pages = build()
    check = '--check' in sys.argv
    bad = []
    for rel, html in pages.items():
        path = os.path.join(ROOT, rel)
        if check:
            with open(path, encoding='utf-8', newline='') as f: cur = f.read()
            if cur != html: bad.append(rel)
        else:
            with open(path, 'w', encoding='utf-8', newline='') as f: f.write(html)
            print('wrote', rel, len(html), 'characters')
    if check:
        if bad: sys.exit('out of date (run python3 tools/build.py): ' + ', '.join(bad))
        print('index.html and docs/index.html match src/')
