// Window coordinates avoid double-counting Android resize or iOS safe-area padding.
export function keyboardOverlap(top: number, height: number, keyboardTop: number | null): number {
  if (keyboardTop === null || ![top,height,keyboardTop].every(Number.isFinite) || height <= 0) return 0;
  return Math.max(0, Math.min(height, top + height - keyboardTop));
}
