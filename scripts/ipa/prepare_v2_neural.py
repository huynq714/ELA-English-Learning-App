"""Generate missing WORD examples locally. Never synthesize isolated IPA symbols.

Run with .artifacts/ipa-v2-venv/Scripts/python.exe after installing kokoro-onnx
and soundfile there. Model: official quantized ONNX release, reused on reruns.
"""
import hashlib
import importlib.metadata
import json
import shutil
import subprocess
import time
from pathlib import Path

from prepare_v2_audio import ROOT, OUT, write_review

RELEASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/'
MODEL_FILE = 'kokoro-v1.0.onnx'
# int8 ConvInteger is unsupported by this Windows CPU runtime. Use the official
# float32 graph; retain the failed int8 download for later user-approved cleanup.
SIZES = {MODEL_FILE: 325505369, 'voices-v1.0.bin': 28214398}
DIGESTS = {MODEL_FILE: 'beb0d1848dee9a49da392cc3df26958d46cfa35d321edf434f52949153f0df3a',
           'voices-v1.0.bin': 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'}


def main():
    if shutil.disk_usage(ROOT).free < 1024 ** 3:
        raise RuntimeError('Need 1 GiB free before preparing Neural audio')
    model_dir = ROOT / '.artifacts' / 'ipa-v2-kokoro'
    model_dir.mkdir(exist_ok=True)
    assets = {}
    for name, size in SIZES.items():
        path = model_dir / name
        if path.exists() and path.stat().st_size > size:
            raise RuntimeError(f'Oversized {name}: retained for inspection')
        if not path.exists() or path.stat().st_size < size:
            # Explicit small model/voice only; never snapshot_download a model repository.
            subprocess.run(['curl.exe', '--fail', '--silent', '--show-error', '--location',
                            '--proto', '=https', '--proto-redir', '=https', '--retry', '2',
                            '--max-time', '600', '--max-filesize', str(size), '--continue-at', '-',
                            '-o', str(path), RELEASE + name], check=True, timeout=620)
        if path.stat().st_size != size:
            raise RuntimeError(f'Wrong size: {name}')
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest != DIGESTS[name]:
            raise RuntimeError(f'Official release SHA-256 mismatch: {name}')
        assets[name] = dict(url=RELEASE + name, bytes=size, sha256=digest,
                           checksumSource='https://api.github.com/repos/thewh1teagle/kokoro-onnx/releases/tags/model-files-v1.1')
    from kokoro_onnx import Kokoro
    import soundfile as sf
    import numpy as np
    model = Kokoro(str(model_dir / MODEL_FILE), str(model_dir / 'voices-v1.0.bin'))
    manifest_path = OUT / 'prepared-manifest.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    candidates = {}
    started = time.monotonic()
    for slot in manifest['slots']:
        if slot['kind'] != 'word' or slot['candidate'] and slot['candidate'].get('localFile'):
            continue
        word = slot['text']
        if word not in candidates:
            original = OUT / f'neural-{word}-original.wav'
            target = OUT / f'neural-{word}.wav'
            phonemes = model.tokenizer.phonemize(word, lang='en-gb')
            if not original.exists():
                samples, rate = model.create(word, voice='bf_emma', speed=1.0, lang='en-gb')
                if not np.isfinite(samples).all() or np.max(np.abs(samples)) < .001:
                    raise RuntimeError(f'Invalid generated waveform for {word}')
                sf.write(original, samples, rate, subtype='PCM_16')
            if not target.exists():
                subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-n', '-i', str(original),
                                '-af', 'loudnorm=I=-20:TP=-2:LRA=7', '-ac', '1', '-ar', '24000',
                                '-c:a', 'pcm_s16le', str(target)], check=True, capture_output=True, timeout=30)
            audio, rate = sf.read(target)
            duration = len(audio) / rate
            if not .15 <= duration <= 10 or not np.isfinite(audio).all():
                raise RuntimeError(f'Invalid normalized file for {word}')
            candidates[word] = dict(type='neural', author='ELA local generation; hexgrad/Kokoro; thewh1teagle ONNX runtime',
                provider='Kokoro-82M v1.0 float32 / bf_emma', accent='en-GB',
                accentEvidence='British voice and en-gb phonemizer; listening still required',
                phonemes=phonemes, credit='https://huggingface.co/hexgrad/Kokoro-82M',
                url=RELEASE + MODEL_FILE,
                license='Locally generated audio; Apache-2.0 model / MIT runtime',
                licenseUrl='https://huggingface.co/hexgrad/Kokoro-82M',
                rightsVerified=True, contentVerified=False, costVnd=0, quota='Offline, no service quota',
                storage=True, redistribution=True, commercialUse=True, attributionRequired=True,
                rightsNote='Model/runtime licenses retained separately; no claim that generated audio is a licensed human recording.',
                modifications='Local neural synthesis; mono PCM24kHz; loudnorm -20LUFS/-2dBTP',
                localFile=target.relative_to(ROOT).as_posix(),
                sha256=hashlib.sha256(target.read_bytes()).hexdigest(), duration=duration, status='NEEDS_LISTENING')
        slot['candidate'] = candidates[word].copy()
    manifest['neuralGeneration'] = dict(modelAssets=assets, runtime=importlib.metadata.version('kokoro-onnx'),
        voice='bf_emma', elapsedSeconds=round(time.monotonic() - started, 2),
        policy='Words only; not assessment data or isolated phoneme approval')
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    write_review(manifest)
    print(f'Generated {len(candidates)} distinct word clips. Isolated sounds unchanged; no automatic approval.')


if __name__ == '__main__':
    main()
