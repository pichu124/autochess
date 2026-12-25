/**
 * Hand-written SVG art, keyed by file name = texture key.
 * To replace a drawing, overwrite its file. Characters face right.
 */
const files = import.meta.glob<string>('./*.svg', { query: '?raw', import: 'default', eager: true });

export const SPRITE_ART: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [path.slice(2, -4), svg.trim()]),
);

/** Image URL for the drawing at the given pixel size, or null when there is none. */
export function artDataUrl(key: string, width: number, height: number): string | null {
  const svg = SPRITE_ART[key];
  if (!svg) return null;
  const sized = svg.replace('<svg ', `<svg width="${width}" height="${height}" `);
  return `data:image/svg+xml,${encodeURIComponent(sized)}`;
}
