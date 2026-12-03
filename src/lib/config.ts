import { z } from 'zod';

export type PresetKey = 'strict' | 'default' | 'loose';

export interface AlivePreset {
  minRes: number;
  minVol24: number;
}

export const ALIVE_PRESETS: Record<PresetKey, AlivePreset> = {
  strict: { minRes: 5_000, minVol24: 1_000 },
  default: { minRes: 1_000, minVol24: 100 },
  loose: { minRes: 100, minVol24: 10 },
};

export const PRESET_KEYS: PresetKey[] = ['strict', 'default', 'loose'];

export const COLLECTOR_DEFAULTS = {
  samplePerRunPerDex: 15,
  entryMaxAgeMin: 60,
  maxFollowDays: 14,
  strikeMinGapSec: 50 * 60,
} as const;

export const DEFAULT_LAUNCHPAD_DEX_IDS = [
  'pump-fun',
  'meteora-dbc',
  'letsbonk-fun',
  'raydium-launchlab',
  'stonkfun',
];

const EnvSchema = z.object({
  COINGECKO_API_KEY: z.string().trim().optional().default(''),
  COINGECKO_API_BASE: z
    .string()
    .trim()
    .optional()
    .default('https://pro-api.coingecko.com/api/v3'),
  LAUNCHPAD_DEX_IDS: z.string().trim().optional().default(''),
  SOLANA_RPC_URL: z.string().trim().optional().default(''),
  DATA_SOURCE: z.enum(['local', 'remote']).optional().default('local'),
  REGISTRY_REMOTE_URL: z.string().trim().optional().default(''),
  DEMO_WALLET: z.string().trim().optional().default(''),
});

export function getServerConfig() {
  const parsed = EnvSchema.parse({
    COINGECKO_API_KEY: process.env.COINGECKO_API_KEY || undefined,
    COINGECKO_API_BASE: process.env.COINGECKO_API_BASE || undefined,
    LAUNCHPAD_DEX_IDS: process.env.LAUNCHPAD_DEX_IDS || undefined,
    SOLANA_RPC_URL: process.env.SOLANA_RPC_URL || undefined,
    DATA_SOURCE: process.env.DATA_SOURCE || undefined,
    REGISTRY_REMOTE_URL: process.env.REGISTRY_REMOTE_URL || undefined,
    DEMO_WALLET: process.env.DEMO_WALLET || undefined,
  });

  const launchpadDexIds = parsed.LAUNCHPAD_DEX_IDS
    ? parsed.LAUNCHPAD_DEX_IDS.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_LAUNCHPAD_DEX_IDS;

  return {
    coingeckoApiKey: parsed.COINGECKO_API_KEY,
    coingeckoApiBase: parsed.COINGECKO_API_BASE.replace(/\/+$/, ''),
    launchpadDexIds,
    solanaRpcUrl: parsed.SOLANA_RPC_URL,
    dataSource: parsed.DATA_SOURCE,
    registryRemoteUrl: parsed.REGISTRY_REMOTE_URL,
    demoWallet: parsed.DEMO_WALLET,
  };
}
