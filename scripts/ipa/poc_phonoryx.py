"""Pinned offline Phonoryx PoC. No app integration, synthetic grades or DB writes."""
import argparse
import gc
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import statistics
import subprocess
import sys
import threading
import time

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.artifacts/phonoryx-review'
SOURCE = OUT / 'source'
MODEL_REVISION = '3847d57b6bdf2dd8875cb1508d2af43d80a16bf7'


def read(path):
    return json.loads(path.read_bytes())


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(4 * 1024**2), b''):
            h.update(chunk)
    return h.hexdigest()


def write(path, value):
    temporary = path.with_suffix('.writing')
    temporary.write_text(json.dumps(value, indent=2, ensure_ascii=False), encoding='utf-8')
    temporary.replace(path)


def verify_source():
    checks = read(OUT / 'reviewed-source-hashes.json')
    for name, expected in checks.items():
        if digest(SOURCE / name) != expected:
            raise ValueError('Reviewed source changed: ' + name)


def download_file(url, path, expected_hash, expected_size=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists() and (expected_size is None or path.stat().st_size == expected_size):
        if digest(path) == expected_hash:
            return
        if expected_size is None or path.stat().st_size == expected_size:
            raise ValueError('Existing file checksum mismatch; retained without overwrite: ' + str(path))
    if expected_size and path.exists() and path.stat().st_size > expected_size:
        raise ValueError('Existing file too large; retained')
    command = ['curl.exe', '--fail', '--location', '--silent', '--show-error', '--retry', '2',
               '--max-time', '1800', '--speed-time', '60', '--speed-limit', '1024',
               '--continue-at', '-', '--output', str(path), url]
    subprocess.run(command, check=True)
    if (expected_size and path.stat().st_size != expected_size) or digest(path) != expected_hash:
        raise ValueError('Downloaded size/hash mismatch; retained for inspection')


def download():
    import msvcrt
    verify_source()
    if shutil.disk_usage(ROOT).free < 6 * 1024**3:
        raise RuntimeError('Preflight requires 6 GiB free disk budget')
    lock = (OUT / 'download.lock').open('a+b')
    lock.seek(0)
    msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
    info = read(OUT / 'model-info.json')
    sizes = {x['rfilename']: x['size'] for x in info['siblings']}
    hashes = read(SOURCE / 'configs/artifact-lock.json')['base_model']['sha256']
    model_dir = OUT / 'model'
    for name, expected in hashes.items():
        print('Checking/downloading ' + name, flush=True)
        download_file(f'https://huggingface.co/FunAudioLLM/SenseVoiceSmall/resolve/{MODEL_REVISION}/{name}',
                      model_dir / name, expected, sizes[name])
    commit = read(OUT / 'source-commit.json')['sha']
    heads = read(SOURCE / 'assets/research-heads/manifest.json')['files']
    # Default published scorer only; never choose a second head from test results.
    for name in ['pilot-phone.pt', 'context-v1.pt']:
        tree = read(OUT / 'source-tree.json')['tree']
        size = next(x['size'] for x in tree if x['path'] == 'assets/research-heads/' + name)
        download_file(f'https://raw.githubusercontent.com/zhihz/Phonoryx/{commit}/assets/research-heads/{name}',
                      OUT / 'heads' / name, heads[name], size)
    write(model_dir / 'provenance.json', dict(model_id='FunAudioLLM/SenseVoiceSmall', revision=MODEL_REVISION,
        sha256=hashes, downloader='curl Schannel; pinned source/size/SHA256; resumable; no remote Python execution'))
    print('Download integrity PASS', flush=True)


def file_digest_compat(stream, algorithm):
    h = hashlib.new(algorithm)
    for chunk in iter(lambda: stream.read(4 * 1024**2), b''):
        h.update(chunk)
    return h


def validate_output(result):
    for key in ['accuracy_score', 'overall_score']:
        value = result.get(key)
        if value is not None and (not math.isfinite(value) or not 0 <= value <= 100):
            raise ValueError('Nonfinite/out-of-range model grade')
    for phone in result.get('pronunciation', []):
        value = phone.get('score')
        if value is not None and (not math.isfinite(value) or not 0 <= value <= 100):
            raise ValueError('Invalid phoneme score')


def run():
    import msvcrt
    verify_source()
    model_dir = OUT / 'model'
    hashes = read(SOURCE / 'configs/artifact-lock.json')['base_model']['sha256']
    for name, expected in hashes.items():
        if digest(model_dir / name) != expected:
            raise ValueError('Base integrity failed: ' + name)
    heads = read(SOURCE / 'assets/research-heads/manifest.json')['files']
    for name in ['pilot-phone.pt', 'context-v1.pt']:
        if digest(OUT / 'heads' / name) != heads[name]:
            raise ValueError('Head integrity failed')
    lock = (ROOT / '.artifacts/e2e-gop-review/lowmem.lock').open('a+b')
    lock.seek(0)
    msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
    os.environ.update(CUDA_VISIBLE_DEVICES='', HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1',
                      MODELSCOPE_OFFLINE='1', OMP_NUM_THREADS='2')
    import numpy as np
    import soundfile as sf
    import torch
    torch.set_num_threads(2)
    torch.set_num_interop_threads(1)
    torch.set_grad_enabled(False)
    if not hasattr(hashlib, 'file_digest'):
        hashlib.file_digest = file_digest_compat  # Python 3.10 I/O compatibility, no score changes.
    original_load = torch.load
    def load_checkpoint(path, *args, **kwargs):
        if Path(path).resolve() == (model_dir / 'model.pt').resolve():
            kwargs['mmap'] = True
        kwargs['weights_only'] = True
        return original_load(path, *args, **kwargs)
    torch.load = load_checkpoint
    sys.path.insert(0, str(SOURCE / 'src'))
    from sensevoice_pron.engine import PronunciationEngine
    started = time.monotonic()
    engine = PronunciationEngine(str(model_dir), str(OUT / 'heads/pilot-phone.pt'), device='cpu',
                                 context_checkpoint=str(OUT / 'heads/context-v1.pt'))
    result_path = OUT / 'poc-results.json'
    report = dict(source_commit=read(OUT / 'source-commit.json')['sha'], base_revision=MODEL_REVISION,
        load_seconds=time.monotonic() - started, torch=torch.__version__, device='cpu',
        compatibility=['Python 3.10 streamed hashlib.file_digest', 'torch.load mmap=True, weights_only=True'],
        application_scoring_enabled=False, records=[])
    write(result_path, report)
    controls = OUT / 'controls'
    controls.mkdir(exist_ok=True)
    sf.write(controls / 'silence.wav', np.zeros(16000, dtype=np.float32), 16000)
    # Invalid-input controls are deliberately synthetic; never pronunciation-quality evidence.
    sf.write(controls / 'noise.wav', np.random.default_rng(20261128).normal(0, .08, 16000).astype('float32'), 16000)
    (controls / 'corrupt.wav').write_bytes(b'not-an-audio-file')
    base = ROOT / '.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
    phones = {'ship':['SH','IH','P'], 'sheep':['SH','IY','P'], 'day':['D','EY'],
              'they':['DH','EY'], 'rice':['R','AY','S'], 'lice':['L','AY','S']}
    fixtures = []
    for word, other in [('ship','sheep'), ('sheep','ship'), ('day','they'), ('they','day')]:
        path = base / (word + '.wav')
        if not path.exists():
            raise RuntimeError('Required original human fixture missing: ' + word)
        fixtures.extend([dict(kind='human_word_label', spoken=word, expected=target, audio=str(path),
                             phones=phones[target]) for target in (word, other)])
    rice = ROOT / '.artifacts/ipa-v2-scoring-fixtures/rice.ogg'
    if rice.exists():
        fixtures.extend([dict(kind='human_word_label', spoken='rice', expected=w, audio=str(rice), phones=phones[w])
                         for w in ['rice','lice']])
    for name in ['silence', 'noise', 'corrupt']:
        fixtures.append(dict(kind='synthetic_invalid_input_control', spoken=name, expected='ship',
                             audio=str(controls / (name + '.wav')), phones=phones['ship']))
    for row in fixtures:
        begin = time.monotonic()
        try:
            result = engine.score(row['audio'], row['expected'], phones=row['phones'])
            validate_output(result)
            row['result'] = result
        except Exception as exc:
            row['error_type'] = type(exc).__name__
            row['error'] = str(exc)[:500]
        row['seconds'] = time.monotonic() - begin
        row['audio_sha256'] = digest(Path(row['audio']))
        report['records'].append(row)
        write(result_path, report)
        gc.collect()
    # External expert-labelled screening; previously used by other engines, not a new project holdout.
    old = read(ROOT / '.artifacts/ipa-calibration-v2/manifest.json')
    for index, source in enumerate(old['records'], 1):
        row = dict(source, kind='expert_L2_ARCTIC_screening', split_role='existing project development; no claims of untouched validation')
        path = ROOT / source['audio']
        if digest(path) != source['audio_sha256']:
            raise ValueError('Human dataset audio changed')
        audio, rate = sf.read(path, dtype='float32', always_2d=True)
        audio = audio.mean(1)[round(source['start']*rate):round(source['end']*rate)]
        clip = controls / 'current-human-crop.wav'
        sf.write(clip, audio, rate, subtype='PCM_16')
        begin = time.monotonic()
        try:
            result = engine.score(clip, source['word'], phones=[e['canonical'] for e in source['events']])
            validate_output(result)
            if len(result['pronunciation']) != len(source['events']):
                raise ValueError('Phone/label alignment length mismatch')
            row['result'] = result
        except Exception as exc:
            row['error_type'] = type(exc).__name__
            row['error'] = str(exc)[:500]
        row['seconds'] = time.monotonic()-begin
        report['records'].append(row)
        write(result_path, report)
        if index % 24 == 0:
            print(f'Expert real words {index}/{len(old["records"])}', flush=True)
        gc.collect()
    torch.load = original_load
    print('PoC inference complete; official scoring remains disabled', flush=True)
    lock.close()


def monitored_run():
    from run_e2e_gop_lowmem import memory_sample
    stop = threading.Event()
    peak = {}
    minimum = {}
    def sample():
        while not stop.is_set():
            try:
                current = memory_sample()
                for key, value in current.items():
                    peak[key] = max(peak.get(key, 0), value)
                headroom = current['commitLimitBytes'] - current['committedBytes']
                minimum['commit_headroom_bytes'] = min(minimum.get('commit_headroom_bytes', headroom), headroom)
                minimum['available_ram_bytes'] = min(minimum.get('available_ram_bytes', current['availableRAM']), current['availableRAM'])
                write(OUT / 'memory-telemetry.json', dict(peak=peak, minimum=minimum))
            except Exception as error:
                peak['sampling_error'] = str(error)
            stop.wait(.25)
    thread = threading.Thread(target=sample, daemon=True)
    thread.start()
    try:
        run()
    except Exception as error:
        write(OUT / 'runtime-error.json', dict(type=type(error).__name__, error=str(error)[:1500]))
        raise
    finally:
        stop.set()
        thread.join(timeout=2)
        write(OUT / 'memory-telemetry.json', dict(peak=peak, minimum=minimum))


def summarize():
    from evaluate_expert_labels import auc
    payload = read(OUT / 'poc-results.json')
    records = payload['records']
    human = [r for r in records if r['kind'] == 'human_word_label']
    controls = [r for r in records if r['kind'] == 'synthetic_invalid_input_control']
    expert = [r for r in records if r['kind'] == 'expert_L2_ARCTIC_screening']
    good, bad = [], []
    correct_total = error_total = correct_reject = error_accept = withheld = failed = 0
    for row in expert:
        result = row.get('result', {})
        available = result.get('overall_score') is not None
        withheld += not available
        failed += 'error_type' in row
        phones = result.get('pronunciation', [])
        for i, event in enumerate(row['events']):
            score = phones[i]['score'] if i < len(phones) else None
            accepted = available and score is not None and score >= 80
            if event['error']:
                error_total += 1
                error_accept += accepted
                if score is not None: bad.append(score)
            else:
                correct_total += 1
                correct_reject += not accepted
                if score is not None: good.append(score)
    pair_errors = sum(r['expected'] != r['spoken'] and r.get('result', {}).get('overall_score') is not None
                     and r['result']['overall_score'] >= 80 for r in human)
    pair_rejects = sum(r['expected'] == r['spoken'] and
                       (r.get('result', {}).get('overall_score') is None or r['result']['overall_score'] < 80) for r in human)
    invalid_scored = [r['spoken'] for r in controls if r.get('result', {}).get('overall_score') is not None]
    measured = dict(words=len(expert), speakers=len({r['speaker'] for r in expert}),
        correct_phones=correct_total, error_phones=error_total, assessed_phone_auc=auc(good, bad),
        error_phones_accepted=error_accept, correct_phones_rejected=correct_reject,
        false_accept_rate=error_accept/error_total if error_total else None,
        false_reject_rate=correct_reject/correct_total if correct_total else None,
        words_withheld=withheld, inference_errors=failed,
        median_seconds=statistics.median([r['seconds'] for r in expert]) if expert else None)
    screen_pass = (len(expert) == 96 and len(human) == 10 and len(controls) == 3
        and {r['spoken'] for r in controls} == {'silence', 'noise', 'corrupt'}
        and failed == 0 and pair_errors == 0 and pair_rejects == 0
        and not invalid_scored and measured['assessed_phone_auc'] is not None
        and measured['assessed_phone_auc'] >= .80 and measured['false_accept_rate'] <= .05
        and measured['false_reject_rate'] <= .20)
    summary = dict(engine='Phonoryx default context-v1, CPU', load_seconds=payload['load_seconds'],
        human_fixture_hypotheses=len(human), minimal_pair_false_high=pair_errors,
        correct_fixture_rejections=pair_rejects, invalid_controls_scored=invalid_scored,
        expert_screening=measured, screening='PASS' if screen_pass else 'FAIL',
        fresh_speaker_validation='NOT TESTED; run only if development screening passes',
        continuous_expert_word_grade_validation='NOT TESTED; binary L2-ARCTIC tags are not continuous grades',
        application_scoring_enabled=False, not_tested=['thin/tin', 'spoken lice', 'iPhone E2E'])
    write(OUT / 'poc-summary.json', summary)
    print(json.dumps(summary))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('stage', choices=['download', 'run', 'summarize'])
    args = parser.parse_args()
    if args.stage == 'download': download()
    elif args.stage == 'run': monitored_run()
    else: summarize()
