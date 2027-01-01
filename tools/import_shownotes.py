"""从声湃公开 RSS 核对节目简介和时间轴。默认只检查，--write 增量写入。"""
from __future__ import annotations

import argparse
from collections import defaultdict
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from unicodedata import normalize
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
RSS = 'https://proxy.wavpub.com/pie.xml'
PREFIX = 'window.PIE.shownotes='
LIMIT = 16 * 1024 * 1024
TIME = re.compile(r'(?:(\d{1,3}):)?(\d{1,3}):([0-5]\d)')
MARK = re.compile(r'^(?:[-*•·]\s*)?[【\[(]?((?:\d{1,3}:)?\d{1,3}:\d{2})(?:[】\])]\s*|[ \t:|、—–-]+)(.+)$')
CONTACT = re.compile(
    r'@|＠|https?://|www\.|(?:腾讯会议|会议号|私信|填.*问卷|调查问卷|下载地址|^❊)|'
    r'(?<!\d)1[3-9](?:[\s-]*\d){9}(?!\d)|\d{7,}|\d{3,4}[- ]\d{6,8}|'
    r'(?<!\d)\d{3}[- ]\d{3}[- ]\d{3,4}(?!\d)|(?:路|街|巷|道)\s*\d+\s*号|'
    r'^(?:重要通知|重要启事|时间|地点|线上|线下|活动安排|会议地点|会议时间)\s*:|'
    r'邮箱|邮件|联系(方式|我们|人)|微信(号|群|公[众衆]|[:：]|\s+[a-z0-9])|(?:听友群|听众群)(?:号|[:：]|\s+\w)|'
    r'入群|加群|扫码|二维码|电话[:：]|手机号|住址|QQ|WeChat|E-?mail|加微|评论区留言|身份证',
    re.I)


class PlainText(HTMLParser):
    """Keep visible paragraphs, never follow URLs or include tag attributes."""
    hidden = {'script', 'style', 'iframe', 'object', 'svg', 'template', 'noscript'}
    blocks = {'p', 'div', 'li', 'br', 'hr', 'tr', 'h1', 'h2', 'h3', 'h4', 'section'}

    def __init__(self):
        super().__init__()
        self.parts = []
        self.blocked = []

    def handle_starttag(self, tag, attrs):
        if tag in self.hidden:
            self.blocked.append(tag)
        elif not self.blocked and tag in self.blocks:
            self.parts.append('\n')

    def handle_endtag(self, tag):
        if self.blocked and self.blocked[-1] == tag:
            self.blocked.pop()
        elif not self.blocked and tag in self.blocks:
            self.parts.append('\n')

    def handle_data(self, data):
        if not self.blocked:
            self.parts.append(data)


def clean_lines(raw):
    parser = PlainText()
    parser.feed(raw)
    parser.close()
    for line in ''.join(parser.parts).splitlines():
        line = ' '.join(re.sub(r'[\u200b-\u200f\ufeff]', '', line).split())
        if line and not CONTACT.search(normalize('NFKC', line)):
            yield line


def local(tag):
    return tag.rsplit('}', 1)[-1]


def canonical(s):
    return re.sub(r'[\W_]', '', normalize('NFKC', s).casefold())


def title_key(title):
    text = canonical(title).removeprefix('后互联网时代的乱弹')
    return re.sub(r'^(第|番外)0+(?=[1-9])', r'\1', text)


def catalog(root):
    records = {}
    for p in sorted((root / 'catalog').glob('[0-9][0-9][0-9][0-9].json')):
        for row in json.loads(p.read_text(encoding='utf-8'))['episodes']:
            key = row['id']
            if key in records:
                raise ValueError('节目目录有重复期号')
            records[key] = row
    if not records:
        raise ValueError('缺少年度节目目录')
    return records


def identities(records):
    names, pages, audio = (defaultdict(set) for _ in range(3))
    for key, row in records.items():
        label = row.get('label') or f'第{key}期 {row["title"]}'
        names[title_key(label)].add(key)
        if key.startswith('SP'):
            names[title_key(row['title'])].add(key)
        link = urlsplit(row['homepage'])
        pages[(link.netloc, link.path.rstrip('/'))].add(key)
        audio[unquote(urlsplit(row['audio']).path.rsplit('/', 1)[-1])].add(key)
    return names, pages, audio


def match(item, indexes):
    # A title and an independent, unambiguous identity must agree. SP2 and
    # SP3 share the basename pie-2nd-anniv.mp3, so that file alone cannot decide.
    names, pages, audio = indexes
    candidates = names.get(title_key(item.findtext('title') or ''), set())
    if len(candidates) != 1:
        return None
    unique = False
    for elem in item:
        kind = local(elem.tag)
        if kind not in ('link', 'enclosure') or elem.tag.startswith('{'):
            continue
        value = elem.get('url') if kind == 'enclosure' else elem.text
        if not value:
            continue
        url = urlsplit(value.strip())
        if url.scheme != 'https':
            return None
        if kind == 'link':
            ids = pages.get((url.netloc, url.path.rstrip('/')), set())
        else:
            if not re.fullmatch(r'(?:[a-z0-9-]+\.)?wavpub\.com|wav\.pub', url.netloc):
                return None
            filename = unquote(url.path.rsplit('/', 1)[-1])
            ids = audio.get(filename, set())
            # 声湃迁移前的目录沿用旧 CDN 文件名。新文件的完整标识必须
            # 逐字符等于同一期已入库的 wav.pub/e/ 页面标识。
            if url.netloc == 'tk.wavpub.com' and re.fullmatch(r'/(?:WPDL|WPTK)_[\w-]+\.(?:mp3|m4a)', url.path):
                page_ids = pages.get(('wav.pub', '/e/' + filename.rsplit('.', 1)[0]), set())
                if ids and page_ids and ids != page_ids:
                    return None
                ids = ids or page_ids
        if not candidates <= ids:
            return None
        unique |= len(ids) == 1
    return next(iter(candidates)) if unique else None


def timestamp(value, duration):
    m = TIME.fullmatch(value)
    if not m or (m[1] and (len(m[2]) != 2 or int(m[2]) >= 60)):
        return None
    second = int(m[1] or 0) * 3600 + int(m[2]) * 60 + int(m[3])
    return second if second < duration else None


def notes(item, duration):
    # Read only the publisher's item fields. Never follow linked chapters,
    # fetch comments, or manufacture a timeline from catalog chapters.
    fields = {}
    for elem in item:
        tag = local(elem.tag)
        if tag in ('description', 'encoded', 'summary'):
            fields[tag] = (elem.text or '') + ''.join(ET.tostring(x, encoding='unicode') for x in elem)
    summary, chapters = '', []
    for key in ('encoded', 'description', 'summary'):
        lines, marks = [], []
        for text in clean_lines(fields.get(key, '')):
            m = MARK.match(text.replace('：', ':'))
            if m:
                t = timestamp(m[1], duration)
                if t is not None and m[2].strip():
                    marks.append([t, m[2].strip()])
            elif text.rstrip('：: ') not in ('时间轴', '时间线', '本期时间轴', '节目简介', '本期简介', '本期内容', '章节'):
                lines.append(text)
        summary = summary or '\n'.join(lines)
        chapters = chapters or marks
    structured = []
    for group in item:
        if local(group.tag) != 'chapters':
            continue
        for child in group:
            if local(child.tag) != 'chapter':
                continue
            t = timestamp(re.sub(r'\.0+$', '', child.get('start', '')), duration)
            label = ' '.join(clean_lines(child.get('title', '')))
            if t is not None and label:
                structured.append([t, label])
    chapters = structured or chapters
    if any(a[0] >= b[0] for a, b in zip(chapters, chapters[1:])):
        raise ValueError('时间轴存在重复或逆序，需核对原始 RSS')
    return {'summary': summary, 'chapters': chapters}


def collect(raw, records):
    if len(raw) > LIMIT or b'\0' in raw or re.search(br'<!\s*(?:DOCTYPE|ENTITY)\b', raw, re.I):
        raise ValueError('RSS 过大或含不支持的 XML 声明')
    channel = ET.fromstring(raw).find('channel')
    if channel is None or canonical(channel.findtext('title') or '') != '后互联网时代的乱弹':
        raise ValueError('未识别为《后互联网时代的乱弹》的 RSS')
    updated, seen, indexes = {}, set(), identities(records)
    items = channel.findall('item')
    for item in items:
        key = match(item, indexes)
        if not key:
            continue
        if key in seen:
            raise ValueError(f'RSS 存在重复期号 {key}，旧版保留')
        seen.add(key)
        row = notes(item, records[key]['duration'])
        if row['summary'] or row['chapters']:
            updated[key] = row
    return updated, len(items) - len(seen), len(seen) - len(updated)


def merge(path, fresh, records):
    result = {}
    if path.exists():
        old = path.read_text(encoding='utf-8').strip()
        if not old.startswith(PREFIX) or not old.endswith(';'):
            raise ValueError('旧版 shownotes.js 格式不符，停止写入')
        result = json.loads(old[len(PREFIX):-1])
        if not isinstance(result, dict) or not result.keys() <= records.keys():
            raise ValueError('旧版含目录之外的期号，停止写入')
    changed = []
    for key, row in fresh.items():
        before = result.get(key, {})
        after = {k: v or before.get(k, v) for k, v in row.items()}
        if after != before:
            changed.append(key)
            result[key] = after
    ordered = {key: result[key] for key in records if key in result}
    data = json.dumps(ordered, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    data = data.replace('<', r'\u003c').replace('\u2028', r'\u2028').replace('\u2029', r'\u2029')
    return PREFIX + data + ';\n', changed


def fetch(source):
    if source:
        with source.open('rb') as f:
            return f.read(LIMIT + 1)
    req = Request(RSS, headers={'User-Agent': 'THF-shownotes/1.0', 'Accept': 'application/rss+xml, application/xml'})
    with urlopen(req, timeout=20) as response:
        if response.geturl() != RSS or response.status != 200:
            raise ValueError('未收到官方 RSS，旧版保留')
        return response.read(LIMIT + 1)


def main(argv=None, root=ROOT):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('xml', type=Path, nargs='?', help='已保存的官方 RSS 文件，省略则读取官方订阅地址')
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--write', action='store_true', help='确认后写入 site/assets/shownotes.js')
    action.add_argument('--dry-run', action='store_true', help='只检查，不写入（默认）')
    args = parser.parse_args(argv)
    records = catalog(root)
    fresh, skipped, empty = collect(fetch(args.xml), records)
    path = root / 'site' / 'assets' / 'shownotes.js'
    text, changed = merge(path, fresh, records)
    print(f'有简介或时间轴 {len(fresh)} 期，未能严格匹配 {skipped} 期，内容为空 {empty} 期。')
    print('变更期号', '、'.join(changed) or '无')
    if args.write and changed:
        tmp = path.with_suffix('.js.tmp')
        tmp.write_text(text, encoding='utf-8')
        tmp.replace(path)
        print('已增量写入 site/assets/shownotes.js')
    else:
        print('未写入文件。')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, ET.ParseError, KeyError) as exc:
        sys.exit(f'导入中止，原文件保留。{exc}')
