import { NextRequest } from 'next/server';
import { renderShareOgImage } from '@/lib/og-card';
import { parseSharePreset, parseShareWindow } from '@/lib/share';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lp = searchParams.get('lp') ?? 'all';
  const win = parseShareWindow(searchParams.get('window') ?? '24h') ?? '24h';
  const preset = parseSharePreset(searchParams.get('preset') ?? undefined);

  return renderShareOgImage(lp, win, preset);
}
