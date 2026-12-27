"""Optional browser regression test. Only loopback requests and synthetic inputs."""
import os
from pathlib import Path
import secrets
import tempfile
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
import integration as app
from pack import build

def run():
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        work = Path(tmp)
        data = work / 'data'
        config = {'args':['--enable-unsafe-swiftshader']}
        if os.environ.get('CHROME_CHANNEL'):
            config['channel'] = os.environ['CHROME_CHANNEL']
        browser = pw.chromium.launch(**config)
        for mobile in (False, True):
            if mobile:
                app.fixture(work / 'content', 1)
                password = secrets.token_hex(16)
                build(work / 'content', data/'album.enc', password)
            # The blank checkout demo uses a clean copy, even on a configured installation.
            if not mobile:
                import shutil, socket
                root = work / 'demo'
                for name in ['web','lib']:
                    shutil.copytree(app.ROOT/name,root/name)
                shutil.copyfile(app.ROOT/'server.mjs',root/'server.mjs')
                with socket.socket() as sock:
                    sock.bind(('127.0.0.1',0))
                    port=sock.getsockname()[1]
                origin=f'http://127.0.0.1:{port}'
                proc=subprocess.Popen(['node','server.mjs'],cwd=root,stdout=subprocess.PIPE,
                    env={**os.environ,'PORT':str(port),'ALBUM_DATA':'','SITE_ORIGIN':'','REQUIRE_ALBUM':'0','OSS_ENABLED':'0'})
                assert proc.stdout.readline()
            else:
                proc=app.serve(data,True)
                origin=app.origin
            try:
                page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},
                                      is_mobile=mobile,has_touch=mobile,reduced_motion='reduce')
                errors=[]
                def route(r):
                    if r.request.url.startswith(origin+'/'):
                        r.continue_()
                    else:
                        errors.append('unexpected external request')
                        r.abort()
                page.route('**/*',route)
                page.on('pageerror',lambda err:errors.append(str(err)[:100]))
                page.set_default_timeout(12000)
                page.goto(origin)
                if mobile:
                    page.fill('#secret',password)
                    page.tap('form button')
                page.wait_for_selector('#meadow')
                page.keyboard.press('Shift')
                count=1 if mobile else 36
                assert page.evaluate('window.memories.length')==count
                page.click('#year')
                page.wait_for_selector('#years')
                page.keyboard.press('Escape')
                page.click('#grove')
                paper=page.locator('#moon .paper[tabindex="0"]')
                paper.locator('img').wait_for()
                assert paper.locator('img').evaluate('img=>img.naturalWidth>0')
                paper.evaluate('card=>card.click()')
                page.wait_for_selector('#moon .turned')
                page.click('#moon .constellation')
                page.wait_for_selector(f'#spiral[data-ready="{count}"]')
                page.locator('#spiral [data-index="0"]').evaluate('node=>node.click()')
                page.wait_for_selector('#spiral[data-mode=focus]')
                page.keyboard.press('Escape')
                page.wait_for_selector('#spiral',state='hidden')
                page.click('#moon .mail')
                page.fill('#letters textarea','A sample comment')
                page.click('#letters .send')
                page.wait_for_selector('#letters article')
                page.click('#letters header button')
                page.click('#moon .exit')
                page.wait_for_selector('#branches',state='hidden')
                page.click('#letter')
                if mobile:
                    assert '</script>' in page.text_content('#words')
                page.click('#stars')
                page.wait_for_selector(f'#lightTree .lit:nth-child({count})')
                page.locator('#lightTree .lit').first.evaluate('node=>node.click()')
                page.wait_for_selector('#lightView[open] img')
                page.click('#lightView .dismiss')
                page.click('#again')
                page.wait_for_selector('body[data-place=garden]')
                if mobile:
                    page.click('#preferences')
                    page.click('#lock button')
                    page.wait_for_selector('#secret')
                    assert urlsplit(page.url).path=='/'
                assert not errors,errors
                print('PASS:', 'mobile private' if mobile else 'desktop demo',count,'photos')
                page.close()
            finally:
                proc.terminate()
                proc.wait(timeout=10)
        browser.close()

if __name__=='__main__':
    run()
