"""Live engine smoke test, not phoneme grading/independent accuracy validation."""
import base64
import hashlib
import json
import time
import subprocess
import tempfile
import urllib.request
from pathlib import Path
import numpy as np
from check_vowel_controls import wav
from phoneme_head_data import OUT
from poc_e2e_gop import ROOT
from evaluate_expert_labels import save_json


def main():
    folder=ROOT/'.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
    cases=[(spoken,target,(folder/(spoken+'.wav')).read_bytes()) for spoken,target in
           [('ship','ship'),('ship','sheep'),('sheep','sheep'),('sheep','ship'),('day','ship')]]
    cases += [('silence','ship',wav(np.zeros(16000))),
              ('noise','ship',wav(np.random.default_rng(20261204).normal(0,.03,16000))),
              ('corrupt','ship',b'not-audio')]
    with tempfile.TemporaryDirectory(prefix='ela-word-codec-') as temporary:
        encoded=Path(temporary)/'ship.m4a'
        subprocess.run(['ffmpeg','-v','error','-nostdin','-i',str(folder/'ship.wav'),
                        '-c:a','aac','-b:a','64k',str(encoded)],check=True,capture_output=True,timeout=20)
        cases.append(('ship','ship',encoded.read_bytes()))
    results=[]
    for spoken,target,raw in cases:
        payload=json.dumps(dict(targetText=target,audioBase64=base64.b64encode(raw).decode())).encode()
        request=urllib.request.Request('http://127.0.0.1:8091/assess',payload,{'Content-Type':'application/json'})
        started=time.perf_counter()
        with urllib.request.urlopen(request,timeout=30) as response:
            result=json.load(response)
        passed=(result.get('status')=='OBSERVATION' and result.get('heardWord')==spoken
                and result.get('targetWord')==target and result.get('uncertain') is True) if spoken in ('ship','sheep') else result.get('status')=='UNASSESSABLE'
        passed=passed and not any(k in result for k in ('score','pass','targetRawScore'))
        results.append(dict(spoken=spoken,target=target,sha256=hashlib.sha256(raw).hexdigest(),
                            container='AAC/M4A' if raw[4:8]==b'ftyp' else 'WAV/control',
                            seconds=round(time.perf_counter()-started,3),result=result,check_passed=passed))
    save_json(OUT/'word-observation-http.json',dict(
        kind='Live recognition transport smoke test only, 2 lexical clips reused; not independent phoneme accuracy',
        synthetic_negative_controls=['silence','noise','corrupt'],results=results))
    print(json.dumps(dict(passed=sum(r['check_passed'] for r in results),total=len(results),
        observations=[dict(spoken=r['spoken'],target=r['target'],heard=r['result'].get('heardWord'),
                           status=r['result']['status'],seconds=r['seconds']) for r in results])))
    if not all(r['check_passed'] for r in results):raise SystemExit('Live recognition smoke FAIL; inspect saved results')


if __name__=='__main__':main()
