"""Bounded contrast experiment, one cached CPU model. No score calibration."""
import gc
import json
import os
import sys
import time
from pathlib import Path
from poc_e2e_gop import ROOT,FOLDER,WEIGHT_BYTES,WEIGHT_SHA,check_source,file_sha,target

def contrast_index(a,b):
    if len(a)!=len(b):raise ValueError('Requires equal-length single-phone contrast')
    changed=[i for i,(x,y) in enumerate(zip(a,b)) if x!=y]
    if len(changed)!=1:raise ValueError('Requires exactly one different canonical phone')
    return changed[0]

def alignment(log_probs,ids,blank):
    """CTC Viterbi frame alignment, diagnostic only; no manually guessed timestamps."""
    import numpy as np
    states=[blank]
    for token in ids:states.extend([token,blank])
    frames,width=log_probs.shape[0],len(states)
    score=np.full((frames,width),-np.inf);back=np.full((frames,width),-1,dtype=int)
    score[0,0]=log_probs[0,blank];score[0,1]=log_probs[0,ids[0]]
    for frame in range(1,frames):
        for state,token in enumerate(states):
            previous=[state]
            if state>0:previous.append(state-1)
            if state>1 and token!=blank and token!=states[state-2]:previous.append(state-2)
            best=max(previous,key=lambda s:score[frame-1,s])
            score[frame,state]=score[frame-1,best]+log_probs[frame,token];back[frame,state]=best
    state=max([width-1,width-2],key=lambda s:score[-1,s])
    if not np.isfinite(score[-1,state]):return dict(valid=False)
    path=[]
    for frame in range(frames-1,-1,-1):path.append(state);state=back[frame,state]
    path=path[::-1]
    spans=[]
    for i in range(len(ids)):
        positions=[f for f,s in enumerate(path) if s==2*i+1]
        if not positions:return dict(valid=False)
        spans.append([positions[0],positions[-1]+1])
    return dict(valid=True,phoneFrameSpans=spans,frameCount=frames,
                caveat='Forced canonical frame path, not independently verified phonetic boundaries')

def main():
    import msvcrt
    lock=(FOLDER/'lowmem.lock').open('a+b');lock.seek(0)
    msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
    check_source()
    weight=FOLDER/'model.safetensors'
    if weight.stat().st_size!=WEIGHT_BYTES or file_sha(weight)!=WEIGHT_SHA:raise ValueError('Weight integrity')
    os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1';os.environ['CUDA_VISIBLE_DEVICES']=''
    import numpy as np
    import soundfile as sf
    import torch
    from transformers import Wav2Vec2Processor
    from scipy.signal import resample_poly
    from math import gcd
    sys.path.insert(0,str(FOLDER))
    from modeling_e2e_gop import E2EGOPModel
    torch.set_num_threads(2);torch.set_num_interop_threads(1);torch.set_grad_enabled(False)
    processor=Wav2Vec2Processor.from_pretrained(FOLDER,local_files_only=True)
    model,info=E2EGOPModel.from_pretrained(FOLDER,local_files_only=True,use_safetensors=True,
        low_cpu_mem_usage=True,torch_dtype=torch.float32,output_loading_info=True)
    if any(info.get(k) for k in ['missing_keys','unexpected_keys','mismatched_keys']):raise ValueError(str(info))
    model.eval();model.requires_grad_(False)
    captured={}
    hook=model.ctc_model.lm_head.register_forward_hook(lambda _,__,out:captured.update(logits=out.detach()))
    folder=ROOT/'.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
    fixtures=[(word,other,folder/(word+'.wav'),'Aren Elliott' if word in ['day','they'] else 'Dvortygirl')
        for word,other in [('ship','sheep'),('sheep','ship'),('day','they'),('they','day')]]
    rice=ROOT/'.artifacts/ipa-v2-scoring-fixtures/rice.ogg'
    if rice.exists():fixtures.append(('rice','lice',rice,'Dvortygirl'))
    report=dict(modelRevision='2062306816c2a14022a26bc63937999160bd42d8',weightSHA256=WEIGHT_SHA,
        scale='raw 0–2; margins are differences, not percentages',calibrated=False,holdout=False,
        missing=['thin/tin','correct lice production'],results=[])
    for spoken,competitor,path,speaker in fixtures:
        audio,rate=sf.read(path,dtype='float32')
        if audio.ndim==2:audio=audio.mean(axis=1)
        if not np.isfinite(audio).all():raise ValueError('Nonfinite signal')
        if rate!=16000:
            divisor=gcd(rate,16000);audio=resample_poly(audio,16000//divisor,rate//divisor).astype('float32')
        canonical,_=target(spoken);competing,_=target(competitor)
        index=contrast_index(canonical,competing)
        row=dict(spoken=spoken,speaker=speaker,targetIndex=index,source=str(path.relative_to(ROOT)),
                 fileSHA256=file_sha(path),preprocessing='whole clip mono16kHz float32; processor normalization; no crop',hypotheses=[])
        for expected,phones in [(spoken,canonical),(competitor,competing)]:
            ids=processor.tokenizer.convert_tokens_to_ids(phones)
            if processor.tokenizer.unk_token_id in ids:raise ValueError('Unknown phone')
            if processor.tokenizer.convert_ids_to_tokens(ids)!=phones:raise ValueError('Token roundtrip mismatch')
            inputs=processor(audio,sampling_rate=16000,return_tensors='pt',return_attention_mask=True)
            inputs.update(canonical_token_ids=torch.tensor([ids]),token_lengths=torch.tensor([len(ids)]),
                          token_mask=torch.ones((1,len(ids)),dtype=torch.bool))
            start=time.monotonic()
            with torch.inference_mode():output=model(**inputs)
            latency=time.monotonic()-start
            values=output.logits[0].cpu().tolist()
            if len(values)!=len(phones) or not all(np.isfinite(v) and 0<=v<=2 for v in values):raise ValueError('Score/index shape')
            trace=alignment(torch.log_softmax(captured.pop('logits')[0],-1).cpu().numpy(),ids,model.blank_id)
            row['hypotheses'].append(dict(expected=expected,phones=phones,tokenIds=ids,rawScores=values,
                targetRawScore=values[index],seconds=latency,alignment=trace))
            del output,inputs;gc.collect()
        row['margin']=row['hypotheses'][0]['targetRawScore']-row['hypotheses'][1]['targetRawScore']
        row['ranksCorrectHigher']=row['margin']>0
        report['results'].append(row)
        (FOLDER/'contrast-result.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
        del audio;gc.collect()
    previous=json.loads((FOLDER/'lowmem-result.json').read_text())
    differences=[]
    for row in report['results']:
        for hypothesis in row['hypotheses']:
            old=next((r for r in previous['scores'] if r['spoken']==row['spoken'] and r['expected']==hypothesis['expected']),None)
            if old:differences.extend(abs(a-b) for a,b in zip(old['rawScores'],hypothesis['rawScores']))
    report['repeatedRunMaxAbsoluteDifference']=max(differences) if differences else None
    report['stabilityNote']='Compared four old hypotheses against this run; no claim of population stability'
    (FOLDER/'contrast-result.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    hook.remove();del model,processor;gc.collect();lock.close()
    print(json.dumps(dict(samples=len(report['results']),margins=[r['margin'] for r in report['results']],
        repeatedRunMaxAbsoluteDifference=report['repeatedRunMaxAbsoluteDifference'])))

if __name__=='__main__':main()
