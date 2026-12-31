"""Build the portable game from exactly the scripts the browser loads."""
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
page = (ROOT / 'index.html').read_text(encoding='utf-8')
scripts = []
pattern = re.compile(r"""<script\s+src=["']([\w.-]+\.js)["']\s*>\s*</script>""", re.I)


def embed(match):
    filename = match.group(1)
    if filename in scripts:
        raise ValueError(f'Duplicate script {filename}')
    scripts.append(filename)
    code = (ROOT / filename).read_text(encoding='utf-8')
    if filename == 'three.min.js':
        license_text = (ROOT / 'THREE-LICENSE.txt').read_text(encoding='utf-8')
        code = f'/*\n{license_text}\n*/\n{code}'
    if '</script' in code.lower():
        raise ValueError(f'Unsafe embedded script terminator in {filename}')
    return f'<script>\n{code}\n</script>'


standalone = pattern.sub(embed, page)
if not scripts or re.search(r'<script\b[^>]*\bsrc\s*=', standalone, re.I):
    raise ValueError('Unresolved script dependencies in offline build')
files = ['index.html', *scripts, 'THREE-LICENSE.txt', 'README.md', 'sora.jpg', 'share.jpg', 'build.py',
         'drift.test.js', 'integration.test.py', 'layout.test.py', 'tests/README.md', 'tests/saved.json', 'tools/browsers.py', 'tools/shots.py',
         'tools/map-pictures.py', 'tools/cup-pictures.py', 'tools/secret-pictures.py', 'tools/drift-picture.py', 'tools/share-picture.py', 'tools/surfaces.py', 'tools/backdrop.py', 'tools/sculpt.py', 'tools/hands.py', 'tools/music.py', 'tools/props.blender.py', 'tools/car_kit.py',
         *sorted(p.relative_to(ROOT).as_posix() for d, kind in (('tests', '*.js'), ('tools', 'car-*.py')) for p in (ROOT / d).glob(kind))]
with ZipFile(ROOT / 'Sora-source.zip', 'w', ZIP_DEFLATED) as archive:
    for name in files:
        archive.write(ROOT / name, name)
(ROOT / 'Sora.html').write_text(standalone, encoding='utf-8')
print(f'Bundled {len(scripts)} scripts and {len(files)} source files')
