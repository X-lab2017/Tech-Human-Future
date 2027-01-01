"""Exercise the deployment command against a private local Git remote only."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from tools import publish_site


class Publish(unittest.TestCase):
    def run_in_repo(self, *args, ok=True):
        p = subprocess.run(args, cwd=self.root, env=self.env, capture_output=True, text=True)
        self.assertEqual(p.returncode == 0, ok, p.stdout + p.stderr)
        return (p.stdout + p.stderr).strip()

    def git(self, *args):
        return self.run_in_repo('git', *args)

    def deploy(self, *args, ok=True):
        return self.run_in_repo(sys.executable, 'tools/publish_site.py', *args, ok=ok)

    def save(self, name, body=''):
        file = self.root / 'site' / name
        file.parent.mkdir(exist_ok=True, parents=True)
        file.write_text(body, encoding='utf-8')

    def update(self):
        self.git('add', '.')
        self.git('commit', '-qm', 'Weekly update')
        self.git('push', '-q', 'origin', 'main')

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / 'work'
        self.root.mkdir()
        self.env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
        self.env.update(GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull, GIT_ALLOW_PROTOCOL='file')
        self.git('init', '-q', '-b', 'main')
        self.git('config', 'user.name', 'Listener')
        self.git('config', 'user.email', 'listener@example.org')
        self.git('init', '-q', '--bare', '../origin.git')
        self.git('remote', 'add', 'origin', '../origin.git')
        (self.root / 'tools').mkdir()
        shutil.copy(publish_site.__file__, self.root / 'tools')
        (self.root / 'archive.srt').write_text('outside the listening site')
        for name in publish_site.REQUIRED:
            self.save(name)
        self.save('index.html', '<script src="assets/home.js?v=1"></script>')
        self.save('assets/home.js')
        self.save(publish_site.SKY, 'PIE.sky={"years":["2026"]};')
        self.save('assets/stars/2026.js')
        self.update()
        self.live = self.git('commit-tree', 'HEAD:site', '-m', 'Publish listening site initial')
        self.git('push', '-q', 'origin', self.live + ':refs/heads/gh-pages')

    def test_publish(self):
        self.assertIn('up to date', self.deploy())
        self.save(publish_site.SKY, 'PIE.sky={"years":["2026","2027"]};')
        self.save('assets/stars/2027.js')
        self.update()
        self.assertIn('assets/stars/2027.js', self.deploy('--dry-run'))
        self.assertEqual(self.live, self.git('rev-parse', 'origin/gh-pages'))
        self.deploy()
        self.assertEqual(self.live, self.git('show', '-s', '--format=%P', 'origin/gh-pages'))
        self.assertEqual(self.git('rev-parse', 'HEAD:site'), self.git('rev-parse', 'origin/gh-pages^{tree}'))
        self.assertEqual('', self.git('status', '--porcelain'))
        self.assertIn('up to date', self.deploy('--dry-run'))

    def test_refuse_unsafe_tree(self):
        for name in ('assets/tmp.js', 'assets/text/2026-12.js', 'assets/stars/2030.js', 'notes.srt'):
            self.save(name)
        self.update()
        self.assertIn('assets/tmp.js', self.deploy('--dry-run', ok=False))
        self.save('listen.html', '<script src="assets/tmp.js"></script>')
        self.update()
        self.assertIn('Unexpected asset in listen.html', self.deploy(ok=False))
        self.save('listen.html')
        (self.root / 'site/assets/home.js').unlink()
        self.update()
        self.assertIn('Missing site assets', self.deploy(ok=False))
        (self.root / 'site/assets/home.js').symlink_to('../../archive.srt')
        self.update()
        self.assertIn('regular file', self.deploy(ok=False))
        self.assertEqual(self.live, self.git('rev-parse', 'origin/gh-pages'))

    def test_independent_edit(self):
        self.save('assets/home.js', 'changed')
        self.update()
        edit = self.git('commit-tree', self.live + '^{tree}', '-p', self.live, '-m', 'Manual edit')
        self.git('push', '-q', 'origin', edit + ':refs/heads/gh-pages')
        self.assertIn('independent changes', self.deploy(ok=False))
        self.assertEqual(edit, self.git('rev-parse', 'origin/gh-pages'))
