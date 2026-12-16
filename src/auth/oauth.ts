import {InAppBrowser} from 'react-native-inappbrowser-reborn';

export type OAuthProvider = 'google' | 'apple' | 'microsoft' | 'sso';
// The backend & Google OAuth allow https://yizelearn.com/auth/callback, which bridges mobile sessions back to yizelearn://auth/callback.
export const MOBILE_OAUTH_REDIRECT = 'https://yizelearn.com/auth/callback';
export const MOBILE_OAUTH_RETURN_SCHEME = 'yizelearn://auth/callback';

// Pure-JS SHA-256 (FIPS 180-4) so PKCE S256 works identically on Hermes, JSC, and Jest with zero native deps.
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(x: number, n: number) {
  return (x >>> n) | (x << (32 - n));
}

function sha256Bytes(ascii: string): Uint8Array {
  const bytes = new Uint8Array(ascii.length);
  for (let i = 0; i < ascii.length; i++) bytes[i] = ascii.charCodeAt(i) & 0xff;
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Int32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getInt32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, i) => outView.setUint32(i * 4, v >>> 0, false));
  return out;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function base64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += B64_CHARS[(triple >> 18) & 63];
    out += B64_CHARS[(triple >> 12) & 63];
    if (i + 1 < bytes.length) out += B64_CHARS[(triple >> 6) & 63];
    if (i + 2 < bytes.length) out += B64_CHARS[triple & 63];
  }
  return out;
}

function randomBytes(len: number): Uint8Array {
  const arr = new Uint8Array(len);
  const cryptoObj = (globalThis as {crypto?: {getRandomValues?: (a: Uint8Array) => Uint8Array}}).crypto;
  if (cryptoObj?.getRandomValues) {
    cryptoObj.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return arr;
}

export function createPkcePair() {
  const codeVerifier = base64Url(randomBytes(32));
  const codeChallenge = base64Url(sha256Bytes(codeVerifier));
  const state = base64Url(randomBytes(16));
  return {codeVerifier, codeChallenge, state};
}

export function parseCallbackUrl(url: string): {code?: string; state?: string; error?: string} {
  const qIndex = url.indexOf('?');
  if (qIndex === -1) return {};
  const query = url.slice(qIndex + 1).split('#')[0];
  const result: {code?: string; state?: string; error?: string} = {};
  for (const part of query.split('&')) {
    const [k, v] = part.split('=');
    if (!k) continue;
    const key = decodeURIComponent(k);
    const val = v ? decodeURIComponent(v.replace(/\+/g, ' ')) : '';
    if (key === 'code') result.code = val;
    if (key === 'state') result.state = val;
    if (key === 'error') result.error = val;
  }
  return result;
}

export async function runAuthBrowserSession(authorizeUrl: string, expectedState: string): Promise<{code: string; state: string}> {
  if (!(await InAppBrowser.isAvailable())) {
    throw new Error('In-app authentication browser is unavailable on this device.');
  }
  const result = await InAppBrowser.openAuth(authorizeUrl, MOBILE_OAUTH_RETURN_SCHEME, {
    ephemeralWebSession: false,
    showTitle: true,
    enableUrlBarHiding: true,
    enableDefaultShare: false,
    preferredBarTintColor: '#132A46',
    preferredControlTintColor: '#FFFFFF',
    toolbarColor: '#132A46',
  });
  if (result.type === 'cancel' || result.type === 'dismiss') {
    throw new Error('Sign-in was cancelled.');
  }
  if (result.type !== 'success' || !result.url) {
    throw new Error('Could not complete sign-in with the provider.');
  }
  const {code, state, error} = parseCallbackUrl(result.url);
  if (error) {
    throw new Error(error === 'access_denied' ? 'Sign-in was cancelled.' : `Provider sign-in failed (${error}).`);
  }
  if (!code || !state || state !== expectedState) {
    throw new Error('Sign-in session did not match. Please try again.');
  }
  return {code, state};
}
