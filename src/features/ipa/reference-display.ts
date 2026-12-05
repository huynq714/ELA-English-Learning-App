// Matching recognition permits experimental feedback, never a pronunciation grade.
export function referenceWordMatches(heard: unknown, target: string): boolean {
  return typeof heard === 'string' && Boolean(target.trim())
    && heard.trim().toLowerCase() === target.trim().toLowerCase();
}
