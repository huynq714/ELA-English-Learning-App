"""Development-only, loopback-only experimental E2E-GOP feedback; no grades/DB."""
import base64
import gc
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time
from poc_e2e_gop import FOLDER,WEIGHT_BYTES,WEIGHT_SHA,check_source,file_sha,target
from contrast_e2e_gop import contrast_index

PAIRS={'ship':('sheep','ɪ','iː'),'sheep':('ship','iː','ɪ'),
       'day':('they','d','ð'),'they':('day','ð','d'),
       'rice':('lice','ɹ','l'),'lice':('rice','l','ɹ')}
MAX_BYTES=8*1024**2
WARNING='Kết quả thử nghiệm; chưa có ngưỡng margin tin cậy, không kết luận phát âm đúng/sai.'
OBSERVATION_WARNING='Dự đoán có thể nhầm; chưa đánh giá phát âm đúng/sai hoặc xét hoàn thành.'

def word_observation(word,phones):
    # Decode without the expected word. Never treat recognition as a grade.
    if word not in ('ship','sheep'):return unassessable('Chưa hỗ trợ từ này.')
    phones=[p for p in phones if p!='|']
    heard={('SH','IH','P'):'ship',('SH','IY','P'):'sheep'}.get(tuple(phones))
    if not heard:
        return unassessable('Máy chưa nghe rõ ship hoặc sheep. Nghe lại bản ghi và thử lại.')
    return dict(mode='DEMO_EXPERIMENTAL',status='OBSERVATION',analysisKind='WORD_OBSERVATION',
        targetWord=word,heardWord=heard,heardPhoneme='ɪ' if heard=='ship' else 'iː',
        heardIPA='ʃɪp' if heard=='ship' else 'ʃiːp',uncertain=True,margin=None,warning=OBSERVATION_WARNING)

def unassessable(reason):return dict(mode='DEMO_EXPERIMENTAL',status='UNASSESSABLE',margin=None,reason=reason,warning=WARNING)

def feedback(word,scores):
    other,phone,opposite=PAIRS[word]
    if len(scores)!=2 or not all(math.isfinite(s) and 0<=s<=2 for s in scores):raise ValueError('Invalid model output')
    margin=scores[0]-scores[1]
    return dict(mode='DEMO_EXPERIMENTAL',status='REFERENCE',margin=margin,
        targetRawScore=scores[0],competingRawScore=scores[1],rawScale='MODEL_0_2',
        targetWord=word,competingWord=other,targetPhoneme=phone,competingPhoneme=opposite,
        preferredPhoneme=phone if margin>0 else opposite if margin<0 else None,
        otherPhoneme=opposite if margin>0 else phone if margin<0 else None,
        uncertain=True,warning=WARNING)

def decode(raw):
    import numpy as np
    import soundfile as sf
    import webrtcvad
    with tempfile.TemporaryDirectory(prefix='ela-contrast-') as directory:
        source=Path(directory)/'upload.audio';output=Path(directory)/'decoded.wav'
        source.write_bytes(raw)
        result=subprocess.run(['ffmpeg','-v','error','-nostdin','-i',str(source),'-t','8.1',
            '-ar','16000','-ac','1','-c:a','pcm_s16le',str(output)],capture_output=True,timeout=20)
        if result.returncode:raise ValueError('Không đọc được bản ghi.')
        samples,rate=sf.read(output,dtype='float32')
    if not .35<=len(samples)/rate<=8 or not np.isfinite(samples).all():raise ValueError('Thời lượng hoặc tín hiệu không hợp lệ.')
    if float(np.sqrt(np.mean(samples*samples)))<.004:raise ValueError('Âm quá nhỏ hoặc im lặng.')
    pcm=(np.clip(samples,-1,1)*32767).astype('<i2').tobytes()
    vad=webrtcvad.Vad(3);run=longest=voiced=count=0
    for start in range(0,len(pcm)-960+1,960):
        speech=vad.is_speech(pcm[start:start+960],16000);count+=1;voiced+=int(speech)
        run=run+1 if speech else 0;longest=max(longest,run)
    power=np.abs(np.fft.rfft(samples))**2+1e-12
    flatness=float(np.exp(np.mean(np.log(power)))/np.mean(power))
    if longest<3 or (flatness>.5 and voiced/max(count,1)<.5):raise ValueError('Chưa xác định được tiếng nói rõ; hãy thu lại ở nơi yên tĩnh.')
    return samples

class Engine:
    def __init__(self):
        check_source()
        weight=FOLDER/'model.safetensors'
        if weight.stat().st_size!=WEIGHT_BYTES or file_sha(weight)!=WEIGHT_SHA:raise ValueError('Cached weights integrity')
        os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1';os.environ['CUDA_VISIBLE_DEVICES']=''
        import torch
        from transformers import Wav2Vec2Processor
        sys.path.insert(0,str(FOLDER))
        from modeling_e2e_gop import E2EGOPModel
        torch.set_num_threads(2);torch.set_num_interop_threads(1);torch.set_grad_enabled(False)
        self.torch=torch
        self.processor=Wav2Vec2Processor.from_pretrained(FOLDER,local_files_only=True)
        self.model,info=E2EGOPModel.from_pretrained(FOLDER,local_files_only=True,use_safetensors=True,
            low_cpu_mem_usage=True,torch_dtype=torch.float32,output_loading_info=True)
        if any(info.get(k) for k in ['missing_keys','unexpected_keys','mismatched_keys']):raise RuntimeError('Checkpoint load mismatch')
        self.model.eval();self.model.requires_grad_(False)

    def assess(self,word,samples):
        if word in ('ship','sheep'):
            # User-authorized recognition demo, separate from failed grading heads.
            # No expected/canonical phone IDs are passed into the acoustic model.
            torch=self.torch
            inputs=self.processor(samples,sampling_rate=16000,return_tensors='pt',return_attention_mask=True)
            with torch.inference_mode():
                output=self.model.ctc_model(**inputs)
            ids=torch.unique_consecutive(output.logits[0].argmax(-1)).cpu().tolist()
            phones=self.processor.tokenizer.convert_ids_to_tokens([i for i in ids if i!=self.model.blank_id])
            return word_observation(word,phones)
        torch=self.torch;other=PAIRS[word][0]
        first,_=target(word);second,_=target(other);index=contrast_index(first,second)
        values=[];started=time.monotonic()
        for phones in [first,second]:
            if time.monotonic()-started>75:raise TimeoutError()
            ids=self.processor.tokenizer.convert_tokens_to_ids(phones)
            if self.processor.tokenizer.unk_token_id in ids:raise ValueError('Unsupported phone mapping')
            inputs=self.processor(samples,sampling_rate=16000,return_tensors='pt',return_attention_mask=True)
            with torch.inference_mode():
                output=self.model(**inputs,canonical_token_ids=torch.tensor([ids]),
                    token_lengths=torch.tensor([len(ids)]),token_mask=torch.ones((1,len(ids)),dtype=torch.bool))
            values.append(float(output.logits[0,index]))
            del inputs,output;gc.collect()
        if time.monotonic()-started>75:raise TimeoutError()
        return feedback(word,values)

class Handler(BaseHTTPRequestHandler):
    engine=None;busy=threading.Semaphore(1)
    def reply(self,status,body):
        raw=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(raw)));self.end_headers()
        try:self.wfile.write(raw)
        except (BrokenPipeError,ConnectionResetError):pass
    def do_GET(self):
        self.reply(200 if self.path=='/health' else 404,dict(status='UP',mode='DEMO_EXPERIMENTAL',model='E2E-GOP CPU'))
    def do_POST(self):
        if self.path!='/assess':self.reply(404,{});return
        if not self.busy.acquire(blocking=False):self.reply(503,dict(code='IPA_ENGINE_BUSY'));return
        try:
            self.connection.settimeout(15)
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=MAX_BYTES*4//3+4096:self.reply(413,{});return
            payload=json.loads(self.rfile.read(length));word=payload.get('targetText','')
            if word not in PAIRS:self.reply(422,unassessable('Chưa hỗ trợ cặp đối lập.'));return
            raw=base64.b64decode(payload.get('audioBase64',''),validate=True)
            if not 0<len(raw)<=MAX_BYTES:self.reply(413,{});return
            samples=decode(raw)
            answer=self.engine.assess(word,samples)
            self.reply(200,answer)
        except ValueError as error:self.reply(200,unassessable(str(error)))
        except (TimeoutError,subprocess.TimeoutExpired):self.reply(504,unassessable('Xử lý quá thời gian.'))
        except FileNotFoundError:self.reply(503,dict(code='IPA_DECODER_UNAVAILABLE'))
        except MemoryError:self.reply(503,unassessable('Không đủ bộ nhớ.'))
        except Exception:self.reply(503,unassessable('Dịch vụ thử nghiệm không khả dụng.'))
        finally:self.busy.release();gc.collect()
    def log_message(self,*_):pass

if __name__=='__main__':
    if os.environ.get('ELA_IPA_CONTRAST_DEMO')!='1':raise SystemExit('Experimental service disabled')
    import msvcrt
    lock=(FOLDER/'lowmem.lock').open('a+b');lock.seek(0);msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
    Handler.engine=Engine()
    ThreadingHTTPServer(('127.0.0.1',8091),Handler).serve_forever()
