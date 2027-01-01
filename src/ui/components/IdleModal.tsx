import React from 'react';
import { residents, withVillage } from '../../core/village';
import { ENEMY_MAP, ENHANCE_CONFIG, IDLE_CONFIG, VILLAGE_CONFIG, ITEM_RARITIES, ITEM_TEMPLATE_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';
import { VillageView } from './VillageScreen';

function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0
    ? t('idle.durationHours', { hours, minutes })
    : t('idle.durationMinutes', { minutes });
}

export function IdleModal(): React.ReactElement | null {
  const preview = useGameStore((s) => s.idlePreview);
  const claimIdle = useGameStore((s) => s.claimIdle);
  const saveState = useGameStore((s) => s.saveState);
  // One window at a time: first whether the old run goes on, which is known once there is a run.
  const isWaiting = useGameStore((s) => s.resumeOffer !== null || s.runState === null);

  if (!preview || isWaiting) return null;

  const people = residents(saveState, VILLAGE_CONFIG);
  // A different friend tells about it each time.
  const host = people[preview.gold % Math.max(1, people.length)];
  const { maxHours } = withVillage(saveState, VILLAGE_CONFIG, ENHANCE_CONFIG, IDLE_CONFIG).idle;

  const rewards = [
    { label: t('idle.gold'), value: preview.gold, color: 'text-teal-300' },
    { label: t('idle.exp'), value: preview.commanderExp, color: 'text-sky-300' },
    { label: t('idle.chests'), value: preview.lootChests, color: 'text-emerald-300' },
  ];

  return (
    <div className="pointer-events-auto absolute inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="idle-title"
        className="flex max-h-[85%] w-full max-w-[330px] flex-col gap-3 rounded-2xl border border-amber-400/50 bg-[#121a2d] p-4 shadow-2xl"
      >
        <div className="text-center">
          <h2 id="idle-title" className="text-lg font-extrabold text-amber-300">
            {t(host ? 'idle.village' : 'idle.title')}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {t('idle.away', { time: formatDuration(preview.clampedMinutes) })}
          </p>
          {preview.elapsedMinutes > preview.clampedMinutes && (
            <p className="mt-0.5 text-[11px] text-slate-400">
              {t('idle.capped', { hours: maxHours })}
            </p>
          )}
        </div>

        {host && (
          <div id="idle-village" className="relative h-[170px] shrink-0 overflow-hidden rounded-xl border-2 border-[#24324f]">
            <div className="absolute inset-x-0 top-[-105px]">
              <VillageView />
            </div>
            <div className="absolute inset-x-0 bottom-0 z-[210] flex items-end gap-1 bg-gradient-to-t from-[#0b101d] via-[#0b101d]/85 to-transparent px-2 pb-2 pt-8">
              <SpriteArt artKey={`enemy_${host.id}`} color={ENEMY_MAP[host.id]!.color} className="h-14 w-14 shrink-0" />
              <p className="text-xs font-semibold leading-snug text-amber-50">{t(`village.${host.id}.away`)}</p>
            </div>
          </div>
        )}

        <div className="grid shrink-0 grid-cols-3 gap-2 rounded-xl border border-[#24324f] bg-[#162038] p-3 text-center">
          {rewards.map((reward) => (
            <div key={reward.label}>
              <div className="text-[10px] text-slate-400">{reward.label}</div>
              <div className={`mt-0.5 text-base font-bold ${reward.color}`}>{reward.value}</div>
            </div>
          ))}
        </div>

        {preview.bonusItems.length > 0 && (
          <div className="min-h-0 space-y-1 overflow-y-auto">
            <p className="text-[11px] font-semibold text-slate-300">{t('idle.items')}</p>
            {preview.bonusItems.map((item) => {
              const template = ITEM_TEMPLATE_MAP[item.templateId];
              const rarity = ITEM_RARITIES[item.rarity];
              return (
                <div
                  key={item.instanceId}
                  className="flex justify-between rounded-lg bg-[#0f172a] px-2.5 py-1.5 text-[11px]"
                  style={{ color: rarity.color }}
                >
                  <span className="font-semibold">
                    {template ? t(template.nameKey) : item.templateId}
                  </span>
                  <span>{t(rarity.nameKey)}</span>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          id="btn-idle-claim"
          onClick={claimIdle}
          className="w-full shrink-0 rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
        >
          {t('idle.claim')}
        </button>
      </div>
    </div>
  );
}
