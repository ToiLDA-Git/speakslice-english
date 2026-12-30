interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  AI?: AiBinding;
}

const ALLOWED_SPEAKERS = new Set([
  'luna', 'asteria', 'athena', 'aurora', 'cordelia', 'cora', 'delia', 'helena',
  'hera', 'iris', 'juno', 'ophelia', 'pandora', 'phoebe', 'thalia', 'theia', 'vesta',
  'apollo', 'arcas', 'aries', 'atlas', 'draco', 'hermes', 'hyperion', 'janus',
  'jupiter', 'mars', 'neptune', 'odysseus', 'orion', 'orpheus', 'pluto', 'saturn', 'zeus',
]);

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const PBKDF2_ITERATIONS = 100_000;

function corsHeaders(origin: string | null): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function json(data: unknown, status = 200, origin: string | null = null): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(origin),
    },
  });
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hashPassword(password: string, saltBytes: Uint8Array): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes as BufferSource, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return toBase64(new Uint8Array(bits));
}

function randomToken(byteLen = 32): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLen));
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function getSessionUserId(request: Request, env: Env): Promise<string | null> {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;

  const row = await env.DB.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?')
    .bind(token)
    .first<{ user_id: string; expires_at: number }>();

  if (!row || row.expires_at < Date.now()) return null;
  return row.user_id;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (url.pathname === '/api/health' && request.method === 'GET') {
        return json({ ok: true, service: 'speakslice-sync', tts: Boolean(env.AI), ts: Date.now() }, 200, origin);
      }

      // Free human-like English TTS powered by Cloudflare Workers AI (@cf/deepgram/aura-2-en)
      if (url.pathname === '/api/tts' && request.method === 'GET') {
        if (!env.AI) {
          return json({ error: 'Workers AI binding not configured.' }, 503, origin);
        }
        const text = (url.searchParams.get('text') ?? '').trim();
        const speakerRaw = (url.searchParams.get('speaker') ?? 'luna').toLowerCase();
        const speaker = ALLOWED_SPEAKERS.has(speakerRaw) ? speakerRaw : 'luna';

        if (!text) return json({ error: 'Missing text parameter.' }, 400, origin);
        if (text.length > 500) return json({ error: 'Text exceeds 500 characters.' }, 400, origin);

        const aiResult = await env.AI.run('@cf/deepgram/aura-2-en', {
          text,
          speaker,
          encoding: 'mp3',
        });

        const body =
          aiResult instanceof Response
            ? await aiResult.arrayBuffer()
            : aiResult instanceof ReadableStream || aiResult instanceof ArrayBuffer || aiResult instanceof Uint8Array
              ? aiResult
              : null;

        if (!body) {
          return json({ error: 'Unexpected TTS response format.' }, 502, origin);
        }

        return new Response(body as BodyInit, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'public, max-age=604800, immutable',
            ...corsHeaders(origin),
          },
        });
      }

      if (url.pathname === '/api/auth/register' && request.method === 'POST') {
        const body = (await request.json().catch(() => null)) as {
          username?: string;
          password?: string;
        } | null;
        const username = (body?.username ?? '').trim().toLowerCase();
        const password = body?.password ?? '';

        if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
          return json(
            { error: 'Username must be 3-32 characters (letters, numbers, ., _, -).' },
            400,
            origin
          );
        }
        if (password.length < 6) {
          return json({ error: 'Password must be at least 6 characters.' }, 400, origin);
        }

        const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ?')
          .bind(username)
          .first();
        if (existing) {
          return json({ error: 'Username is already registered.' }, 409, origin);
        }

        const userId = crypto.randomUUID();
        const saltBytes = crypto.getRandomValues(new Uint8Array(16));
        const salt = toBase64(saltBytes);
        const passwordHash = await hashPassword(password, saltBytes);
        const now = Date.now();

        await env.DB.prepare(
          'INSERT INTO users (id, username, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)'
        )
          .bind(userId, username, passwordHash, salt, now)
          .run();

        const token = randomToken(32);
        await env.DB.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
          .bind(token, userId, now + SESSION_TTL_MS)
          .run();

        return json({ token, username }, 201, origin);
      }

      if (url.pathname === '/api/auth/login' && request.method === 'POST') {
        const body = (await request.json().catch(() => null)) as {
          username?: string;
          password?: string;
        } | null;
        const username = (body?.username ?? '').trim().toLowerCase();
        const password = body?.password ?? '';

        const user = await env.DB.prepare(
          'SELECT id, username, password_hash, salt FROM users WHERE username = ?'
        )
          .bind(username)
          .first<{ id: string; username: string; password_hash: string; salt: string }>();

        if (!user) {
          return json({ error: 'Invalid username or password.' }, 401, origin);
        }

        const candidateHash = await hashPassword(password, fromBase64(user.salt));
        if (!timingSafeEqual(fromBase64(candidateHash), fromBase64(user.password_hash))) {
          return json({ error: 'Invalid username or password.' }, 401, origin);
        }

        const token = randomToken(32);
        await env.DB.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
          .bind(token, user.id, Date.now() + SESSION_TTL_MS)
          .run();

        return json({ token, username: user.username }, 200, origin);
      }

      if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
        const auth = request.headers.get('Authorization') || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        if (token) {
          await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
        }
        return json({ ok: true }, 200, origin);
      }

      if (url.pathname === '/api/state' && request.method === 'GET') {
        const userId = await getSessionUserId(request, env);
        if (!userId) return json({ error: 'Unauthorized' }, 401, origin);

        const row = await env.DB.prepare(
          'SELECT state_json, updated_at FROM user_states WHERE user_id = ?'
        )
          .bind(userId)
          .first<{ state_json: string; updated_at: number }>();

        if (!row) return json({ state: null, updatedAt: null }, 200, origin);
        return json({ state: JSON.parse(row.state_json), updatedAt: row.updated_at }, 200, origin);
      }

      if (url.pathname === '/api/state' && request.method === 'PUT') {
        const userId = await getSessionUserId(request, env);
        if (!userId) return json({ error: 'Unauthorized' }, 401, origin);

        const body = (await request.json().catch(() => null)) as { state?: unknown } | null;
        if (!body || typeof body.state !== 'object' || body.state === null) {
          return json({ error: 'Missing state object.' }, 400, origin);
        }

        const serialized = JSON.stringify(body.state);
        if (serialized.length > 512_000) {
          return json({ error: 'State payload exceeds 512 KB limit.' }, 413, origin);
        }

        const now = Date.now();
        await env.DB.prepare(
          `INSERT INTO user_states (user_id, state_json, updated_at)
           VALUES (?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
        )
          .bind(userId, serialized, now)
          .run();

        return json({ ok: true, updatedAt: now }, 200, origin);
      }

      return json({ error: 'Not found' }, 404, origin);
    } catch (err) {
      console.error(JSON.stringify({ event: 'worker_error', path: url.pathname, error: String(err) }));
      return json({ error: 'Internal server error' }, 500, origin);
    }
  },
};
