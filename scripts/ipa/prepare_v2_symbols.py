"""Collect general phonetic reference clips, never label them British examples.

These uncut human recordings can contain carrier vowels. Listening determines
PURE_PHONEME versus CONTEXTUAL_DEMONSTRATION; filenames do not prove that.
"""
import hashlib
import html
import json
import re
import subprocess
from urllib.parse import urlencode, urlparse, urlunparse
from prepare_v2_audio import OUT, ROOT, fetch, LICENSES, write_review

NAMES = {
 'p':'Voiceless bilabial plosive','b':'Voiced bilabial plosive',
 't':'Voiceless alveolar plosive','d':'Voiced alveolar plosive',
 'k':'Voiceless velar plosive','g':'Voiced velar plosive',
 'ch':'Voiceless palato-alveolar affricate','j-affricate':'Voiced palato-alveolar affricate',
 'f':'Voiceless labiodental fricative','v':'Voiced labiodental fricative',
 'th':'Voiceless dental fricative','dh':'Voiced dental fricative',
 's':'Voiceless alveolar sibilant','z':'Voiced alveolar sibilant',
 'sh':'Voiceless palato-alveolar sibilant','zh':'Voiced palato-alveolar sibilant',
 'm':'Bilabial nasal','n':'Alveolar nasal','ng':'Velar nasal',
 'h':'Voiceless glottal fricative','l':'Alveolar lateral approximant',
 'r':'Alveolar approximant','w':'Voiced labial-velar approximant','y':'Palatal approximant',
 'kit':'Near-close near-front unrounded vowel','foot':'Near-close near-back rounded vowel',
 'dress':'Open-mid front unrounded vowel','schwa':'Mid-central vowel',
 'trap':'Near-open front unrounded vowel','strut':'Open-mid back unrounded vowel',
 'lot':'Open back rounded vowel',
}

def main():
    titles = ['File:' + name + '.ogg' for name in NAMES.values()]
    cache = OUT / 'symbol-sources.json'
    if not cache.exists():
        data = fetch('https://commons.wikimedia.org/w/api.php?' + urlencode(dict(action='query',
                     titles='|'.join(titles), prop='imageinfo', iiprop='url|extmetadata', format='json')))
        json.loads(data)
        cache.write_bytes(data)
    credits_cache = OUT / 'symbol-credit-wikitext.json'
    if not credits_cache.exists():
        try:
            pages = {}
            for start in range(0, len(titles), 8):
                data = fetch('https://commons.wikimedia.org/w/api.php?' + urlencode(dict(action='query',
                             titles='|'.join(titles[start:start+8]), prop='revisions', rvprop='content', rvslots='main', format='json')))
                pages.update(json.loads(data)['query']['pages'])
            credits_cache.write_text(json.dumps(dict(query=dict(pages=pages))), encoding='utf-8')
        except (subprocess.SubprocessError, ValueError):
            print('Commons revision credit lookup blocked; retaining existing references.')
    texts = {p['title']: p.get('revisions', [{}])[0].get('slots', {}).get('main', {}).get('*', '')
             for p in (json.loads(credits_cache.read_text(encoding='utf-8'))['query']['pages'].values() if credits_cache.exists() else [])}
    manifest_path = OUT / 'prepared-manifest.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    failures = []
    for page in json.loads(cache.read_text(encoding='utf-8'))['query']['pages'].values():
        info = next(iter(page.get('imageinfo', [])), None)
        if not info:
            continue
        sound = next((key for key, name in NAMES.items() if page['title'] == 'File:' + name + '.ogg'), None)
        meta = info.get('extmetadata', {})
        val = lambda key: html.unescape(re.sub('<[^>]+>', '', meta.get(key, {}).get('value', ''))).strip()
        license_name, author = val('LicenseShortName'), val('Artist')
        # An explicit recorder credit in the description takes precedence over
        # Commons' automatically generated "author assumed" template.
        recorder = re.search(r'Recorded by\s+([^.;\n]+)', val('ImageDescription'), re.I)
        if recorder:
            author = recorder.group(1).strip()
        if not author or 'assumed' in author.lower():
            text = texts.get(page['title'], '')
            explicit = re.search(r'Recorded by\s+\[\[(?:User:)?([^\]|]+)(?:\|([^\]]+))?\]\]', text, re.I)
            if explicit:
                author = explicit.group(2) or explicit.group(1)
        if sound == 'p':
            # Explicit caption verified on the linked Commons file page.
            author = 'Peter Isotalo'
        if license_name not in LICENSES or not author or 'assumed' in author.lower():
            failures.append(dict(sound=sound, reason='Missing explicit author or supported license'))
            continue
        original, target = OUT / f'phonetic-{sound}.ogg', OUT / f'phonetic-{sound}.wav'
        try:
            if not original.exists():
                data = fetch(urlunparse(urlparse(info['url'])._replace(query='')))
                if not data.startswith(b'OggS'):
                    raise ValueError('Invalid or empty Ogg')
                original.write_bytes(data)
            if not target.exists():
                subprocess.run(['ffmpeg','-v','error','-nostdin','-n','-i',str(original),
                    '-af','loudnorm=I=-20:TP=-2:LRA=7','-ac','1','-ar','24000','-c:a','pcm_s16le',str(target)],
                    check=True, capture_output=True, timeout=30)
            slot = next(s for s in manifest['slots'] if s['id'] == sound + ':sound')
            slot['referenceCandidate'] = dict(type='human', accent='GENERAL_PHONETICS',
                representation='UNCLASSIFIED', britishVerified=False, contentVerified=False,
                rightsVerified=True, status='NEEDS_LISTENING', sourceSymbolDescription=NAMES[sound],
                caveat='General phonetic illustration; carrier vowels/allophones possible. Not a verified British isolated phoneme. No segment extracted.',
                author=author, license=license_name, licenseUrl=val('LicenseUrl'),
                credit=info['descriptionurl'], url=info['url'], shareAlike='BY-SA' in license_name,
                modifications='Whole clip; mono24kHz PCM; loudnorm -20LUFS/-2dBTP; no cropping',
                localFile=target.relative_to(ROOT).as_posix(), sha256=hashlib.sha256(target.read_bytes()).hexdigest())
        except (subprocess.SubprocessError, ValueError) as error:
            failures.append(dict(sound=sound, reason=type(error).__name__))
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    (OUT / 'symbol-failures.json').write_text(json.dumps(failures, indent=2), encoding='utf-8')
    write_review(manifest)
    print('General reference files:',sum(bool(s.get('referenceCandidate')) for s in manifest['slots']))

if __name__ == '__main__':
    main()
