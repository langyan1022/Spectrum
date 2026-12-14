from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
out=root/'.review'
out.mkdir(exist_ok=True)
errors=[]
def open_page(browser,mobile):
    page=browser.new_page(viewport={'width':393,'height':852} if mobile else {'width':1440,'height':900},
        device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile)
    page.set_default_timeout(26000)
    page.on('pageerror',lambda e:errors.append(str(e)[:390]))
    page.on('console',lambda m:errors.append(m.text[:390]) if m.type=='error' else None)
    if not mobile:
        page.context.set_offline(True)
    page.goto(f'http://127.0.0.1:{site.server_port}/' if mobile else (root/'web'/'index.html').as_uri())
    page.wait_for_selector('body.ready',state='attached')
    assert page.locator('#title').inner_text()=='飞天引'
    assert page.locator('audio').evaluate('a=>a.paused')
    return page

def check(page):
    assert not errors,errors
    assert page.locator('#message').is_hidden()
    assert page.locator('#realm').evaluate("c=>c.getContext('webgl2').getError()")==0
    assert page.evaluate('document.body.scrollWidth<=innerWidth')

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root/'web'))) as site, sync_playwright() as p:
    Thread(target=site.serve_forever,daemon=True).start()
    b=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',args=['--mute-audio'])
    page=open_page(b,False)
    page.click('#play')
    page.wait_for_function("document.querySelector('audio').currentTime>.85")
    page.wait_for_function("""()=>{const c=document.querySelector('#spectrum')
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v!==0)}""")
    page.screenshot(path=out/'final.png')
    page.keyboard.press('Enter')
    page.wait_for_function("document.querySelector('#credit').textContent.includes('旋裳流霞')")
    assert not page.locator('audio').evaluate('a=>a.paused')
    page.screenshot(path=out/'manual.png')
    page.keyboard.press('Enter')
    page.wait_for_function("document.querySelector('#credit').textContent.includes('凌空逐星')")
    page.keyboard.press('Space')
    assert page.locator('audio').evaluate('a=>a.paused')
    page.click('#next')
    page.wait_for_function("document.querySelector('audio').currentTime>.25")
    assert page.locator('#title').inner_text()=='逐电'
    page.wait_for_function("document.querySelector('#credit').textContent.includes('旋裳流霞')")
    page.click('#next')
    page.wait_for_function("document.querySelector('#credit').textContent.includes('双绸引月')")
    assert page.locator('#title').inner_text()=='听泉'
    page.click('#list')
    assert page.locator('#songs button').count()==3
    page.click('#songs button:first-child')
    assert page.locator('#playlist').is_hidden()
    page.click('#loop')
    assert page.locator('audio').evaluate('a=>a.loop')
    page.keyboard.press('m')
    assert page.locator('#mute').get_attribute('aria-label')=='恢复声音'
    page.click('#mute')
    with page.expect_file_chooser() as chooser:
        page.click('#import')
    chooser.value.set_files([str(root/'music'/'silk.mp3'),str(root/'music'/'spring.mp3')])
    page.wait_for_function("document.querySelector('audio').currentTime>.25")
    assert page.locator('#title').inner_text()=='silk'
    assert page.locator('#songs button').count()==5
    page.click('#seek')
    page.wait_for_function("document.querySelector('audio').currentTime>30")
    page.keyboard.press('h')
    assert 'clean' in page.locator('body').get_attribute('class')
    page.keyboard.press('h')
    page.keyboard.press('f')
    page.wait_for_function('!!document.fullscreenElement')
    page.keyboard.press('f')
    page.wait_for_function('!document.fullscreenElement')
    page.mouse.move(730,301)
    page.mouse.down()
    page.mouse.move(880,394,steps=10)
    page.mouse.up()
    page.mouse.wheel(0,-200)
    page.keyboard.press('r')
    check(page)
    print('Offline playback, audio data, queue, local files, seeking, mute, loop, controls, WebGL2 passed')
    page.close()
    page=open_page(b,True)
    page.tap('#play')
    page.wait_for_function("document.querySelector('audio').currentTime>1")
    page.screenshot(path=out/'mobile-full.png')
    page.touchscreen.tap(197,410)
    page.wait_for_timeout(4110)
    page.screenshot(path=out/'mobile-pass.png')
    check(page)
    page.set_viewport_size({'width':852,'height':393})
    page.wait_for_timeout(850)
    page.tap('#play')
    page.tap('#list')
    assert page.locator('#songs').is_visible()
    page.tap('#close')
    page.wait_for_timeout(950)
    page.screenshot(path=out/'landscape.png')
    check(page)
    print('Localhost mobile playback, touch input, change of orientation, queue and WebGL2 passed')
    b.close()
    site.shutdown()
