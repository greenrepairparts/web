import { isAdmin, passwordOk, sessionCookie, clearCookie, json, fail, readBody } from './_lib.js';

export function GET(req) {
  return json({
    admin: isAdmin(req),
    ready: {
      db: !!(process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.GP_DEV_PGLITE),
      fotky: !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.GP_DEV_BLOB_DIR),
      heslo: !!process.env.GP_HESLO
    }
  });
}

export async function POST(req) {
  if (!process.env.GP_HESLO) return fail('Heslo zatím není nastavené ve Vercelu (proměnná GP_HESLO).', 503);
  const { heslo } = await readBody(req);
  if (!passwordOk(heslo)) {
    await new Promise(r => setTimeout(r, 700));
    return fail('Špatné heslo.', 401);
  }
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie() });
}

export function DELETE() {
  return json({ ok: true }, 200, { 'set-cookie': clearCookie() });
}
