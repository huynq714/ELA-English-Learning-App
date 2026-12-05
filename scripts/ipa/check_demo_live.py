"""Real HTTP checks with cached human clips, not JWT or pronunciation acceptance."""
import base64
import io
import json
import time
import urllib.request
from pathlib import Path
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = ROOT / '.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'

def wav(samples):
    stream = io.BytesIO()
    sf.write(stream, samples, 16000, format='WAV')
    return stream.getvalue()

def main():
    cases = [(f'{spoken}->{target}', (FIXTURES / f'{spoken}.wav').read_bytes(), target, 'labelled human')
             for spoken, target in [('day','day'),('day','they'),('they','they'),('they','day'),
                                     ('ship','ship'),('ship','sheep'),('sheep','sheep'),('sheep','ship')]]
    cases += [('silence', wav(np.zeros(16000)), 'day', 'synthetic negative control'),
              ('noise', wav(np.random.default_rng(7).normal(0,.03,16000)), 'day', 'synthetic negative control'),
              ('corrupt', b'not-audio', 'day', 'invalid bytes')]
    results = []
    for label, audio, target, evidence in cases:
        request = urllib.request.Request('http://127.0.0.1:8090/assess',
            data=json.dumps(dict(audioBase64=base64.b64encode(audio).decode(),targetText=target,contentType='audio/wav')).encode(),
            headers={'Content-Type':'application/json'})
        start = time.monotonic()
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                result = json.load(response)
        except Exception as error:
            result = dict(status='ERROR',error=type(error).__name__)
        results.append(dict(case=label,evidence=evidence,seconds=round(time.monotonic()-start,2),response=result))
        (ROOT / '.artifacts/ipa-v2-audio/live-demo-checks.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({r['case']:r['response'].get('status') for r in results}))
    if any(r['response'].get('status')!='UNASSESSABLE' for r in results[-3:]):
        raise SystemExit('Negative control failure; no pronunciation acceptance')

if __name__ == '__main__':
    main()
