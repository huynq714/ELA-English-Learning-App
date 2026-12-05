"""Research-only calibration; frozen weights, no numerical application grades.

Old 12 speakers are development now. Six previously unused speakers are a
one-shot new holdout. Selection never uses model outputs. No new dependencies.
"""
import argparse
import gc
import json
from math import gcd
from pathlib import Path
import sys
import time
import zipfile

from poc_e2e_gop import ROOT, FOLDER, REVISION, file_sha
from evaluate_expert_labels import RangeZip, REPO, get, words_from_grid, save_json, auc

OLD = ROOT / '.artifacts/ipa-expert-validation'
OUT = ROOT / '.artifacts/ipa-calibration-v2'
NEW_SPEAKERS = ['ABA', 'ASI', 'BWC', 'HJK', 'HQTV', 'PNV']
FOCUS = set('IH IY D DH TH T R L'.split())
RESEARCH_PHONES = sorted('AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split())


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def prepare():
    import shutil
    OUT.mkdir(parents=True, exist_ok=True)
    if (OUT / 'manifest.json').exists():
        print('Frozen manifest exists; reuse it.')
        return
    if shutil.disk_usage(ROOT).free < 1024**3:
        raise RuntimeError('Insufficient disk space')
    old = load(OLD / 'manifest.json')
    (OUT / 'LICENSE').write_bytes((OLD / 'LICENSE').read_bytes())
    old_speakers = {r['speaker'] for r in old['records']}
    if old_speakers & set(NEW_SPEAKERS):
        raise ValueError('Holdout speaker leakage')
    revision = old['revision']
    files = json.loads(get(f'https://huggingface.co/api/datasets/{REPO}/tree/{revision}'))
    sizes = {f['path']: f['size'] for f in files}
    manifest = dict(dataset=old['dataset'], revision=revision, repository=REPO,
        license=old['license'], attribution=old['attribution'], development_speakers=sorted(old_speakers),
        fresh_holdout_speakers=NEW_SPEAKERS, development_results_sha256=file_sha(OLD / 'results.json'),
        selection='First twelve sorted manual annotations; first eight eligible correct and eight error words containing focus phones. No outputs used.', records=[])
    for speaker in NEW_SPEAKERS:
        url = f'https://huggingface.co/datasets/{REPO}/resolve/{revision}/{speaker}.zip'
        with zipfile.ZipFile(RangeZip(url, sizes[speaker + '.zip'], OUT / 'ranges' / speaker)) as archive:
            names = archive.namelist()
            candidates = []
            for grid in sorted(n for n in names if '/annotation/' in n and n.endswith('.TextGrid'))[:12]:
                data = archive.read(grid)
                local = OUT / speaker / Path(grid).name
                local.parent.mkdir(parents=True, exist_ok=True)
                local.write_bytes(data)
                for word in words_from_grid(data.decode('utf-8-sig')):
                    if any(p['canonical'] in FOCUS for p in word['events']):
                        candidates.append(dict(**word, grid=grid, utterance=Path(grid).stem))
            selected = []
            for bad in (False, True):
                selected.extend([w for w in candidates if w['has_error'] == bad][:8])
            for row in selected:
                member = next(n for n in names if '/wav/' in n and Path(n).stem == row['utterance'] and n.lower().endswith('.wav'))
                path = OUT / speaker / Path(member).name
                if not path.exists():
                    path.write_bytes(archive.read(member))
                manifest['records'].append(dict(**row, speaker=speaker, split='fresh_holdout',
                    audio=str(path.relative_to(ROOT)), audio_sha256=file_sha(path),
                    textgrid_sha256=file_sha(OUT / speaker / Path(row['grid']).name), source_zip=url, audio_member=member))
        save_json(OUT / 'preparation-progress.json', manifest)
        print(f'Prepared {speaker}: {len(selected)} words', flush=True)
    protocol = ROOT / 'docs/ipa/v2/CALIBRATION_EXPERIMENT.md'
    if {r['audio_sha256'] for r in old['records']} & {r['audio_sha256'] for r in manifest['records']}:
        raise ValueError('Audio leakage between old development and fresh holdout')
    (OUT / 'protocol-before-inference.md').write_bytes(protocol.read_bytes())
    manifest['protocol_sha256'] = file_sha(OUT / 'protocol-before-inference.md')
    save_json(OUT / 'manifest.json', manifest)


def infer(stage):
    import msvcrt
    import numpy as np
    import soundfile as sf
    from scipy.signal import resample_poly
    from contrast_demo_service import Engine
    from contrast_e2e_gop import alignment
    manifest = load(OUT / 'manifest.json')
    if file_sha(OLD / 'results.json') != manifest['development_results_sha256']:
        raise ValueError('Development data changed')
    if stage == 'padding':
        records = load(OLD / 'results.json')['records']
        mode = 'silence_pad_200ms'
    else:
        calibration = load(OUT / 'frozen-calibration.json')
        if calibration['manifest_sha256'] != file_sha(OUT / 'manifest.json'):
            raise ValueError('Manifest changed after fit')
        records = manifest['records']
        mode = calibration['selected']['mode']
    output_path = OUT / f'{stage}-results.json'
    payload = load(output_path) if output_path.exists() else dict(model_revision=REVISION, mode=mode,
        manifest_sha256=file_sha(OUT / 'manifest.json'), records=[])
    if stage == 'holdout':
        frozen_hash = file_sha(OUT / 'frozen-calibration.json')
        if payload.get('calibration_sha256', frozen_hash) != frozen_hash:
            raise ValueError('Frozen calibration changed')
        payload['calibration_sha256'] = frozen_hash
    if payload['mode'] != mode or payload['model_revision'] != REVISION or payload['manifest_sha256'] != file_sha(OUT / 'manifest.json'):
        raise ValueError('Cannot resume different experiment')
    done = {(r['speaker'], r['utterance'], r['start']) for r in payload['records']}
    lock = (FOLDER / 'lowmem.lock').open('a+b')
    lock.seek(0)
    msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
    engine = Engine()
    torch = engine.torch
    captured = {}
    hook = engine.model.ctc_model.lm_head.register_forward_hook(lambda _, __, out: captured.update(logits=out.detach()))
    for source in records:
        if (source['speaker'], source['utterance'], source['start']) in done:
            continue
        row = dict(source)
        path = ROOT / row['audio']
        if file_sha(path) != row['audio_sha256']:
            raise ValueError('Audio integrity failure')
        samples, rate = sf.read(path, dtype='float32')
        if samples.ndim == 2:
            samples = samples.mean(axis=1)
        samples = samples[round(row['start'] * rate):round(row['end'] * rate)]
        if rate != 16000:
            div = gcd(rate, 16000)
            samples = resample_poly(samples, 16000 // div, rate // div).astype('float32')
        original_n = len(samples)
        if not len(samples) or not np.isfinite(samples).all():
            raise ValueError('Invalid audio')
        if mode == 'silence_pad_200ms':
            samples = np.pad(samples, (3200, 3200))
        phones = [e['canonical'] for e in row['events']]
        ids = engine.processor.tokenizer.convert_tokens_to_ids(phones)
        if engine.processor.tokenizer.convert_ids_to_tokens(ids) != phones:
            raise ValueError('ARPAbet roundtrip failed')
        inputs = engine.processor(samples, sampling_rate=16000, return_tensors='pt', return_attention_mask=True)
        started = time.monotonic()
        with torch.inference_mode():
            output = engine.model(**inputs, canonical_token_ids=torch.tensor([ids]),
                token_lengths=torch.tensor([len(ids)]), token_mask=torch.ones((1, len(ids)), dtype=torch.bool))
        row['seconds'] = time.monotonic() - started
        row['raw_scores'] = output.logits[0].cpu().tolist()
        if len(row['raw_scores']) != len(phones) or not all(np.isfinite(s) and 0 <= s <= 2 for s in row['raw_scores']):
            raise ValueError('Invalid raw scores')
        row['alignment'] = alignment(torch.log_softmax(captured.pop('logits')[0], -1).cpu().numpy(), ids, engine.model.blank_id)
        row['preprocessing'] = dict(mode=mode, original_samples=original_n, input_samples=len(samples),
            padding_samples_each_side=3200 if mode == 'silence_pad_200ms' else 0,
            source='original human recording with manual boundaries; no synthesized speech')
        payload['records'].append(row)
        save_json(output_path, payload)
        if len(payload['records']) % 24 == 0:
            print(f'{stage}: {len(payload["records"])}/{len(records)} words', flush=True)
        del output, inputs, samples
        gc.collect()
    hook.remove()
    lock.close()


def flatten(records):
    return [dict(score=s, phone=e['canonical'], correct=int(not e['error']),
                 speaker=r['speaker'], edge=i in (0, len(r['events']) - 1))
            for r in records for i, (e, s) in enumerate(zip(r['events'], r['raw_scores']))]


def analyze():
    import numpy as np
    records = load(OLD / 'results.json')['records']
    rows = flatten(records)
    groups = {}
    for row in rows:
        for key in ['edge' if row['edge'] else 'interior', 'phone_' + row['phone']]:
            groups.setdefault(key, []).append(row)
    diagnostics = {}
    for key, members in groups.items():
        good = [r['score'] for r in members if r['correct']]
        bad = [r['score'] for r in members if not r['correct']]
        diagnostics[key] = dict(correct=len(good), error=len(bad), auc=auc(good, bad),
            mean_correct=float(np.mean(good)) if good else None,
            mean_error=float(np.mean(bad)) if bad else None,
            correct_reject_rate=sum(s < 1.9893394708633423 for s in good) / len(good) if good else None)
    result = dict(old_data_role='development only, including old holdout',
        invalid_ctc_paths=sum(not r['alignment']['valid'] for r in records),
        nonfinite_or_out_of_range_scores=sum(not np.isfinite(r['score']) or not 0 <= r['score'] <= 2 for r in rows),
        groups=diagnostics,
        alignment_note='Finite forced paths are not independent phonetic alignment verification; no gold boundary features used in calibration.')
    if (OUT / 'padding-results.json').exists():
        padded = load(OUT / 'padding-results.json')['records']
        old_map = {(r['speaker'], r['utterance'], r['start']): r for r in records}
        deltas = []
        for row in padded:
            original = old_map[(row['speaker'], row['utterance'], row['start'])]
            if row['events'] != original['events']:
                raise ValueError('Paired labels or phone order changed')
            deltas.extend(b - a for a, b in zip(original['raw_scores'], row['raw_scores']))
        result['padding_comparison'] = dict(paired_words=len(padded), paired_phones=len(deltas),
            median_raw_score_delta=float(np.median(deltas)) if deltas else None,
            maximum_absolute_raw_score_delta=max(map(abs, deltas)) if deltas else None)
    save_json(OUT / 'error-analysis.json', result)
    print(json.dumps(dict(invalid_ctc_paths=result['invalid_ctc_paths'],
                         edge=diagnostics['edge'], interior=diagnostics['interior'],
                         padding=result.get('padding_comparison'))))


def design(rows, mean, std, phone_aware):
    import numpy as np
    raw = np.clip(np.array([r['score'] for r in rows]) / 2, 1e-6, 1 - 1e-6)
    z = (np.log(raw / (1 - raw)) - mean) / std
    columns = [np.ones(len(rows)), z]
    if phone_aware:
        columns.extend(np.array([float(r['phone'] == p) for r in rows]) for p in RESEARCH_PHONES)
    return np.column_stack(columns)


def train(rows, phone_aware):
    import numpy as np
    from scipy.optimize import minimize
    from scipy.special import expit
    raw = np.clip(np.array([r['score'] for r in rows]) / 2, 1e-6, 1 - 1e-6)
    logit = np.log(raw / (1 - raw))
    mean, std = float(logit.mean()), max(float(logit.std()), 1e-6)
    x = design(rows, mean, std, phone_aware)
    y = np.array([r['correct'] for r in rows])
    penalty = np.array([0., 1.] + ([10.] * len(RESEARCH_PHONES) if phone_aware else []))
    def objective(beta):
        eta = x @ beta
        loss = np.sum(np.logaddexp(0, eta) - y * eta) + .5 * np.sum(penalty * beta * beta)
        gradient = x.T @ (expit(eta) - y) + penalty * beta
        return loss, gradient
    fit = minimize(objective, np.zeros(x.shape[1]), method='L-BFGS-B', jac=True,
                   bounds=[(None, None), (0, None)] + [(None, None)] * (x.shape[1] - 2))
    if not fit.success or not np.isfinite(fit.x).all():
        raise RuntimeError('Calibration optimization failed')
    return dict(mean=mean, std=std, phone_aware=phone_aware, coefficients=fit.x.tolist())


def predict(model, rows):
    import numpy as np
    from scipy.special import expit
    return expit(design(rows, model['mean'], model['std'], model['phone_aware']) @ np.array(model['coefficients'])).tolist()


def choose_threshold(rows, probabilities):
    errors = [p for r, p in zip(rows, probabilities) if not r['correct']]
    if not errors:
        raise ValueError('Error labels required')
    for cutoff in sorted(set(probabilities + [1.000001])):
        if sum(p >= cutoff for p in errors) / len(errors) <= .05:
            return cutoff


def metrics(rows, probabilities, threshold):
    import numpy as np
    good = [p for r, p in zip(rows, probabilities) if r['correct']]
    bad = [p for r, p in zip(rows, probabilities) if not r['correct']]
    y = np.array([r['correct'] for r in rows])
    p = np.array(probabilities)
    if len(p) != len(rows) or not np.isfinite(p).all() or np.any((p < 0) | (p > 1)):
        raise ValueError('Expected actual probabilities, never raw 0–2 as percentages')
    ece = 0.
    for index in range(10):
        mask = (p >= index / 10) & (p <= 1 if index == 9 else p < (index + 1) / 10)
        if mask.any():
            ece += mask.mean() * abs(y[mask].mean() - p[mask].mean())
    return dict(speakers=len({r['speaker'] for r in rows}), correct=len(good), error=len(bad),
        auc=auc(good, bad), false_accept=sum(s >= threshold for s in bad),
        false_reject=sum(s < threshold for s in good),
        false_accept_rate=sum(s >= threshold for s in bad) / len(bad) if bad else None,
        false_reject_rate=sum(s < threshold for s in good) / len(good) if good else None,
        brier=float(np.mean((p - y) ** 2)), ece=float(ece))


def fit():
    if (OUT / 'holdout-results.json').exists() or (OUT / 'frozen-calibration.json').exists():
        raise RuntimeError('Calibration already frozen or holdout opened; do not tune again')
    original = load(OLD / 'results.json')['records']
    padded = load(OUT / 'padding-results.json')['records']
    if len(original) != 192 or len(padded) != 192:
        raise ValueError('Incomplete paired development inference')
    candidates = []
    for mode, records in [('crop', original), ('silence_pad_200ms', padded)]:
        rows = flatten(records)
        for aware in (False, True):
            oof = [None] * len(rows)
            for speaker in sorted({r['speaker'] for r in rows}):
                training = [r for r in rows if r['speaker'] != speaker]
                indices = [i for i, r in enumerate(rows) if r['speaker'] == speaker]
                model = train(training, aware)
                predictions = predict(model, [rows[i] for i in indices])
                for i, value in zip(indices, predictions):
                    oof[i] = value
            threshold = choose_threshold(rows, oof)
            report = metrics(rows, oof, threshold)
            candidates.append(dict(mode=mode, phone_aware=aware, threshold=threshold, oof=report,
                                   model=train(rows, aware)))
    # Prespecified selection on development OOF only; never the fresh speakers.
    selected = min(candidates, key=lambda c: (c['oof']['false_reject_rate'], -c['oof']['auc'], c['phone_aware']))
    payload = dict(manifest_sha256=file_sha(OUT / 'manifest.json'), model_revision=REVISION,
        development_results_sha256=file_sha(OLD / 'results.json'), padding_results_sha256=file_sha(OUT / 'padding-results.json'),
        candidates=candidates, selected=selected, scope='research benchmark-conditional probability of expert-correct phone, not a pronunciation grade',
        numeric_application_scoring=False)
    save_json(OUT / 'frozen-calibration.json', payload)
    print(json.dumps([dict(mode=c['mode'], phone_aware=c['phone_aware'], oof=c['oof']) for c in candidates]))


def report():
    manifest = load(OUT / 'manifest.json')
    frozen = load(OUT / 'frozen-calibration.json')
    results = load(OUT / 'holdout-results.json')
    if (results['calibration_sha256'] != file_sha(OUT / 'frozen-calibration.json')
            or frozen['manifest_sha256'] != file_sha(OUT / 'manifest.json')):
        raise ValueError('Frozen experiment changed')
    rows = flatten(results['records'])
    selected = frozen['selected']
    probabilities = predict(selected['model'], rows)
    measured = metrics(rows, probabilities, selected['threshold'])
    screen_pass = (measured['speakers'] >= 4 and measured['correct'] >= 200 and measured['error'] >= 50
        and measured['auc'] >= .8 and measured['false_accept_rate'] <= .05 and measured['false_reject_rate'] <= .2
        and all(r['alignment']['valid'] for r in results['records']))
    good = [r['score'] for r in rows if r['correct']]
    bad = [r['score'] for r in rows if not r['correct']]
    baseline = dict(raw_threshold=1.9893394708633423, auc=auc(good, bad),
        false_accept_rate=sum(s >= 1.9893394708633423 for s in bad) / len(bad) if bad else None,
        false_reject_rate=sum(s < 1.9893394708633423 for s in good) / len(good) if good else None)
    development = flatten(load(OLD / 'results.json')['records'])
    base_rate = sum(r['correct'] for r in development) / len(development)
    priors = {}
    for phone in RESEARCH_PHONES:
        members = [r for r in development if r['phone'] == phone]
        priors[phone] = (sum(r['correct'] for r in members) + 10 * base_rate) / (len(members) + 10)
    # Descriptive baselines only; never used to select the model/cutoff.
    constant = metrics(rows, [base_rate] * len(rows), selected['threshold'])
    phone_prior = metrics(rows, [priors[r['phone']] for r in rows], selected['threshold'])
    summary = dict(model_revision=REVISION, calibration_sha256=file_sha(OUT / 'frozen-calibration.json'),
        completed_words=len(results['records']), expected_words=len(manifest['records']),
        selected=dict(mode=selected['mode'], phone_aware=selected['phone_aware'], threshold=selected['threshold']),
        fresh_holdout=measured, old_raw_threshold_on_same_preprocessing=baseline,
        descriptive_baselines=dict(constant_development_prevalence=constant, expected_phone_prior_without_audio=phone_prior),
        discrimination_screen='PASS' if screen_pass else 'FAIL', numeric_integration='BLOCKED',
        reason='No independent continuous expert grades or representative 0–100 calibration; binary selected-corpus probabilities are not pronunciation grades.')
    if len(results['records']) != len(manifest['records']):
        raise ValueError('Incomplete holdout')
    for row, probability in zip(rows, probabilities):
        row['research_probability_expert_correct'] = probability
    save_json(OUT / 'calibration-report.json', dict(**summary, phone_predictions=rows))
    print(json.dumps(summary))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('stage', choices=['prepare', 'analyze', 'padding', 'fit', 'holdout', 'report'])
    stage = parser.parse_args().stage
    if stage == 'prepare': prepare()
    elif stage == 'analyze': analyze()
    elif stage in ('padding', 'holdout'): infer(stage)
    elif stage == 'fit': fit()
    else: report()
