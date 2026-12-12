import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET } from '../app/api/survivors/route';

describe('GET /api/survivors', () => {
  it('accepts the dashboard default newest sort for every preset', async () => {
    for (const preset of ['strict', 'default', 'loose']) {
      const res = await GET(
        new NextRequest(
          `http://localhost/api/survivors?lp=all&preset=${preset}&sort=newest&limit=5`
        )
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.sort).toBe('newest');
      expect(body.preset).toBe(preset);
      expect(Array.isArray(body.items)).toBe(true);
    }
  });

  it('rejects an unknown sort', async () => {
    const res = await GET(
      new NextRequest('http://localhost/api/survivors?lp=all&preset=default&sort=banana')
    );
    expect(res.status).toBe(400);
  });
});
