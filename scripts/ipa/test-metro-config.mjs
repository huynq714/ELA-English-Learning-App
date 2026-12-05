import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../../', import.meta.url));

test('Expo can compose the artifact blockList and still bundle actual IPA assets', () => {
  const config = require(path.join(root, 'metro.config.js'));
  const { composeMetroIgnorePatterns } = require(path.join(root,
    'node_modules/expo/node_modules/@expo/cli/build/src/utils/composeMetroIgnorePatterns.js'));
  const pattern = composeMetroIgnorePatterns(config.resolver.blockList);
  assert.equal(pattern.test(path.join(root, '.artifacts/e2e-gop-review/model.safetensors')), true);
  assert.equal(pattern.test(path.join(root, '.artifacts/ipa-concise-export-dec04/metadata.json')), true);
  assert.equal(pattern.test(path.join(root, 'assets/ipa-v2/example.wav')), false);
  assert.equal(pattern.test(path.join(root, 'src/features/ipa/recording-store.ts')), false);
});
