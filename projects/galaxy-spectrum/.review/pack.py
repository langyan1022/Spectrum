from pathlib import Path
import json, base64

src = Path(__file__).parent
page = (src/'page.html').read_text(encoding='utf-8')
for key, filename in [('STYLE','style.css'), ('PLAYER','player.js')]:
    page = page.replace('/*'+key+'*/', (src/filename).read_text(encoding='utf-8'))
scene = '\n'.join((src/name).read_text(encoding='utf-8') for name in ['filament-field.js','galactic-motion.js','ejecta.js','sharp-render.js','scene-control.js'])
page = page.replace('/*SCENE*/', scene)
def b64(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')
tracks = [b64(src/f'track{i}.mp3') for i in range(3)]
page = page.replace('/*ASSETS*/', 'const starSeeds='+json.dumps(b64(src/'star-seeds.bin'))+';\nconst demoMP3='+json.dumps(tracks)+';')
dest = Path(__file__).resolve().parents[1]/'index.html'
draft = dest.with_suffix('.new')
draft.write_text(page,encoding='utf-8')
draft.replace(dest)
