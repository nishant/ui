// A fake Google for tests: signs ID tokens with a throwaway RS256 key, serves them from a fake token endpoint and
// gives a local key set. Never touches the network.
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';

export const FAKE_CLIENT_ID = 'test-client.apps.googleusercontent.com';

/** @returns {Promise<{ fetch: typeof fetch, jwks: ReturnType<typeof createLocalJWKSet>, keys: object, sign: (claims?: object, o?: object) => Promise<string>, code: (claims?: object, o?: object) => Promise<string>, calls: Array<{ url: string, body: URLSearchParams }>, failToken: (status: number | null) => void }>} */
export async function fakeGoogle({ clientId = FAKE_CLIENT_ID, now = () => Date.now() } = {}) {
  const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
  const jwk = { ...(await exportJWK(publicKey)), kid: 'fake-1', alg: 'RS256', use: 'sig' };
  const keys = { keys: [jwk] };
  const jwks = createLocalJWKSet(keys);
  const codes = new Map();
  const calls = [];
  let forced = null;

  /** Signs an ID token. `claims` override the defaults; `o` can set issuer, audience, expiresIn (seconds from now) or issuedAt. */
  async function sign(claims = {}, o = {}) {
    const t = Math.floor(now() / 1000);
    const { sub = 'google-sub-1', ...rest } = claims;
    return new SignJWT({ email: 'someone@example.com', email_verified: true, name: 'Some One', ...rest })
      .setProtectedHeader({ alg: 'RS256', kid: 'fake-1' })
      .setSubject(sub)
      .setIssuer(o.issuer ?? 'https://accounts.google.com')
      .setAudience(o.audience ?? clientId)
      .setIssuedAt(o.issuedAt ?? t)
      .setExpirationTime(t + (o.expiresIn ?? 3600))
      .sign(privateKey);
  }

  /** Registers an ID token and returns the authorization code that the fake token endpoint exchanges for it. */
  async function code(claims = {}, o = {}) {
    const c = `code-${codes.size + 1}-${Math.random().toString(36).slice(2, 10)}`;
    codes.set(c, await sign(claims, o));
    return c;
  }

  async function fakeFetch(input, init = {}) {
    const url = String(input);
    const body = new URLSearchParams(typeof init.body === 'string' ? init.body : String(init.body ?? ''));
    calls.push({ url, body });
    if (!url.endsWith('/token') || init.method !== 'POST') return new Response('{}', { status: 404 });
    if (forced !== null) return new Response(JSON.stringify({ error: 'server_error' }), { status: forced });
    const idToken = codes.get(body.get('code') ?? '');
    if (!idToken || body.get('grant_type') !== 'authorization_code') return new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 });
    codes.delete(body.get('code'));
    return new Response(JSON.stringify({ id_token: idToken, token_type: 'Bearer' }), { status: 200, headers: { 'content-type': 'application/json' } });
  }

  return { fetch: fakeFetch, jwks, keys, sign, code, calls, failToken: (status) => { forced = status; } };
}
