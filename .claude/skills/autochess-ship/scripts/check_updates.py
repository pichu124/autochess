"""Downloads every file the phones will fetch from the live site and compares it with its checksum."""
import hashlib
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

SITE = 'https://pichu124.github.io/autochess/'


def fetch(name):
    return urllib.request.urlopen(SITE + quote(name), timeout=30).read()


def is_good(file):
    try:
        return hashlib.sha256(fetch(file['name'])).hexdigest() == file['hash']
    except OSError:
        return False


told = json.loads(fetch('update.json'))
good = list(ThreadPoolExecutor(12).map(is_good, told['files']))
bad = [file['name'] for file, ok in zip(told['files'], good) if not ok]
print('build', told['build'], 'needs', told['needs'], 'files', len(good), 'good', sum(good), bad[:5])
sys.exit(bool(bad))
