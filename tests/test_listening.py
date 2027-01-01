"""Browser entry points stay separate from the editorial archive."""
from pathlib import Path
import unittest

from tools.build_listener import render
from tools.publish_site import manifest, PAGES

SITE = Path(__file__).resolve().parents[1] / 'site'


class Listening(unittest.TestCase):
    def test_build(self):
        home = (SITE / 'index.html').read_text(encoding='utf-8')
        listen = (SITE / 'listen.html').read_text(encoding='utf-8')
        self.assertEqual(render(home), listen)
        for html in (home, listen):
            self.assertEqual(html.count('<audio '), 1)
            self.assertIn('<audio preload="none"', html)
            self.assertIn('<details id="notes">', html)
            self.assertNotRegex(html, r'速度|倍速|autoplay|id="(?:speed|skip15|readNow)"')
            self.assertIn('id="restart"', html)

    def test_website(self):
        for name in PAGES:
            html = (SITE / name).read_text(encoding='utf-8')
            self.assertNotRegex(html, r'读文字稿|全文搜索|逐句|复制段落|文字稿下载|/transcripts/|/subtitles/')
        for file in (SITE / 'assets').glob('*.js'):
            self.assertNotRegex(file.read_text(encoding='utf-8'), r'PIE\.(?:load|register)\b|assets/text/|/transcripts/|/subtitles/|\.srt\b', file.name)
        expected = manifest(lambda name: (SITE / name).read_text(encoding='utf-8'))
        actual = {p.relative_to(SITE).as_posix() for p in SITE.rglob('*') if p.is_file()}
        self.assertEqual(expected, actual)
        for name in expected:
            self.assertFalse((SITE / name).is_symlink(), name)
