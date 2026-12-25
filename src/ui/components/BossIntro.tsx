import React from 'react';
import { t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';

/** Film bars and the boss's name while the camera shows it. Tap to skip. */
export function BossIntro(): React.ReactElement | null {
  const bossName = useGameStore((s) => s.bossIntro);
  if (!bossName) return null;

  return (
    <button
      type="button"
      id="btn-skip-boss-intro"
      onClick={() => EventBus.emit('cinematic:skip', undefined)}
      className="absolute inset-0 z-30 flex flex-col justify-between text-center"
    >
      <span className="cinema-bar-top h-[13%] w-full bg-black" />
      <span className="cinema-title mt-auto mb-10 w-full bg-gradient-to-r from-transparent via-black/75 to-transparent py-4">
        <span className="block text-xs font-bold tracking-widest text-red-300">{t('boss.intro')}</span>
        <span className="block text-3xl font-black text-amber-200">{bossName}</span>
      </span>
      <span className="cinema-bar-bottom flex h-[13%] w-full items-center justify-center bg-black text-xs text-slate-400">
        {t('boss.introSkip')}
      </span>
    </button>
  );
}
