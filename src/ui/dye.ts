import { useEffect, useState } from 'react';
import { dye } from '../core/outfits';
import type { ClothColor, OutfitDefinition, StarLevel } from '../core/types';
import { bakedPortraitUrl } from '../game/art/baked';

/** Anyone whose cloth can take another colour. */
type Wearer = { textureKey: string; cloth: ClothColor };
type Look = Pick<OutfitDefinition, 'id' | 'dye'>;

const portraits = new Map<string, Promise<string | null>>();

async function draw(url: string, { cloth }: Wearer, outfit: Look): Promise<string | null> {
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const picture = context.getImageData(0, 0, canvas.width, canvas.height);
    dye(picture.data, cloth, outfit.dye!);
    context.putImageData(picture, 0, 0);
    return canvas.toDataURL();
  } catch {
    // The character keeps the usual colours.
    return null;
  }
}

/** Picture of a character in an outfit; null for the usual look. */
export function dyedPortrait(wearer: Wearer, outfit: Look, star: StarLevel = 1): Promise<string | null> {
  const url = bakedPortraitUrl(wearer.textureKey, star);
  if (!url || !outfit.dye) return Promise.resolve(null);
  const id = `${wearer.textureKey}_${star}_${outfit.id}`;
  const known = portraits.get(id);
  if (known) return known;
  const made = draw(url, wearer, outfit);
  portraits.set(id, made);
  return made;
}

export function useDyedPortrait(wearer: Wearer, outfit: Look, star: StarLevel = 1): string | null {
  const [picture, setPicture] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    setPicture(null);
    void dyedPortrait(wearer, outfit, star).then((url) => current && setPicture(url));
    return () => {
      current = false;
    };
    // The key and the name say all there is to know about the two.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wearer.textureKey, outfit.id, star]);
  return picture;
}
