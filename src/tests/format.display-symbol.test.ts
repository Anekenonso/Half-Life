import { describe, expect, it } from 'vitest';
import { displaySymbol } from '@/lib/format';

describe('displaySymbol', () => {
  it('masks slurs in launchpad token names', () => {
    expect(displaySymbol('Real Niga')).toBe('Real •••');
    expect(displaySymbol('NIGGA')).toBe('•••');
    expect(displaySymbol('n1gga-coin')).toBe('•••-coin');
  });
  it('leaves ordinary symbols untouched', () => {
    expect(displaySymbol('EVIL')).toBe('EVIL');
    expect(displaySymbol('kittylick')).toBe('kittylick');
    expect(displaySymbol('Nigeria')).toBe('Nigeria');
    expect(displaySymbol('CALYPSO')).toBe('CALYPSO');
  });
  it('passes through empty values', () => {
    expect(displaySymbol(null)).toBeNull();
    expect(displaySymbol(undefined)).toBeNull();
    expect(displaySymbol('')).toBeNull();
  });
});
