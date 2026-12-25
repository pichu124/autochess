import { artDataUrl } from '../../game/art';

const cache = new Map<string, string | null>();

function cachedUrl(key: string): string | null {
  const known = cache.get(key);
  if (known !== undefined) return known;
  const url = artDataUrl(key, 128, 128);
  cache.set(key, url);
  return url;
}

/** Character or skill drawing; a coloured dot when there is no art for it. */
export function SpriteArt({ artKey, color, className }: { artKey: string; color: string; className: string }) {
  const url = cachedUrl(artKey);
  if (!url) return <span className={`${className} rounded-full`} style={{ backgroundColor: color }} />;
  return <img src={url} alt="" draggable={false} className={`${className} object-contain`} />;
}
