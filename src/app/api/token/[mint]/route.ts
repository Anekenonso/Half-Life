import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import { computeTokenDetail } from '@/lib/stats';

const MintSchema = z
  .string()
  .trim()
  .min(20)
  .max(64)
  .regex(/^[1-9A-HJ-NP-Za-km-z]+$/);

const QuerySchema = z.object({
  preset: z.enum(['strict', 'default', 'loose']).default('default'),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ mint: string }> }
) {
  const { mint: rawMint } = await context.params;
  const mintParsed = MintSchema.safeParse(rawMint);
  if (!mintParsed.success) {
    return NextResponse.json(
      { error: 'Invalid mint address', code: 'invalid_mint' },
      { status: 400 }
    );
  }

  const { searchParams } = new URL(req.url);
  const queryParsed = QuerySchema.safeParse({
    preset: searchParams.get('preset') ?? undefined,
  });

  if (!queryParsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', code: 'invalid_params' },
      { status: 400 }
    );
  }

  try {
    const cfg = getServerConfig();
    const { registry, source } = await loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl);
    const detail = computeTokenDetail(registry, mintParsed.data, queryParsed.data.preset);

    if (!detail) {
      return NextResponse.json(
        { error: 'Token not found in followed registry', code: 'token_not_found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ token: detail, dataSource: source });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load registry', code: 'registry_unavailable' },
      { status: 500 }
    );
  }
}
