export function formatUsd(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '—';
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  if (val >= 1) return `$${val.toFixed(0)}`;
  return `$${val.toFixed(2)}`;
}

export function formatAgeHours(hours: number): string {
  if (!Number.isFinite(hours) || hours < 0) return '—';
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `${mins}m`;
  }
  if (hours < 48) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

export function truncateMint(mint: string): string {
  if (mint.length <= 12) return mint;
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`;
}

// Token symbols are user-generated launchpad names and routinely contain
// slurs/profanity. Mask them for display only; registry data, search and
// mint identity are untouched so analysis stays exact.
const BLOCKED_STEMS = [
  'nigg', 'nigga', 'niga', 'faggot', 'fag', 'retard', 'kike', 'spic',
  'chink', 'wetback', 'tranny', 'cunt', 'fuck', 'shit', 'bitch',
  'whore', 'slut', 'rape', 'rapist', 'pedo', 'hitler', 'nazi',
];

function normaliseWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/[0@]/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/[^a-z]/g, '');
}

export function displaySymbol(sym: string | null | undefined): string | null {
  if (!sym) return null;
  return sym
    .split(/(\s+|[-_/]+)/)
    .map((part) => {
      const norm = normaliseWord(part);
      if (!norm) return part;
      const blocked = BLOCKED_STEMS.some(
        (stem) => norm === stem || norm.startsWith(stem),
      );
      return blocked ? '•••' : part;
    })
    .join('');
}
