import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { zip } from '../../src/integrations/pack.ts';

describe('the zip writer', () => {
  const entries = [{ name: 'a/b.txt', body: Buffer.from('baha '.repeat(200)) }, { name: 'c.bin', body: Buffer.from([1, 2, 3]) }];
  const file = zip(entries, '2026-12-22');
  it('gives the same file for the same content', () => expect(zip(entries, '2026-12-22').equals(file)).toBe(true));
  it('packs text and leaves small files as they are', () => {
    expect(file.readUInt16LE(8)).toBe(8);
    expect(file.length).toBeLessThan(400);
    const start = 30 + file.readUInt16LE(26);
    expect(inflateRawSync(file.subarray(start, start + file.readUInt32LE(18))).toString()).toBe('baha '.repeat(200));
  });
  it('lists every file at the end', () => {
    const end = file.length - 22;
    expect(file.readUInt32LE(end)).toBe(0x06054b50);
    expect(file.readUInt16LE(end + 10)).toBe(2);
    expect(file.readUInt32LE(file.readUInt32LE(end + 16))).toBe(0x02014b50);
  });
});
