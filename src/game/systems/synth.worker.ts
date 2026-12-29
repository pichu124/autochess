import { createSeededRng } from '../../core/rng';
import { renderSound } from '../../core/synth';
import type { SoundRecipe } from '../../core/types';

/** Makes the sounds beside the game, so a weak phone does not stutter meanwhile. */
self.onmessage = ({ data }: MessageEvent<{ jobs: Array<{ key: string; recipe: SoundRecipe; take: number }>; rate: number }>) => {
  for (const { key, recipe, take } of data.jobs) {
    const samples = renderSound(recipe, data.rate, createSeededRng(take + 1));
    (self as unknown as { postMessage: (message: unknown, transfer: Transferable[]) => void }).postMessage({ key, samples }, [samples.buffer]);
  }
};
