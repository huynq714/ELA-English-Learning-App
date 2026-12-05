"""Real loopback HTTP checks; not Spring JWT or iPhone E2E."""
import base64
import argparse
from concurrent.futures import ThreadPoolExecutor
import http.client
import io
import json
from pathlib import Path
import urllib.request
import urllib.error
import numpy as np
import soundfile as sf
from poc_e2e_gop import ROOT,FOLDER

def call(raw,word):
    request=urllib.request.Request('http://127.0.0.1:8091/assess',data=json.dumps(dict(
        targetText=word,audioBase64=base64.b64encode(raw).decode())).encode(),headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(request,timeout=110) as response:return response.status,json.load(response)
    except urllib.error.HTTPError as error:return error.code,json.load(error)

def wav(samples):
    stream=io.BytesIO();sf.write(stream,samples,16000,format='WAV');return stream.getvalue()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=FOLDER/'demo-http-results.json')
    args=parser.parse_args()
    fixtures=ROOT/'.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
    rows=[]
    for word in ['ship','sheep','day','they']:
        status,result=call((fixtures/(word+'.wav')).read_bytes(),word)
        rows.append(dict(case=word,http=status,result=result))
    for name,raw in [('silence',wav(np.zeros(16000))),('noise',wav(np.random.default_rng(7).normal(0,.03,16000))),('corrupt',b'bad')]:
        status,result=call(raw,'ship');rows.append(dict(case=name,http=status,result=result))
    status,result=call((fixtures/'ship.wav').read_bytes(),'fish');rows.append(dict(case='unsupported',http=status,result=result))
    connection=http.client.HTTPConnection('127.0.0.1',8091,timeout=10)
    connection.putrequest('POST','/assess');connection.putheader('Content-Length',20*1024**2);connection.endheaders()
    response=connection.getresponse();rows.append(dict(case='oversize-header',http=response.status));response.read();connection.close()
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs=[pool.submit(call,(fixtures/'ship.wav').read_bytes(),'ship') for _ in range(2)]
        concurrent=[job.result()[0] for job in jobs]
    report=dict(scope='Actual Python HTTP, not JWT E2E',rows=rows,concurrentStatus=concurrent)
    args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({row['case']:(row['http'],row.get('result',{}).get('status')) for row in rows}))
    assert all(row['http']==200 and row['result']['status']=='REFERENCE' for row in rows[:4])
    assert all(row['result']['status']=='UNASSESSABLE' for row in rows if row['case'] in ['silence','noise','corrupt'])
    assert rows[-2]['http']==422 and rows[-1]['http']==413
    assert sorted(concurrent)==[200,503]
    assert all('score' not in row.get('result',{}) and 'pass' not in row.get('result',{}) for row in rows)
    for row in rows:
        if row.get('result',{}).get('status')=='REFERENCE':
            result=row['result']
            assert result['rawScale']=='MODEL_0_2'
            assert 0<=result['targetRawScore']<=2 and 0<=result['competingRawScore']<=2
            assert abs(result['targetRawScore']-result['competingRawScore']-result['margin'])<1e-6

if __name__=='__main__':main()
