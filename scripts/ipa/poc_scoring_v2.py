"""Small diagnostic, not independent validation or percentage-score calibration."""
import json
import argparse
import tempfile
import time
from pathlib import Path
import numpy as np
import soundfile as sf
from scoring_provider_v2 import ScoringProviderV2, ROOT

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--extra-only',action='store_true')
    args=parser.parse_args()
    started = time.monotonic()
    provider = ScoringProviderV2()
    startup = time.monotonic()-started
    fixtures = ROOT/'.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
    targets = dict(day=('deɪ','eɪ'),they=('ðeɪ','ð'),ship=('ʃɪp','ɪ'),sheep=('ʃiːp','iː'))
    targets.update(rice=('ɹaɪs','ɹ'),lice=('laɪs','l'))
    rows = []
    with tempfile.TemporaryDirectory(prefix='ela-v2-controls-') as temporary:
        controls = {}
        for name, samples in [('silence',np.zeros(16000)),('noise',np.random.default_rng(7).normal(0,.03,16000))]:
            path=Path(temporary)/(name+'.wav');sf.write(path,samples,16000);controls[name]=path
        corrupt=Path(temporary)/'corrupt.wav';corrupt.write_bytes(b'not-audio');controls['corrupt']=corrupt
        cases=[(spoken,target,fixtures/(spoken+'.wav')) for spoken,target in
               [('day','day'),('day','they'),('they','they'),('they','day'),('ship','ship'),('ship','sheep'),('sheep','sheep'),('sheep','ship')]]
        cases += [(name,'day',path) for name,path in controls.items()]
        if args.extra_only:
            path=ROOT/'.artifacts/ipa-v2-scoring-fixtures/rice.ogg'
            cases=[('rice','rice',path),('rice','lice',path)] if path.exists() else []
        for spoken,target,path in cases:
            start=time.monotonic()
            result=provider.assess(path,target,*targets[target])
            rows.append(dict(spoken=spoken,target=target,seconds=round(time.monotonic()-start,3),result=result))
    report=dict(provider='Independent greedy CTC, shared Meta backbones',startupSeconds=round(startup,3),
        calibrated=False,missingHumanPairs=['thin/tin','rice/lice'],results=rows,
        falsePassAt80=None,falseRejectAt80=None,reason='No calibrated 0–100 scores; metrics at 80 are undefined')
    output='scoring-v2-extra.json' if args.extra_only else 'scoring-v2-poc.json'
    (ROOT/'.artifacts/ipa-v2-audio'/output).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({r['spoken']+'->'+r['target']:r['result']['status'] for r in rows}))

if __name__=='__main__':main()
