from pathlib import Path
import io
import unittest
import json
import tempfile
from contextlib import redirect_stdout, redirect_stderr
from tools import pie


class Update(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        (self.root/"catalog").mkdir()
        base=pie.read_index()[-1]
        data={**base,"episodes":[]}
        (self.root/"catalog/2026.json").write_bytes(pie.encode(data,True))
        (self.root/"catalog/guides.json").write_text("[]\n",encoding="utf-8")
        self.row=dict(id="1",title="测试",date="2026-12-28",homepage="https://example.org/a",
                      audio="https://example.org/a.mp3",group="software",duration=6)
        self.cues=[[0,1900,"欢迎来到后互联网时代的论坛"],[2100,5610,"开发者\u200c社区"]]

    def add(self):
        meta=self.root/"test.json"
        meta.write_bytes(pie.encode(self.row))
        srt=self.root/"test.srt"
        srt.write_bytes(pie.render_srt(self.cues))
        with redirect_stdout(io.StringIO()):
            pie.add(meta,srt,self.root)

    def test_new_year_duplicate_and_incremental(self):
        self.add()
        original=(self.root/"data/originals/2026/1.srt").read_bytes()
        self.assertEqual(pie.render_srt(self.cues),original)
        old=(self.root/"data/transcripts/2026/1.txt").read_bytes()
        with self.assertRaisesRegex(ValueError,"期号已存在"):self.add()
        self.row.update(id="2",date="2027-01-02",audio="https://example.org/b.mp3",homepage="https://example.org/b")
        with self.assertRaisesRegex(ValueError,"已有节目重复"):self.add()
        self.cues[-1][2]="新年"
        self.add()
        self.assertEqual(old,(self.root/"data/transcripts/2026/1.txt").read_bytes())
        self.assertTrue((self.root/"data/transcripts/2027/2.txt").exists())
        self.assertFalse((self.root/"site/assets/text").exists())
        self.assertFalse((self.root/"data/transcripts/2027/README.md").exists())
        self.assertFalse((self.root/"topics").exists())
        self.assertFalse((self.root/"guides").exists())
        self.assertIn("2027-01-02",(self.root/"README.md").read_text("utf-8"))
        self.assertIn("后互联网时代的乱弹",(self.root/"data/subtitles/2026/1.srt").read_text("utf-8"))
        with redirect_stdout(io.StringIO()):pie.rebuild(self.root,check=True)

    def test_time_overlap(self):
        self.cues[1][0]=500
        with self.assertRaises(ValueError):self.add()
        self.assertFalse((self.root/"data/originals").exists())

    def test_topic_range(self):
        self.row["chapters"]=[dict(start=7,label="坏时间",group="ai")]
        with self.assertRaises(ValueError):self.add()

    def test_skipped_number_warns(self):
        self.row["id"]="2"
        errors=io.StringIO()
        with redirect_stderr(errors):self.add()
        self.assertIn("缺期提示",errors.getvalue())

    def test_zero_length_copy_only(self):
        c,_=pie.clean([[100,400,'原文'],[400,400,'原文'],[400,700,'原文']])
        self.assertEqual(len(c),2)
        self.assertEqual(c[1],[400,700,'原文'])


class Archive(unittest.TestCase):
    def test_full_series(self):
        eps=pie.all_rows(pie.read_index())
        full={int(r['id']) for r in eps if r['id'].isdigit()}
        self.assertFalse(set(range(1,max(full)+1))-full)
        self.assertTrue({'SP1','SP2','SP3','SP4'}|{f'X{i:02d}' for i in range(1,11)} <= {r['id'] for r in eps})
        self.assertEqual(9,len(list((pie.ROOT/"data/originals/books").glob("*.srt"))))
        self.assertTrue(pie.read_guides(eps))

    def test_listening_links(self):
        import re
        eps = {e["id"]: e for e in pie.all_rows(pie.read_index())}
        links = re.compile(re.escape(pie.SITE) + r"listen\.html\?ep=(\w+)&t=(\d+)")
        for page in pie.ROOT.rglob("*.md"):
            for key, sec in links.findall(page.read_text("utf-8")):
                self.assertIn(key, eps)
                self.assertLess(int(sec), eps[key]["duration"])
        for key, e in eps.items():
            self.assertEqual(pie.listen(e), f"{pie.SITE}listen.html?ep={key}&t=0")
            for chapter in e['chapters']:
                hit = links.fullmatch(pie.listen(e, chapter['start']))
                self.assertEqual(hit.groups(), (key, str(chapter['start'])))
                self.assertLess(chapter['start'], e['duration'])

    def test_info_and_search(self):
        newest = pie.all_rows(pie.read_index())[-1]
        self.assertEqual(pie.info()["id"], newest['id'])
        self.assertEqual(pie.info("sp4")["id"], "SP4")
        self.assertEqual(pie.info("X01")["id"], "X01")
        self.assertEqual(pie.info(244)['listen'], pie.SITE+"listen.html?ep=244&t=0")
        for path in pie.info(244)["files"].values():
            self.assertTrue((pie.ROOT/path).is_file())
        with self.assertRaisesRegex(ValueError, "找不到期号"):
            pie.info("missing")
        hits = pie.search(["开源", "许可"], "2026", 2)
        self.assertEqual(len(hits), 2)
        for hit in hits:
            self.assertEqual(set(hit), {"date","id","title","start","listen"})
            self.assertTrue(hit["listen"].endswith(f"?ep={hit['id']}&t={hit['start']}"))
        detailed = pie.search(["开源", "许可"], "2026", 2, context=True)
        self.assertIn("开源", detailed[0]["context"])
        self.assertEqual(pie.search(["开源"], "1999"), [])
        with self.assertRaises(ValueError):
            pie.search([" "])

    def test_readme_preserves_contributor_edits(self):
        eps = pie.all_rows(pie.read_index())
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            page = root/"README.md"
            page.write_text("导言\n<!-- latest:start -->旧版<!-- latest:end -->\n说明\n")
            result = pie.readme(eps, root)
            self.assertTrue(result.startswith("导言\n"))
            self.assertTrue(result.endswith("说明\n"))
            self.assertNotIn("旧版", result)
            self.assertIn(pie.listen(eps[-1]), result)
            page.write_text("标记意外被删除")
            with self.assertRaisesRegex(ValueError, "标记"):
                pie.readme(eps, root)

    def test_local_links(self):
        import re
        for f in pie.ROOT.rglob("*.md"):
            if ".git" in f.parts:continue
            for target in re.findall(r"\]\(([^)]+)\)",f.read_text("utf-8")):
                if target.startswith(("https://","http://","#")): continue
                fn,_,anchor=target.partition("#")
                p=f.parent/fn
                self.assertTrue(p.exists(),f"{f.name} -> {target}")
                if anchor.startswith("L") and anchor[1:].isdigit():
                    line=p.read_text(encoding="utf-8-sig").splitlines()[int(anchor[1:])-1]
                    self.assertTrue(line.startswith("["),f"{p} {anchor}")
