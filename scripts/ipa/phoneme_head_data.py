"""Bounded local/public expert-labelled data for an acoustic IH/IY classifier.

No model downloads. Pinned L2-ARCTIC manual annotations, not ASR labels or TTS.
Windows curl uses the system TLS trust store; never disable certificate checks.
"""
import collections
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import threading
from concurrent.futures import ThreadPoolExecutor
import zipfile
import zlib

from poc_e2e_gop import ROOT, file_sha
from evaluate_expert_labels import RangeZip, words_from_grid, save_json

OUT = ROOT / '.artifacts/ipa-phoneme-head'
REVISION = 'cc02fd37197966e5de11ad737f7affd577c61992'
REPO = 'chikingsley/l2-arctic-release-v5.0'
TRAIN = ['MBMPS','NCC','NJS','SVBI','THV','TLV','TNI','TXHC','YBAA','YDCK','YKWK','ZHAA']
CALIBRATION = ['ABA','ASI','BWC','HJK','HQTV','PNV']
HOLDOUT = ['EBVS','ERMS','HKK','LXC','RRBI','SKA']
VOWELS = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
WEAK_WORDS = set('a an the he she we me be been his him her it is in if with this that these those'.split())
BUDGET = 512 * 1024**2


def download(url, target, maximum, byte_range=None):
    header = target.with_suffix('.headers')
    temporary = target.with_suffix('.partial')
    args = ['curl.exe','--fail','--silent','--show-error','--location','--proto','=https',
            '--proto-redir','=https','--connect-timeout','10','--max-time','60','--retry','1','--retry-all-errors','--retry-delay','2',
            '--max-filesize',str(maximum),'-D',str(header),'-o',str(temporary)]
    if byte_range:
        args += ['--range',f'{byte_range[0]}-{byte_range[1]}']
    result = subprocess.run(args+[url],capture_output=True,timeout=140)
    if result.returncode:
        raise RuntimeError(f'Bounded HTTPS download failed ({result.returncode}); partial file retained: {temporary.name}')
    if byte_range:
        start,end,total = byte_range
        ranges = re.findall(r'^content-range:\s*([^\r\n]+)',header.read_text(errors='replace'),re.I|re.M)
        if not ranges or ranges[-1].strip() != f'bytes {start}-{end}/{total}' or temporary.stat().st_size != end-start+1:
            raise ValueError('Server ignored/changed bounded byte range')
    temporary.replace(target)


class CachedZip(RangeZip):
    quota_lock=threading.Lock()
    reserved=0
    def fetch_range(self,start,end):
        path = self.cache/f'{start}-{end}.bin'
        if not path.exists():
            for old in ['ipa-expert-validation','ipa-calibration-v2']:
                previous=ROOT/'.artifacts'/old/'ranges'/self.cache.name/path.name
                if previous.exists() and previous.stat().st_size==end-start+1:
                    return previous.read_bytes()
            with self.quota_lock:
                used = sum(p.stat().st_size for p in (OUT/'ranges').glob('*/*.bin'))
                if used+self.reserved+end-start+1 > BUDGET or shutil.disk_usage(ROOT).free < 2*1024**3:
                    raise RuntimeError('Research download/disk budget reached; existing data retained')
                type(self).reserved+=end-start+1
            try:
                download(self.url+f'?range={start}-{end}',path,end-start+1,(start,end,self.size))
            finally:
                with self.quota_lock:type(self).reserved-=end-start+1
        data = path.read_bytes()
        if len(data) != end-start+1:
            raise ValueError('Invalid cached range')
        return data


def eligible(word):
    vowels = [(i,e) for i,e in enumerate(word['events']) if e['canonical'] in VOWELS]
    if len(vowels) != 1 or word['word'] in WEAK_WORDS:
        return None
    index, event = vowels[0]
    # Stressed, monosyllabic lexical vowel. Exclude ambiguous/deleted phones.
    if not re.search(r'[12]',event['raw'].split(',')[0]) or event['perceived'] not in VOWELS:
        return None
    if any(e['error'] for i,e in enumerate(word['events']) if i != index):
        return None
    label = event['perceived'] if event['perceived'] in ('IH','IY') else 'OTHER'
    natural_error = event['canonical'] in ('IH','IY') and event['perceived'] in ('IH','IY') and event['canonical'] != event['perceived']
    return dict(**word,target_index=index,label=label,natural_error=natural_error)


def select(candidates):
    selected, counts = [], collections.Counter()
    # Freeze label-aware case selection without looking at any model outputs.
    for row in sorted(candidates,key=lambda r:(not r['natural_error'],r['utterance'],r['start'])):
        key = 'natural_error' if row['natural_error'] else row['label']
        limit = 20 if key == 'natural_error' else 16
        if counts[key] >= limit:
            continue
        selected.append(row);counts[key] += 1
    return selected


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    manifest_path = OUT/'manifest.json'
    if manifest_path.exists():
        print('Frozen acoustic-head data manifest already exists; reusing.');return
    metadata = OUT/'pinned-files.json'
    if not metadata.exists():
        download(f'https://huggingface.co/api/datasets/{REPO}/tree/{REVISION}',metadata,2*1024**2)
    sizes = {r['path']:r['size'] for r in json.loads(metadata.read_text(encoding='utf-8'))}
    progress = OUT/'preparation-progress.json'
    manifest = json.loads(progress.read_text(encoding='utf-8')) if progress.exists() else dict(
        dataset='L2-ARCTIC v5.0',source='https://psi.engr.tamu.edu/l2-arctic-corpus/',repository=REPO,
        revision=REVISION,license='CC BY-NC 4.0; noncommercial research; evaluation audio never bundled',
        attribution='Zhao et al. (2018), Texas A&M / Iowa State',
        train_speakers=TRAIN,calibration_speakers=CALIBRATION,untouched_holdout_speakers=HOLDOUT,
        selection='All cached-source manual annotations in pinned archives; stressed single-vowel lexical words; max16/class/speaker plus20 true IH/IY substitutions; no model outputs.',
        coverage_gates=dict(holdout_IH=40,holdout_IY=40,natural_errors=20,natural_error_speakers=4),
        quality_gates=dict(min_precision=.95,min_coverage=.80,max_correct_false_error=.10,max_natural_error_miss=.10,max_other_false_accept=.05),
        classifier='Frozen WavLM acoustic features + small supervised head. Expected word/phone not a classifier feature. No 0–100 grade.',
        completed_speakers=[],records=[])
    license_path=OUT/'LICENSE'
    if not license_path.exists():
        shutil.copyfile(ROOT/'.artifacts/ipa-expert-validation/LICENSE',license_path)
    for split,speakers in [('train',TRAIN),('calibration',CALIBRATION),('holdout',HOLDOUT)]:
        for speaker in speakers:
            if speaker in manifest['completed_speakers']:
                continue
            local = OUT/speaker;local.mkdir(exist_ok=True)
            url=f'https://huggingface.co/datasets/{REPO}/resolve/{REVISION}/{speaker}.zip'
            remote=CachedZip(url,sizes[speaker+'.zip'],OUT/'ranges'/speaker)
            with zipfile.ZipFile(remote) as archive:
                names=archive.namelist();candidates=[]
                for grid in sorted(n for n in names if '/annotation/' in n and n.endswith('.TextGrid')):
                    data=archive.read(grid)
                    for word in words_from_grid(data.decode('utf-8-sig')):
                        row=eligible(word)
                        if row:
                            candidates.append(dict(**row,utterance=Path(grid).stem,grid=grid,
                                                   textgrid_sha256=hashlib.sha256(data).hexdigest()))
                selected=select(candidates)
                members={row['utterance']:next(n for n in names if '/wav/' in n and Path(n).stem==row['utterance'] and n.endswith('.wav')) for row in selected}
                blocks=set()
                for utterance,member in members.items():
                    path=local/Path(member).name
                    if path.exists():continue
                    info=archive.getinfo(member)
                    for old in ['ipa-expert-validation','ipa-calibration-v2']:
                        previous=ROOT/'.artifacts'/old/speaker/path.name
                        if previous.exists() and previous.stat().st_size==info.file_size:
                            data=previous.read_bytes()
                            if zlib.crc32(data)&0xffffffff==info.CRC:
                                path.write_bytes(data);break
                    if path.exists():continue
                    first=info.header_offset//(256*1024)*(256*1024)
                    last=min(remote.size-1,info.header_offset+info.compress_size+4096)
                    for start in range(first,last+1,256*1024):blocks.add((start,min(start+256*1024-1,remote.size-1)))
                with ThreadPoolExecutor(max_workers=4) as pool:
                    list(pool.map(lambda pair:remote.fetch_range(*pair),sorted(blocks)))
                for row in selected:
                    member=members[row['utterance']]
                    path=local/Path(member).name
                    if not path.exists():
                        path.write_bytes(archive.read(member))  # ZIP CRC checked by zipfile
                    manifest['records'].append(dict(**row,speaker=speaker,split=split,
                        audio=str(path.relative_to(ROOT)),audio_sha256=file_sha(path),source_zip=url,audio_member=member))
            manifest['completed_speakers'].append(speaker);save_json(progress,manifest)
            print(f"Prepared {split}/{speaker}: {len(selected)} labelled words",flush=True)
    save_json(manifest_path,manifest)
    print(json.dumps(dict(records=len(manifest['records']),speakers=len(manifest['completed_speakers']),
                         classes=dict(collections.Counter(r['label'] for r in manifest['records'])))))


if __name__=='__main__':
    main()
