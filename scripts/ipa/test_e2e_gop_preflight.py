import unittest
from poc_e2e_gop import resource_gate,target

class PreflightTests(unittest.TestCase):
    def test_low_ram_cannot_download(self):
        self.assertFalse(resource_gate(800*1024**2,36*1024**3))
        self.assertFalse(resource_gate(6*1024**3,2*1024**3))
        self.assertTrue(resource_gate(4*1024**3,6*1024**3))
    def test_minimal_pair_contrasts_are_distinct_and_indexed(self):
        for a,b in [('ship','sheep'),('day','they'),('thin','tin'),('rice','lice')]:
            pa,ia=target(a);pb,ib=target(b)
            self.assertNotEqual(pa,pb)
            self.assertLess(ia,len(pa));self.assertLess(ib,len(pb))
    def test_unsupported_british_vowels_are_not_guessed(self):
        with self.assertRaises(ValueError):target('bird')

if __name__=='__main__':unittest.main()
