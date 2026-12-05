"""Tests of actual low-memory run evidence; never mock pronunciation scores."""
import json
import unittest
from run_e2e_gop_lowmem import FOLDER,memory_sample
from poc_e2e_gop import WEIGHT_SHA

class LowMemoryEvidenceTest(unittest.TestCase):
    def test_windows_memory_telemetry_is_real(self):
        sample=memory_sample()
        self.assertGreater(sample['peakWorkingSet'],0)
        self.assertGreater(sample['commitLimitBytes'],sample['committedBytes'])

    def test_recorded_cpu_load_and_inference(self):
        path=FOLDER/'lowmem-result.json'
        if not path.exists():self.skipTest('Real model run absent; no mock replacement')
        report=json.loads(path.read_text(encoding='utf-8'))
        self.assertEqual(report['load'],'PASS')
        self.assertEqual(report['inference'],'PASS')
        self.assertEqual(report['weightSHA256'],WEIGHT_SHA)
        self.assertFalse(report['calibrated'])
        self.assertFalse(report.get('error'))
        self.assertEqual(len(report['scores']),4)
        for row in report['scores']:
            self.assertEqual(len(row['ARPAbet']),len(row['rawScores']))
            self.assertTrue(all(0<=score<=2 for score in row['rawScores']))
            self.assertNotIn('percent',row)
            self.assertNotIn('pass',row)

if __name__=='__main__':unittest.main()
