"""Run with python -B tools/test_visual_loop.py. No game or GPU required."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image, ImageDraw
import visual_loop as loop


class Review(unittest.TestCase):
    def test_camera_and_setup_are_required(self):
        row = dict(position=[1, 2, 3], rotation=[0, 0, 0], fov=75, hud=False, adapter='local')
        meta = dict(resolution=[320, 180], renderScale=1, quality='high', samples=24)
        def sample(scene, setup):
            return Path('camera'), setup, {'window': scene}
        ref = sample(row, meta)
        for k in loop.CAMERA:
            with self.assertRaisesRegex(ValueError, 'mismatched '+k):
                loop.match('fixed', [ref, sample(dict(row, **{k: 'different'}), meta)])
        for k in loop.SETUP:
            with self.assertRaisesRegex(ValueError, 'mismatched '+k):
                loop.match('fixed', [ref, sample(row, dict(meta, **{k: 'different'}))])

    def test_blank_and_timing_outlier(self):
        black = Image.new('RGB', (50, 30))
        self.assertTrue(loop.pixels(black, black)['alerts'])
        result, alerts = loop.assess([{'calls': n} for n in (100, 105, 102, 490)])
        self.assertEqual(result['calls'], [100, 105])
        self.assertFalse(alerts)

    def test_timed_walk_inherits_settings_and_rejects_partial_samples(self):
        with TemporaryDirectory() as work, patch.object(loop, 'ROOT', Path(work)), \
                patch.object(loop, 'REPORTS', Path(work)/'reports'), redirect_stdout(StringIO()):
            def probe(cmd, **kwargs):
                self.assertEqual(cmd[-1], '--time=0')
                path = loop.source(loop.ROOT, 'walk', cmd[3])
                path.parent.mkdir(parents=True, exist_ok=True)
                row = dict(n=0, x=0, y=1, z=2, yaw=1, dy=0, tris=90000, draws=120,
                           gpuBatchMsPerFrame=5, submitMs=dict(median=2, p95=3))
                timing = dict(method='walk-render-v1', samples=24, views=[0], fov=75,
                              quality='ultra', renderScale=1, resolution=[1280, 720], adapter='test')
                path.with_suffix('.json').write_text(json.dumps(dict(views=[row], timing=timing)))
                Image.new('RGB', (2000, 1128)).save(str(path)+'-1.jpg')
            with patch.object(loop.subprocess, 'run', side_effect=probe):
                loop.main(['walk', 'timed', '--capture', '--time=0'])
                loop.main(['walk', 'timed', 'next', '--capture'])
            base, other = [loop.load(loop.ROOT, 'walk', name) for name in ['timed', 'next']]
            other[1]['timing']['adapter'] = 'different'
            with self.assertRaisesRegex(ValueError, 'mismatched renderer'):
                loop.match('walk', [base, other])
            file = other[0].with_suffix('.json')
            del other[1]['views'][0]['submitMs']
            del other[1]['views'][0]['gpuBatchMsPerFrame']
            file.write_text(json.dumps(other[1]))
            with self.assertRaisesRegex(ValueError, 'incomplete timing'):
                loop.load(loop.ROOT, 'walk', 'next')

    def test_repeated_capture_and_cleanup(self):
        with TemporaryDirectory() as work, patch.object(loop, 'ROOT', Path(work)), \
                patch.object(loop, 'REPORTS', Path(work)/'reports'), redirect_stdout(StringIO()):
            # Emulate only the existing probe's file format. Use a real JPEG,
            # real comparison, CLI forwarding, sorting, and cleanup.
            def probe(cmd, **kwargs):
                self.assertEqual(cmd[:3], ['node', 'tools/gpu.mjs', 'tools/walk-city.mjs'])
                path = loop.source(loop.ROOT, 'walk', cmd[3])
                path.parent.mkdir(parents=True, exist_ok=True)
                if cmd[3] != 'ref':
                    self.assertEqual(cmd[4:], ['40.0', '14.0', 'ref'])
                views = [dict(n=i, x=i, y=1, z=2, yaw=1, dy=0, tris=90000,
                              draws=100 if cmd[3]=='ref' or i==0 else 140) for i in range(2)]
                path.with_suffix('.json').write_text(json.dumps({'views': views}), encoding='utf8')
                image = Image.new('RGB', (2000, 1128))
                ImageDraw.Draw(image).rectangle((0, 0, 1200, 190), fill='white')
                image.save(str(path)+'-1.jpg')
            with patch.object(loop.subprocess, 'run', side_effect=probe):
                self.assertEqual(loop.main(['walk','ref','--capture','--step','40','--hour','14']), 0)
                self.assertEqual(loop.main(['walk','ref','cand','--capture','--runs','3','--strict']), 1)
                with self.assertRaisesRegex(ValueError, 'already exists'):
                    loop.main(['walk','ref','cand','--capture'])
            report = loop.REPORTS/'walk-ref-to-cand'
            data = json.loads((report/'report.json').read_text('utf8'))
            self.assertEqual(data['review_count'], 1)
            self.assertEqual(data['comparisons'][0]['key'], '1')
            self.assertTrue((report/'pairs-01.jpg').exists())
            self.assertFalse(list(Path(work).rglob('repeat-*')))
            self.assertTrue((Path(work)/'shots/walk/ref-1.jpg').exists())


if __name__ == '__main__':
    unittest.main()
