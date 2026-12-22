import { createHash } from 'node:crypto';

/** Stable JSON: key order and file formatting never change the hash, only content does. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
export const sha256 = (data: string | Uint8Array): string => createHash('sha256').update(data).digest('hex');
export const recordHash = (value: unknown): string => sha256(canonical(value));
