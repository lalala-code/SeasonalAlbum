"""Build one private archive locally. Only encrypted bytes go into the output file."""
import argparse
import base64
from datetime import date
from getpass import getpass
import hashlib
import io
import json
import os
from pathlib import Path
import re
import secrets
import struct
import sys
import tempfile

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
FORMATS = {'.jpg', '.jpeg', '.png', '.webp'}
BLOCK, HEADER = 65536, 4096
MAX_PHOTOS = 240
SCENES = ('meadow.png', 'blossom.png', 'traveler-flat.png')


def parse_date(value):
    if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d\d-\d\d', value):
        raise ValueError('日期应为 YYYY-MM-DD')
    return date.fromisoformat(value).isoformat()


def identify(path, settings):
    """Use an explicit date, a dated filename, then the camera's local date."""
    match = re.fullmatch(r'(\d{4})(\d{2})(\d{2})(\d*)', path.stem)
    order = int(match[4] or '0') if match else 0
    if 'date' in settings:
        taken = parse_date(settings['date'])
    elif match:
        taken = parse_date('-'.join(match.groups()[:3]))
    else:
        with Image.open(path) as im:
            exif = im.getexif()
            sub = exif.get_ifd(0x8769) if 0x8769 in exif else {}
            value = sub.get(36867) or exif.get(36867) or sub.get(36868) or exif.get(306)
            if not value:
                raise ValueError('未找到日期，请修改文件名或在 album.json 指定 date')
            taken = parse_date(str(value)[:10].replace(':', '-'))
    note = settings.get('note', '')
    if not isinstance(note, str) or len(note) > 1000:
        raise ValueError('note 必须是至多 1000 字符的文字')
    # Keep photo-specific replies attached when older pictures are inserted.
    ident = hashlib.sha256(path.name.encode('utf8')).hexdigest()[:32]
    return (taken, order, path.name), {'id': ident, 'date': taken, 'note': note}


def catalogue(folder):
    config = json.loads((folder / 'album.json').read_text('utf-8-sig'))
    if not isinstance(config, dict) or set(config) - {'title', 'intro', 'photos'}:
        raise ValueError('album.json 仅支持 title、intro、photos')
    title, intro = config.get('title', '四季相册'), config.get('intro', '')
    if not isinstance(title, str) or not 1 <= len(title.strip()) <= 32:
        raise ValueError('title 需要 1 到 32 个字符')
    if not isinstance(intro, str) or len(intro) > 20000:
        raise ValueError('intro 需要是至多 20000 字符的文字')
    info = config.get('photos', {})
    if not isinstance(info, dict):
        raise ValueError('photos 必须是以文件名为键的对象')
    paths = [p for p in (folder / 'photos').iterdir() if p.is_file() and p.suffix.lower() in FORMATS]
    if not 1 <= len(paths) <= MAX_PHOTOS:
        raise ValueError(f'photos 需要 1 到 {MAX_PHOTOS} 张 JPEG、PNG 或 WebP')
    if set(info) - {p.name for p in paths}:
        raise ValueError('photos 配置中的文件名与目录不符，请核对大小写及扩展名')
    entries = []
    for path in paths:
        props = info.get(path.name, {})
        if path.is_symlink() or not isinstance(props, dict) or set(props) - {'date', 'note'}:
            raise ValueError(f'{path.name} 需要常规文件及 date、note 配置')
        try:
            key, item = identify(path, props)
        except (ValueError, OSError) as exc:
            raise ValueError(f'{path.name}：{exc}') from exc
        entries.append((key, path, item))
    entries.sort(key=lambda row: row[0])
    album = {'title': title.strip(), 'intro': intro, 'id': secrets.token_hex(12),
             'photos': [row[2] for row in entries]}
    return album, [row[1] for row in entries]


def jpeg_pair(path):
    with Image.open(path, formats=['JPEG', 'PNG', 'WEBP']) as original:
        original.draft('RGB', (2400, 2400))
        image = ImageOps.exif_transpose(original)
        image.thumbnail((2400, 2400), Image.Resampling.LANCZOS)
        rgba = image.convert('RGBA')
        clean = Image.new('RGB', rgba.size, 'white')
        clean.paste(rgba, mask=rgba.getchannel('A'))
    for size, quality in [(2400, 90), (288, 82)]:
        clean.thumbnail((size, size), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        clean.save(buf, 'JPEG', quality=quality)
        yield buf.getvalue()


def build(folder, target, password, replace=False, oss=False):
    if target.exists() and not replace:
        raise ValueError('album.enc 已存在。请先备份，确认后使用 --replace')
    if len(password.strip()) < 12 or len(password.encode('utf-16-le')) > 256 or any(c in password for c in '\r\n'):
        raise ValueError('密码需要至少 12 个非首尾空白字符，最多 128 个 UTF-16 单元，不能换行')
    album, paths = catalogue(folder)
    if oss:
        # This independent key stays in the encrypted manifest. It cannot unlock album.enc.
        key = AESGCM.generate_key(bit_length=256)
        album['mediaKey'] = base64.b64encode(key).decode('ascii')
        media = AESGCM(key)
    manifest = json.dumps(album, ensure_ascii=False, separators=(',', ':')).encode()
    if len(manifest) > 2 * 1024 * 1024:
        raise ValueError('文字内容过长')
    salt = secrets.token_bytes(16)
    aes = AESGCM(hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 600000))
    target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    sizes = []
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        candidate = Path(tmp) / 'album.enc'
        objects = Path(tmp) / album['id']

        def export(index, content):
            iv = secrets.token_bytes(12)
            aad = f"{album['id']}/{index}".encode('ascii')
            (objects / f'{index}.bin').write_bytes(iv + media.encrypt(iv, content, aad))

        if oss:
            objects.mkdir(mode=0o700)
            for index, name in enumerate(SCENES):
                export(index, (ROOT / 'web' / name).read_bytes())
        with candidate.open('xb') as stream:
            stream.write(salt)
            stream.seek(HEADER+32)

            def append(data):
                sizes.append(len(data))
                for offset in range(0, len(data), BLOCK):
                    nonce = struct.pack('>III', 0, len(sizes), offset // BLOCK)
                    stream.write(aes.encrypt(nonce, data[offset:offset+BLOCK], None))

            append(manifest)
            for path in paths:
                for jpeg in jpeg_pair(path):
                    if oss:
                        export(len(SCENES) + len(sizes) - 1, jpeg)
                    append(jpeg)
            index = json.dumps(sizes, separators=(',', ':')).encode()
            if len(index) > HEADER:
                raise ValueError('照片索引过长，请分册')
            stream.seek(16)
            stream.write(aes.encrypt(bytes(12), index.ljust(HEADER), None))
            stream.flush()
            os.fsync(stream.fileno())
        os.chmod(candidate, 0o600)
        if oss:
            upload = target.parent / 'oss-upload'
            upload.mkdir(mode=0o700, exist_ok=True)
            objects.rename(upload / album['id'])
        os.replace(candidate, target)
        if oss:
            print('OSS 上传目录（只含本次加密对象）：', upload / album['id'])
    return len(paths)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--content', type=Path, default=ROOT / 'content')
    parser.add_argument('--data', type=Path, default=ROOT / 'data')
    parser.add_argument('--oss', action='store_true', help='同时导出供私有 OSS 使用的加密对象，不联网')
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument('--init', action='store_true', help='创建内容目录，不覆盖已有配置')
    actions.add_argument('--check', action='store_true', help='只检查目录、配置与日期')
    actions.add_argument('--replace', action='store_true', help='替换已有的加密包')
    args = parser.parse_args()
    if args.oss and (args.init or args.check):
        parser.error('--oss 仅用于打包，可与 --replace 同时使用')
    if args.init:
        (args.content / 'photos').mkdir(mode=0o700, parents=True, exist_ok=True)
        path = args.content / 'album.json'
        if not path.exists():
            with path.open('xb') as stream:
                stream.write((ROOT / 'examples/album.json').read_bytes())
        print('内容目录就绪。请添加照片并编辑 album.json。')
        return
    if args.check:
        _, files = catalogue(args.content)
        print(f'配置检查通过，共 {len(files)} 张照片。')
        return
    password = getpass('设置相册密码：')
    if password != getpass('再次输入密码：'):
        raise ValueError('两次输入不一致')
    count = build(args.content, args.data / 'album.enc', password, args.replace, args.oss)
    print(f'已打包 {count} 张照片。请启动或重启服务。')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, EOFError, Image.DecompressionBombError) as exc:
        sys.exit(f'未完成：{exc}')
