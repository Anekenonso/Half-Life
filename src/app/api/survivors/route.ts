import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import { computeSurvivors } from '@/lib/stats';

const QuerySchema = z.object({
  lp: z.string().trim().min(1).default('all'),
  preset: z.enum(['strict', 'default', 'loose']).default('default'),
  sort: z.enum(['newest', 'age', 'res', 'vol24']).default('newest'),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    lp: searchParams.get('lp') ?? undefined,
    preset: searchParams.get('preset') ?? undefined,
    sort: searchParams.get('sort') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
    offset: searchParams.get('offset') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', code: 'invalid_params' },
      { status: 400 }
    );
  }

  try {
    const cfg = getServerConfig();
    const { registry, source } = await loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl);
    const { lp, preset, sort, limit, offset } = parsed.data;

    if (lp !== 'all' && !registry.launchpads.includes(lp)) {
      return NextResponse.json(
        { error: 'Unknown launchpad', code: 'unknown_launchpad' },
        { status: 400 }
      );
    }

    const result = computeSurvivors(registry, { lp, preset, sort, limit, offset });
    return NextResponse.json({ ...result, dataSource: source });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load registry', code: 'registry_unavailable' },
      { status: 500 }
    );
  }
}
