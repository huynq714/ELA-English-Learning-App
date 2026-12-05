"""Checks real prepared WAVs, not pronunciation quality or scoring accuracy."""
import hashlib
import json
import unittest
import wave

from prepare_v2_audio import OUT, ROOT, fetch, reuse_word_examples, phoneme_offsets


class PreparedAudioTest(unittest.TestCase):
    def test_reuse_cannot_confuse_diphthong_or_affricate_components(self):
        for ipa, symbol in [('kəʊt','ʊ'), ('tʃeə','e'), ('kəʊt','ə'), ('tʃeə','ə'), ('tʃeə','ʃ')]:
            self.assertEqual(phoneme_offsets(ipa,symbol), [])
        self.assertEqual(phoneme_offsets('əˈbaʊt','ə'), [0])
    def test_word_reuse_requires_exact_target_and_distinct_examples(self):
        original = dict(type='human', localFile='book.wav', accent='en-GB')
        slots = [dict(id='foot:1', soundId='foot', kind='word', text='book', ipa='bʊk', symbol='ʊ', candidate=original),
                 dict(id='k:1', soundId='k', kind='word', text='key', ipa='kiː', symbol='k', candidate=None),
                 dict(id='k:2', soundId='k', kind='word', text='back', ipa='bæk', symbol='k', candidate=None),
                 dict(id='f:1', soundId='f', kind='word', text='fish', ipa='fɪʃ', symbol='f', candidate=None),
                 dict(id='k:sound', soundId='k', kind='isolated', text=None, ipa='k', symbol='k', candidate=None)]
        result = reuse_word_examples(dict(slots=slots))['slots']
        self.assertEqual(result[1]['text'], 'book')
        self.assertEqual(result[1]['targetOffsets'], [2])
        self.assertIsNone(result[2]['candidate'])  # never two identical words in a lesson
        self.assertIsNone(result[3]['candidate'])  # book has no /f/
        self.assertIsNone(result[4]['candidate'])  # never use whole word as isolated /k/
    def test_untrusted_sources_rejected_before_network(self):
        for url in ['http://upload.wikimedia.org/a', 'https://localhost/a',
                    'https://upload.wikimedia.org.evil.invalid/a', 'file:///D:/secret']:
            with self.subTest(url=url), self.assertRaises(ValueError):
                fetch(url)

    def test_real_prepared_files_match_manifest_and_normalized_format(self):
        evidence = OUT / 'prepared-manifest.json'
        if not evidence.exists():
            self.skipTest('Real audio not prepared; no mock replacement')
        manifest = json.loads(evidence.read_text(encoding='utf-8'))
        self.assertEqual(len(manifest['slots']), 132)
        for slot in manifest['slots']:
            if slot['kind'] == 'word':
                self.assertTrue(phoneme_offsets(slot['ipa'], slot['symbol']))
            if slot['kind'] == 'isolated':
                self.assertIsNone(slot['candidate'])  # not synthesizing unverified isolated sounds
        prepared = [s['candidate'] for s in manifest['slots']
                    if s['candidate'] and s['candidate'].get('localFile')]
        self.assertGreater(len(prepared), 0)
        for candidate in prepared:
            path = (ROOT / candidate['localFile']).resolve()
            self.assertTrue(path.is_relative_to(OUT.resolve()))
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), candidate['sha256'])
            with wave.open(str(path), 'rb') as audio:
                self.assertEqual(audio.getnchannels(), 1)
                self.assertEqual(audio.getframerate(), 24000)
                self.assertEqual(audio.getsampwidth(), 2)
                self.assertGreater(audio.getnframes(), 0)
            self.assertTrue(candidate['rightsVerified'])
            self.assertFalse(candidate['contentVerified'])
            self.assertEqual(candidate['status'], 'NEEDS_LISTENING')


if __name__ == '__main__':
    unittest.main()
