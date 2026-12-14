from pathlib import Path
import base64,json,sys
src=Path(__file__).parent
def read(name):
    return (src/name).read_text(encoding='utf-8')
html=read('shell.html').replace('/*STYLE*/',read('style.css'))
for name in ['particles','dynamics','renderer','camera','player']:
    code=read(name+'.js')
    if name=='player':code=read('waveform.js')+'\n'+code
    if name=='renderer' and (src/'cpu.js').exists():code+='\n'+read('cpu.js')
    html=html.replace('/*'+name+'*/',code)
audio=[base64.b64encode((src.parent/f'track{i}.mp3').read_bytes()).decode('ascii') for i in range(3)]
html=html.replace('/*SONGS*/',json.dumps(audio))
icons=(src.parent/'page.html').read_text(encoding='utf-8').split('<svg class="symbols"')[1].split('</svg>')[0]
html=html.replace('<!--SYMBOLS-->','<svg class="symbols"'+icons)
target=src.parents[1]/'index.html' if '--install' in sys.argv else src/'index.html'
draft=target.with_suffix('.tmp')
draft.write_text(html,encoding='utf-8')
draft.replace(target)
print(target, target.stat().st_size)

