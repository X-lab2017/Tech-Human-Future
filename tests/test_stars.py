"""Regression tests for the transcript-backed knowledge map."""
from collections import Counter
import json
from pathlib import Path
import tempfile
import unittest

from tools import pie, stars


def payload(path):
    return json.loads(path.read_text(encoding="utf-8").split("=", 1)[1].removesuffix(";\n"))


class StarMap(unittest.TestCase):
    def test_paragraph_mentions_and_nested_names(self):
        terms = [("开源", "议题", "开源"), ("开源社区", "议题", "开源社区"),
                 ("AI", "技术", "(?<![a-z])ai(?![a-z])|人工智能")]
        compiled = stars.compile_terms(terms)
        forms = [Counter() for _ in terms]
        # A nested spelling alone never creates a co-mention.
        self.assertEqual(stars.matches("开源社区谈ＡＩ、AI。", compiled, forms),
                         [0, 1, 2, [[0, 1]]])
        self.assertEqual(forms[2]["ai"], 1)
        self.assertEqual(stars.matches("邮件 mail", compiled, forms), [])
        self.assertEqual(stars.matches("人工智能与开源", compiled, forms), [0, 2])

    def test_growth_and_invalid_positions(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root/"catalog").mkdir()
            for name, data in [("terms", [["社区", "组织", "社区"]]),
                               ("questions", [["3", 6, "谁来维护？"]]), ("trails", [])]:
                (root/f"catalog/star-{name}.json").write_bytes(pie.encode(data))
            eps = [dict(id="3", title="开源社区", hanzi=2, cues=1, date="2026-12-28", duration=8),
                   dict(id="4", title="语音交流", hanzi=2, cues=1, date="2027-01-03", duration=9)]

            def build():
                return dict(stars.generate(root, eps, lambda e, r: [(5, 1, "社区")],
                                           pie.encode, pie.require))

            files = build()
            self.assertEqual(files["assets/stars/2027.js"], b'PIE.sky.parts[2027]={"4":[[5,0]]};\n')
            eps[0]["duration"] = 6
            with self.assertRaisesRegex(ValueError, "星图位置错误"):
                build()

    def test_portrait_metadata(self):
        facts = payload(pie.ROOT/"assets/sound-facts.js")
        episodes = pie.all_rows(pie.read_index())
        self.assertEqual(set(facts), {e["id"] for e in episodes})
        for ep in episodes:
            count, cues, estimated, titles = facts[ep["id"]]
            self.assertEqual((count, cues), (ep["hanzi"], ep["cues"]))
            self.assertEqual(estimated, ep.get("duration_basis") == "srt")
            self.assertEqual(titles, sorted(set(titles)))

    def test_links_to_the_actual_portal(self):
        root = pie.ROOT/"assets"
        sky = payload(root/"stars/index.js")
        calendar = {e["n"]: e for e in payload(root/"catalog.js")["episodes"]}
        indexed = set()
        for year in sky["years"]:
            data = payload(root/f"stars/{year}.js")
            for n, rows in data.items():
                self.assertEqual(calendar[n]["date"][:4], year)
                self.assertNotIn(n, indexed)
                indexed.add(n)
                stamps = [row[0] for row in rows]
                self.assertEqual(stamps, sorted(set(stamps)))
                self.assertTrue(all(0 <= t < calendar[n]["d"] for t in stamps))
        self.assertEqual(indexed, set(calendar))
        # Retrieve each jump position from the same month files used by the reader.
        for month in sorted({e["date"][:7] for e in calendar.values()}):
            source = (root/f"text/{month}.js").read_text(encoding="utf-8")
            chunks = json.loads(source.strip().removeprefix("PIE.register(").removesuffix(");"))
            for n, (lines, offsets) in chunks.items():
                calendar[n]["times"] = {lines[i][0]//1000 for i in offsets}
        for year in sky["years"]:
            for n, rows in payload(root/f"stars/{year}.js").items():
                self.assertFalse({r[0] for r in rows} - calendar[n]["times"], n)
        for route in sky["trails"]:
            positions = [(calendar[n]["date"], t) for n, t, *_ in route["stops"]]
            self.assertEqual(positions, sorted(positions))
            for n, t, *_ in route["stops"]:
                self.assertLess(t, calendar[n]["d"])


if __name__ == "__main__":
    unittest.main()
