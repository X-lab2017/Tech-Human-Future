CREATE TABLE counts_next (
  day TEXT NOT NULL CHECK(length(day)=10 AND date(day) IS day),
  dim TEXT NOT NULL,
  bucket TEXT NOT NULL,
  pv INTEGER NOT NULL CHECK(pv>0),
  PRIMARY KEY (day,dim,bucket),
  CHECK (
    (dim='hour' AND bucket GLOB '[0-2][0-9]' AND bucket<'24') OR
    (dim='hall' AND bucket IN ('home','listen','stars','soundprint','library','quotes','map','lab','five','stats','community')) OR
    (dim='source' AND bucket IN ('direct','internal','search','social','github','podcast','wechat','xiaoyuzhou','bilibili','other')) OR
    (dim='country' AND bucket GLOB '[A-Z][A-Z]') OR
    (dim='province' AND bucket IN ('XX',
      'CN-11','CN-12','CN-13','CN-14','CN-15','CN-21','CN-22','CN-23',
      'CN-31','CN-32','CN-33','CN-34','CN-35','CN-36','CN-37',
      'CN-41','CN-42','CN-43','CN-44','CN-45','CN-46',
      'CN-50','CN-51','CN-52','CN-53','CN-54','CN-61','CN-62','CN-63','CN-64','CN-65'))
  )
) WITHOUT ROWID;

INSERT INTO counts_next SELECT day,dim,bucket,pv FROM counts;
-- No historical location is inferred. Carry previous CN totals as unknown.
INSERT INTO counts_next SELECT day,'province','XX',pv FROM counts
  WHERE dim='country' AND bucket='CN';
DROP TABLE counts;
ALTER TABLE counts_next RENAME TO counts;
