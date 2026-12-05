"""Repair five confirmed substring/phoneme mistakes; keep all old files/history.

Run once, then prepare_v2_neural.py (cached model only) and bundle_v2_demo.py.
No downloads, deletion, listening approval or changes outside IPA audio.
"""
import copy
import argparse
import json
from prepare_v2_audio import ROOT, OUT, phoneme_offsets, write_review

REPAIRS = {
    'foot:example:1': ('coat', 'good', 'ɡʊd'),
    'dress:example:2': ('chair', 'pen', 'pen'),
    'schwa:example:1': ('coat', 'about', 'əˈbaʊt'),
    'schwa:example:2': ('chair', 'banana', 'bəˈnɑːnə'),
    'sh:example:2': ('chair', 'wash', 'wɒʃ'),
}


def repair(manifest):
    manifest = copy.deepcopy(manifest)
    byword = {s['text']: s.get('candidate') for s in manifest['slots'] if s['kind'] == 'word'}
    for slot in manifest['slots']:
        if slot['id'] not in REPAIRS:
            continue
        previous, word, ipa = REPAIRS[slot['id']]
        if slot['text'] == word:
            continue
        if slot['text'] != previous or phoneme_offsets(slot['ipa'],slot['symbol']):
            raise ValueError('Unexpected slot change; refusing to overwrite '+slot['id'])
        slot['rejectedReplacement'] = dict(text=slot['text'], ipa=slot['ipa'], candidate=slot['candidate'],
            reason='Target was only a component of a diphthong/affricate, not the requested phoneme.')
        slot.update(text=word, ipa=ipa, targetOffsets=phoneme_offsets(ipa,slot['symbol']),
                    candidate=copy.deepcopy(byword.get(word)))
    return manifest


def main():
    for path in [OUT/'prepared-manifest.json', ROOT/'docs/ipa/v2/prepared-audio-manifest.json']:
        if not path.exists():
            continue
        previous = path.read_bytes()
        snapshot = OUT / ('before-phoneme-repair-20261204-'+path.name)
        if not snapshot.exists():
            snapshot.write_bytes(previous)
        updated = repair(json.loads(previous.decode('utf-8')))
        path.write_text(json.dumps(updated,ensure_ascii=False,indent=2),encoding='utf-8')
        if path == OUT/'prepared-manifest.json':
            write_review(updated)
    print('Corrected five example targets; old assets and provenance retained. Missing audio awaits local generation.')


def sync_audio():
    prepared = json.loads((OUT/'prepared-manifest.json').read_text(encoding='utf-8'))
    path = ROOT/'docs/ipa/v2/prepared-audio-manifest.json'
    document = json.loads(path.read_text(encoding='utf-8'))
    current = {s['id']: s for s in prepared['slots']}
    for slot in document['slots']:
        if slot['id'] in REPAIRS:
            source = current[slot['id']]
            if slot['text'] != source['text'] or not source['candidate'] or not source['candidate'].get('localFile'):
                raise ValueError('Repair/audio generation is incomplete')
            slot['candidate'] = copy.deepcopy(source['candidate'])
    path.write_text(json.dumps(document,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Synced only five repaired slots to review metadata; unrelated slot edits retained.')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--sync-audio',action='store_true')
    args=parser.parse_args()
    sync_audio() if args.sync_audio else main()
