import { db, json, fail, notReady, isAdmin, normId, publicPart, PUBLIC_IN_CATALOG, PUBLIC_PASS } from './_lib.js';

const PUBLIC_CACHE = { 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=300' };

export async function GET(req) {
  const sql = await db();
  if (!sql) return notReady();
  const q = new URL(req.url).searchParams;
  const admin = q.get('admin') === '1';
  if (admin && !isAdmin(req)) return fail('Nepřihlášeno.', 401);
  const id = q.has('id') ? normId(q.get('id')) : undefined;

  if (id === null) return fail('Neplatné číslo dílu.');
  if (id) {
    const [p] = await sql('SELECT * FROM dily WHERE id = $1', [id]);
    const photos = p ? await sql('SELECT id, url, druh FROM fotky WHERE dil_id = $1 ORDER BY id', [id]) : [];
    if (admin) {
      if (!p) return json({ dil: null, id });
      const log = await sql('SELECT status, pozn, at FROM historie WHERE dil_id = $1 ORDER BY at, id', [id]);
      return json({ dil: p, fotky: photos, historie: log });
    }
    if (!p || !p.typ || !PUBLIC_PASS.includes(p.status)) return json({ ukazka: false, dily: [] }, 404, PUBLIC_CACHE);
    return json({ ukazka: false, dily: [publicPart(p, photos)] }, 200, PUBLIC_CACHE);
  }

  if (admin) {
    const rows = await sql(`SELECT d.id, d.typ, d.znacka, d.model, d.oe, d.uroven, d.status, d.updated_at,
      (SELECT url FROM fotky f WHERE f.dil_id = d.id ORDER BY (f.druh = 'po') DESC, f.id DESC LIMIT 1) AS foto,
      (SELECT count(*)::int FROM fotky f WHERE f.dil_id = d.id) AS pocet_fotek
      FROM dily d ORDER BY d.updated_at DESC`);
    return json({ dily: rows });
  }

  const rows = await sql('SELECT * FROM dily WHERE typ IS NOT NULL AND status = ANY($1) ORDER BY id', [PUBLIC_IN_CATALOG]);
  const photos = rows.length ? await sql('SELECT dil_id, url, druh FROM fotky WHERE dil_id = ANY($1) ORDER BY id', [rows.map(r => r.id)]) : [];
  return json({ ukazka: false, dily: rows.map(p => publicPart(p, photos.filter(f => f.dil_id === p.id))) }, 200, PUBLIC_CACHE);
}
