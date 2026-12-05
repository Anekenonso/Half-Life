import { OG_IMAGE_SIZE, renderShareOgImage } from '@/lib/og-card';
import { parseShareWindow } from '@/lib/share';

export const alt = 'Half-Life Solana Launchpad Survival Card';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ lp: string; window: string }>;
}) {
  const { lp: rawLp, window: rawWin } = await params;
  const lp = decodeURIComponent(rawLp);
  const win = parseShareWindow(rawWin) ?? '24h';

  return renderShareOgImage(lp, win, 'default');
}
