import { describe, expect, it } from 'vitest';
import { scan } from '../../scripts/secrets.ts';
describe('secret scan', () => {
  it('catches keys', () => {
    // Joined here so this file does not trip its own rule.
    expect(scan(['-----BEGIN', 'PRIVATE KEY-----'].join(' '))).toEqual(['private key']);
    expect(scan(`token: ${'ghp_' + 'a1'.repeat(18)}`)).toEqual(['GitHub token']);
    expect(scan(`${'AKIA' + 'ABCDEFGHIJKLMNOP'}`)).toEqual(['AWS access key']);
    expect(scan(`api_key${'='}"${'x9'.repeat(12)}"`)).toEqual(['secret in a setting']);
  });
  it('leaves file hashes and ordinary words alone', () => {
    expect(scan(`"recordHash": "${'ab12'.repeat(16)}"`)).toEqual([]);
    expect(scan('The password field is never used here.')).toEqual([]);
  });
});
