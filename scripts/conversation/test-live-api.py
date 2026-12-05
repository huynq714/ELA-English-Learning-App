"""Actual JWT/HTTP/DB/Gemini smoke on the isolated test server only. No test AI responses."""
import json,uuid,urllib.request,urllib.error,time,wave,io,secrets,sys
from pathlib import Path
BASE='http://127.0.0.1:58091/api/v1'
ROOT=Path(__file__).resolve().parents[2]
REPORT=ROOT/'.artifacts/ai-conversation-source/http-live.json'
rows=[]
def call(path,payload=None,token=None,form=None):
    headers={'Accept':'application/json'}
    if token:headers['Authorization']='Bearer '+token
    if form:body,headers['Content-Type']=form
    else:
        body=json.dumps(payload).encode() if payload is not None else None
        if body is not None:headers['Content-Type']='application/json'
    request=urllib.request.Request(BASE+path,data=body,headers=headers,method='POST' if body is not None else 'GET')
    started=time.monotonic()
    try:response=urllib.request.urlopen(request,timeout=95)
    except urllib.error.HTTPError as e:response=e
    with response:
        raw=response.read();value=json.loads(raw) if raw else None
        return response.status,value,round(time.monotonic()-started,3)
def record(label,result,expected):
    status,body,seconds=result
    safe=body if isinstance(body,dict) and 'accessToken' not in body else None
    rows.append({'label':label,'http':status,'expected':expected,'seconds':seconds,'body':safe})
    REPORT.write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
    if status!=expected:raise RuntimeError(f'{label}: expected {expected}, got {status}; code={body.get("code") if isinstance(body,dict) else "unknown"}')
    return body
def multipart(data,request_id):
    boundary='ela-'+uuid.uuid4().hex
    body=(f'--{boundary}\r\nContent-Disposition: form-data; name="requestId"\r\n\r\n{request_id}\r\n'
          f'--{boundary}\r\nContent-Disposition: form-data; name="audio"; filename="human.wav"\r\nContent-Type: audio/wav\r\n\r\n').encode()+data+f'\r\n--{boundary}--\r\n'.encode()
    return body,'multipart/form-data; boundary='+boundary
def register():
    password=secrets.token_urlsafe(20)+'Aa1'
    result=call('/auth/register',{'email':'conversation-'+uuid.uuid4().hex+'@example.test','displayName':'Isolated AI API test','password':password,'confirmPassword':password,'englishLevel':'A2'})
    if result[0]!=201:raise RuntimeError('Isolated registration failed')
    return result[1]['accessToken'],result[1]['user']['id']
def main():
    token,user=register();other,_=register()
    record('missing JWT',call('/conversation/health'),401)
    record('invalid JWT',call('/conversation/health',token='invalid'),401)
    health=record('real JWT health',call('/conversation/health',token=token),200)
    if not health['configured']:raise RuntimeError('Gemini key missing in isolated server')
    data={'requestId':str(uuid.uuid4()),'mode':'ROLE_PLAY','scenario':'ordering-food','level':'A2'}
    s=record('create roleplay',call('/conversation/sessions',data,token),201);id=s['id']
    record('duplicate create',call('/conversation/sessions',data,token),201)
    path='/conversation/sessions/'+id
    record('other user read',call(path,token=other),404)
    record('other user finish',call(path+'/finish',{},other),404)
    record('empty text',call(path+'/turns',{'requestId':str(uuid.uuid4()),'text':''},token),400)
    silent=io.BytesIO()
    with wave.open(silent,'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(16000);f.writeframes(bytes(32000))
    record('silence',call(path+'/audio',token=token,form=multipart(silent.getvalue(),str(uuid.uuid4()))),422)
    record('corrupt',call(path+'/audio',token=token,form=multipart(b'corrupt-audio',str(uuid.uuid4()))),422)
    texts=['I would like a glass of orange juice, please.','I want order a chicken sandwich.','No ice, please.','Yes, a small salad would be nice.','Could I have the bill, please?']
    for i,text in enumerate(texts):
        body={'requestId':str(uuid.uuid4()),'text':text}
        result=record(f'real Gemini text {i+1}',call(path+'/turns',body,token),200)
        assert result['feedback']['originalSentence']==text
        assert result['session']['validLearnerTurnCount']==i+1
        if i==0:
            duplicate=record('duplicate successful turn',call(path+'/turns',body,token),200)
            assert duplicate['session']['validLearnerTurnCount']==1
            record('same id different content',call(path+'/turns',{**body,'text':'different'},token),409)
    # Existing public HUMAN sentence, not synthesized speech. No dataset download.
    wavs=sorted((ROOT/'.artifacts/speechocean762-test/WAVE').rglob('*.wav'))
    if wavs:
        source=wavs[0]
        voice=record('real Gemini human audio',call(path+'/audio',token=token,form=multipart(source.read_bytes(),str(uuid.uuid4()))),200)
        assert voice['feedback']['originalSentence'].strip()
        assert voice['session']['validLearnerTurnCount']==6
    finished=record('real Gemini report',call(path+'/finish',{},token),200)
    assert finished['status']=='COMPLETED' and finished['finalReport']['turnCount']>=5
    restored=record('restore persisted session',call(path,token=token),200)
    assert restored==finished
    history=call('/conversation/sessions',token=token)
    assert history[0]==200 and any(s['id']==id for s in history[1])
    record('finished session immutable',call(path+'/turns',{'requestId':str(uuid.uuid4()),'text':'Hello again.'},token),409)
    print(json.dumps({'status':'PASS','checks':len(rows),'validTurns':finished['validLearnerTurnCount'],'humanAudio':'PASS' if wavs else 'NOT TESTED','userId':user,'sessionId':id}))
if __name__=='__main__':
    try:main()
    except Exception as e:print('BLOCKED/FAIL:',str(e));sys.exit(1)
