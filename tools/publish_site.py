"""Publish the checked site/ tree from origin/main at the root of gh-pages."""
import argparse
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PAGES = frozenset(name + '.html' for name in
                  'index listen library stars map soundprint lab quotes five community stats'.split())
# A local debug script must never ship, even if left in a page by accident.
SCRIPTS = frozenset('assets/' + name + '.js' for name in '''
    board book-notes catalog coasts community conversations core cosmos discussions
    exhibits find five footprints guide home journey lab latest-wave library lines
    museum onair places platforms post poster programmes progress quotes shownotes sound-art
    sound-facts sound-stats soundprint star-index stars visitors visits
'''.split())
SKY = 'assets/stars/index.js'
REQUIRED = PAGES | {'.nojekyll', SKY, 'assets/catalog.js', 'assets/find.js', 'assets/onair.js'}


def manifest(read):
    """Only the named pages, their direct dependencies and the indexed yearly maps."""
    paths = set(REQUIRED)
    for page in PAGES:
        for asset in re.findall(r'(?:src|href)="(assets/[^"?#]+)', read(page)):
            if asset == SKY or asset in SCRIPTS or re.fullmatch(r'assets/(?:[a-z0-9-]+\.css|mark\.svg|poster-(?:museum|246)\.webp|museum\.webp)', asset):
                paths.add(asset)
            else:
                raise ValueError(f'Unexpected asset in {page}: {asset}')
    try:
        years = json.loads(read(SKY).strip().removeprefix('PIE.sky=').removesuffix(';'))['years']
        if not isinstance(years, list) or not years or not all(re.fullmatch('[0-9]{4}', y) for y in years):
            raise ValueError
    except (ValueError, TypeError, KeyError) as exc:
        raise ValueError(f'Invalid years in {SKY}') from exc
    return paths | {f'assets/stars/{year}.js' for year in years}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def revision(ref):
    return git('rev-parse', '--verify', ref).decode().strip()


def check_tree(tree):
    names = set()
    for record in git('ls-tree', '-rz', tree).split(b'\0'):
        if not record:
            continue
        meta, name = record.split(b'\t', 1)
        path = name.decode('utf-8')
        if not meta.startswith(b'100644 blob '):
            raise ValueError(f'Expected a regular file: {path}')
        names.add(path)
    if REQUIRED - names:
        raise ValueError(f'Missing required site files: {sorted(REQUIRED - names)}')
    expected = manifest(lambda path: git('cat-file', 'blob', tree + ':' + path).decode('utf-8'))
    if expected - names:
        raise ValueError(f'Missing site assets: {sorted(expected - names)}')
    if names - expected:
        raise ValueError(f'Unexpected files in listening site: {sorted(names - expected)}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dry-run', action='store_true', help='show changed paths without pushing')
    args = parser.parse_args()
    git('fetch', '--no-tags', 'origin', 'refs/heads/main:refs/remotes/origin/main',
        'refs/heads/gh-pages:refs/remotes/origin/gh-pages')
    source, previous = revision('refs/remotes/origin/main'), revision('refs/remotes/origin/gh-pages')
    if source != revision('HEAD'):
        raise SystemExit('Check out the published origin/main commit before deploying.')
    # Reuse the committed subtree verbatim. No staging, copying or worktree changes.
    tree = revision(source + ':site')
    check_tree(tree)
    live = revision(previous + '^{tree}')
    if live == tree:
        print('Listening site is up to date.')
        return
    if not git('show', '-s', '--format=%s', previous).startswith(b'Publish listening site '):
        raise SystemExit('Review independent changes to gh-pages before publishing.')
    check_tree(live)
    print(git('diff', '--stat', live, tree).decode())
    if args.dry_run:
        return
    commit = git('commit-tree', tree, '-p', previous, '-m',
                 'Publish listening site ' + source[:12]).decode().strip()
    git('push', '--no-follow-tags', 'origin', commit + ':refs/heads/gh-pages')


if __name__ == '__main__':
    try:
        main()
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    except subprocess.CalledProcessError as exc:
        raise SystemExit(f'git {exc.cmd[1]} failed. Check the repository and remote branches.') from exc
