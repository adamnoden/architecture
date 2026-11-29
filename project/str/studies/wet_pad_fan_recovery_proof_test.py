import copy,json,unittest
from pathlib import Path
from floor_section_model import load_source
from wet_pad_fan_recovery_proof import current_capture_evidence

class CurrentCaptureEvidenceControls(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root=Path(__file__).resolve().parents[3]
        cls.source=load_source(cls.root)
        cls.proof=json.loads((cls.root/'project/str/studies/wet-pad-fan-recovery-proof.json').read_bytes())
    def test_actual_archive_reproduces_declared_current_capture_provenance(self):
        self.assertEqual(current_capture_evidence(self.proof['actualNativeCaptures'],self.source),self.proof['upstreamEvidence'])
    def test_valid_looking_wrong_checksum_cannot_relabel_an_actual_capture(self):
        records=copy.deepcopy(self.proof['actualNativeCaptures']);records['width120-q32']['fullNativeResponseSHA256']='0'*64
        with self.assertRaisesRegex(ValueError,'archive join'):current_capture_evidence(records,self.source)
    def test_cropped_mechanics_must_equal_the_actual_archived_full_response(self):
        records=copy.deepcopy(self.proof['actualNativeCaptures']);records['width120-q32']['exactLosslessCroppedNative']['data']='not-an-actual-crop'
        with self.assertRaisesRegex(ValueError,'crop differs'):current_capture_evidence(records,self.source)
    def test_missing_case_or_changed_native_source_cannot_reuse_the_capture_set(self):
        records=copy.deepcopy(self.proof['actualNativeCaptures']);records.pop('width140-q64')
        with self.assertRaisesRegex(ValueError,'four-case'):current_capture_evidence(records,self.source)
        source=copy.deepcopy(self.source);source['identities'][next(iter(source['identities']))]='0'*64
        with self.assertRaisesRegex(ValueError,'source/extent'):current_capture_evidence(self.proof['actualNativeCaptures'],source)

if __name__=='__main__':unittest.main()
