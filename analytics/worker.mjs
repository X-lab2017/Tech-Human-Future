// Same-origin, opt-in PV counter. No external fetches, identifiers or per-view rows.
import {province} from './geography.mjs';
export const ORIGIN = 'https://www.x-lab.info';
export const ROOT = '/Tech-Human-Future/_stats/';
const HALLS = new Set(['home','listen','stars','soundprint','library','quotes','map','lab','five','stats','community']);
const SOURCES = new Set(['direct','internal','search','social','github','podcast','wechat','xiaoyuzhou','bilibili','other']);
const DAY = 86400000, OFFSET = 8 * 3600000;
export const MAX_BYTES = 256;

function reply(status, data) {
  const headers = {
    'Cache-Control': 'no-store',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'"
  };
  if (data) headers['Content-Type'] = 'application/json; charset=utf-8';
  if (status === 429) headers['Retry-After'] = '60';
  return new Response(data ? JSON.stringify(data) : null, {status, headers});
}

function permitted(h) {
  if (h.get('Origin') !== ORIGIN) return false;
  if (h.has('Sec-Fetch-Site') && h.get('Sec-Fetch-Site') !== 'same-origin') return false;
  if (h.has('Sec-Fetch-Dest') && h.get('Sec-Fetch-Dest') !== 'empty') return false;
  if (h.get('DNT') === '1' || h.get('Sec-GPC') === '1') return false;
  if (/prefetch|prerender/i.test([h.get('Purpose'),h.get('Sec-Purpose')].join(' '))) return false;
  // Discard obvious automation. Never derive or persist an agent signature.
  return !/bot|spider|crawler|headless|lighthouse|curl\/|wget\/|python-requests/i.test(h.get('User-Agent') || '');
}

// Bound the stream even when the request has no Content-Length.
async function readBody(req) {
  if (!req.body) return null;
  const reader = req.body.getReader(), bytes = new Uint8Array(MAX_BYTES);
  let used = 0;
  try {
    for (;;) {
      const {value,done} = await reader.read();
      if (done) break;
      if (used + value.byteLength > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      bytes.set(value,used);
      used += value.byteLength;
    }
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,used)));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

const local = ms => new Date(ms + OFFSET).toISOString();
async function record(req,db,now) {
  if (!/^application\/json(?:\s*;\s*charset\s*=\s*"?utf-8"?)?$/i.test(req.headers.get('Content-Type') || '') ||
      req.headers.has('Content-Encoding')) return reply(415);
  if (Number(req.headers.get('Content-Length')) > MAX_BYTES) return reply(413);
  const event = await readBody(req);
  if (!event || typeof event !== 'object' || Array.isArray(event) || Object.keys(event).length !== 3 ||
      !HALLS.has(event.hall) || !SOURCES.has(event.source)) return reply(400);
  if (event.consent !== true) return reply(403);

  const stamp = local(now), day = stamp.slice(0,10);
  const country = req.cf?.country;
  const code = typeof country === 'string' && /^[A-Z]{2}$/.test(country) ? country : 'XX';
  const first = local(now - 29*DAY).slice(0,10);
  const region = code === 'CN' ? province(req.cf) : null;
  // One transaction, independent marginal distributions. Do not add
  // a compound row linking a time slot to a hall, source or country.
  await db.batch([
    db.prepare('INSERT INTO daily(day,pv) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET pv=pv+1').bind(day),
    db.prepare(`INSERT INTO counts(day,dim,bucket,pv) VALUES
      (?,'hour',?,1), (?,'hall',?,1), (?,'source',?,1), (?,'country',?,1)
      ${region ? ", (?,'province',?,1)" : ''}
      ON CONFLICT(day,dim,bucket) DO UPDATE SET pv=pv+1`)
      .bind(day,stamp.slice(11,13),day,event.hall,day,event.source,day,code,...(region ? [day,region] : [])),
    db.prepare('DELETE FROM counts WHERE day < ?').bind(first)
  ]);
  return reply(204);
}

async function summary(db, now) {
  const days = Array.from({length:30},(_,i)=>({date:local(now-(29-i)*DAY).slice(0,10),pv:0}));
  const from = days[0].date, today = days[29].date;
  const [all,byDay,byHour,byType] = await db.batch([
    db.prepare('SELECT MIN(day) AS since, COALESCE(SUM(pv),0) AS totalPV FROM daily WHERE day<=?').bind(today),
    db.prepare('SELECT day,pv FROM daily WHERE day BETWEEN ? AND ?').bind(from,today),
    db.prepare(`SELECT (CAST(strftime('%w',day) AS INTEGER)+6)%7 AS weekday,
      bucket, SUM(pv) AS pv FROM counts WHERE dim='hour' AND day BETWEEN ? AND ?
      GROUP BY weekday,bucket`).bind(from,today),
    // Pool values below five only after summing the complete 30-day window.
    db.prepare(`WITH totals AS (
      SELECT dim,bucket,SUM(pv) AS n FROM counts
      WHERE dim!='hour' AND day BETWEEN ? AND ? GROUP BY dim,bucket
    ), grouped AS (
      SELECT dim,CASE WHEN dim!='hall' AND n<5 THEN 'merged' ELSE bucket END AS label,n FROM totals
    )
    SELECT dim,label,SUM(n) AS pv FROM grouped GROUP BY dim,label ORDER BY dim,pv DESC,label`).bind(from,today)
  ]);
  const daily = new Map(byDay.results.map(r=>[r.day,r.pv]));
  for (const d of days) d.pv = daily.get(d.date) || 0;
  const heat = Array.from({length:7},()=>Array(24).fill(0));
  for (const r of byHour.results) heat[r.weekday][Number(r.bucket)] = r.pv;
  const dim = name => byType.results.filter(r=>r.dim===name).map(r=>({key:r.label,pv:r.pv}));
  const result = {
    version:1, timezone:'Asia/Shanghai', asOf:new Date(now).toISOString(), ...all.results[0],
    today,todayPV:days[29].pv,last30PV:days.reduce((sum,r)=>sum+r.pv,0),days,heat,
    halls:dim('hall'),sources:dim('source'),countries:dim('country'),provinces:dim('province')
  };
  return reply(200,result);
}

export default {
  async fetch(req,env) {
    try {
      const target = new URL(req.url);
      if (target.origin !== ORIGIN || target.search) return reply(404);
      const write = target.pathname === ROOT+'view';
      if (!write && target.pathname !== ROOT+'summary') return reply(404);
      if (req.method !== (write?'POST':'GET')) return reply(405);
      if (env.ENABLED !== 'true') return reply(503);
      if (write && !permitted(req.headers)) return reply(403);
      // Two fixed, per-location budgets. Neither key is visitor-specific.
      const {success} = await env.BUDGET.limit({key:write?'view':'summary'});
      if (!success) return reply(429);
      const now = Date.now();
      return write ? await record(req,env.DB,now) : await summary(env.DB,now);
    } catch {
      // Do not return database errors, stack traces or request details.
      return reply(503);
    }
  }
};
