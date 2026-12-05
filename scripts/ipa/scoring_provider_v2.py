"""Independent, offline CTC diagnostic. No OpenPronounce import, DTW or scoring.

Shares cached Meta acoustic checkpoints with the old stack, not its algorithm.
Recognition evidence is NOT a calibrated pronunciation grade.
"""
import json
import math
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / '.artifacts/openpronounce-models/hub'


def snapshot(name):
    paths = sorted((CACHE / ('models--' + name.replace('/', '--')) / 'snapshots').iterdir())
    for path in paths:
        if any((path / f).exists() for f in ['model.safetensors', 'pytorch_model.bin']):
            return path
    raise RuntimeError('Cached model weights unavailable; downloading is disabled')


def validate_target(word, ipa, phone):
    if not isinstance(word, str) or not word.isascii() or not word.isalpha() or len(word) > 40:
        raise ValueError('Invalid target_word')
    if not isinstance(ipa, str) or not isinstance(phone, str) or not phone or phone not in ipa:
        raise ValueError('target_phoneme must occur in target_IPA')


def observation(word, heard_word, expected_ipa, target_phone, heard_phones):
    validate_target(word, expected_ipa, target_phone)
    word_match = heard_word.strip().casefold() == word.casefold()
    # Exact phone tokens, never substring matching /ɪ/ inside /eɪ/ or /iː/.
    observed = target_phone in heard_phones
    return dict(status='REFERENCE' if word_match and observed else 'UNASSESSABLE',
                score=None, calibrated=False, officialPassEnabled=False,
                heard_word=heard_word, heard_phones=heard_phones,
                word_match=word_match, target_phone_observed=observed,
                limitation='Greedy CTC observation only; phone presence is not correctness, alignment or probability of acceptance.')


class ScoringProviderV2:
    def __init__(self):
        os.environ['HF_HUB_OFFLINE'] = '1'
        os.environ['TRANSFORMERS_OFFLINE'] = '1'
        import torch
        from transformers import Wav2Vec2ForCTC, Wav2Vec2FeatureExtractor
        torch.set_num_threads(2)
        self.torch = torch
        self.models = {}
        for role, name in [('word','facebook/wav2vec2-large-960h'),
                           ('phone','facebook/wav2vec2-lv-60-espeak-cv-ft')]:
            path = snapshot(name)
            self.models[role] = (Wav2Vec2ForCTC.from_pretrained(path,local_files_only=True).eval(),
                                Wav2Vec2FeatureExtractor.from_pretrained(path,local_files_only=True),
                                {v:k for k,v in json.loads((path/'vocab.json').read_text(encoding='utf-8')).items()})

    def assess(self, audio_path, target_word, target_IPA, target_phoneme):
        import numpy as np
        import soundfile as sf
        validate_target(target_word, target_IPA, target_phoneme)
        audio_path = Path(audio_path)
        if not 0 < audio_path.stat().st_size <= 8*1024*1024:
            return dict(status='UNASSESSABLE',score=None,reason='Invalid audio size')
        with tempfile.TemporaryDirectory(prefix='ela-ipa-v2-') as temporary:
            decoded = Path(temporary)/'decoded.wav'
            result = subprocess.run(['ffmpeg','-v','error','-nostdin','-i',str(audio_path),
                '-t','15.1','-ar','16000','-ac','1',str(decoded)],capture_output=True,timeout=20)
            if result.returncode:
                return dict(status='UNASSESSABLE',score=None,reason='Corrupt audio')
            samples, rate = sf.read(decoded)
        if not .35 <= len(samples)/rate <= 15 or not np.isfinite(samples).all():
            return dict(status='UNASSESSABLE',score=None,reason='Invalid signal/duration')
        rms = math.sqrt(float(np.mean(samples*samples)))
        if rms < .004:
            return dict(status='UNASSESSABLE',score=None,reason='Silent/quiet audio')
        output = {}
        with self.torch.inference_mode():
            for role, (model, extractor, vocabulary) in self.models.items():
                inputs = extractor(samples,sampling_rate=rate,return_tensors='pt')
                ids = model(**inputs).logits.argmax(-1)[0]
                tokens = self.torch.unique_consecutive(ids).tolist()
                output[role] = [vocabulary[i] for i in tokens if i != model.config.pad_token_id
                                and not vocabulary[i].startswith('<')]
        heard_word = ''.join(output['word']).replace('|',' ').strip()
        answer = observation(target_word, heard_word, target_IPA, target_phoneme, output['phone'])
        answer['audio_rms'] = rms
        return answer
