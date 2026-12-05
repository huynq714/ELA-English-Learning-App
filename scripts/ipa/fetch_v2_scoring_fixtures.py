"""Fetch only four small, licensed HUMAN minimal-pair clips; never TTS."""
import hashlib
import html
import json
import re
from pathlib import Path
from urllib.parse import urlencode, urlparse, urlunparse
from prepare_v2_audio import ROOT, fetch, LICENSES

def main():
    folder=ROOT/'.artifacts/ipa-v2-scoring-fixtures'
    folder.mkdir(exist_ok=True)
    words=['thin','tin','rice','lice']
    cache=folder/'commons.json'
    if not cache.exists():
        data=fetch('https://commons.wikimedia.org/w/api.php?'+urlencode(dict(action='query',
            titles='|'.join('File:En-us-'+w+'.ogg' for w in words),prop='imageinfo',iiprop='url|extmetadata',format='json')))
        json.loads(data);cache.write_bytes(data)
    evidence=[]
    for page in json.loads(cache.read_text(encoding='utf-8'))['query']['pages'].values():
        info=next(iter(page.get('imageinfo',[])),None)
        if not info:continue
        word=page['title'].removeprefix('File:En-us-').removesuffix('.ogg')
        meta=info.get('extmetadata',{})
        value=lambda key:html.unescape(re.sub('<[^>]+>','',meta.get(key,{}).get('value',''))).strip()
        if value('LicenseShortName') not in LICENSES or not value('Artist') or 'assumed' in value('Artist').lower():continue
        path=folder/(word+'.ogg')
        try:
            if not path.exists():
                raw=fetch(urlunparse(urlparse(info['url'])._replace(query='')))
                if not raw.startswith(b'OggS'):continue
                path.write_bytes(raw)
            evidence.append(dict(word=word,spoken_word_label=word,labelBasis='Exact Commons dictionary filename, not expert phoneme annotation',
                speaker=value('Artist'),accent='en-US',license=value('LicenseShortName'),licenseUrl=value('LicenseUrl'),
                source=info['descriptionurl'],url=info['url'],sha256=hashlib.sha256(path.read_bytes()).hexdigest(),file=path.name))
        except Exception as error:
            evidence.append(dict(word=word,blocked=type(error).__name__))
    (folder/'manifest.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Human fixtures available:',sum('file' in row for row in evidence),'/4')

if __name__=='__main__':main()
