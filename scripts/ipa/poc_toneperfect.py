"""Real LIVE-key TonePerfect smoke. No example/test/fallback grades accepted.

Uses existing human lexical clips; generated controls are not accuracy evidence.
curl receives credentials through stdin, never process arguments or config files.
Frozen idempotency keys and response cache avoid duplicate charges on retries.
"""
import argparse
import hashlib
import io
import json
import math
import os
from pathlib import Path
import random
import struct
import subprocess
import time
import uuid
import wave

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'.artifacts/toneperfect-local'
URL='https://api.toneperfect.app/v1/assess'


def save(path,value):
    temporary=path.with_suffix(path.suffix+'.partial')
    temporary.write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8')
    temporary.replace(path)


def wav(samples):
    buffer=io.BytesIO()
    with wave.open(buffer,'wb') as stream:
        stream.setparams((1,2,16000,0,'NONE','not compressed'))
        stream.writeframes(struct.pack('<'+'h'*len(samples),*samples))
    return buffer.getvalue()


def prepare():
    OUT.mkdir(parents=True,exist_ok=True)
    fixtures=ROOT/'.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
    cases=[]
    for spoken,target in [('ship','ship'),('sheep','sheep'),('ship','sheep'),('sheep','ship')]:
        path=fixtures/(spoken+'.wav')
        if not path.exists():raise RuntimeError('Existing human fixture missing; no TTS or replacement audio is allowed')
        cases.append(dict(id=spoken+'-to-'+target,spoken=spoken,target=target,human=True,path=str(path.relative_to(ROOT))))
    random_source=random.Random(20261205)
    controls={'silence':wav([0]*16000),
              'noise':wav([max(-32768,min(32767,round(random_source.gauss(0,1000)))) for _ in range(16000)]),
              'corrupt':b'not audio'}
    for name,data in controls.items():
        path=OUT/(name+'.wav')
        if path.exists() and path.read_bytes()!=data:raise RuntimeError('Refusing changed control bytes')
        if not path.exists():path.write_bytes(data)
        cases.append(dict(id=name,spoken=name,target='ship',human=False,path=str(path.relative_to(ROOT))))
    for row in cases:row['sha256']=hashlib.sha256((ROOT/row['path']).read_bytes()).hexdigest()
    policy=dict(endpoint=URL,language='en-US',fallback='off',threshold=80,cases=cases,
                limitation='Two reused human lexical clips, not independent expert error validation or 44-phone UK acceptance')
    destination=OUT/'request-plan.json'
    if destination.exists():
        plan=json.loads(destination.read_text(encoding='utf-8'))
        if plan['policy']!=policy:raise RuntimeError('Frozen request binding changed; do not reuse idempotency keys')
    else:
        plan=dict(policy=policy,idempotency={row['id']:str(uuid.uuid4()) for row in cases})
        save(destination,plan)
    return plan


def number(value):
    return isinstance(value,(int,float)) and not isinstance(value,bool) and math.isfinite(value) and 0<=value<=100


def observation(row,response):
    result=dict(case=row['id'],spoken=row['spoken'],target=row['target'],human=row['human'],sha256=row['sha256'],
                http=response['http'],seconds=response['seconds'],cached=response.get('cached',False))
    body=response.get('body',{});headers=response.get('headers',{})
    if response['http']!=200:return dict(result,status='HTTP_ERROR',error=(body.get('error') or {}).get('code','NETWORK_OR_PROTOCOL_ERROR'))
    if str(body.get('test',False)).lower()=='true' or headers.get('x-toneperfect-test','').lower()=='true':
        return dict(result,status='REJECTED_TEST_RESULT')
    route=body.get('engine_route') or {}
    if route.get('engine')!='primary' or route.get('fallback') is True or '+fallback' in str(body.get('model_version','')):
        return dict(result,status='REJECTED_FALLBACK_OR_UNVERIFIED_ENGINE')
    if body.get('assessable') is False:return dict(result,status='UNASSESSABLE',reason=body.get('reason'))
    if body.get('assessable') is not True:return dict(result,status='INVALID_RESPONSE')
    if not row['human']:return dict(result,status='INVALID_AUDIO_ACCEPTED',score_withheld=True)
    score=(body.get('scores') or {}).get('overall')
    words=body.get('words') or []
    if not number(score) or len(words)!=1 or str(words[0].get('word','')).casefold()!=row['target']:
        return dict(result,status='INVALID_RESPONSE')
    word=words[0]
    vowel={'ɪ'} if row['target']=='ship' else {'i','iː'}
    target_phones=[p for p in word.get('phones',[]) if str(p.get('expected','')).strip('/') in vowel]
    if len(target_phones)!=1 or not number(target_phones[0].get('score')):
        return dict(result,status='TARGET_PHONE_UNSCORED',provider_overall_diagnostic=score)
    phone=target_phones[0]
    raw_ipa=str((body.get('heard') or {}).get('phonetic_transcription',''))
    observed_word={'ʃɪp':'ship','ʃip':'sheep','ʃiːp':'sheep'}.get(raw_ipa.strip().strip('/').lstrip('ˈˌ'))
    return dict(result,status='ASSESSED',score=score,word_score=word.get('score'),word_decision=word.get('decision'),
                target_phone={k:phone.get(k) for k in ['expected','heard','score','decision','reason','heard_by']},
                raw_heard_ipa=raw_ipa,raw_minimal_pair_observation=observed_word,
                score_phone_conflict=observed_word is not None and observed_word!=row['target'],
                warnings=body.get('warnings',[]),content_mismatch_suspected=word.get('content_mismatch_suspected'),
                model_version=body.get('model_version'),engine_route=route,officialPassEnabled=False)


def call(row,plan,key):
    cache=OUT/(row['id']+'-response.json')
    if cache.exists():
        previous=json.loads(cache.read_text(encoding='utf-8'))
        if previous['sha256']!=row['sha256'] or previous['idempotency_key']!=plan['idempotency'][row['id']]:
            raise RuntimeError('Cached response binding changed')
        if previous['http']==200:return dict(previous,cached=True)
    header_file=OUT/(row['id']+'-headers.txt')
    args=['curl.exe','--config','-','--silent','--show-error','--proto','=https',
          '--connect-timeout','10','--max-time','95','--max-filesize','1048576',
          '--dump-header',str(header_file),'--write-out','\n__ELA_HTTP__%{http_code}',
          '--header','Idempotency-Key: '+plan['idempotency'][row['id']],
          '--header','TonePerfect-Fallback: off','--form','audio=@'+str(ROOT/row['path'])+';type=audio/wav',
          '--form-string','text='+row['target'],'--form-string','language=en-US',URL]
    escaped=key.replace('\\','\\\\').replace('"','\\"')
    started=time.perf_counter()
    process=subprocess.run(args,input='header = "Authorization: Bearer '+escaped+'"\n',
                           capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=105)
    body_text,separator,status=process.stdout.rpartition('\n__ELA_HTTP__')
    headers={}
    if header_file.exists():
        text=header_file.read_text(encoding='utf-8',errors='replace').replace(key,'[REDACTED]')
        for line in text.splitlines():
            if ':' in line:
                name,value=line.split(':',1);headers[name.lower().strip()]=value.strip()
        header_file.write_text('\n'.join(k+': '+v for k,v in headers.items() if k.startswith('x-toneperfect') or k=='content-type'),encoding='utf-8')
    try:body=json.loads(body_text.replace(key,'[REDACTED]'))
    except (ValueError,TypeError):body={'error':{'code':'NON_JSON_OR_NO_RESPONSE'}}
    result=dict(http=int(status) if separator and status.isdigit() else 0,body=body,
                headers={k:v for k,v in headers.items() if k.startswith('x-toneperfect') or k=='content-type'},
                curl_exit=process.returncode,seconds=round(time.perf_counter()-started,3),
                sha256=row['sha256'],idempotency_key=plan['idempotency'][row['id']])
    save(cache,result)
    return result


def summary(results):
    human=[r for r in results if r['human']]
    completed=[r for r in human if r['status'] in ('ASSESSED','UNASSESSABLE')]
    wrong=[r for r in completed if r['spoken']!=r['target']]
    correct=[r for r in completed if r['spoken']==r['target']]
    false_pass=sum(r['status']=='ASSESSED' and r['score']>=80 for r in wrong) if wrong else None
    false_reject=sum(r['status']!='ASSESSED' or r.get('score',0)<80 for r in correct) if correct else None
    phone_false_pass=sum(r['status']=='ASSESSED' and r['target_phone']['score']>=80 for r in wrong) if wrong else None
    controls=[r for r in results if not r['human']]
    controls_ok=len(controls)==3 and all(r['status']=='UNASSESSABLE' or r['http'] in (400,422) for r in controls)
    quality='BLOCKED' if len(completed)!=4 or len(controls)!=3 else 'PASS_SMOKE_ONLY' if false_pass+false_reject+phone_false_pass==0 and controls_ok else 'FAIL'
    return dict(cases=results,quality_smoke=quality,human_lexical_clips=2,human_cases_completed=len(completed),
                correct_cases_completed=len(correct),wrong_cases_completed=len(wrong),
                raw_ipa_matches_lexical_label=sum(r.get('raw_minimal_pair_observation')==r['spoken'] for r in human),
                score_phone_conflicts=sum(bool(r.get('score_phone_conflict')) for r in human),
                false_pass_overall_at80=false_pass,false_reject_overall_at80=false_reject,
                false_pass_target_phone_at80=phone_false_pass,invalid_audio_controls_ok=controls_ok,
                officialPassEnabled=False,independent_validation=False,
                limitation='Reused native lexical clips only; no general IPA, UK accent or learner-error accuracy acceptance')


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--prepare-only',action='store_true')
    parser.add_argument('--analyze-only',action='store_true');args=parser.parse_args()
    plan=prepare()
    if args.prepare_only:
        print('Prepared 4 real human lexical cases and 3 synthetic invalid controls; no network or score.');return
    if args.analyze_only:
        results=[]
        for row in plan['policy']['cases']:
            response=json.loads((OUT/(row['id']+'-response.json')).read_text(encoding='utf-8'))
            if response['sha256']!=row['sha256'] or response['idempotency_key']!=plan['idempotency'][row['id']]:
                raise RuntimeError('Saved response input binding changed')
            results.append(observation(row,response))
        report=summary(results);report['analysis_from_saved_responses']=True
        save(OUT/'report.json',report)
        print(json.dumps({k:v for k,v in report.items() if k!='cases'}));return
    key=os.environ.get('TONEPERFECT_API_KEY','').strip()
    if not key.startswith('tp_live_') or any(c in key for c in '\r\n'):
        raise SystemExit('A private tp_live_ key is required; test keys are forbidden')
    results=[]
    for row in plan['policy']['cases']:
        response=call(row,plan,key)
        result=observation(row,response);results.append(result)
        save(OUT/'report.json',summary(results))
        print(json.dumps({k:result.get(k) for k in ['case','status','score','target_phone','seconds','cached']},ensure_ascii=True),flush=True)
        if response['http'] in (0,401,402,403,429,500,502,503,504) or result['status'].startswith('REJECTED_'):
            print('Stopped safely; no automatic retry, subscription or fallback. Retry keeps the same request keys.');break
    report=summary(results);save(OUT/'report.json',report)
    print(json.dumps({k:v for k,v in report.items() if k!='cases'}))
    if report['quality_smoke']!='PASS_SMOKE_ONLY':raise SystemExit(2)


if __name__=='__main__':main()
