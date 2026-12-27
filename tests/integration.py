"""Private mode smoke test. Uses generated rectangles and a temporary state directory."""
import io
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
from http.client import HTTPConnection

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from pack import build, catalogue


def serve(data, log=False, oss_env=None):
    global port, origin, cookie
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    origin = f'http://127.0.0.1:{port}'
    cookie = ''
    proc = subprocess.Popen(['node', 'server.mjs'], cwd=ROOT, stdout=subprocess.PIPE,
        env={**os.environ, 'PORT': str(port), 'SITE_ORIGIN': '', 'ALBUM_DATA': str(data),
             'VISIT_LOG': '1' if log else '0', 'OSS_ENABLED':'0', **(oss_env or {})})
    if not proc.stdout.readline():
        proc.wait()
        raise RuntimeError('Failed to start')
    return proc


def request(path, status, body=None, mime='application/x-www-form-urlencoded'):
    global cookie
    client = HTTPConnection('127.0.0.1', port, timeout=10)
    try:
        client.request('GET' if body is None else 'POST', path, body=body,
            headers={'Origin': origin, 'Cookie': cookie, 'Content-Type': mime})
        response = client.getresponse()
        assert response.status == status, (status, response.status)
        if response.getheader('Set-Cookie'):
            cookie = response.getheader('Set-Cookie').split(';')[0]
        return response.getheader('Location'), response.read()
    finally:
        client.close()


def fixture(folder, count=3):
    photos = folder / 'photos'
    photos.mkdir(parents=True)
    for i, name in enumerate(['2024060110', '202406012', '20240601'][:count]):
        exif = Image.Exif()
        exif[315] = 'test-only-tag'
        Image.new('RGB', (800, 520), ['red','green','blue'][i]).save(photos/(name+'.jpg'), exif=exif)
    config = {'title':'Sample', 'intro':'</script><p>literal</p>',
              'photos':{'2024060110.jpg':{'note':'a private note'}}}
    (folder / 'album.json').write_text(json.dumps(config), 'utf8')


def run():
    with tempfile.TemporaryDirectory() as tmp:
        source, data = Path(tmp)/'content', Path(tmp)/'data'
        fixture(source)
        secret = secrets.token_hex(20)
        target = data/'album.enc'
        assert [p.stem for p in catalogue(source)[1]] == ['20240601', '202406012', '2024060110']
        assert build(source, target, secret) == 3
        before = target.read_bytes()
        assert b'a private note' not in before and secret.encode() not in before
        try:
            build(source, target, secret)
            raise AssertionError('overwrote existing archive')
        except ValueError:
            assert target.read_bytes() == before
        for logging in (False, True):
            proc = serve(data, logging)
            try:
                _, login = request('/', 200)
                assert ('登录 IP'.encode() in login) == logging
                request('/visits', 200 if logging else 404)
                request('/photo/0', 404)
                request('/data/state/messages.key', 404)
                request('/', 401, 'password=wrong')
                path, _ = request('/', 303, 'password='+secret)
                _, page = request(path, 200)
                assert (b'observeVisit' in page) == logging
                assert b'a private note' in page and b'</script><p>literal' not in page
                for prefix, size in [('photo',800),('thumb',288)]:
                    _, raw = request('/'+prefix+'/0', 200)
                    img = Image.open(io.BytesIO(raw))
                    assert max(img.size)==size and not img.getexif()
                    assert img.getpixel((5,5))[2] > 245
                payload = {'after':0}
                if not logging:
                    payload.update(name='Test',text='sample comment',photo=1)
                _, rows = request('/messages',200,json.dumps(payload),'application/json')
                assert json.loads(rows)[0]['text']=='sample comment'
                request('/',303,'lock=1')
                assert request(path,303)[0]=='/'
                request('/thumb/0',404)
            finally:
                proc.terminate()
                proc.wait(timeout=10)
        assert b'sample comment' not in (data/'state/messages.db').read_bytes()
        print('PASS: archive, EXIF removal, ordering, session, comments, optional logging, lock')


if __name__ == '__main__':
    run()
