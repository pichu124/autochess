import React from 'react';
import { BOSS_PARTS_CONFIG, t } from '../../data';

/** What can be broken off a boss, and what that does. */
export function PartList({ bossId }: { bossId: string }): React.ReactElement | null {
  const parts = BOSS_PARTS_CONFIG.parts[bossId];
  if (!parts) return null;
  return (
    <div className="rounded-lg border border-yellow-300/40 bg-[#162038] px-2.5 py-1.5 text-[11px] leading-snug text-slate-200">
      <p className="font-bold text-yellow-200">◎ {t('part.title')}</p>
      {parts.map(({ id, stops = [], weakPct = 0 }) => (
        <p key={id}>
          <b className="text-slate-50">{t(`part.${bossId}.${id}`)}</b>:{' '}
          {[
            ...(stops.length > 0 ? [t('part.stops', { moves: stops.map((kind) => t(`part.move.${kind}`)).join(', ') })] : []),
            ...(weakPct > 0 ? [t('part.weak', { pct: weakPct })] : []),
          ].join('; ')}
        </p>
      ))}
    </div>
  );
}
