/**
 * metrics.json, read and written by every script that uses it: plain, or
 * locked with the dashboard's password (src/metrics/lock.js) when there is one.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { isLocked, keyFor, lock, MIN_LENGTH, newSalt, unlock } from '../../src/metrics/lock.js'

/**
 * metrics.json as text: one day per line, so a day's commit on the `metrics`
 * branch shows as the handful of lines that changed rather than a reflow of
 * the whole file.
 */
export function stringifyFile(file) {
  const { days, ...head } = file
  const lines = Object.entries(days).map(([day, counts]) => `    ${JSON.stringify(day)}: ${JSON.stringify(counts)}`)
  const top = JSON.stringify(head, null, 2).replace(/\n}$/, '')
  return `${top},\n  "days": {\n${lines.join(',\n')}\n  }\n}\n`
}

/** The dashboard's password, or null when it has none and the numbers are public. */
export function dashboardPassword() {
  const password = process.env.DASHBOARD_PASSWORD?.trim()
  if (!password) return null
  if (password.length < MIN_LENGTH) {
    throw new Error(
      `DASHBOARD_PASSWORD needs at least ${MIN_LENGTH} characters: anyone can download the locked file and guess at a short one. Four unrelated words work well. Nothing was changed.`,
    )
  }
  return password
}

/** What a password locks files with, `{ salt, iterations, key }`, when it is new. Null without one. */
export async function newLock(password) {
  if (!password) return null
  const salt = newSalt()
  return { ...salt, key: await keyFor(password, salt) }
}

/**
 * What is stored at `path`, and the `lock` to write it back with (null for a
 * public file). `locked` is whether it is locked now, and `opened` is false when
 * that is with another password.
 *
 * A locked file with no password to open it is an error, never a fresh start:
 * a secret deleted by mistake must not put the numbers back in public.
 */
export async function readMetrics(path, password) {
  const file = await readFile(path, 'utf8').then(JSON.parse).catch(() => null)
  if (!isLocked(file)) return { file, lock: await newLock(password), opened: true, locked: false }
  if (!password) throw new Error('metrics.json is locked, and DASHBOARD_PASSWORD is not set to open it. Nothing was changed.')
  const { salt, iterations } = file
  const key = await keyFor(password, file)
  const text = await unlock(file, key)
  return text
    ? { file: JSON.parse(text), lock: { salt, iterations, key }, opened: true, locked: true }
    : { file: null, lock: await newLock(password), opened: false, locked: true }
}

/** A file's text as it is stored: locked, or one day per line without a lock. */
export const storedText = async (file, withLock) =>
  withLock ? `${JSON.stringify(await lock(stringifyFile(file), withLock.key, withLock))}\n` : stringifyFile(file)

export const writeMetrics = async (path, file, withLock) => writeFile(path, await storedText(file, withLock))
