"""Intercept all network calls. Only loopback may reach the network."""
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import os
import secrets
import tempfile

from playwright.sync_api import sync_playwright, expect
import integration as app
from pack import build


def check(browser, password, objects, broken):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True,
                            has_touch=True, reduced_motion='reduce', service_workers='block')
    page.set_default_timeout(15000)
    calls, local, errors = Counter(), Counter(), []
    link_path = '/oss-links/' + objects.name
    page.on('pageerror', lambda err: errors.append(str(err)[:100]))

    def route(r):
        request = r.request
        url = urlsplit(request.url)
        if request.url.startswith(app.origin + '/'):
            local[url.path] += 1
            return r.continue_()
        if url.scheme != 'https' or url.netloc != 'media.example.org':
            errors.append('unexpected host')
            return r.abort()
        try:
            assert request.method == 'GET'
            assert not {'cookie', 'referer', 'authorization'}.intersection(request.all_headers())
            assert url.path.startswith('/tests/media/' + objects.name + '/')
            assert 'x-oss-signature' in parse_qs(url.query)
            assert 'testKey' not in url.query
            name = url.path.split('/')[-1]
            assert name in {p.name for p in objects.iterdir()}
            calls[name] += 1
            payload = (objects/name).read_bytes()
            if broken == 'corrupt' and name == '3.bin':
                # Return a valid encrypted thumbnail under the wrong index.
                payload = (objects/'4.bin').read_bytes()
            status = 403 if broken == 'denied' else 200
            r.fulfill(status=status, body=payload, content_type='application/octet-stream',
                      headers={'Access-Control-Allow-Origin': app.origin})
        except Exception as err:
            errors.append(type(err).__name__)
            r.abort()

    page.route('**/*', route)
    assert page.request.get(app.origin + link_path).status == 404
    page.goto(app.origin)
    assert not calls and 'media.example.org' not in page.content()
    page.fill('#secret', password)
    page.tap('form button')
    page.wait_for_selector('#meadow')
    page.keyboard.press('Shift')
    assert 'testKey' not in page.content()
    page.tap('#grove')
    current = '#moon .paper[tabindex="0"] .frame img'
    expect(page.locator(current)).to_have_js_property('naturalWidth', 800, timeout=15000)
    src = page.locator(current).get_attribute('src')
    if broken:
        assert src == '/photo/0' and local['/photo/0'] and calls
        if broken == 'corrupt':
            assert calls['3.bin']
    else:
        assert src.startswith('blob:') and calls['3.bin']
        page.tap('#moon .constellation')
        page.wait_for_selector('#spiral[data-ready="3"]')
        page.keyboard.press('Escape')
        page.wait_for_selector('#spiral', state='hidden')
        page.tap('#moon .exit')
        page.wait_for_selector('#branches', state='hidden')
        page.tap('#letter')
        page.tap('#stars')
        page.wait_for_selector('#lightTree .lit:nth-child(3)')
        page.locator('#lightTree .lit').first.evaluate('button=>button.click()')
        page.wait_for_selector('#lightView[open] img')
        assert local[link_path] == 1 and calls['0.bin'] == 1
        assert all(calls[str(i) + '.bin'] == 1 for i in (3, 4, 6, 8))
        assert not any(path.startswith(('/photo/', '/thumb/', '/assets/meadow.png')) for path in local)
    assert not errors, errors
    assert page.request.get(app.origin + link_path).status == 200
    assert page.request.get(app.origin + link_path + '0').status == 404
    page.request.post(app.origin + '/', form={'lock': '1'}, headers={'Origin': app.origin})
    assert page.request.get(app.origin + link_path).status == 404
    page.close()
    print('PASS: simulated private OSS', broken or 'accelerated views, cache and lock')


def run():
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        source, data = Path(tmp)/'content', Path(tmp)/'data'
        app.fixture(source)
        password = secrets.token_hex(18)
        build(source, data/'album.enc', password, oss=True)
        objects, = (data/'oss-upload').iterdir()
        assert {f.name for f in objects.iterdir()} == {str(i)+'.bin' for i in range(9)}
        for path in objects.iterdir():
            content = path.read_bytes()
            assert not content.startswith((b'\xff\xd8', b'\x89PNG'))
            assert b'a private note' not in content and password.encode() not in content
        proc = app.serve(data, oss_env={
            'OSS_ENABLED': '1', 'OSS_REGION': 'cn-hangzhou', 'OSS_BUCKET': 'sample-photos',
            'OSS_PREFIX': 'tests/media', 'OSS_ORIGIN': 'https://media.example.org',
            'OSS_ACCESS_KEY_ID': 'testId', 'OSS_ACCESS_KEY_SECRET': 'testKey',
            'OSS_SECURITY_TOKEN': ''})
        try:
            browser = pw.chromium.launch(channel=os.getenv('CHROME_CHANNEL') or None,
                                         args=['--enable-unsafe-swiftshader'])
            for mode in ('', 'corrupt', 'denied'):
                check(browser, password, objects, mode)
            browser.close()
        finally:
            proc.terminate()
            proc.wait(timeout=10)


if __name__ == '__main__':
    run()
