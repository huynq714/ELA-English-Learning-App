"""Export candidate WAVs + attribution, excluding all models/runtime/originals.

This is a listening package, not an approved Expo bundle.
"""
import hashlib
import json
import math
import shutil
import struct
import wave
from prepare_v2_audio import OUT, ROOT, write_review


def main():
    manifest = json.loads((OUT / 'prepared-manifest.json').read_text(encoding='utf-8'))
    destination = ROOT / '.artifacts' / 'ipa-v2-listening-export'
    destination.mkdir(exist_ok=True)
    exported, report, attribution = {}, [], []
    for slot in manifest['slots']:
        c = slot['candidate'] or slot.get('referenceCandidate')
        if not c or not c.get('localFile'):
            continue
        source = (ROOT / c['localFile']).resolve()
        if not source.is_relative_to(OUT.resolve()):
            raise ValueError('Source outside audio artifact directory')
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        if digest != c['sha256']:
            raise ValueError('File changed after manifest generation')
        with wave.open(str(source), 'rb') as audio:
            assert (audio.getnchannels(), audio.getframerate(), audio.getsampwidth()) == (1, 24000, 2)
            samples = struct.unpack('<' + 'h' * audio.getnframes(), audio.readframes(audio.getnframes()))
        duration = len(samples) / 24000
        rms = math.sqrt(sum(s*s for s in samples) / len(samples)) / 32768
        peak = max(abs(s) for s in samples) / 32768
        flags = ['PRONUNCIATION_ACCENT_IPA_SPEED_REQUIRE_LISTENING']
        if rms < .002 or peak >= .999 or not .15 <= duration <= 10:
            flags.append('SIGNAL_REQUIRES_REVIEW')
        report.append(dict(slot=slot['id'], duration=duration, rms=rms, peak=peak, flags=flags,
                           enginePhonemes=c.get('phonemes'), referenceOnly=bool(slot.get('referenceCandidate'))))
        name = digest[:20] + '.wav'
        if digest not in exported:
            shutil.copyfile(source, destination / name)
            exported[digest] = name
            attribution.append(dict(file=name, author=c['author'], source=c['credit'], license=c['license'],
                licenseUrl=c['licenseUrl'], modifications=c['modifications'], shareAlike=c.get('shareAlike', False)))
        c['exportFile'] = name
    (OUT / 'audio-signal-audit.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    (destination / 'ATTRIBUTION.json').write_text(json.dumps(attribution, ensure_ascii=False, indent=2), encoding='utf-8')
    (destination / 'candidate-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    (OUT / 'prepared-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    write_review(manifest)
    print(json.dumps(dict(files=len(exported), wavBytes=sum((destination / f).stat().st_size for f in exported.values()),
                          totalBytes=sum(f.stat().st_size for f in destination.iterdir()),
                          signalFlags=sum('SIGNAL_REQUIRES_REVIEW' in row['flags'] for row in report))))


if __name__ == '__main__':
    main()
