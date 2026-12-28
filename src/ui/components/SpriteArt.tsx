import type { StarLevel } from '../../core/types';
import { artDataUrl } from '../../game/art';
import { bakedPortraitUrl, bakedUrl } from '../../game/art/baked';

const cache = new Map<string, string | null>();

function cachedUrl(key: string, star: StarLevel): string | null {
  const id = `${key}_${star}`;
  const known = cache.get(id);
  if (known !== undefined) return known;
  const url = bakedPortraitUrl(key, star) ?? bakedUrl(key) ?? artDataUrl(key, 128, 128, star);
  cache.set(id, url);
  return url;
}

interface SpriteArtProps {
  artKey: string;
  color: string;
  className: string;
  /** Units wear more ornaments at 2 and 3 stars. */
  star?: StarLevel;
}

/** Character or skill drawing; a coloured dot when there is no art for it. */
export function SpriteArt({ artKey, color, className, star = 1 }: SpriteArtProps) {
  const url = cachedUrl(artKey, star);
  if (!url) return <span className={`${className} rounded-full`} style={{ backgroundColor: color }} />;
  return <img src={url} alt="" draggable={false} className={`${className} object-contain`} />;
}
