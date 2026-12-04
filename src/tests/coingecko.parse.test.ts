import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  normalizeImageUrl,
  parseMegafilterResponse,
  parsePoolsMultiResponse,
  parseTokensMultiResponse,
} from '../lib/coingecko';

function loadSample(name: string) {
  return JSON.parse(fs.readFileSync(path.resolve('docs/samples', name), 'utf8'));
}

describe('coingecko response parsers against recorded spike fixtures', () => {
  it('parses recorded megafilter fresh response', () => {
    const raw = loadSample('megafilter-fresh-pump-fun.json');
    const pools = parseMegafilterResponse(raw, 'pump-fun');
    expect(pools.length).toBeGreaterThan(0);
    expect(pools[0].mint).toBeTruthy();
    expect(pools[0].bornSec).toBeGreaterThan(0);
    expect(pools[0].dexId).toBe('pump-fun');
    expect(pools.some((p) => typeof p.imageUrl === 'string' && p.imageUrl.startsWith('https://'))).toBe(true);
  });

  it('parses recorded tokens/multi response and falls back to top_pools for graduated tokens', () => {
    const raw = loadSample('s4-graduated-tokens.json');
    const tokens = parseTokensMultiResponse(raw);
    expect(tokens.length).toBe(20);
    // In s4-graduated-tokens.json, token-level total_reserve_in_usd is null,
    // so parser must fall back to included top_pools[0].
    expect(tokens[0].reserveUsd).not.toBeNull();
    expect(tokens[0].volume24hUsd).not.toBeNull();
    expect(tokens[0].earliestPoolCreatedAtSec).not.toBeNull();
  });

  it('parses recorded pools/multi response with launchpad_details', () => {
    const raw = loadSample('s4-pools-multi.json');
    const pools = parsePoolsMultiResponse(raw);
    expect(pools.length).toBe(10);
    expect(typeof pools[0].completed).toBe('boolean');
  });

  it('treats missing fields as null', () => {
    const tokens = parseTokensMultiResponse({
      data: [
        {
          id: 'solana_MintX',
          type: 'token',
          attributes: {
            address: 'MintX',
            symbol: null,
            total_reserve_in_usd: null,
            volume_usd: null,
          },
        },
      ],
    });
    expect(tokens[0]).toMatchObject({
      mint: 'MintX',
      symbol: null,
      imageUrl: null,
      reserveUsd: null,
      volume24hUsd: null,
      graduatedAtSec: null,
      earliestPoolCreatedAtSec: null,
    });
    expect(normalizeImageUrl('missing.png')).toBeNull();
    expect(normalizeImageUrl('https://assets.geckoterminal.com/abc')).toBe(
      'https://assets.geckoterminal.com/abc'
    );
  });
});
