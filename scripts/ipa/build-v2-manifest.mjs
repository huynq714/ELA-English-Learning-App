// Inventory only: existing audio is evidence to review, never automatic V2 approval.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ipaSounds } from '../../src/features/ipa/catalogue.ts';
import { ipaWordAudio } from '../../src/features/ipa/word-audio.ts';

export function buildManifest() {
  const slots = ipaSounds.flatMap(sound => [
    { id: `${sound.id}:sound`, soundId: sound.id, symbol: sound.symbol,
      kind: 'isolated', text: null, ipa: sound.symbol, targetOffsets: [0], candidate: null },
    ...sound.examples.map((example, index) => ({
      id: `${sound.id}:example:${index + 1}`, soundId: sound.id, symbol: sound.symbol,
      kind: 'word', text: example.word, ipa: example.ipa,
      // UTF-16 offsets into the existing transcription; not forced-alignment timestamps.
      targetOffsets: [...example.ipa.matchAll(new RegExp(sound.symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gu'))]
        .map(match => match.index),
      candidate: ipaWordAudio[example.word] ? { ...ipaWordAudio[example.word],
        type: 'human', evidence: 'legacy-metadata; pronunciation not reviewed for V2',
        rightsVerified: false, contentVerified: false, localFile: null, sha256: null,
        status: 'NEEDS_REVIEW' } : null,
    })),
  ]);
  return { version: 2, accent: 'en-GB', enabled: false, scoring: 'UNAVAILABLE',
    approvalPolicy: 'License, exact content, British accent and human listening review required for each file hash.',
    slots };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const destination = new URL('../../docs/ipa/v2/', import.meta.url);
  mkdirSync(destination, { recursive: true });
  writeFileSync(new URL('audio-manifest.json', destination), JSON.stringify(buildManifest(), null, 2) + '\n');
  console.log('Created 132-slot V2 inventory; runtime unchanged, no approvals granted.');
}
