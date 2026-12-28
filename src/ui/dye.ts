import { useEffect, useState } from 'react';
import { dye } from '../core/outfits';
import type { CommanderDefinition, OutfitDefinition } from '../core/types';
import { bakedPortraitUrl } from '../game/art/baked';

const portraits = new Map<string, Promise<string | null>>();

async function draw(url: string, { cloth }: CommanderDefinition, outfit: OutfitDefinition): Promise<string | null> {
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
    // The Commander keeps the usual colours.
    return null;
  }
}

/** Picture of a Commander in an outfit; null for the usual look. */
export function dyedPortrait(commander: CommanderDefinition, outfit: OutfitDefinition): Promise<string | null> {
  const url = bakedPortraitUrl(commander.textureKey, 1);
  if (!url || !outfit.dye) return Promise.resolve(null);
  const id = `${commander.id}_${outfit.id}`;
  const known = portraits.get(id);
  if (known) return known;
  const made = draw(url, commander, outfit);
  portraits.set(id, made);
  return made;
}

export function useDyedPortrait(commander: CommanderDefinition, outfit: OutfitDefinition): string | null {
  const [picture, setPicture] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    setPicture(null);
    void dyedPortrait(commander, outfit).then((url) => current && setPicture(url));
    return () => {
      current = false;
    };
  }, [commander, outfit]);
  return picture;
}
