export function getMediaAspectRatio(width: number, height: number): string | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return null;
  }

  const roundedWidth = Math.round(width);
  const roundedHeight = Math.round(height);
  if (roundedWidth <= 0 || roundedHeight <= 0) return null;

  let a = roundedWidth;
  let b = roundedHeight;
  while (b !== 0) {
    [a, b] = [b, a % b];
  }

  return `${roundedWidth / a} / ${roundedHeight / a}`;
}