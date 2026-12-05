"""Bounded, reproducible expert-labelled L2-ARCTIC evaluation. No app scores.

Fetches only selected ZIP members with validated HTTP Range and CRC checks.
Uses original manual TextGrids, not automatic alignments or synthetic audio.
Run prepare first; run infer only after stopping the experimental engine.
"""
import argparse
import gc
import hashlib
import io
import json
import os
from pathlib import Path
import re
import sys
import time
import urllib.parse
import urllib.request
import zipfile

from poc_e2e_gop import ROOT, FOLDER, REVISION, file_sha

OUT = ROOT / '.artifacts/ipa-expert-validation'
REPO = 'chikingsley/l2-arctic-release-v5.0'
# Published L2-ARCTIC derivative's speaker-disjoint validation/test partition.
SPLITS = {'development': ['MBMPS', 'NCC', 'SVBI', 'THV', 'YBAA', 'YDCK'],
          'holdout': ['NJS', 'TLV', 'TNI', 'TXHC', 'YKWK', 'ZHAA']}
PHONES = set('AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split())
FOCUS = set('IH IY D DH TH T R L'.split())


def get(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=40) as response:
                return response.read()
        except Exception:
            if attempt == 2:
                raise
            time.sleep(1 + attempt)


def save_json(path, value):
    temp = path.with_suffix('.writing')
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')
    temp.replace(path)


class RangeZip(io.RawIOBase):
    """Bounded random access; refuses a server that ignores HTTP Range."""
    def __init__(self, url, size, cache):
        self.url, self.size, self.pos, self.cache = url, size, 0, cache
        cache.mkdir(parents=True, exist_ok=True)

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, offset, whence=0):
        self.pos = offset if whence == 0 else self.pos + offset if whence == 1 else self.size + offset
        if self.pos < 0:
            raise ValueError('Negative seek')
        return self.pos

    def read(self, n=-1):
        n = self.size - self.pos if n < 0 else min(n, self.size - self.pos)
        if n <= 0:
            return b''
        if n > 4 * 1024**2:
            raise ValueError('Refusing large ZIP read')
        start, end = self.pos, self.pos + n - 1
        parts = []
        block_size = 256 * 1024
        cursor = start
        while cursor <= end:
            block_start = cursor // block_size * block_size
            block_end = min(block_start + block_size - 1, self.size - 1)
            data = self.fetch_range(block_start, block_end)
            stop = min(end + 1, block_end + 1)
            parts.append(data[cursor - block_start:stop - block_start])
            cursor = stop
        self.pos += n
        return b''.join(parts)

    def fetch_range(self, start, end):
        n = end - start + 1
        cached = self.cache / f'{start}-{end}.bin'
        if cached.exists():
            data = cached.read_bytes()
        else:
            request = urllib.request.Request(self.url + f'?range={start}-{end}',
                                            headers={'Range': f'bytes={start}-{end}'})
            with urllib.request.urlopen(request, timeout=45) as response:
                expected = f'bytes {start}-{end}/{self.size}'
                if response.status != 206 or response.headers.get('Content-Range') != expected:
                    raise ValueError('Server did not honor exact byte range')
                data = response.read(n + 1)
            if len(data) != n:
                raise ValueError('Incomplete range')
            cached.write_bytes(data)
        if len(data) != n:
            raise ValueError('Invalid cached range')
        return data


def tiers(text):
    result = {}
    for block in re.split(r'\n\s*item \[\d+\]:', text)[1:]:
        match = re.search(r'name\s*=\s*"([^"]+)"', block)
        if not match:
            continue
        intervals = []
        for part in re.split(r'intervals \[\d+\]:', block)[1:]:
            hit = re.search(r'xmin\s*=\s*([\d.eE+-]+)\s+xmax\s*=\s*([\d.eE+-]+)\s+text\s*=\s*"((?:[^"]|"")*)"', part)
            if not hit:
                raise ValueError('Unsupported TextGrid interval')
            intervals.append(dict(start=float(hit[1]), end=float(hit[2]), raw=hit[3].replace('""', '"')))
        result[match[1].lower()] = intervals
    return result


def words_from_grid(text):
    parsed = tiers(text)
    if 'words' not in parsed or 'phones' not in parsed:
        raise ValueError('Manual words/phones tiers required')
    result = []
    for word in parsed['words']:
        if not re.fullmatch("[A-Za-z]+(?:'[A-Za-z]+)?", word['raw']):
            continue
        phones = [p for p in parsed['phones'] if p['end'] > word['start'] + 1e-5 and p['start'] < word['end'] - 1e-5]
        events, valid = [], True
        for p in phones:
            parts = [x.strip() for x in p['raw'].split(',')]
            canonical = re.sub(r'\d', '', parts[0]).upper()
            if len(parts) == 1:
                kind, heard = 'correct', canonical
            elif len(parts) == 3 and parts[2].lower() in ('s', 'd'):
                kind = 'substitution' if parts[2].lower() == 's' else 'deletion'
                heard = re.sub(r'\d', '', parts[1]).upper()
            else:
                valid = False
                break
            if canonical not in PHONES or p['start'] < word['start'] - 1e-5 or p['end'] > word['end'] + 1e-5:
                valid = False
                break
            events.append(dict(**p, canonical=canonical, perceived=heard, error=kind != 'correct', kind=kind))
        if valid and 2 <= len(events) <= 10 and .2 <= word['end'] - word['start'] <= 2:
            result.append(dict(word=word['raw'].lower(), start=word['start'], end=word['end'], events=events,
                               has_error=any(p['error'] for p in events)))
    return result


def prepare():
    import shutil
    OUT.mkdir(parents=True, exist_ok=True)
    manifest_path = OUT / 'manifest.json'
    if manifest_path.exists():
        print('Prepared manifest already exists; refusing to select again.')
        return
    if shutil.disk_usage(ROOT).free < 1024**3:
        raise RuntimeError('Less than 1 GiB disk free')
    meta = json.loads(get(f'https://huggingface.co/api/datasets/{REPO}'))
    revision = meta['sha']
    files = json.loads(get(f'https://huggingface.co/api/datasets/{REPO}/tree/{revision}'))
    sizes = {f['path']: f['size'] for f in files}
    for name in ('LICENSE', 'README.original.md'):
        (OUT / name).write_bytes(get(f'https://huggingface.co/datasets/{REPO}/resolve/{revision}/{name}'))
    report = dict(dataset='L2-ARCTIC v5.0', repository=REPO, revision=revision,
                  license='CC-BY-NC-4.0; noncommercial evaluation only, never bundled',
                  attribution='Zhao, Sonsaat, Silpachai, Lucic, Chukharev-Hudilainen, Levis, Gutierrez-Osuna (2018)',
                  selection='First twelve sorted manual annotation utterances per predefined speaker; first eight eligible error words and first eight correct words containing IH/IY/D/DH/TH/T/R/L. No model outputs used.',
                  exclusions='Unknown/ambiguous phones, insertion labels, phones crossing word boundaries, words outside 2–10 phones or .2–2 sec.',
                  splits=SPLITS, records=[])
    for split, speakers in SPLITS.items():
        for speaker in speakers:
            url = f'https://huggingface.co/datasets/{REPO}/resolve/{revision}/{speaker}.zip'
            remote = RangeZip(url, sizes[speaker + '.zip'], OUT / 'ranges' / speaker)
            with zipfile.ZipFile(remote) as archive:
                names = archive.namelist()
                grids = sorted(n for n in names if '/annotation/' in n and n.endswith('.TextGrid'))[:12]
                candidates = []
                for grid in grids:
                    text = archive.read(grid).decode('utf-8-sig')
                    local = OUT / speaker / Path(grid).name
                    local.parent.mkdir(parents=True, exist_ok=True)
                    local.write_text(text, encoding='utf-8')
                    for word in words_from_grid(text):
                        if any(p['canonical'] in FOCUS for p in word['events']):
                            candidates.append(dict(**word, grid=grid, utterance=Path(grid).stem))
                selected = []
                for has_error in (False, True):
                    selected.extend([w for w in candidates if w['has_error'] == has_error][:8])
                for word in selected:
                    wav = next(n for n in names if '/wav/' in n and Path(n).stem == word['utterance'] and n.lower().endswith('.wav'))
                    path = OUT / speaker / Path(wav).name
                    if not path.exists():
                        path.write_bytes(archive.read(wav))  # zipfile verifies member CRC
                    report['records'].append(dict(**word, split=split, speaker=speaker,
                        audio=str(path.relative_to(ROOT)), audio_sha256=file_sha(path),
                        textgrid_sha256=file_sha(OUT / speaker / Path(word['grid']).name),
                        source_zip=url, audio_member=wav))
            save_json(OUT / 'preparation-progress.json', report)
            print(f'Prepared {split}/{speaker}: {len(selected)} words', flush=True)
    save_json(manifest_path, report)


def auc(correct, error):
    if not correct or not error:
        return None
    return sum((a > b) + .5 * (a == b) for a in correct for b in error) / (len(correct) * len(error))


def threshold_from_development(records):
    values = [(s, e['error']) for r in records if r['split'] == 'development'
              for e, s in zip(r['events'], r['raw_scores'])]
    correct = [s for s, error in values if not error]
    errors = [s for s, error in values if error]
    if not correct or not errors:
        return None
    # Lowest threshold with <=5% development error-phone acceptance.
    # Include >2 as an explicit always-reject diagnostic, never a usable model.
    for threshold in sorted(set([s for s, _ in values] + [2.000001])):
        if sum(s >= threshold for s in errors) / len(errors) <= .05:
            return threshold


def summarize(records):
    import numpy as np
    result = {}
    threshold = threshold_from_development(records)
    for split in SPLITS:
        rows = [r for r in records if r['split'] == split and 'raw_scores' in r]
        correct, errors = [], []
        for row in rows:
            for event, score in zip(row['events'], row['raw_scores']):
                (errors if event['error'] else correct).append(score)
        result[split] = dict(words=len(rows), speakers=len({r['speaker'] for r in rows}),
            correct_phones=len(correct), error_phones=len(errors),
            mean_correct=float(np.mean(correct)) if correct else None,
            mean_error=float(np.mean(errors)) if errors else None,
            auc_correct_over_error=auc(correct, errors),
            development_only_raw_threshold=threshold,
            false_accept_count=sum(s >= threshold for s in errors) if threshold is not None else None,
            false_accept_rate=sum(s >= threshold for s in errors) / len(errors) if errors and threshold is not None else None,
            false_reject_count=sum(s < threshold for s in correct) if threshold is not None else None,
            false_reject_rate=sum(s < threshold for s in correct) / len(correct) if correct and threshold is not None else None,
            invalid_forced_alignments=sum(not r.get('alignment', {'valid': True})['valid'] for r in rows),
            median_seconds=float(np.median([r['seconds'] for r in rows])) if rows else None)
        by_pair = {}
        for first, second in [('IH', 'IY'), ('D', 'DH'), ('TH', 'T'), ('R', 'L')]:
            group = [(s, e['error']) for r in rows for e, s in zip(r['events'], r['raw_scores'])
                     if e['canonical'] in (first, second)]
            good = [s for s, bad in group if not bad]
            bad = [s for s, bad in group if bad]
            by_pair[f'{first}/{second}'] = dict(correct=len(good), error=len(bad), auc=auc(good, bad))
        result[split]['focus_phone_groups'] = by_pair
    return result


def screening_verdict(metrics):
    holdout = metrics['holdout']
    coverage = (holdout['speakers'] >= 4 and holdout['error_phones'] >= 50
                and holdout['correct_phones'] >= 200)
    reasons = []
    if not coverage:
        reasons.append('Insufficient holdout speakers/phone labels')
    for field, limit, higher in [('auc_correct_over_error', .80, True),
                                  ('false_accept_rate', .05, False),
                                  ('false_reject_rate', .20, False)]:
        value = holdout[field]
        if value is None or (value < limit if higher else value > limit):
            reasons.append(f'{field} failed frozen gate')
    if holdout['invalid_forced_alignments']:
        reasons.append('Invalid forced alignments present')
    return dict(discrimination_screen='BLOCKED' if not coverage else 'FAIL' if reasons else 'PASS',
                reasons=reasons, numeric_integration='BLOCKED',
                numeric_reason='Binary error labels and enriched selection do not establish representative 0–100 calibration.')


def infer():
    import msvcrt
    import numpy as np
    import soundfile as sf
    from scipy.signal import resample_poly
    from math import gcd
    from contrast_demo_service import Engine
    from contrast_e2e_gop import alignment
    lock = (FOLDER / 'lowmem.lock').open('a+b')
    lock.seek(0)
    msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
    manifest = json.loads((OUT / 'manifest.json').read_text(encoding='utf-8'))
    protocol = OUT / 'protocol-before-inference.md'
    if not protocol.exists():
        protocol.write_bytes((ROOT / 'docs/ipa/v2/EXPERT_VALIDATION.md').read_bytes())
    engine = Engine()
    torch = engine.torch
    captured = {}
    hook = engine.model.ctc_model.lm_head.register_forward_hook(lambda _, __, out: captured.update(logits=out.detach()))
    result_path = OUT / 'results.json'
    payload = json.loads(result_path.read_text()) if result_path.exists() else dict(
        model_revision=REVISION, manifest_sha256=file_sha(OUT / 'manifest.json'),
        protocol_sha256=file_sha(protocol),
        scale='Raw 0–2 model output; no 0–100 conversion and no application PASS', records=[])
    if (payload['manifest_sha256'] != file_sha(OUT / 'manifest.json')
            or payload['model_revision'] != REVISION
            or payload['protocol_sha256'] != file_sha(protocol)):
        raise ValueError('Manifest, model revision or frozen protocol changed')
    done = {(r['speaker'], r['utterance'], r['start']) for r in payload['records']}
    for row in manifest['records']:
        if (row['speaker'], row['utterance'], row['start']) in done:
            continue
        row = dict(row)
        path = ROOT / row['audio']
        if file_sha(path) != row['audio_sha256']:
            raise ValueError('Audio changed')
        samples, rate = sf.read(path, dtype='float32')
        if samples.ndim == 2:
            samples = samples.mean(axis=1)
        samples = samples[round(row['start'] * rate):round(row['end'] * rate)]
        if rate != 16000:
            div = gcd(rate, 16000)
            samples = resample_poly(samples, 16000 // div, rate // div).astype('float32')
        if not np.isfinite(samples).all() or not len(samples):
            raise ValueError('Invalid audio')
        phones = [p['canonical'] for p in row['events']]
        ids = engine.processor.tokenizer.convert_tokens_to_ids(phones)
        if engine.processor.tokenizer.convert_ids_to_tokens(ids) != phones:
            raise ValueError('Phone mapping mismatch')
        inputs = engine.processor(samples, sampling_rate=16000, return_tensors='pt', return_attention_mask=True)
        started = time.monotonic()
        with torch.inference_mode():
            output = engine.model(**inputs, canonical_token_ids=torch.tensor([ids]),
                token_lengths=torch.tensor([len(ids)]), token_mask=torch.ones((1, len(ids)), dtype=torch.bool))
        row['seconds'] = time.monotonic() - started
        row['raw_scores'] = output.logits[0].cpu().tolist()
        if len(row['raw_scores']) != len(phones) or not all(np.isfinite(s) and 0 <= s <= 2 for s in row['raw_scores']):
            raise ValueError('Invalid model output')
        row['alignment'] = alignment(torch.log_softmax(captured.pop('logits')[0], -1).cpu().numpy(), ids, engine.model.blank_id)
        row['quality'] = dict(duration_seconds=len(samples) / 16000, rms=float(np.sqrt(np.mean(samples ** 2))),
                              clipping_fraction=float(np.mean(np.abs(samples) >= .999)), source='human manual word boundaries; no denoising')
        payload['records'].append(row)
        payload['metrics'] = summarize(payload['records'])
        payload['verdict'] = screening_verdict(payload['metrics'])
        save_json(result_path, payload)
        if len(payload['records']) % 12 == 0:
            print(f"Inferred {len(payload['records'])}/{len(manifest['records'])} words", flush=True)
        del output, inputs, samples
        gc.collect()
    hook.remove()
    print(json.dumps(payload['metrics']))
    lock.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=['prepare', 'infer'])
    args = parser.parse_args()
    prepare() if args.mode == 'prepare' else infer()
