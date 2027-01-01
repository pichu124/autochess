import React, { useEffect, useState } from 'react';
import { isFeatureOpen, nextToOpen } from '../../core/features';
import { groupOfMode, openGroups, shownStage } from '../../core/modes';
import type { FeatureId, ModeGroupId } from '../../core/types';
import { challengeFor } from '../../core/challenge';
import { WorkshopCard } from './WorkshopCard';
import { BoardButton } from './BoardButton';
import { getDayKey } from '../../core/quests';
import { isStageUnlocked } from '../../core/progression';
import { getHighestSelectableTier, getTierModifiers } from '../../core/tiers';
import { resolveModifiers, resolveStacks } from '../../core/resolve';
import { CHALLENGE_CONFIG, CLOUD_CONFIG, FEATURES, HUNT_CONFIG, ENEMY_MAP, MODE_GROUPS, PROGRESSION_CONFIG, STAGE_MAP, STAGES, TIER_CONFIG, TOWER_CONFIG, TOWER_STAGE, t } from '../../data';
import { ArmyCard } from './ArmyCard';
import { CoopCard } from './CoopCard';
import { HuntCard } from './HuntCard';
import { PackCard } from './PackCard';
import { ForgeCard } from './ForgeCard';
import { VillainCard } from './VillainCard';
import { LadderCard } from './LadderCard';
import { RegionCard } from './RegionCard';
import { JourneyCard } from './JourneyCard';
import { DuelCard } from './DuelCard';
import { CupCard } from './CupCard';
import { PuzzleCard } from './PuzzleCard';
import { NemesisCard } from './NemesisCard';
import { CommanderPicker } from './CommanderPicker';
import { Shelf, type ShelfItem } from './Shelf';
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
      {maxTier < TIER_CONFIG.maxTier && <p className="text-[11px] text-slate-400">{t('tier.nextHint', { tier: maxTier })}</p>}
    </section>
  );
}

function TowerCard(): React.ReactElement {
  const { highestStageCleared, towerBest } = useGameStore((s) => s.saveState);
  const isCurrent = useGameStore((s) => s.runState?.stageId === TOWER_STAGE.id);
  const startStage = useGameStore((s) => s.startStage);
  const unlocked = highestStageCleared >= TOWER_CONFIG.unlockStage;

  return (
    <div id="tower-card" className="space-y-2 rounded-xl border border-indigo-400/50 bg-[#141a35] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t(TOWER_STAGE.nameKey)}</h3>
        <span id="tower-best" className="shrink-0 text-[11px] font-semibold text-indigo-200">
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
      {unlocked && <BoardButton board="tower" />}
    </div>
  );
}

function ChallengeCard(): React.ReactElement {
  const { highestStageCleared, challenge: saved } = useGameStore((s) => s.saveState);
  const isCurrent = useGameStore((s) => !!s.runState?.challenge?.dayKey);
  const startChallenge = useGameStore((s) => s.startChallenge);
  const { dayKey, stageId, ruleId } = challengeFor(getDayKey(Date.now()), CHALLENGE_CONFIG);
  const today = saved.dayKey === dayKey ? saved : null;
  const unlocked = highestStageCleared >= CHALLENGE_CONFIG.unlockStage;

  return (
    <div id="challenge-card" className="space-y-2 rounded-xl border border-cyan-400/50 bg-[#0f2234] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('challenge.title')}</h3>
        <span id="challenge-best" className="shrink-0 text-[11px] font-semibold text-cyan-200">
          {today ? t('challenge.best', { score: today.best }) : t('challenge.none')}
          {saved.bestEver > 0 && ` · ${t('challenge.bestEver', { score: saved.bestEver })}`}
        </span>
      </div>
      <p className="text-xs font-bold text-cyan-100">
        {t(`challenge.rule.${ruleId}.name`)} · {t(STAGE_MAP[stageId]!.nameKey)}
      </p>
      <p className="text-[11px] leading-relaxed text-slate-200">{t(`challenge.rule.${ruleId}.desc`)}</p>
      <p className="text-[11px] leading-relaxed text-slate-400">{t('challenge.hint')}</p>
      <p className="text-[11px] font-semibold text-teal-300">
        {today?.won ? t('challenge.firstWinDone') : t('challenge.firstWin', { gold: CHALLENGE_CONFIG.firstWinGold })}
      </p>
      <button
        type="button"
        id="btn-start-challenge"
        disabled={!unlocked}
        onClick={() => startChallenge()}
        className="w-full rounded-lg bg-cyan-500 py-2 text-xs font-bold text-slate-950 transition enabled:hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
      >
        {!unlocked ? t('challenge.locked', { index: CHALLENGE_CONFIG.unlockStage }) : t(isCurrent ? 'challenge.current' : 'challenge.start')}
      </button>
      {unlocked && <BoardButton board="daily" />}
    </div>
  );
}

/** For when there are only a few minutes. */
function QuickCard(): React.ReactElement {
  const startQuick = useGameStore((s) => s.startQuick);
  const unlocked = useGameStore((s) => s.saveState.highestStageCleared > 0);
  return (
    <div id="quick-card" className="space-y-2 rounded-xl border border-amber-300/60 bg-[#2a200c] p-3">
      <h3 className="text-sm font-bold text-slate-50">{t('quick.title')}</h3>
      <p className="text-[11px] leading-relaxed text-slate-200">{t('quick.hint')}</p>
      <button
        type="button"
        id="btn-start-quick"
        disabled={!unlocked}
        onClick={startQuick}
        className="min-h-[44px] w-full rounded-lg bg-amber-400 text-sm font-bold text-slate-950 transition enabled:hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
      >
        {t(unlocked ? 'quick.start' : 'challenge.locked', { index: 1 })}
      </button>
    </div>
  );
}

/** Which group the current run belongs to; null for a plain stage. */
function useGroupPlayed(): ModeGroupId | null {
  const mode = useGameStore((s): FeatureId | null => {
    const run = s.runState;
    if (!run) return null;
    if (run.match?.puzzle) return 'puzzle';
    if (run.match || run.villain || run.forge || run.coop || run.workshop || run.challenge?.duel) return 'friends';
    if (run.challenge) return 'challenge';
    if (run.hunt) return 'hunt';
    return null;
  });
  return mode && groupOfMode(mode, MODE_GROUPS);
}

const shelf = (...rows: Array<[id: string, isShown: boolean, card: React.ReactElement]>): ShelfItem[] => rows.flatMap(([id, isShown, card]) => (isShown ? [{ id, card }] : []));

/** What a friend's link was about. */
function offerOf({ duelOffer, armyOffer, mapOffer, packOffer, bossOffer }: ReturnType<typeof useGameStore.getState>): string | null {
  if (duelOffer !== null) return 'duel';
  if (armyOffer !== null) return 'army';
  if (mapOffer !== null) return 'workshop';
  if (packOffer !== null) return 'pack';
  return bossOffer !== null ? 'forge' : null;
}

/** The card to unfold among friends: the invitation, or what was played last. */
function useFriendShown(): string | null {
  return useGameStore((s) => {
    const run = s.runState;
    const played = run?.coop ? 'coop' : run?.match?.ladder ? 'ladder' : run?.match ? 'army' : run?.villain ? 'villain' : run?.forge ? 'forge' : run?.workshop ? 'workshop' : run?.challenge?.duel ? 'duel' : null;
    return offerOf(s) ?? played;
  });
}

/** Every way to play, in three groups: the adventure, what is new each day, and friends. */
export function StageTab(): React.ReactElement {
  const friendShown = useFriendShown();
  const invited = useGameStore((s) => offerOf(s) !== null);
  const modeShown = useGameStore((s) => s.modeShown);
  const played = useGroupPlayed();
  const [group, setGroup] = useState<ModeGroupId>(invited ? 'friends' : modeShown ? groupOfMode(modeShown, MODE_GROUPS) : (played ?? 'adventure'));
  const saveState = useGameStore((s) => s.saveState);
  const isOpen = (id: FeatureId) => isFeatureOpen(id, saveState, FEATURES);
  const groups = MODE_GROUPS.map(({ id }) => id).filter((id) => id === group || openGroups(saveState, MODE_GROUPS, FEATURES).includes(id));
  // What opens next is told where it will be, or in the adventure while its group is still missing.
  const next = nextToOpen(MODE_GROUPS.flatMap(({ modes }) => modes), saveState, FEATURES);
  const nextHome = next && groupOfMode(next.id, MODE_GROUPS);
  useEffect(() => {
    if (invited) setGroup('friends');
  }, [invited]);
  useEffect(() => {
    if (!modeShown) return;
    setGroup(groupOfMode(modeShown, MODE_GROUPS));
  }, [modeShown]);

  return (
    <div className="space-y-2 overflow-y-auto">
      {groups.length > 1 && (
        <div className="grid gap-1 rounded-lg bg-[#0b101d] p-1" style={{ gridTemplateColumns: `repeat(${groups.length}, minmax(0, 1fr))` }}>
          {groups.map((id) => (
            <button
              key={id}
              type="button"
              id={`btn-group-${id}`}
              aria-pressed={group === id}
              onClick={() => setGroup(id)}
              className={`min-h-[40px] rounded-md text-xs font-bold transition ${
                group === id ? 'bg-[#24324f] text-slate-50' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t(`stage.group.${id}`)}
            </button>
          ))}
        </div>
      )}
      {group === 'adventure' && (
        <>
          {saveState.settings.rpg && <RegionCard />}
          <Campaign />
          <Shelf shown={modeShown} items={shelf(['cup', true, <CupCard />], ['quick', isOpen('quick'), <QuickCard />], ['tower', isOpen('tower'), <TowerCard />], ['journey', isOpen('journey'), <JourneyCard />])} />
        </>
      )}
      {group === 'daily' && (
        <Shelf shown={modeShown ?? 'challenge'} items={shelf(['challenge', isOpen('challenge'), <ChallengeCard />], ['puzzle', isOpen('puzzle'), <PuzzleCard />], ['hunt', isOpen('hunt'), <HuntCard />])} />
      )}
      {group === 'friends' && (
        <Shelf
          shown={friendShown}
          items={shelf(
            ['coop', true, <CoopCard />],
            ['pack', CLOUD_CONFIG.packs && saveState.highestStageCleared >= HUNT_CONFIG.unlockStage, <PackCard />],
            ['ladder', CLOUD_CONFIG.ladder, <LadderCard />],
            ['villain', true, <VillainCard />],
            ['forge', true, <ForgeCard />],
            ['duel', true, <DuelCard />],
            ['army', true, <ArmyCard />],
            ['workshop', true, <WorkshopCard />],
          )}
        />
      )}
      {next && (nextHome === group || (group === 'adventure' && !groups.includes(nextHome!))) && (
        <p id="mode-next" className="rounded-xl border border-dashed border-[#334155] p-3 text-center text-xs text-slate-300">
          {t(next.stage ? 'mode.nextStage' : 'mode.nextFights', { name: t(`feature.${next.id}.name`), index: next.stage ?? 0, fights: next.fightsLeft })}
        </p>
      )}
    </div>
  );
}

function Campaign(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const { highestStageCleared } = saveState;
  const maxTier = getHighestSelectableTier(saveState, STAGES.length, TIER_CONFIG);
  const currentTier = useGameStore((s) => s.runState?.tier ?? 0);
  // Opens on the hardest tier already beaten, which is the one most players come back to.
  const [tier, setTier] = useState(() => Math.max(currentTier, saveState.highestTierCleared));
  const currentStageId = useGameStore((s) => s.runState?.stageId);
  const inChallenge = useGameStore((s) => Boolean(s.runState?.region || s.runState?.challenge || s.runState?.journey || s.runState?.quick || s.runState?.workshop));
  const startStage = useGameStore((s) => s.startStage);
  const [open, setOpen] = useState(() => shownStage(inChallenge ? undefined : currentStageId, highestStageCleared, STAGES));

  return (
    <div className="space-y-2">

      <CommanderPicker />
      <NemesisCard />
      {maxTier > 0 && <TierPicker tier={tier} maxTier={maxTier} onChange={setTier} />}

      {STAGES.map((stage) => {
        const unlocked = isStageUnlocked(stage.index, highestStageCleared);
        const isCurrent = !inChallenge && stage.id === currentStageId && tier === currentTier;
        const losses = resolveStacks(saveState.losses, stage.id, tier);
        const { hpPct = 0, atkPct = 0 } = resolveModifiers(losses, PROGRESSION_CONFIG.resolve);

        if (stage.id !== open) {
          return (
            <button
              key={stage.id}
              type="button"
              id={`btn-unfold-${stage.id}`}
              aria-label={t('stage.unfold', { name: t(stage.nameKey) })}
              onClick={() => setOpen(stage.id)}
              className={`flex min-h-[40px] w-full items-center gap-2 rounded-xl border border-[#24324f] bg-[#121a2d] px-3 text-left text-xs font-bold transition hover:bg-[#1e2c4d] ${
                unlocked ? 'text-slate-100' : 'text-slate-500'
              }`}
            >
              <span className="min-w-0 flex-1 truncate">
                {stage.index}. {t(stage.nameKey)}
              </span>
              {stage.index <= highestStageCleared && <span className="shrink-0 text-[11px] font-semibold text-emerald-300">{t('stage.cleared')}</span>}
              <span aria-hidden className="shrink-0 text-slate-400">›</span>
            </button>
          );
        }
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
                <span className="shrink-0 text-[11px] font-semibold text-emerald-300">
                  {t('stage.cleared')}
                </span>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">{t(stage.descriptionKey)}</p>
            {unlocked && !isCurrent && <p className="text-[11px] text-slate-400">{t('stage.restartHint')}</p>}
            {unlocked && stage.secret && (
              <p className="text-[11px] leading-relaxed text-violet-300">
                {saveState.secretsBeaten.includes(stage.id)
                  ? t('secret.beaten', { name: t(ENEMY_MAP[stage.secret.bossId]!.nameKey) })
                  : t('secret.riddle', { riddle: t(`secret.${stage.id}.riddle`) })}
              </p>
            )}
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
              className="min-h-[44px] w-full rounded-lg bg-amber-400 text-sm font-bold text-slate-950 transition enabled:hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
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
