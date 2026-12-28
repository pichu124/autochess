import { useReducer } from 'react';
import type { StarLevel } from '../../core/types';
import { artDataUrl } from '../../game/art';
import { bakedPortraitUrl, bakedUrl } from '../../game/art/baked';

const cache = new Map<string, string | null>();

/** Rendered pictures that would not load; the drawing takes their place. */
const broken = new Set<string>();

function cachedUrl(key: string, star: StarLevel): string | null {
  const id = `${key}_${star}`;
  const known = cache.get(id);
  if (known !== undefined) return known;
  const rendered = bakedPortraitUrl(key, star) ?? bakedUrl(key);
  const url = rendered && !broken.has(rendered) ? rendered : artDataUrl(key, 128, 128, star);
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
  const [, retry] = useReducer((tries: number) => tries + 1, 0);
  const url = cachedUrl(artKey, star);
  if (!url) return <span className={`${className} rounded-full`} style={{ backgroundColor: color }} />;
  const useDrawing = () => {
    if (broken.has(url)) return;
    broken.add(url);
    cache.delete(`${artKey}_${star}`);
    retry();
  };
  return <img src={url} alt="" draggable={false} onError={useDrawing} className={`${className} object-contain`} />;
}
