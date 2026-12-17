import { db, json, fail, notReady, isAdmin, normId, readBody, clean, STATUSES, LEVELS, APP_ID_START } from './_lib.js';
import { removeBlobs } from './_blob.js';

const NOPAINT = ['light', 'grille', 'trim'];

async function guard(req) {
  if (!isAdmin(req)) return [null, fail('Nepřihlášeno.', 401)];
  const sql = await db();
  if (!sql) return [null, notReady()];
  return [sql, null];
}

// POST: uložit údaje dílu (nový i existující), změnit stav, nebo přidělit nové číslo.
export async function POST(req) {
  const [sql, err] = await guard(req);
  if (err) return err;
  const b = await readBody(req);

  // Nový díl: aplikace přidělí další volné číslo a rovnou uloží údaje.
  if (b.akce === 'novy') {
    let got = null;
    for (let i = 0; i < 5 && !got; i++) {
      const [{ n }] = await sql(`SELECT coalesce(max(substring(id from 4)::int), $1 - 1) + 1 AS n FROM dily WHERE id ~ '^GP-[0-9]{6}$'`, [APP_ID_START]);
      const cand = 'GP-' + String(Math.max(n, APP_ID_START)).padStart(6, '0');
      const ins = await sql(`INSERT INTO dily (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id`, [cand]);
      if (ins.length) got = cand;
    }
    if (!got) return fail('Nepodařilo se přidělit číslo, zkuste to znovu.', 409);
    await sql(`INSERT INTO historie (dil_id, status, pozn) VALUES ($1, 'prijato', NULL)`, [got]);
    b.id = got;
  }

  const id = normId(b.id);
  if (!id) return fail('Neplatné číslo dílu.');

  if (b.akce === 'stav') {
    if (!STATUSES.includes(b.status)) return fail('Neznámý stav.');
    const [p] = await sql('SELECT status, renovace, kontrola FROM dily WHERE id = $1', [id]);
    if (!p) return fail('Díl neexistuje.', 404);
    if (p.status === b.status) return json({ ok: true });
    const done = b.status === 'skladem' && ['kontrola', 'renovace'].includes(p.status);
    await sql(`UPDATE dily SET status = $2, updated_at = now(),
      renovace = CASE WHEN $3 THEN coalesce(renovace, current_date) ELSE renovace END,
      kontrola = CASE WHEN $4 THEN coalesce(kontrola, current_date) ELSE kontrola END
      WHERE id = $1`, [id, b.status, done && p.status === 'renovace', done]);
    await sql('INSERT INTO historie (dil_id, status, pozn) VALUES ($1, $2, $3)', [id, b.status, clean(b.pozn, 300)]);
    return json({ ok: true });
  }

  if (b.novy) {
    const [ex] = await sql('SELECT typ, znacka, model FROM dily WHERE id = $1', [id]);
    if (ex && ex.typ) return fail(`Číslo ${id} už je v evidenci (${[ex.znacka, ex.model].filter(Boolean).join(' ')}). Zkontrolujte štítek.`, 409);
  }
  const typ = clean(b.typ, 40);
  let uroven = LEVELS.includes(b.uroven) ? b.uroven : 'original';
  if (typ && NOPAINT.includes(typ.split('_')[0])) uroven = 'original';
  const vals = [id, typ, clean(b.znacka, 60), clean(b.model, 80), clean(b.roky, 30), clean(b.oe, 60), clean(b.vin, 17)?.toUpperCase() || null, uroven, clean(b.pozn, 1000)];
  const res = await sql(`INSERT INTO dily (id, typ, znacka, model, roky, oe, vin, uroven, pozn) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    ON CONFLICT (id) DO UPDATE SET typ = $2, znacka = $3, model = $4, roky = $5, oe = $6, vin = $7, uroven = $8, pozn = $9, updated_at = now()
    RETURNING (xmax = 0) AS novy`, vals);
  if (res[0]?.novy) await sql(`INSERT INTO historie (dil_id, status, pozn) VALUES ($1, 'prijato', NULL)`, [id]);
  return json({ ok: true, id, novy: !!res[0]?.novy || b.akce === 'novy' });
}

// DELETE: smazat díl zapsaný omylem (i s fotkami).
export async function DELETE(req) {
  const [sql, err] = await guard(req);
  if (err) return err;
  const id = normId(new URL(req.url).searchParams.get('id'));
  if (!id) return fail('Neplatné číslo dílu.');
  const photos = await sql('SELECT url, pathname FROM fotky WHERE dil_id = $1', [id]);
  await removeBlobs(photos);
  await sql('DELETE FROM dily WHERE id = $1', [id]);
  return json({ ok: true });
}
