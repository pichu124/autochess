import React, { useState } from 'react';
import { isStageUnlocked } from '../../core/progression';
import { getHighestSelectableTier, getTierModifiers } from '../../core/tiers';
import { resolveModifiers, resolveStacks } from '../../core/resolve';
import { PROGRESSION_CONFIG, STAGES, TIER_CONFIG, TOWER_CONFIG, TOWER_STAGE, t } from '../../data';
import { CommanderPicker } from './CommanderPicker';
import { useGameStore } from '../store/useGameStore';

interface TierPickerProps {
  tier: number;
  maxTier: number;
  onChange: (tier: number) => void;
}

function TierPicker({ tier, maxTier, onChange }: TierPickerProps): React.ReactElement {
  const mods = getTierModifiers(tier, TIER_CONFIG);
  const stepButton =
    'h-9 w-9 shrink-0 rounded-lg border border-[#334155] bg-[#162038] text-base font-bold text-slate-100 enabled:hover:bg-[#1e2c4d] disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <section className="space-y-2 rounded-xl border border-rose-400/40 bg-[#121a2d] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('tier.title')}</h3>
        {maxTier > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              id="btn-tier-down"
              aria-label={t('tier.down')}
              disabled={tier <= 0}
              onClick={() => onChange(tier - 1)}
              className={stepButton}
            >
              −
            </button>
            <span id="tier-value" className="w-16 text-center text-sm font-bold text-rose-200">
              {tier === 0 ? t('tier.base') : t('tier.label', { tier })}
            </span>
            <button
              type="button"
              id="btn-tier-up"
              aria-label={t('tier.up')}
              disabled={tier >= maxTier}
              onClick={() => onChange(tier + 1)}
              className={stepButton}
            >
              +
            </button>
          </div>
        )}
      </div>

      {tier > 0 && (
        <ul className="space-y-0.5 text-[11px] text-slate-300">
          <li className="font-semibold text-rose-200">
            {t('tier.enemy', { pct: Math.round((mods.enemyStatMult - 1) * 100) })}
          </li>
          {mods.affixes.map((affix) => (
            <li key={affix.id}>{t(affix.descriptionKey)}</li>
          ))}
          <li className="font-semibold text-amber-300">
            {t('tier.reward', { pct: Math.round((mods.rewardMult - 1) * 100) })}
          </li>
        </ul>
      )}
      {maxTier === 0 ? (
        <p className="text-[11px] text-slate-400">{t('tier.locked')}</p>
      ) : (
        maxTier < TIER_CONFIG.maxTier && (
          <p className="text-[11px] text-slate-400">{t('tier.nextHint', { tier: maxTier })}</p>
        )
      )}
    </section>
  );
}

function TowerCard(): React.ReactElement {
  const { highestStageCleared, towerBest } = useGameStore((s) => s.saveState);
  const isCurrent = useGameStore((s) => s.runState?.stageId === TOWER_STAGE.id);
  const startStage = useGameStore((s) => s.startStage);
  const unlocked = highestStageCleared >= TOWER_CONFIG.unlockStage;

  return (
    <div className="space-y-2 rounded-xl border border-indigo-400/50 bg-[#141a35] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t(TOWER_STAGE.nameKey)}</h3>
        <span id="tower-best" className="shrink-0 text-[10px] font-semibold text-indigo-200">
          {towerBest > 0 ? t('tower.best', { floor: towerBest }) : t('tower.noBest')}
        </span>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-300">{t(TOWER_STAGE.descriptionKey)}</p>
      <button
        type="button"
        id="btn-start-tower"
        disabled={!unlocked}
        onClick={() => startStage(TOWER_STAGE.id)}
        className="w-full rounded-lg bg-indigo-500 py-2 text-xs font-bold text-white transition enabled:hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
      >
        {!unlocked
          ? t('tower.locked', { index: TOWER_CONFIG.unlockStage })
          : isCurrent
            ? t('tower.current')
            : t('tower.start')}
      </button>
    </div>
  );
}

export function StageTab(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const { highestStageCleared } = saveState;
  const maxTier = getHighestSelectableTier(saveState, STAGES.length, TIER_CONFIG);
  const currentTier = useGameStore((s) => s.runState?.tier ?? 0);
  // Opens on the hardest tier already beaten, which is the one most players come back to.
  const [tier, setTier] = useState(() => Math.max(currentTier, saveState.highestTierCleared));
  const currentStageId = useGameStore((s) => s.runState?.stageId);
  const startStage = useGameStore((s) => s.startStage);

  return (
    <div className="space-y-2 overflow-y-auto">
      <p className="text-[11px] text-slate-400">{t('stage.restartHint')}</p>

      <CommanderPicker />

      <TowerCard />

      <TierPicker tier={tier} maxTier={maxTier} onChange={setTier} />

      {STAGES.map((stage) => {
        const unlocked = isStageUnlocked(stage.index, highestStageCleared);
        const isCurrent = stage.id === currentStageId && tier === currentTier;
        const losses = resolveStacks(saveState.losses, stage.id, tier);
        const { hpPct = 0, atkPct = 0 } = resolveModifiers(losses, PROGRESSION_CONFIG.resolve);

        return (
          <div
            key={stage.id}
            className={`space-y-2 rounded-xl border bg-[#121a2d] p-3 ${
              isCurrent ? 'border-violet-400/60' : 'border-[#24324f]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-50">
                {stage.index}. {t(stage.nameKey)}
              </h3>
              {stage.index <= highestStageCleared && (
                <span className="shrink-0 text-[10px] font-semibold text-emerald-300">
                  {t('stage.cleared')}
                </span>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">{t(stage.descriptionKey)}</p>
            {losses > 0 && (
              <p className="text-[11px] font-semibold text-emerald-300">
                {t('resolve.stage', { count: losses, hpPct, atkPct })}
              </p>
            )}
            <button
              type="button"
              id={`btn-start-${stage.id}`}
              disabled={!unlocked}
              onClick={() => startStage(stage.id, tier)}
              className="w-full rounded-lg bg-amber-400 py-2 text-xs font-bold text-slate-950 transition enabled:hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
            >
              {!unlocked
                ? t('stage.locked', { index: stage.index - 1 })
                : isCurrent
                  ? t('stage.current')
                  : t('stage.start')}
            </button>
          </div>
        );
      })}
    </div>
  );
}
