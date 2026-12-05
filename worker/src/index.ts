import { DurableObject } from 'cloudflare:workers';

const DROP_ID_RE = /^[a-f0-9]{32}$/;
const B64URL_RE = /^[A-Za-z0-9_-]+$/;
const DEFAULT_TTL_MS = 10 * 60 * 1000;
const POST_CONSUME_KEEP_MS = 90 * 1000;
const MAX_BODY_BYTES = 64 * 1024;

const ALLOWED_ORIGINS = new Set([
  'https://agywrapped.yassinr.me',
  'https://antigravitywrapped.pages.dev',
]);

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const enc = new TextEncoder();
  return crypto.subtle.timingSafeEqual(enc.encode(a), enc.encode(b));
}

function makeHeaders(origin: string | null, extra: Record<string, string> = {}): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    Pragma: 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    ...extra,
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Vary'] = 'Origin';
  }
  return headers;
}

interface DropRow {
  status: string;
  owner_hash: string;
  ciphertext: string | null;
  iv: string | null;
  expires_at: number;
  [key: string]: SqlStorageValue;
}

export class OneTimeDropDO extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS drop_state (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          status TEXT NOT NULL,
          owner_hash TEXT NOT NULL,
          ciphertext TEXT,
          iv TEXT,
          expires_at INTEGER NOT NULL
        )
      `);
    });
  }

  private getRow(): DropRow | null {
    const rows = this.ctx.storage.sql
      .exec<DropRow>('SELECT status, owner_hash, ciphertext, iv, expires_at FROM drop_state WHERE id = 1')
      .toArray();
    return rows[0] ?? null;
  }

  async createDrop(
    ownerTokenHash: string,
    ciphertext: string,
    iv: string,
    ttlMs: number = DEFAULT_TTL_MS
  ): Promise<{ ok: boolean; expiresAtMs?: number; error?: string }> {
    const existing = this.getRow();
    if (existing) {
      return { ok: false, error: 'Drop already exists' };
    }
    const clampedTtl = Math.max(30_000, Math.min(DEFAULT_TTL_MS, Math.round(ttlMs)));
    const expiresAtMs = Date.now() + clampedTtl;

    this.ctx.storage.sql.exec(
      `INSERT INTO drop_state (id, status, owner_hash, ciphertext, iv, expires_at)
       VALUES (1, 'pending', ?, ?, ?, ?)`,
      ownerTokenHash,
      ciphertext,
      iv,
      expiresAtMs
    );
    await this.ctx.storage.setAlarm(expiresAtMs);
    return { ok: true, expiresAtMs };
  }

  async consumeDrop(): Promise<
    { ok: true; ciphertext: string; iv: string } | { ok: false; status: string }
  > {
    const row = this.getRow();
    if (!row) {
      return { ok: false, status: 'missing' };
    }
    const now = Date.now();
    if (row.status !== 'pending' || now > row.expires_at || !row.ciphertext || !row.iv) {
      if (row.status === 'pending' && now > row.expires_at) {
        this.ctx.storage.sql.exec(
          "UPDATE drop_state SET status = 'expired', ciphertext = NULL, iv = NULL WHERE id = 1"
        );
        await this.ctx.storage.setAlarm(now + POST_CONSUME_KEEP_MS);
        return { ok: false, status: 'expired' };
      }
      return { ok: false, status: row.status };
    }

    const ciphertext = row.ciphertext;
    const iv = row.iv;
    // Persist consumed state & wipe ciphertext immediately before returning
    this.ctx.storage.sql.exec(
      "UPDATE drop_state SET status = 'opened', ciphertext = NULL, iv = NULL WHERE id = 1"
    );
    await this.ctx.storage.setAlarm(now + POST_CONSUME_KEEP_MS);
    return { ok: true, ciphertext, iv };
  }

  async getStatus(ownerTokenHash: string): Promise<{ ok: boolean; status?: string }> {
    const row = this.getRow();
    if (!row) return { ok: true, status: 'missing' };
    if (!timingSafeHexEqual(row.owner_hash, ownerTokenHash)) {
      return { ok: false };
    }
    if (row.status === 'pending' && Date.now() > row.expires_at) {
      this.ctx.storage.sql.exec(
        "UPDATE drop_state SET status = 'expired', ciphertext = NULL, iv = NULL WHERE id = 1"
      );
      return { ok: true, status: 'expired' };
    }
    return { ok: true, status: row.status };
  }

  async revokeDrop(ownerTokenHash: string): Promise<{ ok: boolean }> {
    const row = this.getRow();
    if (!row) return { ok: true };
    if (!timingSafeHexEqual(row.owner_hash, ownerTokenHash)) {
      return { ok: false };
    }
    this.ctx.storage.sql.exec(
      "UPDATE drop_state SET status = 'deleted', ciphertext = NULL, iv = NULL WHERE id = 1"
    );
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    return { ok: true };
  }

  async alarm(): Promise<void> {
    this.ctx.storage.sql.exec('DELETE FROM drop_state');
    await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const headers = makeHeaders(origin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    // POST /api/drop -> create single-use encrypted drop
    if (url.pathname === '/api/drop' && request.method === 'POST') {
      const contentLen = Number(request.headers.get('content-length') || '0');
      if (contentLen > MAX_BODY_BYTES) {
        return Response.json({ error: 'Payload too large' }, { status: 413, headers });
      }
      const rawText = await request.text();
      if (rawText.length > MAX_BODY_BYTES) {
        return Response.json({ error: 'Payload too large' }, { status: 413, headers });
      }

      let body: { id?: unknown; ownerToken?: unknown; ciphertext?: unknown; iv?: unknown };
      try {
        body = JSON.parse(rawText);
      } catch {
        return Response.json({ error: 'Invalid JSON' }, { status: 400, headers });
      }

      if (
        typeof body.id !== 'string' ||
        !DROP_ID_RE.test(body.id) ||
        typeof body.ownerToken !== 'string' ||
        body.ownerToken.length < 16 ||
        body.ownerToken.length > 128 ||
        typeof body.ciphertext !== 'string' ||
        !B64URL_RE.test(body.ciphertext) ||
        typeof body.iv !== 'string' ||
        !B64URL_RE.test(body.iv) ||
        body.iv.length < 12 ||
        body.iv.length > 32
      ) {
        return Response.json({ error: 'Invalid drop fields' }, { status: 400, headers });
      }

      const ownerHash = await sha256Hex(body.ownerToken);
      const stub = env.ONE_TIME_DROPS.getByName(body.id);
      const res = await stub.createDrop(ownerHash, body.ciphertext, body.iv, DEFAULT_TTL_MS);
      if (!res.ok) {
        return Response.json({ error: res.error || 'Conflict' }, { status: 409, headers });
      }

      console.log(JSON.stringify({ event: 'drop_created', bytes: body.ciphertext.length }));
      return Response.json({ ok: true, id: body.id, expiresAtMs: res.expiresAtMs }, { status: 201, headers });
    }

    // Routes /api/drop/:id and /api/drop/:id/status
    const statusMatch = url.pathname.match(/^\/api\/drop\/([a-f0-9]{32})\/status$/);
    if (statusMatch && request.method === 'GET') {
      const auth = request.headers.get('Authorization') || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
      if (!token) {
        return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
      }
      const ownerHash = await sha256Hex(token);
      const stub = env.ONE_TIME_DROPS.getByName(statusMatch[1]);
      const res = await stub.getStatus(ownerHash);
      if (!res.ok) {
        return Response.json({ error: 'Forbidden' }, { status: 403, headers });
      }
      return Response.json({ status: res.status }, { status: 200, headers });
    }

    const dropMatch = url.pathname.match(/^\/api\/drop\/([a-f0-9]{32})$/);
    if (dropMatch) {
      const dropId = dropMatch[1];
      const stub = env.ONE_TIME_DROPS.getByName(dropId);

      if (request.method === 'HEAD') {
        return new Response(null, { status: 204, headers });
      }

      if (request.method === 'GET') {
        const res = await stub.consumeDrop();
        if (!res.ok) {
          console.log(JSON.stringify({ event: 'drop_gone', status: res.status }));
          return Response.json({ error: 'Link opened or expired', status: res.status }, { status: 410, headers });
        }
        console.log(JSON.stringify({ event: 'drop_consumed' }));
        return Response.json({ ciphertext: res.ciphertext, iv: res.iv }, { status: 200, headers });
      }

      if (request.method === 'DELETE') {
        const auth = request.headers.get('Authorization') || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        if (!token) {
          return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
        }
        const ownerHash = await sha256Hex(token);
        const res = await stub.revokeDrop(ownerHash);
        if (!res.ok) {
          return Response.json({ error: 'Forbidden' }, { status: 403, headers });
        }
        console.log(JSON.stringify({ event: 'drop_revoked' }));
        return Response.json({ ok: true }, { status: 200, headers });
      }
    }

    return Response.json({ error: 'Not found' }, { status: 404, headers });
  },
} satisfies ExportedHandler<Env>;
