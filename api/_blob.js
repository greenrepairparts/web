// Ukládání fotek: Vercel Blob (veřejné i soukromé úložiště), lokálně složka pro vývoj.
import fs from 'node:fs/promises';
import path from 'node:path';

const PRIVATE_PREFIX = '/api/foto?p=';

export async function saveBlob(pathname, buf, contentType) {
  if (process.env.GP_DEV_BLOB_DIR) {
    pathname = pathname.replace(/(\.\w+)$/, '-' + Date.now() + '$1');
    const file = path.join(process.env.GP_DEV_BLOB_DIR, pathname);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, buf);
    return { url: '/.dev/blob/' + pathname, pathname };
  }
  const { put } = await import('@vercel/blob');
  const opts = { contentType, addRandomSuffix: true, cacheControlMaxAge: 31536000 };
  if (process.env.GP_BLOB_PRIVATE !== '0') {
    try {
      const r = await put(pathname, buf, { ...opts, access: 'private' });
      return { url: PRIVATE_PREFIX + encodeURIComponent(r.pathname), pathname: r.pathname };
    } catch (e) { /* veřejné úložiště */ }
  }
  try {
    const r = await put(pathname, buf, { ...opts, access: 'public' });
    return { url: r.url, pathname: r.pathname };
  } catch (e) {
    // úložiště založené jako soukromé: fotky pak posílá /api/foto
    try {
      const r = await put(pathname, buf, { ...opts, access: 'private' });
      return { url: PRIVATE_PREFIX + encodeURIComponent(r.pathname), pathname: r.pathname };
    } catch (e2) { throw e; }
  }
}

export async function removeBlobs(list) {
  if (!list.length) return;
  if (process.env.GP_DEV_BLOB_DIR) {
    for (const f of list) if (f.pathname) await fs.rm(path.join(process.env.GP_DEV_BLOB_DIR, f.pathname), { force: true });
    return;
  }
  const { del } = await import('@vercel/blob');
  try { await del(list.map(f => (f.url.startsWith(PRIVATE_PREFIX) ? f.pathname : f.url))); } catch (e) { console.error('blob del', e); }
}

export async function readPrivate(pathname) {
  const { get } = await import('@vercel/blob');
  return get(pathname, { access: 'private' });
}
