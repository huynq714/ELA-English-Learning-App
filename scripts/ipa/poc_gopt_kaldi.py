"""Pinned GOPT/Kaldi research artifacts. Never enables application scoring."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import re
import shutil
import statistics
import subprocess
import sys
import tarfile
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.artifacts/gopt-kaldi-review'
DOWNLOADS = {
    'chain.tar.gz': ('https://kaldi-asr.org/models/13/0013_librispeech_v1_chain.tar.gz', 214046656),
    'extractor.tar.gz': ('https://kaldi-asr.org/models/13/0013_librispeech_v1_extractor.tar.gz', 19121926),
    'author-data.zip': ('https://www.dropbox.com/s/zc6o1d8rqq28vci/data.zip?dl=1', 167376599),
}


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(4*1024**2), b''):
            h.update(chunk)
    return h.hexdigest()


def safe_member(name):
    return not name.startswith(('/', '\\')) and '..' not in name.replace('\\', '/').split('/') and ':' not in name


def validate_feature_contract(features, pure_ids):
    """Check the published training feature semantics, not just array dimensions."""
    import numpy as np
    values=np.asarray(features)
    if values.ndim!=2 or values.shape!=(len(pure_ids),84) or not np.isfinite(values).all():
        raise ValueError('Expected finite 84-dimensional actual GOP vectors')
    if not np.allclose(values[:,:3],-10,atol=2e-5):
        raise ValueError('Reserved EPS/SIL/SPN columns must match skip-phones-string=0:1:2')
    for row,phone in zip(values,pure_ids):
        if not 3<=phone<=41:raise ValueError('Not a canonical training pure-phone ID')
        expected=row[phone]-row[:42]
        if not np.allclose(row[42:],expected,atol=2e-5):
            raise ValueError('LPR block does not match canonical LPP minus candidate LPP')


def download(asset=None):
    import msvcrt
    if asset is None:
        for name in DOWNLOADS:
            download(name)
        return
    if shutil.disk_usage(ROOT).free < 3*1024**3:
        raise RuntimeError('Need 3 GiB workspace reserve')
    lock = (OUT/((asset or 'all')+'.download.lock')).open('a+b'); lock.seek(0)
    msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
    records = {}
    for name, (url, size) in DOWNLOADS.items():
        if asset and name != asset:
            continue
        path = OUT/name
        if path.exists() and path.stat().st_size > size:
            raise ValueError('Oversized existing archive retained: '+name)
        if not path.exists() or path.stat().st_size < size:
            print('Downloading/resuming '+name, flush=True)
            subprocess.run(['curl.exe','--fail','--location','--silent','--show-error','--continue-at','-',
                '--retry','2','--max-time','1800','--output',str(path),url], check=True)
        if path.stat().st_size != size:
            raise ValueError('Archive size mismatch: '+name)
        if name.endswith('.gz'):
            with gzip.open(path, 'rb') as stream:
                while stream.read(4*1024**2):
                    pass  # Complete read verifies gzip trailer CRC.
        elif not zipfile.is_zipfile(path):
            raise ValueError('Not a ZIP archive')
        records[name] = dict(url=url,bytes=size,sha256=digest(path),
            integrity='TLS + exact advertised length + archive CRC; local SHA256, no publisher SHA256 advertised')
        print('Archive integrity checked '+name, flush=True)
    (OUT/((asset or 'all')+'.provenance.json')).write_text(json.dumps(records,indent=2),encoding='utf-8')


def inspect(asset=None):
    inventory = {}
    for name in ('chain.tar.gz','extractor.tar.gz'):
        if asset and name != asset:
            continue
        with tarfile.open(OUT/name, 'r:gz') as archive:
            members=archive.getmembers()
            if any(not safe_member(m.name) for m in members):
                raise ValueError('Unsafe tar member')
            inventory[name]=[dict(name=m.name,size=m.size,type=m.type.decode(errors='replace')) for m in members]
            print(name, 'regular file MiB',round(sum(m.size for m in members if m.isfile())/1024**2,2))
            print('\n'.join(m.name for m in members if m.isfile() and
                any(x in m.name for x in ['final.mdl','final.ie','final.dubm','phones.txt','words.txt','L.fst','README','LICENSE','conf/'])))
    if asset and asset != 'author-data.zip':
        (OUT/(asset+'.inventory.json')).write_text(json.dumps(inventory,indent=2),encoding='utf-8')
        return
    with zipfile.ZipFile(OUT/'author-data.zip') as archive:
        members=archive.infolist()
        if any(not safe_member(m.filename) for m in members):
            raise ValueError('Unsafe ZIP member')
        inventory['author-data.zip']=[dict(name=m.filename,size=m.file_size) for m in members]
        print('Data total unpacked MiB',round(sum(m.file_size for m in members)/1024**2,2))
        print('\n'.join(m.filename for m in members if 'librispeech' in m.filename and not m.is_dir()))
    (OUT/'archive-inventory.json').write_text(json.dumps(inventory,indent=2),encoding='utf-8')


def head_benchmark():
    """Authentic author features only; explicitly not raw-WAV end-to-end."""
    import msvcrt
    import importlib.util
    import numpy as np
    import torch
    lock=(ROOT/'.artifacts/e2e-gop-review/lowmem.lock').open('a+b');lock.seek(0)
    msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
    tree=json.loads((OUT/'gopt-tree.json').read_bytes())
    blobs={x['path']:x for x in tree['tree'] if x['type']=='blob'}
    for name in ['src/models/gopt.py','pretrained_models/gopt_librispeech/best_audio_model.pth']:
        data=(OUT/'gopt'/name).read_bytes()
        if hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()!=blobs[name]['sha']:
            raise ValueError('Pinned source/checkpoint identity failed')
    torch.set_num_threads(2);torch.set_num_interop_threads(1);torch.set_grad_enabled(False)
    spec=importlib.util.spec_from_file_location('ela_pinned_gopt',OUT/'gopt/src/models/gopt.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    model=torch.nn.DataParallel(module.GOPT(embed_dim=24,num_heads=1,depth=3,input_dim=84))
    state=torch.load(OUT/'gopt/pretrained_models/gopt_librispeech/best_audio_model.pth',map_location='cpu',weights_only=True)
    model.load_state_dict(state,strict=True);model.eval();model.requires_grad_(False);del state
    base=OUT/'author-data'
    required=['raw_kaldi_gop/librispeech/tr_labels_phn.csv','raw_kaldi_gop/librispeech/tr_keys_phn.csv',
        'raw_kaldi_gop/librispeech/te_keys_phn.csv','seq_data_librispeech/te_feat.npy',
        'seq_data_librispeech/te_label_phn.npy','seq_data_librispeech/te_label_word.npy']
    with zipfile.ZipFile(OUT/'author-data.zip') as archive:
        for name in required:
            path=base/name;path.parent.mkdir(parents=True,exist_ok=True)
            if not path.exists():
                with archive.open(name) as src,path.open('wb') as dst:shutil.copyfileobj(src,dst,1024**2)
    training=np.loadtxt(base/required[0],delimiter=',',dtype=str)
    mapping={}
    for phone in training[:,0]:
        if phone not in mapping:mapping[phone]=len(mapping)
    if len(mapping)!=39:raise ValueError('Expected frozen training 39-phone embedding dictionary')
    gold=json.loads((ROOT/'.artifacts/speechocean762-test/resource/scores.json').read_bytes())
    official_test={line.split()[0] for line in (ROOT/'.artifacts/speechocean762-test/test/text').read_text().splitlines()}
    speakers={parts[0]:parts[1] for line in (ROOT/'.artifacts/speechocean762-test/test/utt2spk').read_text().splitlines() if (parts:=line.split())}
    train_keys=(base/'raw_kaldi_gop/librispeech/tr_keys_phn.csv').read_text().splitlines()
    pure_to_phone={}
    for key,label in zip(train_keys,training):
        uid,index=key.split('.');reference=[p for w in gold[uid]['words'] for p in w['phones']]
        canonical=reference[int(index)].rstrip('012')
        prior=pure_to_phone.setdefault(int(float(label[0])),canonical)
        if prior!=canonical:raise ValueError('Author training phone IDs conflict with gold identities')
    canonical_mapping={pure_to_phone[int(float(k))]:v for k,v in mapping.items()}
    (OUT/'frozen-phone-mapping.json').write_text(json.dumps(dict(author_training_dictionary=mapping,
        pure_phone_id_to_arpabet=pure_to_phone,arpabet_to_embedding_id=canonical_mapping),indent=2),encoding='utf-8')
    keys=(base/'raw_kaldi_gop/librispeech/te_keys_phn.csv').read_text().splitlines()
    order=[]
    for key in keys:
        uid=key.split('.')[0]
        if not order or uid!=order[-1]:order.append(uid)
    if len(order)!=2500 or set(order)!=official_test or len(set(order))!=2500:
        raise ValueError('Author rows do not match official test split exactly')
    features=np.load(base/'seq_data_librispeech/te_feat.npy',mmap_mode='r',allow_pickle=False)
    labels=np.load(base/'seq_data_librispeech/te_label_phn.npy',mmap_mode='r',allow_pickle=False)
    words=np.load(base/'seq_data_librispeech/te_label_word.npy',mmap_mode='r',allow_pickle=False)
    records=[];phone_preds=[];phone_gold=[];word_preds=[];word_gold=[];times=[]
    for i,uid in enumerate(order):
        source=gold[uid];canonical=[p.rstrip('012') for w in source['words'] for p in w['phones']]
        n=len(canonical)
        if not np.array_equal(labels[i,:n,0],np.array([canonical_mapping[p] for p in canonical])):
            raise ValueError('Gold canonical identity/order mismatch: '+uid)
        if np.any(labels[i,n:,0]!=-1):raise ValueError('Invalid padding')
        x=np.zeros((50,84),dtype=np.float32)
        if np.any(features[i,:n,0]==0):raise ValueError('Unexpected zero first feature on valid token')
        x[:n]=(features[i,:n]-3.203)/4.045
        begin=time.perf_counter()
        with torch.inference_mode():output=model(torch.from_numpy(x)[None],torch.from_numpy(np.array(labels[i,:,0],copy=True))[None])
        times.append(time.perf_counter()-begin)
        pp=output[5][0,:n,0].tolist();wp=output[6][0,:n,0].tolist()
        expected_phones=[s for w in source['words'] for s in w['phones-accuracy']]
        # Verify actual archived labels against the original experts, including zero/deletion grades.
        if not np.allclose(labels[i,:n,1],expected_phones,atol=.011):
            raise ValueError('Author/original expert phone labels mismatch: '+uid)
        perword=[];offset=0
        for index,word in enumerate(source['words']):
            count=len(word['phones']);pred=float(np.mean(wp[offset:offset+count]))*50
            if not np.allclose(words[i,offset:offset+count,0],word['accuracy'],atol=.011):
                raise ValueError('Original expert word label mismatch')
            perword.append(dict(word=word['text'],predicted_grade_0_100=pred,expert_grade_0_100=word['accuracy']*10))
            word_preds.append(pred);word_gold.append(word['accuracy']*10);offset+=count
        phone_preds.extend(pp);phone_gold.extend(expected_phones)
        records.append(dict(utterance_id=uid,speaker=speakers[uid],canonical=canonical,
            phone_raw_0_2=pp,expert_phone_0_2=expected_phones,words=perword,seconds=times[-1]))
    p=np.array(word_preds);y=np.array(word_gold)
    result=dict(scope='GOPT head on authentic author Kaldi GOP features; NOT raw-WAV inference or independent validation',
        source_commit=tree['commit'],utterances=len(records),speakers=len({r['speaker'] for r in records}),words=len(p),phones=len(phone_preds),
        metrics=dict(word_mae_0_100=float(np.mean(np.abs(p-y))),word_pearson=float(np.corrcoef(p,y)[0,1]),
            phone_mae_0_2=float(np.mean(np.abs(np.array(phone_preds)-np.array(phone_gold)))),
            phone_pearson=float(np.corrcoef(phone_preds,phone_gold)[0,1]),
            false_accept_count=int(np.sum((p>=80)&(y<80))),expert_below80=int(np.sum(y<80)),
            false_reject_count=int(np.sum((p<80)&(y>=80))),expert_atleast80=int(np.sum(y>=80)),
            out_of_range_word_predictions=int(np.sum((p<0)|(p>100))),median_forward_seconds=statistics.median(times)),
        application_scoring_enabled=False,records=records)
    (OUT/'head-benchmark.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps({k:v for k,v in result.items() if k!='records'}))
    lock.close()


def prepare_wav():
    import numpy as np
    import soundfile as sf
    from scipy.signal import resample_poly
    from math import gcd
    for name in ['chain.tar.gz','extractor.tar.gz']:
        if not (OUT/(name+'.provenance.json')).exists():raise RuntimeError('Archive not integrity checked: '+name)
        with tarfile.open(OUT/name,'r:gz') as archive:
            members=archive.getmembers()
            for member in members:
                if not safe_member(member.name):raise ValueError('Unsafe archive path')
                folder='chain' if name.startswith('chain') else 'extractor'
                base=Path(member.name).name
                keep=(folder=='chain' and member.name.startswith('exp/chain_cleaned/tdnn_1d_sp/')
                    and base in ['phones.txt','tree','final.mdl','cmvn_opts','frame_subsampling_factor'])
                keep=keep or (folder=='extractor' and member.isfile())
                if keep and member.isfile():
                    target=OUT/'acoustic'/folder/base;target.parent.mkdir(parents=True,exist_ok=True)
                    if not target.exists():
                        with archive.extractfile(member) as src,target.open('wb') as dst:shutil.copyfileobj(src,dst,1024**2)
    ie=OUT/'acoustic/extractor/final.ie'
    if not ie.exists():shutil.copyfile(OUT/'acoustic/extractor/10.ie',ie)
    table={line.split()[0]:int(line.split()[1]) for line in (OUT/'acoustic/chain/phones.txt').read_text().splitlines()}
    pure={};phone_map=[]
    for symbol,index in sorted(table.items(),key=lambda x:x[1]):
        if '#' in symbol:continue
        stripped=re.sub(r'\d','',re.sub(r'_[BIES]','',symbol))
        if stripped not in pure:pure[stripped]=len(pure)
        if index:phone_map.append(f'{index} {pure[stripped]}')
    expected=json.loads((OUT/'frozen-phone-mapping.json').read_bytes())['pure_phone_id_to_arpabet']
    if any(pure.get(symbol)!=int(index) for index,symbol in expected.items()):
        raise ValueError('M13 pure-phone ordering differs from published GOPT features')
    raw=OUT/'raw-wav';raw.mkdir(exist_ok=True)
    (raw/'phone-map.int').write_text('\n'.join(phone_map)+'\n',encoding='utf-8')
    disambig=sorted(index for symbol,index in table.items() if symbol.startswith('#'))
    if not disambig:raise ValueError('Model has no disambiguation symbols')
    (raw/'disambig.int').write_text('\n'.join(map(str,disambig))+'\n',encoding='utf-8')
    fixture_dir=ROOT/'.artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4'
    canonical={'ship':['SH','IH1','P'],'sheep':['SH','IY1','P'],'day':['D','EY1'],'they':['DH','EY1'],
               'rice':['R','AY1','S'],'lice':['L','AY1','S']}
    sources={w:fixture_dir/(w+'.wav') for w in ['ship','sheep','day','they']}
    sources['rice']=ROOT/'.artifacts/ipa-v2-scoring-fixtures/rice.ogg'
    cases=[];base_wavs={}
    for spoken,other in [('ship','sheep'),('sheep','ship'),('day','they'),('they','day'),('rice','lice')]:
        for target in [spoken,other]:
            uid='h_'+spoken+'_'+target
            cases.append(dict(uid=uid,base='human_'+spoken,spoken=spoken,target=target,
                words=[dict(text=target,phones=canonical[target])],kind='human_word_label'))
        base_wavs['human_'+spoken]=sources[spoken]
    # Five fixed official test utterances span the expert accuracy distribution.
    gold=json.loads((ROOT/'.artifacts/speechocean762-test/resource/scores.json').read_bytes())
    spk={p[0]:p[1] for line in (ROOT/'.artifacts/speechocean762-test/test/utt2spk').read_text().splitlines() if (p:=line.split())}
    ordered=sorted(spk,key=lambda uid:(gold[uid]['accuracy'],uid))
    for index in [0,len(ordered)//4,len(ordered)//2,3*len(ordered)//4,len(ordered)-1]:
        uid=ordered[index];base='expert_'+uid
        base_wavs[base]=ROOT/'.artifacts/speechocean762-test/WAVE'/('SPEAKER'+spk[uid])/(uid+'.WAV')
        cases.append(dict(uid=base,base=base,spoken=gold[uid]['text'],target=gold[uid]['text'],
            words=gold[uid]['words'],kind='expert_sentence_diagnostic',utterance_id=uid))
    for name in ['silence','noise']:
        path=raw/(name+'.wav')
        signal=np.zeros(16000,dtype='float32') if name=='silence' else np.random.default_rng(20261128).normal(0,.08,16000).astype('float32')
        sf.write(path,signal,16000,subtype='PCM_16');base_wavs[name]=path
        cases.append(dict(uid=name,base=name,spoken=name,target='ship',words=[dict(text='ship',phones=canonical['ship'])],kind='synthetic_invalid_input_control'))
    (raw/'corrupt.wav').write_bytes(b'not audio')
    corruption=None
    try:sf.read(raw/'corrupt.wav')
    except Exception as e:corruption=type(e).__name__
    # A short whitespace-free symlink path is created in the owned WSL prefix.
    linux_root='/home/acer/.local/share/ela-gopt-poc-20261128/work'
    wav_lines=[];provenance={}
    for name,source in base_wavs.items():
        values,rate=sf.read(source,dtype='float32',always_2d=True);values=values.mean(1)
        if rate!=16000:
            divisor=gcd(rate,16000);values=resample_poly(values,16000//divisor,rate//divisor)
        target=raw/(name+'-16k.wav');sf.write(target,values,16000,subtype='PCM_16')
        provenance[name]=dict(source=str(source),sha256=digest(source),prepared_sha256=digest(target),samples=len(values))
        wav_lines.append(name+' '+linux_root+'/raw-wav/'+target.name)
    (raw/'wav.scp').write_text('\n'.join(sorted(wav_lines))+'\n',encoding='utf-8')
    (raw/'spk2utt').write_text('\n'.join(f'{name} {name}' for name in sorted(base_wavs))+'\n',encoding='utf-8')
    word_ids={word:i+1 for i,word in enumerate(sorted({w['text'] for c in cases for w in c['words']}))}
    text=[];phone_text=[]
    for case in cases:
        text.append(case['uid']+' '+' '.join(str(word_ids[w['text']]) for w in case['words']))
        for i,word in enumerate(case['words']):
            seq=[]
            for j,phone in enumerate(word['phones']):
                suffix='_S' if len(word['phones'])==1 else '_B' if j==0 else '_E' if j==len(word['phones'])-1 else '_I'
                symbol=phone+suffix
                if symbol not in table:raise ValueError('Missing canonical HMM phone: '+symbol)
                seq.append(table[symbol])
            phone_text.append(case['uid']+'.'+str(i)+' '+' '.join(map(str,seq)))
    (raw/'text.int').write_text('\n'.join(text)+'\n',encoding='utf-8')
    (raw/'text-phone.int').write_text('\n'.join(phone_text)+'\n',encoding='utf-8')
    (raw/'manifest.json').write_text(json.dumps(dict(cases=cases,sources=provenance,corrupt_rejected=corruption,
        note='Real source audio and synthetic invalid-input controls; no generated speech'),indent=2),encoding='utf-8')
    print('Prepared',len(base_wavs),'source clips;',len(cases),'canonical hypotheses')


def alias_posteriors():
    import kaldiio
    raw=OUT/'raw-wav';manifest=json.loads((raw/'manifest.json').read_bytes())
    posteriors=dict(kaldiio.load_ark(str(raw/'posteriors.ark')))
    with kaldiio.WriteHelper('ark:'+str(raw/'hyp-posteriors.ark')) as write:
        for case in manifest['cases']:write(case['uid'],posteriors[case['base']])
    print('Aliased actual NN posterior matrices; competing hypotheses share identical acoustic evidence')


def raw_scores():
    import msvcrt
    import importlib.util
    import numpy as np
    import torch
    import kaldiio
    lock=(ROOT/'.artifacts/e2e-gop-review/lowmem.lock').open('a+b');lock.seek(0)
    msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
    tree=json.loads((OUT/'gopt-tree.json').read_bytes())
    blobs={x['path']:x for x in tree['tree'] if x['type']=='blob'}
    for name in ['src/models/gopt.py','pretrained_models/gopt_librispeech/best_audio_model.pth']:
        data=(OUT/'gopt'/name).read_bytes()
        if hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()!=blobs[name]['sha']:
            raise ValueError('Pinned model identity failed')
    torch.set_num_threads(2);torch.set_num_interop_threads(1);torch.set_grad_enabled(False)
    spec=importlib.util.spec_from_file_location('ela_pinned_gopt',OUT/'gopt/src/models/gopt.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    model=torch.nn.DataParallel(module.GOPT(embed_dim=24,num_heads=1,depth=3,input_dim=84))
    model.load_state_dict(torch.load(OUT/'gopt/pretrained_models/gopt_librispeech/best_audio_model.pth',
                                    map_location='cpu',weights_only=True),strict=True)
    model.eval();model.requires_grad_(False)
    raw=OUT/'raw-wav';manifest=json.loads((raw/'manifest.json').read_bytes())
    mapping=json.loads((OUT/'frozen-phone-mapping.json').read_bytes())
    groups={}
    for key,vector in kaldiio.load_ark(str(raw/'features.ark')):
        uid,index=key.rsplit('.',1);pure_id=int(vector[0])
        if str(pure_id) not in mapping['pure_phone_id_to_arpabet']:continue  # actual optional SIL/SPN
        groups.setdefault(uid,[]).append((int(index),pure_id,vector[1:]))
    result=dict(scope='Actual WAV -> MFCC -> online ivector -> M13 default chain output -> forced alignment -> compute-gop -> fixed GOPT head',
        raw_gop_features='matching published training feature convention; never treated as pronunciation percentages',
        model_commit=tree['commit'],application_scoring_enabled=False,records=[])
    for case in manifest['cases']:
        ordered=sorted(groups.get(case['uid'],[]))
        canonical=[p.rstrip('012') for w in case['words'] for p in w['phones']]
        observed=[mapping['pure_phone_id_to_arpabet'][str(row[1])] for row in ordered]
        if observed!=canonical:raise ValueError('Actual GOP phone identity/order mismatch: '+case['uid'])
        n=len(canonical)
        if not 1<=n<=50:raise ValueError('Unsupported length')
        features=np.stack([row[2] for row in ordered]).astype('float32')
        if features.shape!=(n,84) or not np.isfinite(features).all():raise ValueError('Invalid real GOP features')
        validate_feature_contract(features,[row[1] for row in ordered])
        x=np.zeros((50,84),dtype='float32');x[:n]=(features-3.203)/4.045
        ids=np.full(50,-1,dtype='int64');ids[:n]=[mapping['arpabet_to_embedding_id'][p] for p in canonical]
        begin=time.perf_counter()
        with torch.inference_mode():out=model(torch.from_numpy(x)[None],torch.from_numpy(ids)[None])
        phone=out[5][0,:n,0].tolist();word=out[6][0,:n,0].tolist()
        rows=[];offset=0
        for reference in case['words']:
            size=len(reference['phones']);grade=float(np.mean(word[offset:offset+size]))*50
            if not np.isfinite(grade):raise ValueError('Nonfinite word prediction')
            rows.append(dict(word=reference['text'],raw_predicted_expert_grade=grade,
                score_for_display=None,reason='Research-only, quality gates not passed',
                out_of_range=not 0<=grade<=100,
                expert_grade=reference['accuracy']*10 if 'accuracy' in reference else None))
            offset+=size
        result['records'].append(dict(**case,canonical=canonical,embedding_ids=ids[:n].tolist(),
            features=features.tolist(),phone_raw_0_2=phone,word_predictions=rows,
            head_forward_seconds=time.perf_counter()-begin))
    summary=[]
    for row in result['records']:
        summary.append(dict(uid=row['uid'],kind=row['kind'],spoken=row['spoken'],target=row['target'],
            raw_word_predictions=[w['raw_predicted_expert_grade'] for w in row['word_predictions']]))
    result['corrupt_rejected']=manifest['corrupt_rejected']
    (OUT/'raw-wav-results.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps(summary))
    lock.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('stage',choices=['download','inspect','head','prepare-wav','alias','raw-score'])
    parser.add_argument('--asset',choices=list(DOWNLOADS))
    args=parser.parse_args()
    if args.stage=='download':download(args.asset)
    elif args.stage=='inspect':inspect(args.asset)
    elif args.stage=='head':head_benchmark()
    elif args.stage=='prepare-wav':prepare_wav()
    elif args.stage=='alias':alias_posteriors()
    else:raw_scores()
