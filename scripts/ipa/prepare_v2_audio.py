"""Fetch small UK word recordings with per-file rights evidence; never approve speech.

No dependency install, model download, old-manifest mutation or database access.
"""
import argparse
import hashlib
import html
import json
import re
import shutil
import subprocess
import time
from pathlib import Path
from urllib.parse import urlencode, urlparse, urlunparse

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.artifacts' / 'ipa-v2-audio'
MANIFEST = ROOT / 'docs' / 'ipa' / 'v2' / 'audio-manifest.json'
LICENSES = {'CC0', 'CC BY 3.0', 'CC BY 3.0 us', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0'}


def fetch(url):
    if urlparse(url).scheme != 'https' or urlparse(url).hostname not in {'commons.wikimedia.org', 'upload.wikimedia.org'}:
        raise ValueError('Untrusted audio/source host')
    result = subprocess.run(['curl.exe', '--fail', '--silent', '--show-error', '--location',
                             '--proto', '=https', '--proto-redir', '=https', '--max-time', '20',
                             '--retry', '2', '--retry-delay', '2', '--retry-max-time', '25',
                             '--max-filesize', '2097152', '--user-agent', 'ELA-IPA-V2/1.0 (educational audio review)', url],
                            capture_output=True, check=True, timeout=40)
    return result.stdout


def prepare(manifest):
    if shutil.disk_usage(ROOT).free < 1024 ** 3:
        raise RuntimeError('At least 1 GiB free required; no files changed')
    OUT.mkdir(parents=True, exist_ok=True)
    words = sorted({s['text'] for s in manifest['slots'] if s['kind'] == 'word'})
    candidates = {}
    failures = []
    # Batch exact UK-labelled variants. Missing files are not pronunciation evidence.
    titles_all = ['File:' + prefix + word + suffix for word in words
                  for prefix, suffix in [('En-uk-', '.ogg'), ('En-gb-', '.ogg'),
                                         ('En-UK-', '.ogg'), ('En-GB-', '.ogg'), ('En-', ' (UK).ogg')]]
    pages = []
    for start in range(0, len(titles_all), 40):
        titles = titles_all[start:start + 40]
        query = urlencode(dict(action='query', titles='|'.join(titles), prop='imageinfo',
                               iiprop='url|extmetadata|sha1', format='json'))
        cache = OUT / f'variants-{start:03}-{hashlib.sha256(query.encode()).hexdigest()[:12]}.json'
        try:
            if not cache.exists():
                data = fetch('https://commons.wikimedia.org/w/api.php?' + query)
                json.loads(data)
                cache.write_bytes(data)
                time.sleep(.15)
            pages.extend((page, cache) for page in json.loads(cache.read_text(encoding='utf-8'))['query']['pages'].values())
        except (subprocess.SubprocessError, ValueError, KeyError) as error:
            failures.append(dict(group=start, reason=type(error).__name__))
    # Existing first-run metadata remains reusable if a new query is blocked.
    for start in range(0, len(words), 20):
        cache = OUT / f'commons-{start:03}.json'
        if cache.exists():
            pages.extend((page, cache) for page in json.loads(cache.read_text(encoding='utf-8'))['query']['pages'].values())
    seen = set()
    for page, cache in pages:
            if page.get('title') in seen:
                continue
            seen.add(page.get('title'))
            info = next(iter(page.get('imageinfo', [])), None)
            if not info:
                continue
            meta = info.get('extmetadata', {})
            value = lambda key: html.unescape(re.sub('<[^>]+>', '', meta.get(key, {}).get('value', ''))).strip()
            license_name, author, license_url = value('LicenseShortName'), value('Artist'), value('LicenseUrl')
            if license_name not in LICENSES or not author or not license_url.startswith('https://creativecommons.org/'):
                continue
            title = page['title']
            match = re.fullmatch(r'File:En-(?:uk|gb)-(.+)\.ogg', title, re.I)
            word = match.group(1) if match else title.removeprefix('File:En-').removesuffix(' (UK).ogg')
            if word not in words or word in candidates:
                continue
            original = OUT / (word + '.ogg')
            if not original.exists() or not original.read_bytes().startswith(b'OggS'):
                try:
                    # Drop tracking query parameters; preserve the exact media path.
                    data = fetch(urlunparse(urlparse(info['url'])._replace(query='')))
                    if not data.startswith(b'OggS'):
                        raise ValueError('Response is empty or not Ogg audio')
                    original.write_bytes(data)
                except (subprocess.SubprocessError, ValueError) as error:
                    reason = getattr(error, 'stderr', b'').decode(errors='replace')[-180:]
                    failures.append(dict(word=word, source=info['descriptionurl'], reason=reason or type(error).__name__))
                    continue
            normalized = OUT / (word + '.wav')
            if not normalized.exists() or normalized.stat().st_size < 44:
                try:
                    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-i', str(original),
                                '-af', 'loudnorm=I=-20:TP=-2:LRA=7', '-ar', '24000', '-ac', '1',
                                '-c:a', 'pcm_s16le', str(normalized)], check=True, capture_output=True, timeout=30)
                except subprocess.SubprocessError:
                    failures.append(dict(word=word, reason='Audio decode/normalization failed'))
                    continue
            # A decodable file is not proof of correct accent/content.
            probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                    '-of', 'json', str(normalized)], capture_output=True, check=True, timeout=10)
            duration = float(json.loads(probe.stdout)['format']['duration'])
            if not .15 <= duration <= 10:
                continue
            candidates[word] = dict(type='human', url=info['url'], accent='en-GB',
                                    accentEvidence='Filename only; listener must verify British accent',
                                    credit=info['descriptionurl'], author=author, license=license_name,
                                    licenseUrl=license_url, rightsVerified=True, contentVerified=False,
                                    attributionRequired=license_name != 'CC0',
                                    shareAlike='BY-SA' in license_name, commercialUse=True,
                                    storage=True, redistribution=True, costVnd=0,
                                    modifications='mono 24kHz PCM; loudnorm -20 LUFS/-2 dBTP; no phoneme clipping',
                                    localFile=normalized.relative_to(ROOT).as_posix(),
                                    sha256=hashlib.sha256(normalized.read_bytes()).hexdigest(),
                                    duration=duration, status='NEEDS_LISTENING',
                                    sourceMetadataFile=cache.relative_to(ROOT).as_posix())
    for slot in manifest['slots']:
        if slot['text'] in candidates:
            slot['candidate'] = candidates[slot['text']]
    (OUT / 'download-failures.json').write_text(json.dumps(failures, ensure_ascii=False, indent=2), encoding='utf-8')
    return manifest


def phoneme_offsets(ipa, target):
    """Traditional English phonemes; do not match inside diphthongs/affricates."""
    if not target:
        return []
    units = sorted(set([target, 'iː', 'uː', 'ɑː', 'ɔː', 'ɜː',
                       'eɪ', 'aɪ', 'ɔɪ', 'əʊ', 'aʊ', 'ɪə', 'eə', 'ʊə', 'tʃ', 'dʒ']), key=len, reverse=True)
    offsets, cursor = [], 0
    while cursor < len(ipa):
        unit = next((p for p in units if ipa.startswith(p, cursor)), ipa[cursor])
        if unit == target:
            offsets.append(cursor)
        cursor += len(unit)
    return offsets


def reuse_word_examples(manifest):
    """Reuse exact recorded words with existing GB transcriptions, never extract sounds.

    V2 preparation only; neither legacy catalogue nor source inventory is changed.
    """
    pool = {slot['text']: slot for slot in manifest['slots'] if slot['kind'] == 'word'
            and slot['candidate'] and slot['candidate'].get('localFile')
            and slot['candidate']['type'] == 'human' and slot['candidate']['accent'] == 'en-GB'}
    for slot in manifest['slots']:
        if slot['kind'] != 'word' or slot['candidate'] and slot['candidate'].get('localFile'):
            continue
        siblings = {s['text'] for s in manifest['slots'] if s['soundId'] == slot['soundId']}
        replacement = next((s for text, s in pool.items() if text not in siblings and phoneme_offsets(s['ipa'], slot['symbol'])), None)
        if replacement:
            slot['previousExample'] = dict(text=slot['text'], ipa=slot['ipa'])
            slot['text'], slot['ipa'] = replacement['text'], replacement['ipa']
            slot['targetOffsets'] = phoneme_offsets(slot['ipa'], slot['symbol'])
            slot['candidate'] = replacement['candidate'].copy()
    return manifest


def write_review(manifest):
    template = Path(__file__).with_name('review-v2.html').read_text(encoding='utf-8')
    # Escape '<' to prevent metadata from terminating the JSON script element.
    data = json.dumps(manifest, ensure_ascii=False).replace('<', '\\u003c')
    (OUT / 'review.html').write_text(template.replace('__MANIFEST_JSON__', data), encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true', help='Fetch only small licensed UK word clips')
    args = parser.parse_args()
    prepared = OUT / 'prepared-manifest.json'
    manifest = json.loads((prepared if prepared.exists() else MANIFEST).read_text(encoding='utf-8'))
    if args.fetch:
        manifest = prepare(manifest)
        manifest = reuse_word_examples(manifest)
        # Separate evidence file: do not overwrite the source inventory or legacy manifest.
        (OUT / 'prepared-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
        write_review(manifest)
        count = sum(bool(s['candidate'] and s['candidate'].get('localFile')) for s in manifest['slots'])
        print(f'Prepared {count}/132 local audio slots; review required.')
    else:
        print('No downloads. Use --fetch to prepare licensed UK candidates; listening approval is separate.')
