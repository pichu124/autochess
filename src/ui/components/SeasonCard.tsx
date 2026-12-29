import React from 'react';
import { getDayKey } from '../../core/quests';
import { activeSeason } from '../../core/seasons';
import { SEASON_CONFIG, t } from '../../data';
import { bakedUrl } from '../../game/art/baked';
import { useGameStore } from '../store/useGameStore';

/** The holiday going on right now, its tasks and the outfit it gives. */
export function SeasonCard(): React.ReactElement | null {
  const season = useGameStore((s) => s.saveState.season);
  const owned = useGameStore((s) => s.saveState.seasonOutfits);
  const claim = useGameStore((s) => s.claimSeasonReward);
  const active = activeSeason(getDayKey(Date.now()), SEASON_CONFIG);
  if (!active) return null;

  const { def, key, daysLeft } = active;
  const { progress, claimed } = season.key === key ? season : { progress: {} as Record<string, number>, claimed: [] as string[] };

  return (
    <section id="season-card" aria-labelledby="season-title" className="space-y-2.5 rounded-xl border-2 bg-[#121a2d] p-3" style={{ borderColor: def.color }}>
      <div className="flex items-end justify-center gap-2" aria-hidden>
        {def.village.map((prop) => (
          <img key={prop.key} src={bakedUrl(prop.key) ?? ''} alt="" draggable={false} className="h-14 w-14 object-contain" />
        ))}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <h3 id="season-title" className="text-sm font-extrabold" style={{ color: def.color }}>{t(`season.${def.id}.name`)}</h3>
        <span className="shrink-0 text-[11px] font-semibold text-slate-200">{t('season.daysLeft', { days: daysLeft })}</span>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-300">{t(`season.${def.id}.desc`)}</p>
      <ul className="space-y-2">
        {def.quests.map(({ id, target, rewardGold }) => {
          const done = progress[id] ?? 0;
          const isDone = done >= target;
          const isClaimed = claimed.includes(id);
          return (
            <li key={id} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-50">{t(`season.${def.id}.${id}`, { target })}</span>
                  <span className="shrink-0 tabular-nums text-slate-300">{done}/{target}</span>
                </p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#0f172a]">
                  <div className="h-full" style={{ width: `${(done / target) * 100}%`, backgroundColor: def.color }} />
                </div>
              </div>
              <button
                type="button"
                id={`btn-season-${id}`}
                disabled={!isDone || isClaimed}
                onClick={() => claim(id)}
                className="w-[84px] shrink-0 rounded-lg bg-amber-400 py-2 text-[11px] font-bold text-slate-950 disabled:bg-[#1e293b] disabled:text-slate-300"
              >
                {isClaimed ? t('quest.claimed') : t('season.gold', { gold: rewardGold })}
              </button>
            </li>
          );
        })}
      </ul>
      <p id="season-outfit" className="text-[11px] font-semibold text-amber-200">
        {t(owned.includes(def.outfitId) ? 'season.outfitOwned' : 'season.outfit', { name: t(`outfit.${def.outfitId}`) })}
      </p>
    </section>
  );
}
