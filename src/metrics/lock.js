/**
 * The password on the learner numbers.
 *
 * metrics.json is public: it sits on the `metrics` branch of a public
 * repository, so a password that only the page asks for would hide nothing.
 * With DASHBOARD_PASSWORD set, the job encrypts the file before pushing it and
 * the page decrypts it on the reader's own device. Both use this code:
 * WebCrypto is in Node as well as in browsers.
 *
 * THE LOCKED FILE
 *   { locked: 1, iterations, salt, iv, data }
 * `data` is metrics.json's text in AES-256-GCM, which also tells a wrong key
 * from the right one. The key is PBKDF2-SHA-256 of the password. The salt is
 * kept for as long as the password is, so a device that remembers the key can
 * open the next day's file; the iv is new on every write.
 *
 * Anyone can download the file and try passwords on it at leisure, so it is as
 * strong as the password: see MIN_LENGTH.
 */

/** Shorter than this, a password can be guessed from the file alone. */
export const MIN_LENGTH = 12

/** Slows each guess down, to under a second for someone who knows it (OWASP's figure for this hash). */
const ITERATIONS = 600_000

const toBase64 = (bytes) => btoa(Array.from(new Uint8Array(bytes), (b) => String.fromCharCode(b)).join(''))
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
const random = (length) => crypto.getRandomValues(new Uint8Array(length))
const aes = (key) => crypto.subtle.importKey('raw', fromBase64(key), 'AES-GCM', false, ['encrypt', 'decrypt'])

export const isLocked = (file) => file?.locked === 1

/** What goes into a key besides the password, for a password not used before. */
export const newSalt = () => ({ salt: toBase64(random(16)), iterations: ITERATIONS })

/** The key a password gives with a file's salt, as text. Spaces around it, as a paste can bring, don't count. */
export async function keyFor(password, { salt, iterations }) {
  const typed = new TextEncoder().encode(password.trim().normalize('NFKC'))
  const material = await crypto.subtle.importKey('raw', typed, 'PBKDF2', false, ['deriveBits'])
  return toBase64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations }, material, 256))
}

/** `text`, locked with a key made from the same `salt` and `iterations`. */
export async function lock(text, key, { salt, iterations }) {
  const iv = random(12)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key), new TextEncoder().encode(text))
  return { locked: 1, iterations, salt, iv: toBase64(iv), data: toBase64(data) }
}

/** The text of a locked file, or null when the key isn't its key. */
export async function unlock(file, key) {
  try {
    const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(file.iv) }, await aes(key), fromBase64(file.data))
    return new TextDecoder().decode(text)
  } catch {
    return null
  }
}
