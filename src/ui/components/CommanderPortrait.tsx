import React from 'react';
import { outfitOf } from '../../core/outfits';
import type { CommanderDefinition } from '../../core/types';
import { OUTFITS } from '../../data';
import { useDyedPortrait } from '../dye';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

/** A Commander in the outfit the player chose. */
export function CommanderPortrait({ commander, className }: { commander: CommanderDefinition; className: string }): React.ReactElement {
  const outfit = useGameStore((s) => outfitOf(s.saveState, commander.id, OUTFITS));
  const dyed = useDyedPortrait(commander, outfit);
  if (dyed) return <img src={dyed} alt="" draggable={false} className={`${className} object-contain`} />;
  return <SpriteArt artKey={commander.textureKey} color={commander.color} className={className} />;
}
