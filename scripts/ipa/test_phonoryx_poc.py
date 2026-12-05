"""PoC safety unit tests; synthetic values are not acoustic validation."""
import hashlib
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from poc_phonoryx import file_digest_compat, validate_output, download_file


class PhonoryxPocTest(unittest.TestCase):
    def test_python310_digest_matches_sha256(self):
        data = b'example' * 1000
        self.assertEqual(file_digest_compat(io.BytesIO(data), 'sha256').hexdigest(), hashlib.sha256(data).hexdigest())

    def test_invalid_scores_are_not_accepted(self):
        for value in (float('nan'), float('inf'), -1, 101):
            with self.assertRaises(ValueError):
                validate_output(dict(overall_score=value))

    def test_withheld_grade_stays_none(self):
        result = dict(overall_score=None, accuracy_score=50, pronunciation=[dict(score=20)])
        validate_output(result)
        self.assertIsNone(result['overall_score'])

    def test_bad_phone_score_is_rejected(self):
        with self.assertRaises(ValueError):
            validate_output(dict(pronunciation=[dict(score=float('nan'))]))

    def test_verified_download_is_reused(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'asset'
            path.write_bytes(b'correct')
            with patch('poc_phonoryx.subprocess.run') as runner:
                download_file('https://example.invalid', path, hashlib.sha256(b'correct').hexdigest(), 7)
                runner.assert_not_called()

    def test_existing_corrupt_file_is_retained(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'asset'
            path.write_bytes(b'bad')
            with self.assertRaises(ValueError):
                download_file('https://example.invalid', path, hashlib.sha256(b'new').hexdigest(), 3)
            self.assertEqual(path.read_bytes(), b'bad')


if __name__ == '__main__':
    unittest.main()
