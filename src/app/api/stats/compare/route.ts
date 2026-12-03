import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import { computeCompare } from '@/lib/stats';

const QuerySchema = z.object({
  preset: z.enum(['strict', 'default', 'loose']).default('default'),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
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
    const rows = computeCompare(registry, parsed.data.preset);
    return NextResponse.json({ preset: parsed.data.preset, rows, dataSource: source });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load registry', code: 'registry_unavailable' },
      { status: 500 }
    );
  }
}
