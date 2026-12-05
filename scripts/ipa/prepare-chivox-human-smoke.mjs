import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import targets from '../../src/features/ipa/chivox-targets.json' with { type: 'json' };
const root=new URL('../../',import.meta.url);
const text=readFileSync(new URL('src/features/ipa/demo-audio.ts',root),'utf8');
const rows=[...text.matchAll(/^"([^"]+)": \{ \.\.\.(.+), source: require\("(.+)"\) \},$/gm)]
  .map(([,word,json,path])=>({word,...JSON.parse(json),path}))
  .filter(row=>row.type==='human').map(row=>({
    word:row.word,soundId:targets.find(t=>t.word===row.word).soundId,
    file:fileURLToPath(new URL('src/features/ipa/'+row.path,root)),
    source:row.credit,license:row.license,sha256:row.sha256
  }));
if(!rows.length || rows.length>30)throw new Error('Unexpected human recording count');
writeFileSync(new URL('.artifacts/chivox-local/catalogue-human-inputs.json',root),JSON.stringify(rows,null,2));
console.log(`${rows.length} existing human clips; no TTS, no downloads`);
