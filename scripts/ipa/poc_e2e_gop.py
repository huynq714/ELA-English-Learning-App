"""Pinned E2E-GOP research runner: raw 0–2 scores only, never percentages.

Default is preflight only. --run downloads weights ONLY after resource checks.
No OpenPronounce/CTC diagnostic is invoked and no application/DB is modified.
"""
import argparse
import ctypes
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time

ROOT=Path(__file__).resolve().parents[2]
FOLDER=ROOT/'.artifacts/e2e-gop-review'
REVISION='2062306816c2a14022a26bc63937999160bd42d8'
MODEL='anonym-coling2027/E2E-GOP-SpeechOcean762'
WEIGHT_BYTES=1302710896
WEIGHT_SHA='b3df0e271d72acb2afd49f3004b16c0f69bb3585ad79d3826a0e651f1606baa3'
# Explicit stress-free targets for this diagnostic, not a lossy 44-phone mapper.
TARGETS={'ship':(['SH','IH','P'],1),'sheep':(['SH','IY','P'],1),
 'day':(['D','EY'],1),'they':(['DH','EY'],0),'thin':(['TH','IH','N'],0),
 'tin':(['T','IH','N'],0),'rice':(['R','AY','S'],0),'lice':(['L','AY','S'],0)}

def memory_free():
    class Memory(ctypes.Structure):
        _fields_=[('length',ctypes.c_ulong),('load',ctypes.c_ulong)]+[(n,ctypes.c_ulonglong) for n in
            ['total','available','totalPage','availablePage','totalVirtual','availableVirtual','extended']]
    data=Memory();data.length=ctypes.sizeof(data)
    if os.name!='nt' or not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(data)):
        raise RuntimeError('Cannot verify Windows available RAM')
    return data.available

def resource_gate(free_ram,free_disk):
    # Conservative experiment budget, not a measured model minimum.
    return free_ram>=4*1024**3 and free_disk>=6*1024**3

def file_sha(path):
    digest=hashlib.sha256()
    with path.open('rb') as stream:
        while chunk:=stream.read(4*1024**2):digest.update(chunk)
    return digest.hexdigest()

def check_source():
    audit=json.loads((ROOT/'docs/ipa/v2/E2E_GOP_SOURCE_HASHES.json').read_text(encoding='utf-8'))
    for name,expected in audit['files'].items():
        if hashlib.sha256((FOLDER/name).read_bytes()).hexdigest()!=expected:
            raise RuntimeError('Reviewed source/config changed: '+name)

def target(word):
    if word not in TARGETS:raise ValueError('No verified ARPAbet recipe; do not guess British IPA mapping')
    return TARGETS[word]

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--run',action='store_true')
    parser.add_argument('--audio',type=Path)
    parser.add_argument('--word',choices=list(TARGETS))
    args=parser.parse_args()
    check_source()
    ram,disk=memory_free(),shutil.disk_usage(ROOT).free
    allowed=resource_gate(ram,disk)
    report=dict(checkpoint=MODEL,revision=REVISION,weightBytes=WEIGHT_BYTES,
        freeRAMGiB=round(ram/1024**3,2),freeDiskGiB=round(disk/1024**3,2),
        resourceGO=allowed,thresholdNote='Conservative 4GiB available RAM / 6GiB disk experiment gate',
        inference='NOT TESTED',calibration='NONE',integrationEnabled=False)
    (FOLDER/'preflight.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print(json.dumps(report))
    if not args.run:return
    if not allowed:raise SystemExit('NO-GO: insufficient available RAM/disk; no weights downloaded')
    if not args.audio or not args.word:raise SystemExit('--audio and --word required')
    phones,index=target(args.word)
    if not args.audio.is_file() or not 0<args.audio.stat().st_size<=8*1024**2:
        raise SystemExit('Invalid local audio/size')
    weight=FOLDER/'model.safetensors'
    if not weight.exists() or weight.stat().st_size<WEIGHT_BYTES:
        subprocess.run(['curl.exe','--fail','--location','--proto','=https','--proto-redir','=https',
            '--retry','1','--max-time','900','--continue-at','-','--max-filesize',str(WEIGHT_BYTES),
            '-o',str(weight),f'https://huggingface.co/{MODEL}/resolve/{REVISION}/model.safetensors'],check=True)
    if weight.stat().st_size!=WEIGHT_BYTES or file_sha(weight)!=WEIGHT_SHA:
        raise SystemExit('Weight size/SHA-256 mismatch; file retained')
    os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1'
    import numpy as np
    import soundfile as sf
    import torch
    from scipy.signal import resample_poly
    from math import gcd
    from transformers import Wav2Vec2Processor
    torch.set_num_threads(2)
    audio,rate=sf.read(args.audio,dtype='float32')
    if audio.ndim==2:audio=audio.mean(axis=1)
    if not np.isfinite(audio).all() or not .35<=len(audio)/rate<=15 or np.sqrt(np.mean(audio*audio))<.004:
        raise SystemExit('UNASSESSABLE: signal quality/duration; no phoneme scores')
    if rate!=16000:
        divisor=gcd(rate,16000);audio=resample_poly(audio,16000//divisor,rate//divisor).astype('float32')
    # Explicit reviewed local imports; no auto-executed mutable remote code.
    sys.path.insert(0,str(FOLDER))
    from modeling_e2e_gop import E2EGOPModel
    start=time.monotonic()
    processor=Wav2Vec2Processor.from_pretrained(FOLDER,local_files_only=True)
    model=E2EGOPModel.from_pretrained(FOLDER,local_files_only=True,use_safetensors=True).to('cpu').eval()
    ids=processor.tokenizer.convert_tokens_to_ids(phones)
    if processor.tokenizer.unk_token_id in ids:raise RuntimeError('Unknown expected phone')
    inputs=processor(audio,sampling_rate=16000,return_tensors='pt',return_attention_mask=True)
    loaded=time.monotonic()
    with torch.inference_mode():
        output=model(**inputs,canonical_token_ids=torch.tensor([ids]),
            token_lengths=torch.tensor([len(ids)]),token_mask=torch.ones((1,len(ids)),dtype=torch.bool))
    scores=output.logits[0].tolist()
    if not all(np.isfinite(s) and 0<=s<=2 for s in scores):raise RuntimeError('Invalid model scores')
    result=dict(word=args.word,ARPAbet=phones,rawPhonemeScores=scores,targetIndex=index,
        targetRawScore=scores[index],scale='0–2 learned regression, not correctness percentage',
        loadSeconds=loaded-start,inferenceSeconds=time.monotonic()-loaded,
        calibrated=False,officialPass=None)
    (FOLDER/'raw-result.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps(result))

if __name__=='__main__':main()
