"""Publish only the listening site from origin/main, leaving public source archives intact."""
import argparse
import os
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PAGES = frozenset(name + '.html' for name in
                  'index listen library stars map soundprint lab quotes five community stats'.split())


def public(path):
    return (path == '.nojekyll' or path in PAGES or
            bool(re.fullmatch(r'assets/(?:[a-z0-9-]+\.(?:js|css)|mark\.svg|museum\.webp|stars/(?:index|[0-9]{4})\.js)', path)))


def git(*args, data=None, env=None):
    return subprocess.run(['git', *args], input=data, stdout=subprocess.PIPE,
                          env=env, check=True, cwd=ROOT).stdout


def revision(ref):
    return git('rev-parse', '--verify', ref).decode().strip()


def public_tree(source):
    # Start with an empty temporary index so previous deploys cannot leak old files.
    rows, names = [], set()
    for record in git('ls-tree', '-rz', source).split(b'\0'):
        if not record:
            continue
        meta, name = record.split(b'\t', 1)
        path = name.decode('utf-8')
        if public(path):
            if meta.split()[0] != b'100644':
                raise ValueError(path)
            rows.append(record + b'\0')
            names.add(path)
    missing = (PAGES | {'.nojekyll', 'assets/catalog.js', 'assets/find.js', 'assets/onair.js'}) - names
    if missing:
        raise ValueError(f'Missing required site files {sorted(missing)}')
    with tempfile.TemporaryDirectory() as folder:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(folder) / 'site-index'))
        git('update-index', '-z', '--index-info', data=b''.join(rows), env=env)
        return git('write-tree', env=env).decode().strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dry-run', action='store_true', help='show changed paths without pushing')
    args = parser.parse_args()
    git('fetch', 'origin', 'main:refs/remotes/origin/main', 'gh-pages:refs/remotes/origin/gh-pages')
    source, previous = revision('origin/main'), revision('origin/gh-pages')
    if source != revision('HEAD'):
        raise SystemExit('Check out the published origin/main commit before deploying.')
    tree = public_tree(source)
    if revision(previous + '^{tree}') == tree:
        print('Listening site is up to date.')
        return
    parents = ['-p', previous]
    if previous != source and previous != '730b72cb8d05ccbe4f499f279d85c0f01b019e6c':
        parents += ['-p', source]
        # Refuse to overwrite unrelated edits that somebody put on the live branch.
        if public_tree(previous) != revision(previous+'^{tree}') or not git(
            'show', '-s', '--format=%s', previous).startswith(b'Publish listening site '):
            raise SystemExit('Review independent changes to gh-pages before publishing.')
    elif previous != source:
        # One-time migration from the last shared main and Pages revision.
        git('merge-base', '--is-ancestor', previous, source)
    print(git('diff', '--stat', previous, tree).decode())
    if args.dry_run:
        return
    commit = git('commit-tree', tree, *parents, '-m',
                 'Publish listening site ' + source[:12]).decode().strip()
    git('push', 'origin', commit + ':refs/heads/gh-pages')


if __name__ == '__main__':
    main()
