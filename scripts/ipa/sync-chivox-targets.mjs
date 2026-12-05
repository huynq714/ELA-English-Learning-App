// Derive the server allowlist from the same lessons/audio used by Expo.
import { readFileSync, writeFileSync } from 'node:fs';
import { ipaSounds } from '../../src/features/ipa/catalogue.ts';
import { targetPhonemeOffsets } from '../../src/features/ipa/phoneme-tokens.ts';
const root = new URL('../../', import.meta.url);
const audio = readFileSync(new URL('src/features/ipa/demo-audio.ts', root), 'utf8');
const examples = JSON.parse(audio.match(/demoExamples[^=]+ = (.+);/)[1]);
const targets = ipaSounds.flatMap(sound => examples[sound.id].map(example => {
  if (!targetPhonemeOffsets(example.ipa, sound.symbol).length) throw new Error('Missing target: ' + example.word);
  return { soundId: sound.id, targetPhoneme: sound.symbol, word: example.word, ipa: example.ipa, guidance: sound.guidance };
}));
const text = JSON.stringify(targets, null, 2) + '\n';
for (const path of ['src/features/ipa/chivox-targets.json', 'backend/src/main/resources/ipa-chivox-targets.json']) {
  if (process.argv.includes('--check')) {
    if (readFileSync(new URL(path, root), 'utf8') !== text) throw new Error('Stale targets: ' + path);
  } else writeFileSync(new URL(path, root), text);
}
console.log(`Chivox targets: ${ipaSounds.length} sounds, ${targets.length} exercises`);
