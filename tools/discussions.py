"""Refresh the same-site, public issue index on a weekly release. Never copy issue text."""
import argparse
from datetime import date, datetime, timezone, timedelta
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen

API = 'https://api.github.com/repos/X-lab2017/Tech-Human-Future/issues?state=all&sort=updated&direction=desc&per_page=30'
OUT = Path(__file__).resolve().parents[1] / 'site' / 'assets' / 'discussions.js'
CATEGORIES = re.compile(r'^\[(乱弹金句|乱弹勘误|字幕纠错|听友来信|十年之约)\]')
BEIJING = timezone(timedelta(hours=8))


def extract(records):
    if not isinstance(records, list):
        raise ValueError('预期为仓库公开 Issues 列表，旧版保留')
    items = []
    for issue in records[:30]:
        if not isinstance(issue, dict) or not isinstance(issue.get('title'), str):
            raise ValueError('无效的讨论记录')
        match = CATEGORIES.match(issue['title'])
        if 'pull_request' in issue or not match:
            continue
        number, comments, state = issue['number'], issue['comments'], issue['state']
        if (type(number) is not int or not 0 < number < 2**53 or
                type(comments) is not int or not 0 <= comments < 2**53 or
                state not in ('open', 'closed')):
            raise ValueError('无效的讨论字段')
        updated = datetime.strptime(issue['updated_at'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
        category = match[1] if match[1] != '字幕纠错' else '乱弹勘误'
        items.append(dict(number=number, category=category, state=state, comments=comments,
                          day=updated.astimezone(BEIJING).date().isoformat()))
    return items


def render(records, as_of):
    summary = dict(asOf=date.fromisoformat(as_of).isoformat(), items=extract(records))
    return 'globalThis.THFThreads=' + json.dumps(summary, ensure_ascii=False, separators=(',', ':')) + ';\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--stdin', action='store_true', help='read the same public REST response from stdin')
    args = parser.parse_args()
    if args.stdin:
        records = json.load(sys.stdin)
    else:
        req = Request(API, headers={'Accept': 'application/vnd.github+json', 'User-Agent': 'THF-weekly-index'})
        with urlopen(req, timeout=15) as response:
            if response.geturl() != API or response.status != 200:
                raise ValueError('未得到仓库讨论数据，原文件保留')
            records = json.load(response)
    stamp = datetime.now(BEIJING).date().isoformat()
    data = render(records, stamp)
    if not OUT.exists() or OUT.read_text(encoding='utf-8') != data:
        tmp = OUT.with_suffix('.js.tmp')
        tmp.write_text(data, encoding='utf-8')
        tmp.replace(OUT)
    print(stamp, '公开讨论摘要', len(extract(records)), '条')


if __name__ == '__main__':
    main()
