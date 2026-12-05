"""Real decoder/control execution; synthetic silence/white noise, not accuracy data."""
import io
import json
import numpy as np
import soundfile as sf
from contrast_demo_service import decode
from phoneme_head_data import OUT
from evaluate_expert_labels import save_json


def wav(samples):
    stream=io.BytesIO();sf.write(stream,samples,16000,format='WAV');return stream.getvalue()


def main():
    controls={}
    for name,raw in [('silence',wav(np.zeros(16000))),
                     ('noise',wav(np.random.default_rng(20261204).normal(0,.03,16000))),
                     ('corrupt',b'not-audio')]:
        try:
            decode(raw);controls[name]=False
        except ValueError:controls[name]=True
    save_json(OUT/'negative-controls.json',controls)
    print(json.dumps(controls))
    if not all(controls.values()):raise SystemExit('Invalid audio accepted; no release')


if __name__=='__main__':main()
