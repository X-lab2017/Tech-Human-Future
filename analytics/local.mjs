// Single-process SQLite adapter behind a local, trusted Nginx Unix socket.
import {DatabaseSync} from 'node:sqlite';
import {createServer} from 'node:http';
import {chmodSync, readFileSync, readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import worker, {ORIGIN, ROOT, MAX_BYTES} from './worker.mjs';

export function openDB(file) {
  const sql = new DatabaseSync(file);
  const dir = new URL('migrations/', import.meta.url);
  const files = readdirSync(dir).filter(f=>/^\d{4}_[a-z0-9_]+\.sql$/.test(f)).sort();
  function transaction(run) {
    sql.exec('BEGIN IMMEDIATE');
    try {
      const rows = run();
      sql.exec('COMMIT');
      return rows;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  }

  sql.exec('PRAGMA busy_timeout=3000');
  transaction(()=>{
    const version = sql.prepare('PRAGMA user_version').get().user_version;
    if (!files.length || version > files.length) throw Error('Check schema version');
    for (const file of files.slice(version)) sql.exec(readFileSync(new URL(file,dir),'utf8'));
    sql.exec('PRAGMA user_version='+files.length);
  });
  return {
    sql,
    prepare: query=>({bind:(...args)=>()=>({results:sql.prepare(query).all(...args)})}),
    batch: statements=>transaction(()=>statements.map(run=>run()))
  };
}

function budget() {
  const counts = new Map();
  return {limit({key}) {
    const minute = Math.floor(Date.now()/60000);
    let current = counts.get(key);
    if (!current || current.minute !== minute) {
      current = {minute,pv:0};
      counts.set(key,current);
    }
    return {success:++current.pv <= 180};
  }};
}

const allowed = ['origin','sec-fetch-site','sec-fetch-dest','content-type','content-encoding',
  'content-length','dnt','sec-gpc','purpose','sec-purpose','user-agent'];

export function handler(db, {ENABLED,THF_GEO}={}) {
  const env = {DB:db, ENABLED, BUDGET:budget()};
  return async (req,res)=>{
    const fail = code=>{ res.writeHead(code,{'Cache-Control':'no-store'}); res.end(); };
    try {
      if (req.headers.host !== 'www.x-lab.info' ||
          ![ROOT+'view', ROOT+'summary'].includes(req.url)) return fail(404);
      if (!['GET','POST'].includes(req.method)) return fail(405);
      const headers = {};
      for (const h of allowed) if (req.headers[h] !== undefined) headers[h] = req.headers[h];
      if (Number(headers['content-length']) > MAX_BYTES) return fail(413);
      const chunks = [];
      let length = 0;
      for await (const chunk of req.iterator({destroyOnReturn:false})) {
        length += chunk.length;
        if (length > MAX_BYTES) { req.resume(); return fail(413); }
        chunks.push(chunk);
      }
      const request = new Request(ORIGIN+req.url,{
        method:req.method,headers,body:req.method==='POST' ? Buffer.concat(chunks) : null
      });
      // Only a private socket + explicit opt-in + Nginx's complete header
      // replacement enables local MMDB results. Do not expose a TCP listener.
      if (THF_GEO === 'geoip2' && req.method==='POST' && req.url===ROOT+'view') {
        const country = req.headers['x-thf-country'];
        request.cf = {country, regionCode:country==='CN' ? req.headers['x-thf-province'] : undefined};
      }
      const response = await worker.fetch(request,env);
      const data = Buffer.from(await response.arrayBuffer());
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(data);
    } catch { fail(503); }
  };
}

export function serve(socket, db, options) {
  if (typeof socket !== 'string' || !socket.startsWith('/')) throw Error('Unix socket required');
  const server = createServer({requestTimeout:10000, headersTimeout:5000},handler(db,options));
  server.on('close',()=>db.sql.close());
  return server.listen(socket,()=>chmodSync(socket,0o660));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.umask(0o077);
  const db = openDB('/var/lib/thf-stats/pv.sqlite');
  const server = serve('/run/thf-stats/api.sock',db,process.env);
  for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close());
}
