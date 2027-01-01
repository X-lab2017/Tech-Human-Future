import unittest
from tools.discussions import extract, render


class PublicIndex(unittest.TestCase):
    def test_public_metadata_only(self):
        row = dict(title='[字幕纠错] 不写入标题', body='听友原话', user={'login':'某账号'},
                   updated_at='2026-12-31T16:01:02Z', number=12, state='closed', comments=2)
        records = [dict(row, pull_request={}), dict(row, title='其他讨论'), row]
        self.assertEqual(extract(records), [dict(category='乱弹勘误', number=12, comments=2,
                                                 state='closed', day='2027-01-01')])
        self.assertNotRegex(render(records, '2027-01-01'), '听友原话|某账号|不写入标题|16:01')
        self.assertEqual(extract(records * 20), extract(records) * 10)

    def test_public_response(self):
        self.assertEqual(extract([]), [])
        with self.assertRaises(ValueError):
            extract({'message': 'error'})
        with self.assertRaises(ValueError):
            extract([None])
