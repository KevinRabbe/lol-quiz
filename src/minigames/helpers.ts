import { createSeededRng } from '../daily/dailyInfrastructure';

export function makeRng(seed: string): () => number {
  return createSeededRng(seed);
}

export function shuffleDeterministic<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = copy[i];
    const b = copy[j];
    if (a !== undefined && b !== undefined) {
      copy[i] = b;
      copy[j] = a;
    }
  }
  return copy;
}

export function pickOne<T>(items: readonly T[], rng: () => number): T {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty array.');
  }
  const index = Math.floor(rng() * items.length);
  const picked = items[index];
  if (picked === undefined) {
    throw new Error('Unexpected undefined element during pickOne.');
  }
  return picked;
}

export function pickDistinct<T>(
  items: readonly T[],
  count: number,
  rng: () => number,
): T[] {
  return shuffleDeterministic(items, rng).slice(0, count);
}

export function hasUnresolvedVariables(text: string): boolean {
  return /\{\{[^}]+\}\}|@[A-Za-z0-9_.*+-]+@/.test(text);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function stripAnswerSpoilers(
  text: string,
  forbiddenTerms: readonly string[],
  replacement = '[REDACTED]',
): string {
  let result = text;
  const sorted = [...forbiddenTerms]
    .map((t) => t.trim())
    .filter((t) => t.length >= 3)
    .sort((a, b) => b.length - a.length);

  for (const term of sorted) {
    const regex = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi');
    result = result.replace(regex, replacement);
  }
  return result.trim();
}
