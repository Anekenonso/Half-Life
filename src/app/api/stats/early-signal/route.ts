import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import { computeEarlySignal } from '@/lib/survival';

const QuerySchema = z.object({
  lp: z.string().trim().min(1).default('all'),
  preset: z.enum(['strict', 'default', 'loose']).default('default'),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    lp: searchParams.get('lp') ?? undefined,
    preset: searchParams.get('preset') ?? undefined,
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
    const { lp, preset } = parsed.data;

    if (lp !== 'all' && !registry.launchpads.includes(lp)) {
      return NextResponse.json(
        { error: 'Unknown launchpad', code: 'unknown_launchpad' },
        { status: 400 }
      );
    }

    const earlySignal = computeEarlySignal(registry, preset, lp);
    return NextResponse.json({
      lp,
      preset,
      ...earlySignal,
      dataSource: source,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load registry', code: 'registry_unavailable' },
      { status: 500 }
    );
  }
}
