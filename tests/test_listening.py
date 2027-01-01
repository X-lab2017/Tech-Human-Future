"""Browser entry points stay separate from the editorial archive."""
from pathlib import Path
import re
import unittest

from tools.build_listener import render
from tools.publish_site import public, PAGES

ROOT = Path(__file__).resolve().parents[1]


class Listening(unittest.TestCase):
    def test_build(self):
        home = (ROOT / 'index.html').read_text()
        listen = (ROOT / 'listen.html').read_text()
        self.assertEqual(render(home), listen)
        for html in (home, listen):
            self.assertEqual(html.count('<audio '), 1)
            self.assertIn('<audio preload="none"', html)
            self.assertIn('<details id="notes">', html)
            self.assertNotRegex(html, r'速度|倍速|autoplay|id="(?:speed|skip15|readNow)"')
            self.assertIn('id="restart"', html)

    def test_website(self):
        for name in PAGES:
            html = (ROOT / name).read_text()
            self.assertNotRegex(html, r'读文字稿|全文搜索|逐句|复制段落|文字稿下载|/transcripts/|/subtitles/')
            for asset in re.findall(r'(?:src|href)="(assets/[^"?]+)', html):
                self.assertTrue(public(asset), asset)
                self.assertTrue((ROOT / asset).is_file(), asset)
        for file in (ROOT / 'assets').glob('*.js'):
            self.assertNotRegex(file.read_text(), r'PIE\.(?:load|register)\b|assets/text/|/transcripts/|/subtitles/|\.srt\b', file.name)
        for path in ('assets/text/2026-12.js','tests/archive.js','README.md','assets/notes.srt',
                     'subtitles/a.srt','transcripts/a.md','books/a.md','catalog/episodes.json','draft.html'):
            self.assertFalse(public(path), path)
        for path in ('assets/stars/2027.js', 'assets/stars/index.js', '.nojekyll', 'listen.html'):
            self.assertTrue(public(path), path)
