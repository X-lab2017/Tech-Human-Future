"""No network. Synthetic RSS entries are isolated in temporary directories."""
from contextlib import redirect_stdout
from io import BytesIO, StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

from tools import import_shownotes as sn


def feed(*items):
    wrapper = ('<rss version="2.0" xmlns:psc="http://podlove.org/simple-chapters" '
               'xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" '
               'xmlns:content="http://purl.org/rss/1.0/modules/content/">'
               '<channel><title>后互联网时代的乱弹</title>')
    return (wrapper + ''.join(items) + '</channel></rss>').encode()


def entry(row, description='', *, title=None, page=None, audio=None, extra=''):
    node = ET.Element('item')
    ET.SubElement(node, 'title').text = row['label'] if title is None else title
    if page != '':
        ET.SubElement(node, 'link').text = row['homepage'] if page is None else page
    if audio != '':
        ET.SubElement(node, 'enclosure', url=row['audio'] if audio is None else audio)
    ET.SubElement(node, 'description').text = description
    return ET.tostring(node, encoding='unicode').replace('</item>', extra + '</item>')


class Shownotes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = sn.catalog(sn.ROOT)
        cls.row = cls.catalog['245']

    def test_catalog_pairing(self):
        body = feed(*(entry(e, '测试匹配') for e in self.catalog.values()))
        found, missed, empty = sn.collect(body, self.catalog)
        self.assertEqual((set(found), missed, empty), (set(self.catalog), 0, 0))

    def test_disagreeing_identifiers_never_import(self):
        old = self.catalog['244']
        samples = (dict(title=old['label']), dict(title='第245期 错误的标题'),
                   dict(page=old['homepage']), dict(audio=old['audio']),
                   dict(page='', audio=''), dict(page='', audio=self.row['audio'].replace('tk.wavpub.com', 'invalid.test')))
        data = feed(*(entry(self.row, '测试', **args) for args in samples))
        self.assertEqual(sn.collect(data, self.catalog), ({}, len(samples), 0))
        shared = self.catalog['SP2']
        self.assertEqual(sn.collect(feed(entry(shared, '测试', page='')), self.catalog), ({}, 1, 0))

    def test_identities_accept_single_verified_match(self):
        for args in (dict(page='', audio=self.row['audio']+'?download=1'),
                     dict(audio='', page=self.row['homepage']+'/?ref=test'),
                     dict(title='第 ２４５ 期｜人类公敌')):
            records, missed, _ = sn.collect(feed(entry(self.row, '测试', **args)), self.catalog)
            self.assertEqual((list(records), missed), (['245'], 0))

    def test_migrated_wavpub_file_requires_exact_page_identifier(self):
        row = self.catalog['195']
        def media(key):
            return 'https://tk.wavpub.com/' + self.catalog[key]['homepage'].split('/')[-1] + '.mp3'
        good = entry(row, '测试', page='', audio=media('195'))
        wrong = entry(row, '测试', page='', audio=media('194'))
        records, missed, _ = sn.collect(feed(good, wrong), self.catalog)
        self.assertEqual((list(records), missed), (['195'], 1))

    def test_html_privacy_and_timecodes(self):
        text = ('<p>节目 &amp; 话题</p><script>不保留</script><style>隐藏</style>'
                '<p>微信号 test</p><p>test@example.invalid</p><p>138 0000 0000</p>'
                '<p><a href="https://invalid.test">书名</a></p><p>时间轴：</p>'
                '<p>00:18 开场</p><br/>[01:02:03] 讨论</p>'
                '<p>01:40:40 过长</p><p>01:61:00 无效</p>')
        rss = feed(entry(self.row, text, extra='<comments>不抓评论</comments>'))
        self.assertEqual(sn.collect(rss, self.catalog)[0]['245'], {
            'summary': '节目 & 话题\n书名', 'chapters': [[18, '开场'], [3723, '讨论']]})

    def test_filter_event_invites_but_keep_book_years_and_topic_mentions(self):
        description = ('<p>重要启事：已过期的征集</p><p>地点：活动场馆</p>'
                       '<p>时间：3月1日</p><p>线上：旧活动</p><p>线下：旧活动</p>'
                       '<p>测试区示例路1号</p><p>000-000-000</p>'
                       '<p>听友群：仅供测试</p><p>本期讨论听友群里提到的问题。</p>'
                       '<p>出版：1977 1997 2019</p>')
        row = sn.collect(feed(entry(self.row, description)), self.catalog)[0]['245']
        self.assertEqual(row['summary'], '本期讨论听友群里提到的问题。\n出版：1977 1997 2019')

    def test_cdata_structured_and_empty(self):
        extra = ('<content:encoded><![CDATA[<div>仅提取简介</div>]]></content:encoded>'
                 '<psc:chapters><psc:chapter start="00:00:05.000" title="开始"/>'
                 '<psc:chapter start="00:02:15.500" title="不可擅自取整"/>'
                 '<psc:chapter start="00:03:11" title="下一节"/></psc:chapters>')
        row = sn.collect(feed(entry(self.row, extra=extra)), self.catalog)[0]['245']
        self.assertEqual(row, {'summary': '仅提取简介', 'chapters': [[5, '开始'], [191, '下一节']]})
        self.assertEqual(sn.collect(feed(entry(self.row)), self.catalog), ({}, 0, 1))
        row = sn.collect(feed(entry(self.row, '未提供时间')), self.catalog)[0]['245']
        self.assertEqual(row['chapters'], [])

    def test_duplicate_invalid_and_unsafe(self):
        item = entry(self.row, '重复')
        for data in (feed(item, item), feed(entry(self.row, '01:11 后\n01:10 前')),
                     b'<!DOCTYPE rss><rss/>', b'<rss><channel><title>other</title></channel></rss>'):
            with self.assertRaises(ValueError):
                sn.collect(data, self.catalog)

    def test_default_dry_run_incremental_and_fixed_url(self):
        with TemporaryDirectory() as tmp, redirect_stdout(StringIO()):
            base = Path(tmp)
            (base/'catalog').mkdir()
            (base/'site/assets').mkdir(parents=True)
            episodes = [self.catalog['244'], self.row]
            (base/'catalog/2026.json').write_text(json.dumps({'episodes': episodes}), encoding='utf-8')
            output = base/'site/assets/shownotes.js'
            src = base/'feed.xml'
            src.write_bytes(feed(entry(episodes[0], '旧期'), entry(self.row, '本期\n00:15 章节')))
            sn.main([str(src)], root=base)
            self.assertFalse(output.exists())
            sn.main([str(src), '--write'], root=base)
            before = output.read_bytes()
            src.write_bytes(feed(entry(self.row, '校正版')))
            sn.main([str(src), '--dry-run'], root=base)
            self.assertEqual(output.read_bytes(), before)
            response = BytesIO(src.read_bytes())
            response.status = 200
            response.geturl = lambda: sn.RSS
            with patch.object(sn, 'urlopen', return_value=response) as urlopen:
                sn.main(['--write'], root=base)
                self.assertEqual(urlopen.call_args.args[0].full_url, 'https://proxy.wavpub.com/pie.xml')
            text = output.read_text(encoding='utf-8')
            self.assertTrue(text.startswith('window.PIE.shownotes={') and text.endswith('};\n'))
            notes = json.loads(text[len(sn.PREFIX):-2])
            self.assertEqual(notes['244']['summary'], '旧期')
            self.assertEqual(notes['245'], {'summary': '校正版', 'chapters': [[15, '章节']]})
            output.write_text('not generated', encoding='utf-8')
            with self.assertRaises(ValueError):
                sn.main([str(src), '--write'], root=base)
            self.assertEqual(output.read_text(encoding='utf-8'), 'not generated')


if __name__ == '__main__':
    unittest.main()
