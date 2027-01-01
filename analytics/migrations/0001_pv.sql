-- Keep only daily totals long term. Each dimension is an independent counter.
CREATE TABLE daily (
  day TEXT PRIMARY KEY NOT NULL CHECK(length(day)=10 AND date(day) IS day),
  pv INTEGER NOT NULL CHECK(pv>0)
) WITHOUT ROWID;

CREATE TABLE counts (
  day TEXT NOT NULL CHECK(length(day)=10 AND date(day) IS day),
  dim TEXT NOT NULL,
  bucket TEXT NOT NULL,
  pv INTEGER NOT NULL CHECK(pv>0),
  PRIMARY KEY (day,dim,bucket),
  CHECK (
    (dim='hour' AND bucket GLOB '[0-2][0-9]' AND bucket<'24') OR
    (dim='hall' AND bucket IN ('home','listen','stars','soundprint','library','quotes','map','lab','five','stats')) OR
    (dim='source' AND bucket IN ('direct','internal','search','social','github','podcast','other')) OR
    (dim='country' AND bucket GLOB '[A-Z][A-Z]')
  )
) WITHOUT ROWID;
