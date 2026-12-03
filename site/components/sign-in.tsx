import { useEffect, useRef } from 'react';
import { CodeBlock } from '../lib/code';
import { jsx } from '../lib/jsx';
import { GoogleMark } from '../../src/components/google-mark';
import { NoAccessCard, SignInCard, UserMenu } from '../../src/components/sign-in';
import type { MeData } from '../../src/auth-types';
import type { ComponentDoc } from './types';

// --- Sign in ------------------------------------------------------------------------

const USER: NonNullable<MeData['user']> = {
  uid: 'u-demo',
  iat: 0,
  exp: 0,
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  picture: null,
  roles: ['family', 'guest'],
  grants: ['notes:view'],
  owner: false,
  via: 'google',
};

const SIGNED_OUT: MeData = { authed: false, access: false, mode: 'both', signIn: { google: true, password: true }, hint: false, user: null };
const GOOGLE_ONLY: MeData = { ...SIGNED_OUT, mode: 'google', signIn: { google: true, password: false } };
const NO_ACCESS: MeData = { ...SIGNED_OUT, authed: true, signIn: { google: true, password: false }, user: USER, reason: 'no_access' };
const DISABLED: MeData = { ...NO_ACCESS, reason: 'disabled' };
const SIGNED_IN: MeData = { ...NO_ACCESS, access: true, reason: undefined };

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const fakePassword = async (p: string) => {
  await wait(500);
  return p === 'demo' ? null : 'That password is not right.';
};
const fakeRequest = async () => {
  await wait(500);
  return null;
};

/** Presses "Ask Nish for access" once, so the sample shows the state after the request went out. */
function SentSample() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector('button')?.click();
  }, []);
  return (
    <div ref={box} className="w-full">
      <NoAccessCard appName="Notes" me={NO_ACCESS} onSignOut={() => {}} onRequestAccess={fakeRequest} />
    </div>
  );
}

const SERVER = `// server.ts
import { Hono } from 'hono';
import { createGoogleAuth } from '@nish/ui/server';
import { crossSiteGuard, mountGoogleAuth, requireGrant } from '@nish/ui/server/hono';

const auth = createGoogleAuth({
  app: 'notes',
  appName: 'Notes',
  accessGrant: 'notes:view',
  sessionSecret: () => process.env.SESSION_SECRET!,
  onEvent: (e) => console.log(e.type), // never log e.sub or e.sid in a public app
});

const app = new Hono();
app.use('/api/*', crossSiteGuard());
mountGoogleAuth(app, auth, { secure: (c) => c.req.header('cf-ray') !== undefined });

app.use('/api/notes/*', requireGrant(auth, 'notes:view'));
app.post('/api/notes', requireGrant(auth, 'notes:edit'), (c) => c.json({ ok: true }));`;

const CLIENT = `// App.tsx
import { useState } from 'react';
import { NoAccessCard, SignInCard, UserMenu, authErrorFromUrl, useIdentity } from '@nish/ui';

export function Gate({ children }: { children: React.ReactNode }) {
  const { me, loading, signOut } = useIdentity();
  const [error] = useState(authErrorFromUrl);
  if (loading) return null;
  if (!me?.authed) return <SignInCard appName="Notes" me={me} error={error} returnTo="/" />;
  if (!me.access) return <NoAccessCard appName="Notes" me={me} onSignOut={signOut} onRequestAccess={askForAccess} />;
  return <><UserMenu me={me} onSignOut={signOut} />{children}</>;
}`;

const ROLES = `// C:\\Apps\\.auth\\roles.json (path from NISH_ROLES_FILE), version 1
{
  "version": 1,
  "roles": {
    "family": ["notes:view", "notes:edit"],
    "friend": ["notes:view"],
    "guest": []
  },
  "users": {
    "someone@example.com": { "roles": ["family"], "grants": ["photos:album:summer"] },
    "other@example.com": { "roles": ["friend"], "disabled": true, "note": "Left the group" }
  }
}

// role -> grants. "owner" is built in and holds "*". "guest" applies to every verified Google account.
// A grant is app:action or app:thing:id. "notes:*" matches every grant that starts with "notes:".
// sessionVersion: bump it to sign one person out of every app.`;

const GRANTS = `| App   | Access grant (accessGrant) | Other grants checked | Public without sign-in |
| ----- | -------------------------- | -------------------- | ---------------------- |
| notes | notes:view                 | notes:edit on writes | /health                |
| photos | photos:view               | photos:album:<id>    | /api/public            |

The owner holds "*" and passes every check. List an app's grants here before you write requireGrant calls,
and keep the access grant the same in the app and in roles.json.`;

const REFERENCE = `// Everything else the server kit exports, for apps that need a piece of it.
// Roles file
parseRolesFile(text)          // validates the text; { ok: true, value } or { ok: false, error }
resolveGrants(file, email, ownerEmail)  // roles and grants of one email; the owner ignores the file
hasGrant(grants, required)    // '*', an exact match, or 'app:*' as a prefix
createRolesStore({ file, ownerEmail })  // reloads the file when it changes, keeps the last good copy
GRANT_RE, MAX_ROLES_BYTES     // the grant pattern and the 256 KB size limit

// Identity cookie
createIdentityToken(secret, claims, now?, days?, nonce?)
verifyIdentityToken(secret, token, now?)   // the claims, or null for anything wrong
uidOf(key, sub)               // a stable id that does not reveal the Google subject
IDENTITY_DAYS, MAX_IDENTITY_TOKEN_BYTES    // 30 days, 1500 bytes

// Shared configuration (auth.env)
loadAuthConfig(env?)          // the file, with environment variables on top, checked
parseAuthEnv(text), readAuthFile(path), authFilePath(env?), authConfigFromEnv(env?), checkAuthConfig(config)
DEFAULT_AUTH_FILE             // C:\\Apps\\.auth\\auth.env

// Google flow and the Hono adapter
isDirectLocal(req), safeReturnPath(raw)    // dev sign-in check, same-site return path
GOOGLE_AUTHORIZE, GOOGLE_TOKEN, GOOGLE_JWKS, GOOGLE_ISSUERS, GATE_ACCESS_REQUESTS
authRequestOf(c, secure), sendAuth(c, response)  // for a route that calls auth.start or auth.me by hand
requireIdentity(auth)         // 401 when signed out, no grant check`;

export const signIn: ComponentDoc = {
  id: 'sign-in',
  name: 'Sign in',
  exports: ['SignInCard', 'NoAccessCard', 'UserMenu', 'GoogleMark', 'useIdentity', 'authErrorFromUrl'],
  summary:
    'Sign in with Google, the no-access screen and the account menu, for apps on the nish-ui/server Google sign-in kit.',
  importLine: "import { SignInCard, NoAccessCard, UserMenu, useIdentity, authErrorFromUrl } from '@nish/ui';",
  controls: [
    {
      key: 'view',
      label: 'Screen',
      type: 'select',
      options: ['signed out', 'google error', 'google only', 'no access', 'request sent', 'disabled', 'user menu'],
    },
  ],
  initial: { view: 'signed out' },
  render: (a) => {
    switch (a.view) {
      case 'google error':
        return <SignInCard key="err" appName="Notes" me={SIGNED_OUT} error="google" onPassword={fakePassword} />;
      case 'google only':
        return <SignInCard key="g" appName="Notes" me={GOOGLE_ONLY} />;
      case 'no access':
        return <NoAccessCard key="na" appName="Notes" me={NO_ACCESS} onSignOut={() => {}} onRequestAccess={fakeRequest} />;
      case 'request sent':
        return <SentSample key="sent" />;
      case 'disabled':
        return <NoAccessCard key="dis" appName="Notes" me={DISABLED} onSignOut={() => {}} onRequestAccess={fakeRequest} />;
      case 'user menu':
        return <UserMenu key="menu" me={SIGNED_IN} onSignOut={() => {}} />;
      default:
        return <SignInCard key="out" appName="Notes" me={SIGNED_OUT} onPassword={fakePassword} />;
    }
  },
  code: (a) => {
    switch (a.view) {
      case 'google error':
        return jsx('SignInCard', { appName: 'Notes', me: '{me}', error: 'google' });
      case 'google only':
        return jsx('SignInCard', { appName: 'Notes', me: '{me}' });
      case 'no access':
      case 'request sent':
      case 'disabled':
        return jsx('NoAccessCard', { appName: 'Notes', me: '{me}', onSignOut: '{signOut}', onRequestAccess: '{askForAccess}' });
      case 'user menu':
        return jsx('UserMenu', { me: '{me}', onSignOut: '{signOut}' });
      default:
        return jsx('SignInCard', { appName: 'Notes', me: '{me}', onPassword: '{checkPassword}' });
    }
  },
  stories: [
    {
      id: 'signed-out',
      name: 'Signed out, both options',
      note: 'The Google button is a plain link, so it works before the page hydrates. "Use the password instead" reveals the form; the fake check accepts "demo".',
      render: () => <SignInCard appName="Notes" me={SIGNED_OUT} onPassword={fakePassword} />,
    },
    {
      id: 'google-error',
      name: 'Signed out, with the google error',
      note: 'The code comes from authErrorFromUrl(). The sso code shows nothing: it only means the silent try found no session.',
      render: () => <SignInCard appName="Notes" me={SIGNED_OUT} error="google" onPassword={fakePassword} />,
    },
    {
      id: 'google-only',
      name: 'Google only',
      note: 'No onPassword, or a server in google mode: the password form is not rendered.',
      render: () => <SignInCard appName="Notes" me={GOOGLE_ONLY} />,
    },
    {
      id: 'no-access',
      name: 'No access',
      note: 'Signed in with an account that does not hold the access grant. "Ask Nish for access" runs a fake 500 ms request.',
      render: () => <NoAccessCard appName="Notes" me={NO_ACCESS} onSignOut={() => {}} onRequestAccess={fakeRequest} />,
    },
    {
      id: 'request-sent',
      name: 'Request sent',
      render: () => <SentSample />,
    },
    {
      id: 'disabled',
      name: 'Disabled account',
      note: 'me.reason is "disabled": a different text and no request button.',
      render: () => <NoAccessCard appName="Notes" me={DISABLED} onSignOut={() => {}} onRequestAccess={fakeRequest} />,
    },
    {
      id: 'user-menu',
      name: 'User menu',
      note: 'A 44px avatar button. It opens the email, the roles, "Use another account" and "Sign out"; on a phone it opens as a bottom sheet.',
      render: () => (
        <div className="flex w-full justify-end">
          <UserMenu me={SIGNED_IN} onSignOut={() => {}} />
        </div>
      ),
    },
    {
      id: 'google-mark',
      name: 'GoogleMark',
      note: 'The four-color G in Google\'s fixed brand colors. It is decorative: always put the words beside it.',
      render: () => (
        <div className="flex items-end gap-4">
          <GoogleMark size={18} />
          <GoogleMark size={32} />
          <GoogleMark size={48} />
        </div>
      ),
    },
    {
      id: 'client',
      name: 'In the app',
      wide: true,
      render: () => <CodeBlock code={CLIENT} title="App.tsx" />,
    },
    {
      id: 'server',
      name: 'Server: createGoogleAuth and mountGoogleAuth',
      note: 'The shared Google client, the owner and the roles file are read from C:\\Apps\\.auth\\auth.env (NISH_AUTH_FILE changes the path). The app only brings its own name, its access grant and a session secret.',
      wide: true,
      render: () => <CodeBlock code={SERVER} title="server.ts" />,
    },
    {
      id: 'reference',
      name: 'Server kit reference',
      wide: true,
      render: () => <CodeBlock code={REFERENCE} title="nish-ui/server" />,
    },
    {
      id: 'roles',
      name: 'Roles file',
      wide: true,
      render: () => <CodeBlock code={ROLES} title="roles.json" />,
    },
    {
      id: 'grants',
      name: 'Grant table template',
      note: 'Fill one in for every app before it adopts the kit.',
      wide: true,
      render: () => <CodeBlock code={GRANTS} title="Grants per app" />,
    },
  ],
  usage: `import { SignInCard, NoAccessCard, UserMenu, authErrorFromUrl, useIdentity } from '@nish/ui';

const { me, loading, signOut } = useIdentity();   // GET /api/me; one silent try per tab and session
const [error] = useState(authErrorFromUrl);        // reads and removes ?auth_error=

if (!me?.authed) return <SignInCard appName="Notes" me={me} error={error} />;
if (!me.access) return <NoAccessCard appName="Notes" me={me} onSignOut={signOut} />;
return <UserMenu me={me} onSignOut={signOut} />;`,
  guidelines: [
    'Use the kit\'s own screens instead of a local login page: the Google button follows Google\'s branding rules (white or near-black, a fixed outline, the four-color G) and must not be restyled with theme colors.',
    'The Google button is a link to the start route, not a form, so it works without JavaScript. Pass returnTo (a same-site path) to come back to the page that asked.',
    'useIdentity tries a silent Google sign-in once per tab and session when the server has a hint cookie. Pass silent: false to turn that off. Storage that throws just skips the try.',
    'me never carries the Google subject or the session id: the server removes them before they reach the browser.',
    'Leave onPassword out once an app is on Google only; the password form shows only when the server also allows it (me.signIn.password).',
    'Strings come from the provider (signInTitle, signInBody, noAccessBody, authError and the rest), so an app can translate them.',
  ],
};
