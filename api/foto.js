import { db, json, fail, notReady, isAdmin, normId } from './_lib.js';
import { saveBlob, removeBlobs, readPrivate } from './_blob.js';

const MAX = 4 * 1024 * 1024;
const TYPES = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };

// POST /api/foto?id=GP-000123&druh=pred  (tělo = obrázek, telefon ho předem zmenší)
export async function POST(req) {
  if (!isAdmin(req)) return fail('Nepřihlášeno.', 401);
  const sql = await db();
  if (!sql) return notReady();
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.GP_DEV_BLOB_DIR) return fail('Úložiště fotek zatím není připojené.', 503);
  const q = new URL(req.url).searchParams;
  const id = normId(q.get('id'));
  const druh = q.get('druh') === 'po' ? 'po' : 'pred';
  const type = (req.headers.get('content-type') || '').split(';')[0];
  if (!id) return fail('Neplatné číslo dílu.');
  if (!TYPES[type]) return fail('Nepodporovaný formát fotky.');
  const [p] = await sql('SELECT id FROM dily WHERE id = $1', [id]);
  if (!p) return fail('Díl nejdřív uložte.', 404);
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length || buf.length > MAX) return fail('Fotka je prázdná nebo moc velká.');
  const saved = await saveBlob(`dily/${id}/${druh}.${TYPES[type]}`, buf, type);
  const [f] = await sql('INSERT INTO fotky (dil_id, url, pathname, druh) VALUES ($1, $2, $3, $4) RETURNING id, url, druh', [id, saved.url, saved.pathname, druh]);
  await sql('UPDATE dily SET updated_at = now() WHERE id = $1', [id]);
  return json(f);
}

// DELETE /api/foto?fid=12
export async function DELETE(req) {
  if (!isAdmin(req)) return fail('Nepřihlášeno.', 401);
  const sql = await db();
  if (!sql) return notReady();
  const fid = parseInt(new URL(req.url).searchParams.get('fid'), 10);
  if (!fid) return fail('Chybí fotka.');
  const rows = await sql('DELETE FROM fotky WHERE id = $1 RETURNING url, pathname', [fid]);
  await removeBlobs(rows);
  return json({ ok: true });
}

// GET /api/foto?p=dily/... – jen pro soukromé úložiště
export async function GET(req) {
  const p = new URL(req.url).searchParams.get('p') || '';
  if (!/^dily\/GP-\d{6}\/[\w.-]+$/.test(p)) return fail('Nenalezeno.', 404);
  const r = await readPrivate(p);
  if (!r || !r.stream) return fail('Nenalezeno.', 404);
  return new Response(r.stream, { headers: { 'content-type': r.blob.contentType || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
}
