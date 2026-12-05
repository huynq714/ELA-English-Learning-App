"""Small supervised acoustic-category head. Never a pronunciation percentage.

Frozen pinned WavLM features; labels are expert-perceived IH/IY/OTHER.
The expected word/phone is deliberately not a classifier feature.
"""
import functools
import json
import math
from pathlib import Path

import numpy as np
from phoneme_head_data import VOWELS, OUT
from evaluate_expert_labels import PHONES
from poc_e2e_gop import REVISION, file_sha

LABELS = ['IH','IY','OTHER']
PHONE_ORDER = sorted(PHONES)
VERSION = 'wavlm-acoustic-vowel-ridge-v1'


@functools.lru_cache(maxsize=1)
def projection(width):
    return np.random.default_rng(20261204).normal(0,1/math.sqrt(width),(width,64)).astype('float32')


def features(engine, samples):
    """Same audio-only feature extraction during training and deployment."""
    torch=engine.torch
    inputs=engine.processor(samples,sampling_rate=16000,return_tensors='pt',return_attention_mask=True)
    with torch.inference_mode():
        output=engine.model.ctc_model(**inputs,output_hidden_states=True)
    logits=output.logits[0]
    hidden=output.hidden_states[-1][0]
    ids=engine.processor.tokenizer.convert_tokens_to_ids(PHONE_ORDER)
    if engine.processor.tokenizer.convert_ids_to_tokens(ids)!=PHONE_ORDER:
        raise ValueError('Pinned acoustic phone mapping mismatch')
    probabilities=torch.softmax(logits,-1)
    vowel_ids=engine.processor.tokenizer.convert_tokens_to_ids(sorted(VOWELS))
    mass=probabilities[:,vowel_ids].sum(-1)
    peak=int(mass.argmax())
    start,end=max(0,peak-2),min(len(mass),peak+3)
    weights=mass[start:end]+1e-9;weights=weights/weights.sum()
    embedding=(hidden[start:end]*weights[:,None]).sum(0).cpu().numpy()
    acoustic=(probabilities[start:end][:,ids]*weights[:,None]).sum(0).cpu().numpy()
    vector=np.concatenate([embedding@projection(len(embedding)),acoustic]).astype('float64')
    tokens=torch.unique_consecutive(logits.argmax(-1)).cpu().tolist()
    decoded=[engine.processor.tokenizer.convert_ids_to_tokens(i) for i in tokens if i!=engine.model.blank_id]
    decoded=[p for p in decoded if p in PHONES]
    result=dict(x=vector.tolist(),greedy_phones=decoded,
                vowel_peak_frame=peak,pooled_frames=[start,end],max_vowel_posterior=float(mass.max()))
    if not np.isfinite(vector).all():
        raise ValueError('Nonfinite acoustic features')
    del inputs,output,logits,hidden,probabilities
    return result


def fit(rows,kind='linear'):
    rows=[r for r in rows if r['features'].get('valid',True)]
    x=np.asarray([r['features']['x'] for r in rows],dtype='float64')
    y=np.asarray([LABELS.index(r['label']) for r in rows])
    if set(y)!={0,1,2}:
        raise ValueError('All three heard-phone classes required')
    mean=x.mean(0);scale=np.maximum(x.std(0),1e-3)
    design=np.column_stack([(x-mean)/scale,np.ones(len(x))])
    target=np.eye(3)[y]
    # Class-balanced ridge, fixed strength; no hyperparameter search on holdout.
    counts=np.bincount(y,minlength=3)
    weights=len(y)/(3*counts[y])
    penalty=np.eye(design.shape[1]);penalty[-1,-1]=0
    if kind=='linear':
        coefficients=np.linalg.solve(design.T@(weights[:,None]*design)+penalty,
                                     design.T@(weights[:,None]*target))
        parameters=dict(coefficients=coefficients.tolist())
    elif kind=='rbf':
        normalized=(x-mean)/scale
        squared=np.maximum((normalized**2).sum(1)[:,None]+(normalized**2).sum(1)[None,:]-2*normalized@normalized.T,0)
        kernel=np.exp(-squared/x.shape[1])
        coefficients=np.linalg.solve(kernel+np.diag(1/weights),target)
        parameters=dict(training_vectors=normalized.tolist(),coefficients=coefficients.tolist(),gamma=1/x.shape[1])
    else:raise ValueError('Unknown frozen head candidate')
    return dict(version=VERSION,kind=kind,backbone_revision=REVISION,labels=LABELS,
                feature_order=PHONE_ORDER,projection_seed=20261204,
                mean=mean.tolist(),scale=scale.tolist(),**parameters,
                fit_kind='class-balanced linear/RBF ridge one-hot regression, lambda=1; not probabilities',
                threshold=None,accepted=False)


def prediction(head,vector):
    normalized=(np.asarray(vector)-np.asarray(head['mean']))/np.asarray(head['scale'])
    if head.get('kind','linear')=='linear':
        scores=np.append(normalized,1)@np.asarray(head['coefficients'])
    else:
        training=np.asarray(head['training_vectors'])
        kernel=np.exp(-head['gamma']*np.sum((training-normalized)**2,axis=1))
        scores=kernel@np.asarray(head['coefficients'])
    if not np.isfinite(scores).all():
        raise ValueError('Invalid classifier output')
    order=np.argsort(scores)
    return LABELS[int(order[-1])],float(scores[order[-1]]-scores[order[-2]])


def summarize(head, rows, threshold):
    results=[]
    for row in rows:
        predicted,margin=prediction(head,row['features']['x']) if row['features'].get('valid',True) else ('OTHER',0.0)
        accepted=predicted!='OTHER' and margin>=threshold
        results.append(dict(label=row['label'],predicted=predicted,margin=margin,accepted=accepted,
                            speaker=row['speaker'],natural_error=row.get('natural_error',False),
                            canonical=row['events'][row['target_index']]['canonical']))
    target=[r for r in results if r['label']!='OTHER']
    accepted=[r for r in results if r['accepted']]
    other=[r for r in results if r['label']=='OTHER']
    natural=[r for r in results if r['natural_error']]
    per_class={}
    for label in ['IH','IY']:
        actual=[r for r in target if r['label']==label]
        heard=[r for r in accepted if r['predicted']==label]
        per_class[label]=dict(count=len(actual),accepted=sum(r['accepted'] for r in actual),
            coverage=sum(r['accepted'] for r in actual)/len(actual) if actual else 0,
            wrong_accepted=sum(r['accepted'] and r['predicted']!=label for r in actual),
            wrong_accepted_rate=sum(r['accepted'] and r['predicted']!=label for r in actual)/len(actual) if actual else 1,
            precision=sum(r['label']==label for r in heard)/len(heard) if heard else 0)
    return dict(cases=len(rows),speakers=len({r['speaker'] for r in rows}),by_class=per_class,
        correct_accepted=sum(r['label']==r['predicted'] for r in accepted),accepted=len(accepted),
        other_count=len(other),other_false_accept=sum(r['accepted'] for r in other),
        other_false_accept_rate=sum(r['accepted'] for r in other)/len(other) if other else 1,
        natural_errors=len(natural),natural_error_speakers=len({r['speaker'] for r in natural}),
        natural_errors_missed=sum(r['accepted'] and r['predicted']==r['canonical'] for r in natural),
        natural_errors_withheld=sum(not r['accepted'] for r in natural),
        results=results)


def identification_gate(summary, minimum=20):
    return (all(m['count']>=minimum and m['precision']>=.95 and m['coverage']>=.80 and m['wrong_accepted_rate']<=.10
                for m in summary['by_class'].values())
            and summary['other_count']>=minimum and summary['other_false_accept_rate']<=.05)


def train_and_freeze(records, data_sha):
    train=[r for r in records if r['split']=='train']
    calibration=[r for r in records if r['split']=='calibration']
    eligible=[];diagnostics=[]
    for kind in ['linear','rbf']:
        head=fit(train,kind)
        margins=sorted({0.0}|{prediction(head,r['features']['x'])[1] for r in calibration if r['features'].get('valid',True)})
        diagnostics.append(dict(kind=kind,unfiltered=summarize(head,calibration,0)))
        for threshold in margins:
            summary=summarize(head,calibration,threshold)
            if identification_gate(summary):
                eligible.append((summary['correct_accepted'],kind=='linear',-threshold,head,threshold,summary))
    if not eligible:
        return head,dict(development='FAIL',reason='No calibration threshold meets frozen precision/coverage/OTHER gates',
                         candidate_diagnostics=diagnostics)
    _,_,_,head,threshold,summary=max(eligible,key=lambda r:(r[0],r[1],r[2]))
    head.update(threshold=threshold,data_manifest_sha256=data_sha)
    return head,dict(development='PASS',calibration=summary,threshold=threshold,
                     limit='A category decision margin, never pronunciation accuracy or a 0–100 grade.')


def word_context(phones):
    return len(phones)==3 and phones[0]=='SH' and phones[-1]=='P' and phones[1] in VOWELS


def feedback(head, feature, word):
    if word not in ('ship','sheep') or not head.get('accepted'):
        return dict(status='UNASSESSABLE',reason='Phân tích âm vị chưa được kiểm chứng.')
    if not word_context(feature['greedy_phones']):
        return dict(status='UNASSESSABLE',reason='Chưa xác nhận được từ ship hoặc sheep. Hãy thu lại.')
    label,margin=prediction(head,feature['x'])
    if label=='OTHER' or margin<head['threshold']:
        return dict(status='UNASSESSABLE',reason='Nguyên âm chưa rõ. Nghe mẫu và thu lại.')
    expected='IH' if word=='ship' else 'IY'
    return dict(status='REFERENCE',analysisKind='TARGET_PHONEME',targetWord=word,
        targetPhoneme='ɪ' if expected=='IH' else 'iː',heardPhoneme='ɪ' if label=='IH' else 'iː',
        decision='MATCH' if label==expected else 'MISMATCH',
        notice='Nhận diện âm vị tham khảo; chưa xét hoàn thành hoặc chấm điểm 0–100.')
