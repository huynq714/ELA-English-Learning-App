"""Train/validate a small phone-identity head with one cached CPU backbone.

No network/model install, no full-backbone training, no application score.
Existing engine must release its model lock first. Resume preserves raw data.
"""
import gc
import argparse
import hashlib
import json
from math import gcd
import os
from pathlib import Path
import time

os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
os.environ.setdefault('MKL_NUM_THREADS','1')
os.environ.setdefault('OMP_NUM_THREADS','2')
import numpy as np

from phoneme_head_data import OUT, TRAIN, CALIBRATION, HOLDOUT
from acoustic_vowel_head import features, train_and_freeze, summarize, identification_gate, feedback
from evaluate_expert_labels import save_json
from poc_e2e_gop import ROOT, FOLDER, REVISION, file_sha


def extract(engine,manifest,split,report):
    import soundfile as sf
    from scipy.signal import resample_poly
    done={r['case_id']:r for r in report['records']}
    selected=[r for r in manifest['records'] if r['split']==split]
    for row in selected:
        case_id=f"{row['speaker']}/{row['utterance']}/{row['start']}"
        if case_id in done:
            previous=done[case_id]
            if previous['audio_sha256']!=row['audio_sha256'] or previous['events']!=row['events'] or previous['label']!=row['label']:
                raise ValueError('Cached feature input/label changed')
            continue
        path=ROOT/row['audio']
        if file_sha(path)!=row['audio_sha256']:raise ValueError('Human audio changed')
        audio,rate=sf.read(path,dtype='float32')
        if audio.ndim==2:audio=audio.mean(axis=1)
        audio=audio[round(row['start']*rate):round(row['end']*rate)]
        if rate!=16000:
            divisor=gcd(rate,16000)
            audio=resample_poly(audio,16000//divisor,rate//divisor).astype('float32')
        # Fixed 200ms digital padding mirrors short-word recording silence;
        # this is processed human speech, not generated evaluation speech.
        audio=np.pad(audio,(3200,3200))
        started=time.perf_counter()
        if not len(audio) or not np.isfinite(audio).all() or np.sqrt(np.mean(audio**2))<.004:
            feature=dict(valid=False,reason='invalid/quiet source crop')
        else:
            feature=dict(valid=True,**features(engine,audio))
        report['records'].append(dict(**row,case_id=case_id,features=feature,seconds=time.perf_counter()-started))
        if len(report['records'])%10==0:save_json(OUT/'features.json',report)
        if len(report['records'])%25==0:
            print(f"Extracted {len(report['records'])} human acoustic word features ({split})",flush=True)
        del audio;gc.collect()
    save_json(OUT/'features.json',report)


def native_screen(engine,head):
    import soundfile as sf
    from scipy.signal import resample_poly
    rows=[]
    folder=ROOT/'.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
    for spoken in ['ship','sheep','day','they']:
        path=folder/(spoken+'.wav')
        audio,rate=sf.read(path,dtype='float32')
        if audio.ndim==2:audio=audio.mean(axis=1)
        if rate!=16000:
            divisor=gcd(rate,16000)
            audio=resample_poly(audio,16000//divisor,rate//divisor).astype('float32')
        feature=features(engine,audio)
        for target in ['ship','sheep']:
            result=feedback(dict(head,accepted=True),feature,target)
            expected='MATCH' if spoken==target else 'MISMATCH' if spoken in ['ship','sheep'] else None
            correct=(result.get('decision')==expected) if expected else result['status']=='UNASSESSABLE'
            rows.append(dict(spoken=spoken,target=target,source=str(path.relative_to(ROOT)),sha256=file_sha(path),
                             label_kind='Commons lexical recording label, not expert error annotation',
                             greedy_phones=feature['greedy_phones'],result=result,expected=expected,check_passed=correct))
    return rows


def run(follow=False):
    import msvcrt
    from contrast_demo_service import Engine
    manifest_path=OUT/'manifest.json'
    available=manifest_path if manifest_path.exists() else OUT/'preparation-progress.json'
    if not manifest_path.exists() and not follow:raise RuntimeError('Prepare data first, or use --follow for append-only feature collection')
    manifest=json.loads(available.read_text(encoding='utf-8'))
    policy={k:v for k,v in manifest.items() if k not in ('records','completed_speakers')}
    policy_sha=hashlib.sha256(json.dumps(policy,sort_keys=True).encode()).hexdigest()
    if set(TRAIN)&set(CALIBRATION) or (set(TRAIN)|set(CALIBRATION))&set(HOLDOUT):
        raise ValueError('Speaker leakage')
    protocol=OUT/'training-protocol.json'
    if not protocol.exists():
        save_json(protocol,dict(selection_policy_sha256=policy_sha,backbone_revision=REVISION,
            feature_code_sha256=file_sha(Path(__file__).with_name('acoustic_vowel_head.py')),
            kind='experimental phoneme identity, not a holistic pronunciation grade',
            features='same audio-only peak-vowel hidden-state projection64 + phone39 probabilities; no expected-word feature',
            method='Two frozen candidates: linear ridge and RBF kernel ridge gamma=1/d, lambda1; choose calibration only. Minimum accepted-category precision95%, coverage80%/category, OTHER false accept<=5%',
            calibration='threshold chosen on calibration speakers only before holdout; no optimization on test',
            holdout='6 speakers never previously used by project; at least40 per IH/IY and OTHER; at least4 speakers',
            official_error_grade='still blocked: need >=20 natural errors across4 speakers and independent single-word/device evidence',
            score_0_100=False))
    if json.loads(protocol.read_text())['selection_policy_sha256']!=policy_sha:
        raise ValueError('Frozen training protocol changed')
    if json.loads(protocol.read_text())['feature_code_sha256']!=file_sha(Path(__file__).with_name('acoustic_vowel_head.py')):
        raise ValueError('Frozen feature code changed')
    with (FOLDER/'lowmem.lock').open('a+b') as lock:
        lock.seek(0);msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        print('Loading the cached CPU acoustic backbone (one instance, offline).',flush=True)
        engine=Engine()
        print('Cached acoustic backbone loaded.',flush=True)
        destination=OUT/'features.json'
        report=json.loads(destination.read_text()) if destination.exists() else dict(
            selection_policy_sha256=policy_sha,protocol_sha256=file_sha(protocol),records=[])
        if report['selection_policy_sha256']!=policy_sha or report['protocol_sha256']!=file_sha(protocol):
            raise ValueError('Refusing mixed feature runs')
        last_completed=-1
        while True:
            available=manifest_path if manifest_path.exists() else OUT/'preparation-progress.json'
            manifest=json.loads(available.read_text(encoding='utf-8'))
            current_policy={k:v for k,v in manifest.items() if k not in ('records','completed_speakers')}
            if hashlib.sha256(json.dumps(current_policy,sort_keys=True).encode()).hexdigest()!=policy_sha:
                raise ValueError('Selection changed during feature collection')
            for split in ['train','calibration']:
                extract(engine,manifest,split,report)
            if manifest_path.exists():break
            if last_completed!=len(manifest['completed_speakers']):
                last_completed=len(manifest['completed_speakers'])
                print(f'Waiting for prepared audio: {last_completed}/24 speakers complete',flush=True)
            time.sleep(5)
        if (OUT/'before-holdout.json').exists():
            frozen=json.loads((OUT/'before-holdout.json').read_text())
            frozen_sha=frozen['head_sha256']
            if file_sha(OUT/'head-frozen.json')!=frozen_sha:raise ValueError('Frozen head changed')
            head=json.loads((OUT/'head-frozen.json').read_text())
        else:
            head,development=train_and_freeze(report['records'],file_sha(manifest_path))
            save_json(OUT/'development.json',development)
            save_json(OUT/'head-frozen.json',head)
            if development['development']!='PASS':
                print('Development FAIL: no integration, holdout not consumed.');return
            native=native_screen(engine,head);save_json(OUT/'native-screen.json',native)
            if not all(r['check_passed'] for r in native):
                print('Native single-word screen FAIL: no integration, holdout not consumed.');return
            frozen_sha=file_sha(OUT/'head-frozen.json')
            save_json(OUT/'before-holdout.json',dict(head_sha256=frozen_sha,protocol_sha256=file_sha(protocol)))
        extract(engine,manifest,'holdout',report)
        if file_sha(OUT/'head-frozen.json')!=frozen_sha:raise ValueError('Head changed during holdout')
        holdout=[r for r in report['records'] if r['split']=='holdout']
        metrics=summarize(head,holdout,head['threshold'])
        accepted=identification_gate(metrics,40) and metrics['speakers']>=4
        save_json(OUT/'holdout-report.json',dict(head_sha256=frozen_sha,metrics=metrics,
            experimental_identification='PASS' if accepted else 'FAIL',official_scoring=False,
            limitation='Manual US-labelled sentence word crops and limited native lexical clips; not 44-phone/device grading acceptance.'))
        # This artifact is not enabled merely because a file exists.
        head['accepted']=accepted
        save_json(OUT/'head-candidate.json',head)
        print(json.dumps(dict(identification_accepted=accepted,cases=len(holdout),by_class=metrics['by_class'],
                             other_false_accept_rate=metrics['other_false_accept_rate'],official_scoring=False)))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--follow',action='store_true')
    args=parser.parse_args()
    run(args.follow)
