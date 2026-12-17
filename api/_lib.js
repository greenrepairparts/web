// Společné funkce pro API Green Parts: databáze (Neon Postgres), fotky (Vercel Blob), přihlášení.
import crypto from 'node:crypto';

export const STATUSES = ['prijato', 'kontrola', 'renovace', 'skladem', 'rezervovano', 'prodano', 'vyrazeno'];
export const LEVELS = ['original', 'paint', 'fit'];
const NOPAINT = ['light', 'grille', 'trim'];
const ID_RE = /^GP-\d{6}$/;
// Čísla, která přiděluje aplikace (díl bez předtištěného štítku), začínají od 10000.
export const APP_ID_START = 10000;

/* ---------- databáze ---------- */
// Vercel může proměnné pojmenovat s předponou (např. GREENPARTS_DATABASE_URL).
export function dbUrl() {
  const e = process.env;
  const pick = (suffix) => e[suffix] || Object.keys(e).filter(k => k.endsWith('_' + suffix)).sort().map(k => e[k])[0];
  return pick('DATABASE_URL') || pick('POSTGRES_URL') || null;
}
export const blobReady = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID || process.env.GP_DEV_BLOB_DIR);

let _sql = null;
let _ready = null;

async function connect() {
  if (process.env.GP_DEV_PGLITE) {
    const { PGlite } = await import(process.env.GP_DEV_PGLITE);
    const db = new PGlite(process.env.GP_DEV_DB || undefined);
    return async (text, params = []) => (await db.query(text, params)).rows;
  }
  const url = dbUrl();
  if (!url) return null;
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  return (text, params = []) => sql.query(text, params);
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS dily (
    id text PRIMARY KEY,
    typ text, znacka text, model text, roky text, oe text, vin text,
    uroven text NOT NULL DEFAULT 'original',
    status text NOT NULL DEFAULT 'prijato',
    renovace date, kontrola date, pozn text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS fotky (
    id serial PRIMARY KEY,
    dil_id text NOT NULL REFERENCES dily(id) ON DELETE CASCADE,
    url text NOT NULL, pathname text,
    druh text NOT NULL DEFAULT 'pred',
    created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS historie (
    id serial PRIMARY KEY,
    dil_id text NOT NULL REFERENCES dily(id) ON DELETE CASCADE,
    status text NOT NULL, pozn text,
    at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS fotky_dil ON fotky(dil_id)`,
  `CREATE INDEX IF NOT EXISTS historie_dil ON historie(dil_id)`
];

export async function db() {
  if (!_sql) _sql = await connect();
  if (!_sql) return null;
  if (!_ready) _ready = (async () => { for (const s of SCHEMA) await _sql(s); })().catch(e => { _ready = null; throw e; });
  await _ready;
  return _sql;
}

/* ---------- odpovědi ---------- */
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const fail = (msg, status = 400) => json({ error: msg }, status);
export const notReady = () => fail('Databáze zatím není připojená.', 503);

/* ---------- přihlášení jedním společným heslem ---------- */
const COOKIE = 'gp_s';
const DAYS = 60;
const sign = (exp) => crypto.createHmac('sha256', process.env.GP_HESLO).update('gp-session:' + exp).digest('hex');

export function passwordOk(given) {
  const real = process.env.GP_HESLO;
  if (!real || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

export function sessionCookie() {
  const exp = Date.now() + DAYS * 864e5;
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS * 86400}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export function isAdmin(req) {
  if (!process.env.GP_HESLO) return false;
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=(\\d+)\\.([a-f0-9]{64})'));
  if (!m || +m[1] < Date.now()) return false;
  const a = Buffer.from(m[2], 'hex'), b = Buffer.from(sign(m[1]), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ---------- data dílu ---------- */
export function normId(v) {
  const d = String(v || '').trim().replace(/^gp[-\s]*/i, '').replace(/\D/g, '');
  if (!d || d.length > 6) return null;
  const id = 'GP-' + d.padStart(6, '0');
  return ID_RE.test(id) ? id : null;
}

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => (!d ? null : d instanceof Date ? d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) : String(d).slice(0, 10));
const cat = (typ) => String(typ || '').split('_')[0];

// Veřejný tvar dílu – stejný jako v data/dily.json, ze kterého čte katalog a pas.
export function publicPart(p, photos = []) {
  const np = NOPAINT.includes(cat(p.typ));
  return {
    grp: p.id, typ: p.typ, znacka: p.znacka || '', model: p.model || '', roky: p.roky || '', oe: p.oe || '',
    stav: p.uroven === 'paint' ? 'renovated' : p.uroven === 'fit' ? 'fit' : 'excellent',
    renovace: iso(p.renovace),
    povrch: np ? null : p.uroven === 'paint' ? 'primer' : p.uroven === 'fit' ? 'painted' : 'original',
    kontrola: iso(p.kontrola),
    skladem: p.status === 'skladem',
    dostupnost: p.status,
    foto: {
      pred: photos.filter(f => f.druh === 'pred').map(f => f.url),
      po: photos.filter(f => f.druh === 'po').map(f => f.url)
    }
  };
}

export const PUBLIC_IN_CATALOG = ['renovace', 'skladem', 'rezervovano'];
export const PUBLIC_PASS = ['kontrola', 'renovace', 'skladem', 'rezervovano', 'prodano'];

export async function readBody(req) {
  try { return await req.json(); } catch { return {}; }
}

export const clean = (v, max = 200) => (v == null ? null : String(v).trim().slice(0, max) || null);
