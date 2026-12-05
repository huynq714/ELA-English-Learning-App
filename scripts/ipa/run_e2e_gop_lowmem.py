"""One CPU instance, sequential raw 0–2 E2E-GOP experiment with Windows telemetry.

No RAM-available threshold. Never changes pagefile or closes other processes.
"""
import ctypes
from ctypes import wintypes
import gc
import json
import os
from pathlib import Path
import threading
import time
import traceback
from poc_e2e_gop import FOLDER,ROOT,WEIGHT_BYTES,WEIGHT_SHA,check_source,file_sha,target


class Counters(ctypes.Structure):
    _fields_=[('cb',wintypes.DWORD),('faults',wintypes.DWORD)]+[(n,ctypes.c_size_t) for n in
        ['peakWorkingSet','workingSet','peakPaged','paged','peakNonpaged','nonpaged','pagefile','peakPagefile','private']]

class Performance(ctypes.Structure):
    _fields_=[('cb',wintypes.DWORD)]+[(n,ctypes.c_size_t) for n in
        ['commit','limit','peak','physical','available','cache','kernel','kernelPaged','kernelNonpaged','pageSize']]+[
        ('handles',wintypes.DWORD),('processes',wintypes.DWORD),('threads',wintypes.DWORD)]

def memory_sample():
    counters=Counters();counters.cb=ctypes.sizeof(counters)
    perf=Performance();perf.cb=ctypes.sizeof(perf)
    handle=ctypes.windll.kernel32.GetCurrentProcess()
    ctypes.windll.psapi.GetProcessMemoryInfo.argtypes=[wintypes.HANDLE,ctypes.POINTER(Counters),wintypes.DWORD]
    if not ctypes.windll.psapi.GetProcessMemoryInfo(handle,ctypes.byref(counters),counters.cb):
        raise ctypes.WinError()
    if not ctypes.windll.psapi.GetPerformanceInfo(ctypes.byref(perf),perf.cb):raise ctypes.WinError()
    return dict(workingSet=counters.workingSet,peakWorkingSet=counters.peakWorkingSet,privateBytes=counters.private,
        peakProcessCommit=counters.peakPagefile,
        committedBytes=perf.commit*perf.pageSize,commitLimitBytes=perf.limit*perf.pageSize,
        availableRAM=perf.available*perf.pageSize)


def main():
    import msvcrt
    lock=(FOLDER/'lowmem.lock').open('a+b')
    lock.seek(0);lock.write(b'1');lock.flush();lock.seek(0)
    msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)  # refuse concurrent inference
    report=dict(load='NOT TESTED',inference='NOT TESTED',scores=[],calibrated=False,
                numericFormat='raw 0–2 only',mode='CPU float32; batch1; one instance; two intra-op threads')
    peak={};stop=threading.Event()
    def sample():
        ticks=0
        while not stop.is_set():
            try:
                current=memory_sample()
                for key,value in current.items():peak[key]=max(peak.get(key,0),value)
                ticks+=1
                if ticks%8==0:
                    (FOLDER/'lowmem-telemetry.json').write_text(json.dumps(dict(current=current,peak=peak)),encoding='utf-8')
            except Exception as error:report['telemetryError']=str(error)
            stop.wait(.25)
    thread=threading.Thread(target=sample,daemon=True);thread.start()
    result_file=FOLDER/'lowmem-result.json'
    result_file.write_text(json.dumps(report,indent=2),encoding='utf-8')
    started=time.monotonic()
    try:
        check_source()
        weight=FOLDER/'model.safetensors'
        if weight.stat().st_size!=WEIGHT_BYTES or file_sha(weight)!=WEIGHT_SHA:
            raise ValueError('Weights incomplete or official SHA-256 mismatch; not loaded')
        report['weightSHA256']=WEIGHT_SHA
        os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1'
        os.environ['CUDA_VISIBLE_DEVICES']='';os.environ['OMP_NUM_THREADS']='2'
        import numpy as np
        import soundfile as sf
        import torch
        from transformers import Wav2Vec2Processor
        import sys
        sys.path.insert(0,str(FOLDER))
        from modeling_e2e_gop import E2EGOPModel
        torch.set_num_threads(2);torch.set_num_interop_threads(1)
        torch.set_grad_enabled(False)
        processor=Wav2Vec2Processor.from_pretrained(FOLDER,local_files_only=True)
        load_start=time.monotonic()
        model,loading=E2EGOPModel.from_pretrained(FOLDER,local_files_only=True,use_safetensors=True,
            low_cpu_mem_usage=True,torch_dtype=torch.float32,output_loading_info=True)
        if loading.get('missing_keys') or loading.get('mismatched_keys') or loading.get('unexpected_keys'):
            raise RuntimeError('Checkpoint loading not exact: '+str(loading))
        model.eval();model.requires_grad_(False)
        report.update(load='PASS',loadSeconds=time.monotonic()-load_start,loadingInfo=loading)
        result_file.write_text(json.dumps(report,indent=2),encoding='utf-8')
        (FOLDER/('lowmem-history-'+time.strftime('%Y%m%d-%H%M%S')+'.json')).write_text(json.dumps(report,indent=2),encoding='utf-8')
        fixtures=ROOT/'.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
        # A correct and a labelled wrong target, then the reverse production.
        for spoken,expected in [('ship','ship'),('ship','sheep'),('sheep','sheep'),('sheep','ship')]:
            audio,rate=sf.read(fixtures/(spoken+'.wav'),dtype='float32')
            if rate!=16000 or audio.ndim!=1 or not np.isfinite(audio).all():
                raise ValueError('Fixture must be finite mono16kHz')
            phones,index=target(expected)
            ids=processor.tokenizer.convert_tokens_to_ids(phones)
            if processor.tokenizer.unk_token_id in ids:raise ValueError('Unknown expected ARPAbet token')
            inputs=processor(audio,sampling_rate=16000,return_tensors='pt',return_attention_mask=True)
            inputs.update(canonical_token_ids=torch.tensor([ids],dtype=torch.long),
                token_lengths=torch.tensor([len(ids)],dtype=torch.long),
                token_mask=torch.ones((1,len(ids)),dtype=torch.bool))
            before=time.monotonic()
            with torch.inference_mode():output=model(**inputs)
            values=output.logits[0].cpu().tolist()
            if not all(np.isfinite(v) and 0<=v<=2 for v in values):raise ValueError('Invalid raw scores')
            report['scores'].append(dict(spoken=spoken,expected=expected,ARPAbet=phones,
                rawScores=values,targetRawScore=values[index],seconds=time.monotonic()-before))
            del output,inputs,audio,ids
            gc.collect()
            report['inference']='PASS'
            report['memoryPeakBytes']=dict(peak)
            result_file.write_text(json.dumps(report,indent=2),encoding='utf-8')
        del model,processor
        gc.collect()
    except BaseException as error:
        report['error']=dict(type=type(error).__name__,message=str(error),traceback=traceback.format_exc())
        report['inference']='FAIL'
        if report['load']!='PASS':report['load']='FAIL'
    finally:
        stop.set();thread.join(timeout=2)
        report['memoryPeakBytes']=peak;report['totalSeconds']=time.monotonic()-started
        result_file.write_text(json.dumps(report,indent=2),encoding='utf-8')
        print(json.dumps({k:report.get(k) for k in ['load','inference','loadSeconds','totalSeconds']}),flush=True)
        lock.close()
    if report.get('error'):raise SystemExit(1)

if __name__=='__main__':main()
