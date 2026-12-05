"""Fail-closed release gate for experimental phone feedback, never official grades."""
import json
from pathlib import Path
from phoneme_head_data import OUT
from poc_e2e_gop import REVISION,file_sha
from acoustic_vowel_head import identification_gate
from evaluate_expert_labels import save_json


def correction_gate(metrics,minimum):
    try:
        if set(metrics['by_class'])!={'IH','IY'}:return False
        if not identification_gate(metrics,minimum):return False
        n=metrics['natural_errors']
        return (n>=20 and metrics['natural_error_speakers']>=4
                and metrics['natural_errors_missed']/n<=.10
                and metrics['natural_errors_withheld']/n<=.20)
    except (KeyError,TypeError,ZeroDivisionError):return False


def verify():
    head_path=OUT/'head-candidate.json'
    holdout_path=OUT/'holdout-report.json'
    required=[head_path,holdout_path,OUT/'development.json',OUT/'native-screen.json',
              OUT/'head-frozen.json',OUT/'before-holdout.json',OUT/'negative-controls.json',OUT/'training-protocol.json']
    if not all(p.exists() for p in required):
        verdict=dict(accepted=False,reason='Training/validation evidence incomplete; keep app feedback disabled')
        save_json(OUT/'release-verdict.json',verdict)
        save_json(OUT/'release.json',verdict)
        return verdict
    head=json.loads(head_path.read_text(encoding='utf-8'))
    holdout=json.loads(holdout_path.read_text(encoding='utf-8'))
    development=json.loads((OUT/'development.json').read_text(encoding='utf-8'))
    frozen=json.loads((OUT/'before-holdout.json').read_text(encoding='utf-8'))
    native=json.loads((OUT/'native-screen.json').read_text(encoding='utf-8'))
    controls=json.loads((OUT/'negative-controls.json').read_text(encoding='utf-8'))
    reasons=[]
    if head.get('backbone_revision')!=REVISION or head.get('accepted') is not True:reasons.append('Head/model not accepted')
    frozen_head=json.loads((OUT/'head-frozen.json').read_text(encoding='utf-8'))
    if {k:v for k,v in head.items() if k!='accepted'}!={k:v for k,v in frozen_head.items() if k!='accepted'}:
        reasons.append('Candidate parameters changed after freeze')
    if frozen['head_sha256']!=holdout['head_sha256'] or file_sha(OUT/'head-frozen.json')!=holdout['head_sha256']:
        reasons.append('Frozen-head identity mismatch')
    if frozen['protocol_sha256']!=file_sha(OUT/'training-protocol.json'):
        reasons.append('Protocol changed after freeze')
    if not correction_gate(development.get('calibration',{}),20):reasons.append('Calibration phone-error gate failed')
    if not correction_gate(holdout['metrics'],40):reasons.append('Untouched-speaker phone-error gate failed')
    if not native or not all(r['check_passed'] for r in native):reasons.append('Real native word/negative screen failed')
    if set(controls)!={'silence','noise','corrupt'} or not all(controls.values()):reasons.append('Invalid-audio controls failed')
    verdict=dict(accepted=not reasons,reasons=reasons,kind='experimental target-phone feedback only',official_scoring=False,
                 head_file=head_path.name,head_sha256=file_sha(head_path),
                 holdout_file=holdout_path.name,holdout_sha256=file_sha(holdout_path),
                 protocol_sha256=file_sha(OUT/'training-protocol.json'),backbone_revision=REVISION)
    save_json(OUT/'release-verdict.json',verdict)
    save_json(OUT/'release.json',verdict)
    return verdict


if __name__=='__main__':
    print(json.dumps(verify()))
