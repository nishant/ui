// Types shared by the Google sign-in kit (nish-ui/server) and its React pieces. Types only: nothing here is
// emitted as code, so the browser entry never pulls in the server's dependencies.

export type AuthMode = 'password' | 'both' | 'google';

export type AuthErrorCode =
  | 'state'
  | 'denied'
  | 'unverified'
  | 'google'
  | 'config'
  | 'disabled'
  | 'sso'
  | 'mismatch'
  | 'rate'
  | 'refused';

export interface Identity {
  /** base64url(HMAC-SHA256(NISH_UID_KEY, sub)).slice(0, 22); for password sessions: the uid of 'owner:' + ownerEmail. */
  uid: string;
  /** Google subject; null for password sessions. Never sent to the browser. */
  sub: string | null;
  /** The token's nonce, one per sign-in; 'password' for a password session. Never sent to the browser. */
  sid: string;
  /** Sign-in time in seconds (0 for a password session). */
  iat: number;
  /** Expiry of the identity token in seconds (0 for a password session). */
  exp: number;
  /** Lowercased. */
  email: string;
  name: string | null;
  picture: string | null;
  roles: string[];
  grants: string[];
  owner: boolean;
  via: 'google' | 'password' | 'dev';
}

/** What the browser gets: the identity without the subject and the session id. */
export type IdentityView = Omit<Identity, 'sub' | 'sid'>;

export interface MeData {
  /** A valid, not disabled session exists. */
  authed: boolean;
  /** authed and the identity holds the app's access grant. */
  access: boolean;
  mode: AuthMode;
  /** Which sign-in options to show to this request. */
  signIn: { google: boolean; password: boolean };
  /** A hint cookie exists, so the UI may try silent sign-in once. */
  hint: boolean;
  user: IdentityView | null;
  reason?: 'disabled' | 'no_access';
}

export type AuthEvent =
  | {
      type: 'auth.sign_in';
      app: string;
      uid: string;
      sub: string;
      sid: string;
      email: string;
      via: Identity['via'];
      listed: boolean;
      silent: boolean;
    }
  | { type: 'auth.sign_in_failed'; app: string; code: AuthErrorCode; email?: string }
  | { type: 'auth.sign_out'; app: string; uid: string; sub: string | null; sid: string }
  | { type: 'auth.denied'; app: string; uid: string; email: string; grant: string };
