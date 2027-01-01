import unittest
from tools import pie


class LatestWave(unittest.TestCase):
    def test_boundaries_and_trailing_cues(self):
        rows = [[ms, ms + 1, "片段"] for ms in (0, 59999, 60000, 120000, 121000)]
        episode = {"id": "SP5", "duration": 120}
        self.assertEqual(pie.latest_wave(episode, rows),
                         b'window.PIE.wave={"n":"SP5","minutes":[2,3]};\n')
        episode["duration"] = 121
        self.assertEqual(pie.latest_wave(episode, rows),
                         b'window.PIE.wave={"n":"SP5","minutes":[2,1,2]};\n')

    def test_published_episode(self):
        latest = pie.all_rows(pie.read_index())[-1]
        cues = pie.parse_srt((pie.ROOT / pie.paths(latest)[1]).read_bytes())
        self.assertEqual((pie.ROOT / "site/assets/latest-wave.js").read_bytes(),
                         pie.latest_wave(latest, cues))
