"""Offline, labelled IH/IY contrast screen; no downloads, tuning or app grades.

Uses cached manually annotated human L2-ARCTIC audio. These speakers were seen
in older experiments, so this is not a new independent model acceptance set.
"""
import argparse
import gc
import hashlib
import json
import math
import os
from pathlib import Path
import time

from poc_e2e_gop import ROOT, FOLDER, REVISION, file_sha
from evaluate_expert_labels import words_from_grid, save_json

OUT = ROOT / '.artifacts/ipa-ship-sheep-validation'
SOURCES = [ROOT / '.artifacts/ipa-expert-validation/manifest.json',
           ROOT / '.artifacts/ipa-calibration-v2/manifest.json']
OPPOSITE = {'IH': 'IY', 'IY': 'IH'}
MINIMUM = dict(correct=40, substitutions=20, error_speakers=4)


def selection(candidates):
    """All target swaps plus first two otherwise-correct words/phone/speaker."""
    selected, counts = [], {}
    for row in sorted(candidates, key=lambda r: (r['speaker'], r['utterance'], r['start'], r['target_index'])):
        event = row['events'][row['target_index']]
        if event['canonical'] not in OPPOSITE or event.get('perceived') not in OPPOSITE:
            continue
        # Do not confuse whole-word errors with a mistake at the target phone.
        if any(e['error'] for i, e in enumerate(row['events']) if i != row['target_index']):
            continue
        error = event['canonical'] != event['perceived']
        if bool(event['error']) != error:
            raise ValueError('Ambiguous target label')
        key = row['speaker'], event['canonical']
        if not error and counts.get(key, 0) >= 2:
            continue
        if not error:
            counts[key] = counts.get(key, 0) + 1
        selected.append(row)
    return selected


def prepare():
    OUT.mkdir(parents=True, exist_ok=True)
    manifest_path = OUT / 'manifest.json'
    if manifest_path.exists():
        return json.loads(manifest_path.read_text(encoding='utf-8'))
    candidates, sources = [], []
    for source in SOURCES:
        manifest = json.loads(source.read_text(encoding='utf-8'))
        sources.append(dict(file=str(source.relative_to(ROOT)), sha256=file_sha(source),
                            dataset=manifest['dataset'], license=manifest['license'],
                            attribution=manifest['attribution'], revision=manifest['revision']))
        templates = {(r['speaker'], r['utterance']): r for r in manifest['records']}
        for (speaker, utterance), template in sorted(templates.items()):
            audio = ROOT / template['audio']
            grid = audio.with_suffix('.TextGrid')
            if file_sha(audio) != template['audio_sha256'] or file_sha(grid) != template['textgrid_sha256']:
                raise ValueError('Cached human audio/annotation integrity changed')
            for word in words_from_grid(grid.read_text(encoding='utf-8-sig')):
                for index, event in enumerate(word['events']):
                    if event['canonical'] not in OPPOSITE or event.get('perceived') not in OPPOSITE:
                        continue
                    row = {k: template[k] for k in ('speaker', 'utterance', 'audio', 'audio_sha256',
                           'textgrid_sha256', 'source_zip', 'audio_member')}
                    row.update(word, target_index=index,
                               split='development' if source == SOURCES[0] else 'speaker_disjoint_screen')
                    candidates.append(row)
    records = selection(candidates)
    protocol = dict(
        source='https://psi.engr.tamu.edu/l2-arctic-corpus/', sources=sources, model_revision=REVISION,
        design='Frozen sign comparison: canonical score minus same-context competing phone score; no fitted threshold.',
        selection='All unambiguous IH/IY swaps in cached manual word boundaries; first two correct words per speaker/phone; other phone errors excluded.',
        split_note='12 older speakers vs 6 other previously evaluated speakers. No new untouched holdout; no threshold fitting.',
        limitations=['Sentence word crops, US annotations, not isolated UK ship/sheep recordings.',
                     'Native Commons word labels are not expert-labelled pronunciation mistakes.',
                     'No silent/noisy audio is labelled as a phoneme mistake.'],
        minimum=MINIMUM, max_false_accept=.05, max_false_reject=.20,
        official_feedback_enabled=False, records=records)
    save_json(manifest_path, protocol)
    return protocol


def metrics(records):
    output = {}
    for split in ('development', 'speaker_disjoint_screen'):
        rows = [r for r in records if r['split'] == split]
        correct = [r for r in rows if not r['label_error']]
        errors = [r for r in rows if r['label_error']]
        accepted = sum(r['margin'] > 0 for r in errors)
        rejected = sum(r['margin'] <= 0 for r in correct)
        output[split] = dict(cases=len(rows), speakers=len({r['speaker'] for r in rows}),
            correct=len(correct), substitutions=len(errors), error_speakers=len({r['speaker'] for r in errors}),
            false_accept=accepted, false_reject=rejected,
            false_accept_rate=accepted/len(errors) if errors else None,
            false_reject_rate=rejected/len(correct) if correct else None,
            ties=sum(r['margin'] == 0 for r in rows),
            invalid_alignments=sum(any(not h['alignment']['valid'] for h in r.get('hypotheses', [])) for r in rows),
            median_seconds=sorted(r['seconds'] for r in rows)[len(rows)//2] if rows else None)
    return output


def summarize_saved():
    path = OUT/'results.json'
    report = json.loads(path.read_text(encoding='utf-8'))
    report['metrics'] = metrics(report['records'])
    screen = report['metrics']['speaker_disjoint_screen']
    adequate = all(screen[k] >= minimum for k, minimum in MINIMUM.items())
    poor = any(m['false_accept_rate'] is not None and m['false_accept_rate'] > .05
               or m['false_reject_rate'] is not None and m['false_reject_rate'] > .20
               for m in report['metrics'].values())
    report['acceptance'] = dict(observed_discrimination='FAIL' if poor else 'INSUFFICIENT_EVIDENCE',
        speaker_disjoint_label_coverage='SUFFICIENT' if adequate else 'INSUFFICIENT',
        fresh_independent_isolated_word_holdout=False, official_diagnosis=False,
        numeric_grade=False, reason='No acceptance without independent, sufficient ship/sheep error-labelled audio.')
    save_json(path,report)
    print(json.dumps(dict(metrics=report['metrics'], acceptance=report['acceptance'])))


def run():
    import msvcrt
    import numpy as np
    import soundfile as sf
    from math import gcd
    from scipy.signal import resample_poly
    from contrast_demo_service import Engine
    from contrast_e2e_gop import alignment, contrast_index

    manifest = prepare()
    # Do not compete with the running development engine for RAM/model ownership.
    with (FOLDER / 'lowmem.lock').open('a+b') as lock:
        lock.seek(0)
        msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        engine = Engine()
        torch = engine.torch
        captured = {}
        hook = engine.model.ctc_model.lm_head.register_forward_hook(
            lambda _, __, out: captured.update(logits=out.detach()))
        destination = OUT / 'results.json'
        digest = file_sha(OUT / 'manifest.json')
        report = json.loads(destination.read_text()) if destination.exists() else dict(
            manifest_sha256=digest, model_revision=REVISION, records=[])
        if report['manifest_sha256'] != digest or report['model_revision'] != REVISION:
            raise ValueError('Frozen input changed; refusing to mix runs')
        done = {r['case_id'] for r in report['records']}
        for row in manifest['records']:
            case_id = f"{row['speaker']}/{row['utterance']}/{row['start']}/{row['target_index']}"
            if case_id in done:
                continue
            path = ROOT / row['audio']
            if file_sha(path) != row['audio_sha256']:
                raise ValueError('Human source SHA mismatch')
            samples, rate = sf.read(path, dtype='float32')
            if samples.ndim == 2:
                samples = samples.mean(axis=1)
            samples = samples[round(row['start']*rate):round(row['end']*rate)]
            if rate != 16000:
                divisor = gcd(rate, 16000)
                samples = resample_poly(samples, 16000//divisor, rate//divisor).astype('float32')
            if not len(samples) or not np.isfinite(samples).all():
                raise ValueError('Invalid crop')
            canonical = [e['canonical'] for e in row['events']]
            competing = list(canonical)
            index = row['target_index']
            competing[index] = OPPOSITE[canonical[index]]
            if contrast_index(canonical, competing) != index:
                raise ValueError('Target alignment mismatch')
            hypotheses = []
            started = time.perf_counter()
            for phones in (canonical, competing):
                ids = engine.processor.tokenizer.convert_tokens_to_ids(phones)
                if engine.processor.tokenizer.convert_ids_to_tokens(ids) != phones:
                    raise ValueError('ARPAbet mapping mismatch')
                inputs = engine.processor(samples, sampling_rate=16000, return_tensors='pt', return_attention_mask=True)
                with torch.inference_mode():
                    result = engine.model(**inputs, canonical_token_ids=torch.tensor([ids]),
                        token_lengths=torch.tensor([len(ids)]), token_mask=torch.ones((1,len(ids)), dtype=torch.bool))
                values = result.logits[0].cpu().tolist()
                if len(values) != len(phones) or not all(math.isfinite(s) and 0 <= s <= 2 for s in values):
                    raise ValueError('Invalid raw model result')
                trace = alignment(torch.log_softmax(captured.pop('logits')[0], -1).cpu().numpy(), ids, engine.model.blank_id)
                hypotheses.append(dict(phones=phones, raw_scores=values, alignment=trace))
                del result, inputs
                gc.collect()
            actual = row['events'][index]
            report['records'].append(dict(**row, case_id=case_id,
                label_error=actual['error'], perceived=actual['perceived'],
                hypotheses=hypotheses, margin=hypotheses[0]['raw_scores'][index]-hypotheses[1]['raw_scores'][index],
                seconds=time.perf_counter()-started,
                quality=dict(duration_seconds=len(samples)/16000, rms=float(np.sqrt(np.mean(samples**2))))))
            report['metrics'] = metrics(report['records'])
            report['verdict'] = 'BLOCKED: no fresh independent isolated ship/sheep error-labelled holdout; no official diagnosis or grade.'
            save_json(destination, report)
            if len(report['records']) % 10 == 0:
                print(f"Processed {len(report['records'])}/{len(manifest['records'])} human phone cases", flush=True)
        hook.remove()
        print(json.dumps(report['metrics']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--run', action='store_true')
    parser.add_argument('--summarize', action='store_true')
    args = parser.parse_args()
    if args.summarize:
        summarize_saved()
    elif args.run:
        run()
    else:
        manifest = prepare()
        print(json.dumps(dict(cases=len(manifest['records']), speakers=len({r['speaker'] for r in manifest['records']}))))
