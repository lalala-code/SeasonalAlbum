"""Create a source-only release. The list deliberately excludes all runtime directories."""
import argparse
from hashlib import sha256
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SOURCES = """
.gitattributes .gitignore LICENSE README.md THIRD-PARTY-NOTICES.txt package.json
requirements.txt server.mjs examples/album.json tools/pack.py tools/release.py
tests/demo.test.mjs tests/oss.test.mjs tests/integration.py tests/browser.py tests/oss_browser.py
lib/archive.mjs lib/login.html lib/oss.mjs lib/visit-client.js lib/visit-page.mjs lib/visits.mjs
web/album.css web/album.js web/bootstrap.js web/canopy.js web/cranes.js web/demo.js
web/garden-ui.js web/garden.css web/garden.js web/immersion.css web/immersion.js
web/index.html web/journey.css web/light-tree.js web/messages.js web/mobile.js
web/moon.css web/moon.js web/oss-client.js web/sky.js web/soundscape.js web/spring.js
web/starlight-active.svg web/starlight.svg web/traveler-model.js web/year-dial.css
web/year-dial.js
""".split()
# Review the empty template, images and vendor files before updating any digest.
REVIEWED = {
    '.env.example': 'dc4b9edd91fce2840c4d12883eba7cad5d8f97353b96d5ecbdaf65c755e7f2bf',
    'web/blossom.png': '6774990dcdd8cbac9b5adbca263caf52db1c6aa35b4e20a4b3d892cf4efda678',
    'web/meadow.png': 'f9b956ca4d2e95ef7999ae1aaf23463f6dee64df20354aca5b58d1780feda9dc',
    'web/traveler-flat.png': '5a7dd10807654b4e5ed603921eae18bb1825231ec5fd0f251f2e5a04291ed157',
    'web/three.min.js': '170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa',
    'docs/album.jpg': 'd54381d4c927c8feb6263101601e19977d682502c7d339c14d2d60960f3cf709',
    'docs/garden.jpg': 'a68447acb9714303d721a934e632320f3fe20c09ea309e4673b8b7a3cde622af',
    'docs/spiral.jpg': '366442938ce956dfea391dfc9634e7633e6d6fe7051a590e32c8795746131882',
}
SENSITIVE = re.compile(
    r'(?i)([a-z]:[\\/]+users[\\/]|/(?:home|users)/[^/\s]+/|'
    r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|'
    r'data:image/(?:jpeg|png|webp);base64,[a-z0-9/+]{64}|'
    r'(?:AKIA|ASIA)[A-Z0-9]{16}\b|(?:ghp_|sk-)[a-z0-9_-]{24,}|'
    r'LTAI[a-z0-9]{12,}|x-oss-signature=[a-f0-9]{64}|'
    r'OSS_(?:ACCESS_KEY_ID|ACCESS_KEY_SECRET|SECURITY_TOKEN)\s*=[ \t]*[^\s#])'
)


def release(target):
    if target.suffix != '.zip':
        raise ValueError('Output must be a ZIP archive')
    target.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=target.parent) as tmp:
        outgoing = Path(tmp)/'release.zip'
        with ZipFile(outgoing, 'w') as bundle:
            for name in sorted([*SOURCES, *REVIEWED]):
                src = ROOT/name
                if src.resolve() != src or not src.is_file():
                    raise ValueError(f'Missing or linked file: {name}')
                data = src.read_bytes()
                if name in REVIEWED:
                    if sha256(data).hexdigest() != REVIEWED[name]:
                        raise ValueError(f'Asset changed, review before publishing: {name}')
                elif SENSITIVE.search(data.decode('utf8')):
                    raise ValueError(f'Possible private data in {name}')
                info = ZipInfo('SeasonalAlbum/'+name)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                bundle.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
        with ZipFile(outgoing) as bundle:
            if bundle.testzip() or len(bundle.namelist()) != len(SOURCES)+len(REVIEWED):
                raise ValueError('Release validation failed')
        outgoing.replace(target)
    print(target.name, sha256(target.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT/'dist/SeasonalAlbum.zip')
    release(parser.parse_args().output)
