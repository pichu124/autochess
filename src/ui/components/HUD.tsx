import { hasComic } from '../../core/comic';
import { duelRecord } from '../../core/duel';
import { BeatBar } from './BeatBar';
import { inviteToDuel, inviteToMap, inviteToMatch } from '../duelInvite';
import { quickStage } from '../../core/quickRun';
import { firstStage } from '../../core/firstRun';
import { decodeMap, mapStage } from '../../core/workshop';
import { isFeatureOpen, nextNewFeature } from '../../core/features';
import type { FeatureId } from '../../core/types';
import { FeatureCard } from './FeatureCard';
import { AskCard } from './AskCard';
import { CoopResult } from './CoopCard';
import { HuntResult } from './HuntResult';
import { ForgeResult } from './ForgeCard';
import { VillainBar, VillainResult } from './VillainBar';
import { ReplayButton } from './FightReplay';
import { NemesisCard } from './NemesisCard';
import { LossAdvice } from './LossAdvice';
import { GemIcon } from './Gems';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { commanderOf } from '../../core/commanders';
import { getRunExpForNextLevel } from '../../core/progression';
import { countClaimableAchievements } from '../../core/achievements';
import { countClaimableQuests, getDayKey } from '../../core/quests';
import { countSeasonRewards } from '../../core/seasons';
import { getHighestSelectableTier } from '../../core/tiers';
import {
  ACHIEVEMENTS,
  COMMANDERS,
  SKILL_MAP,
  ENEMY_MAP,
  FEATURES,
  FIRST_RUN_CONFIG, QUICK_CONFIG, WORKSHOP_CONFIG,
  JOURNEY_CONFIG,
  FEEL_CONFIG,
  PROGRESSION_CONFIG,
  SEASON_CONFIG, QUEST_CONFIG,
  STAGE_MAP,
  REGIONS,
  STAGES,
  TIER_CONFIG,
  t,
} from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { TutorialHint } from './TutorialHint';
import { LavaChip } from './LavaChip';
import { TideChip } from './TideChip';
import { WeatherChip, WeatherNote } from './WeatherChip';
import { WagerPill } from './WagerBox';
import { RelicIcon } from './RelicModal';
import { ClipButton } from './ClipButton';
import { ShareModal } from './ShareModal';
import { nextRegion } from '../../core/region';
import { CompanionChip } from './CompanionChip';
import { QuestTracker } from './QuestTracker';
import { SiegePanel } from './SiegePanel';
import { TowerDoors } from './TowerDoors';
import { ReportChip } from './FightReport';
import { ShareMapButton } from './ShareMapButton';
import { useLadderStore, type LadderState } from '../cloud/ladderStore';
import { DrawPad } from './DrawPad';
import { SpriteArt } from './SpriteArt';

/** A ranked win is only worth something once the server has it. */
function ladderWords(victory: boolean, result: LadderState['result']): string {
  if (!victory) return t('ladder.lost');
  if (result === 'unsent') return t('ladder.unsent');
  return result ? t('ladder.won', result) : t('ladder.counting');
}

export function HUD(): React.ReactElement {
  const runState = useGameStore((s) => s.runState);
  const telemetry = useGameStore((s) => s.telemetry);
  const combatStatus = useGameStore((s) => s.combatStatus);
  const activeBuffs = useGameStore((s) => s.activeBuffs);
  const runEnded = useGameStore((s) => s.runEnded);
  const draftOptions = useGameStore((s) => s.draftOptions);
  const relicOptions = useGameStore((s) => s.relicOptions);
  const pickOffers = useGameStore((s) => s.pickOffers);
  const evolving = useGameStore((s) => s.evolving);
  const activeEventId = useGameStore((s) => s.activeEventId);
  const bossIntro = useGameStore((s) => s.bossIntro);
  const siege = useGameStore((s) => s.siege);
  const [sharing, setSharing] = useState<'card' | 'comic' | null>(null);
  const [hasMore, setMore] = useState(false);
  const [isSure, setSure] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (hasMore) moreRef.current?.scrollIntoView({ block: 'start' });
  }, [hasMore]);
  useEffect(() => {
    setMore(false);
    setSure(false);
  }, [runEnded]);
  const shopOpen = useGameStore((s) => s.shopOpen);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const setFormationOpen = useGameStore((s) => s.setFormationOpen);
  const skillCooldowns = useGameStore((s) => s.skillCooldowns);
  const toasts = useGameStore((s) => s.toasts);
  const activeMobileDrawer = useGameStore((s) => s.activeMobileDrawer);
  const setActiveMobileDrawer = useGameStore((s) => s.setActiveMobileDrawer);
  const startStage = useGameStore((s) => s.startStage);
  const startJourney = useGameStore((s) => s.startJourney);
  const toggleSetting = useGameStore((s) => s.toggleSetting);
  const restartRun = useGameStore((s) => s.restartRun);
  const lefty = useGameStore((s) => s.saveState.settings.lefty);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setReportOpen = useGameStore((s) => s.setReportOpen);
  const hasReport = useGameStore((s) => s.fightReport !== null);
  const goHome = useGameStore((s) => s.goHome);
  const numbers = useGameStore((s) => s.saveState.settings.numbers);
  const saveState = useGameStore((s) => s.saveState);
  const newFeature = nextNewFeature(saveState, FEATURES);
  const isOpen = (id: FeatureId) => isFeatureOpen(id, saveState, FEATURES);
  const hubBadge =
    saveState.commander.talentPoints +
    countClaimableQuests(saveState.daily, QUEST_CONFIG) +
    countSeasonRewards(saveState, getDayKey(Date.now()), SEASON_CONFIG) +
    countClaimableAchievements(saveState, ACHIEVEMENTS);

  const region = runState?.region;
  const follow = region && nextRegion(REGIONS, runState.stageId);
  const startRegion = useGameStore((s) => s.startRegion);
  const stageId = runState?.stageId ?? 'stage_1';
  const known = STAGE_MAP[stageId] ?? STAGE_MAP['stage_1']!;
  const quick = runState?.quick === true;
  const first = runState?.first === true;
  const workshop = runState?.workshop;
  const made = workshop ? decodeMap(workshop, WORKSHOP_CONFIG) : null;
  const stage = first ? firstStage(known, FIRST_RUN_CONFIG) : quick ? quickStage(known, QUICK_CONFIG) : made ? mapStage(made, WORKSHOP_CONFIG, STAGE_MAP) : known;
  const challenge = runState?.challenge ?? null;
  const duelBest = challenge?.duel ? duelRecord(saveState, challenge.duel) : null;
  const duelTarget = Math.max(challenge?.duel?.target ?? 0, duelBest?.target ?? 0);
  const journey = runState?.journey;
  const coop = runState?.coop;
  const nextStage = first ? known : region || challenge || runState?.match || runState?.hunt || coop || runState?.villain || runState?.forge || journey || quick || workshop ? undefined : STAGES.find((entry) => entry.index === stage.index + 1);
  const latestArmy = saveState.armies[0];
  const tower = runState?.tower;
  const match = runState?.match;
  const isPuzzle = match?.puzzle !== undefined;
  const ladderResult = useLadderStore((s) => s.result);
  const openMode = useGameStore((s) => s.openMode);
  const hunt = runState?.hunt;
  const villain = runState?.villain;
  const forge = runState?.forge;
  const campNumber = stage.camps.findIndex((camp) => camp.id === combatStatus.campId) + 1;
  const isSecret = Boolean(stage.secret) && combatStatus.campId === `${stage.id}_secret`;
  const bossArch = ENEMY_MAP[tower?.bossId ?? hunt?.bossId ?? coop?.bossId ?? villain?.bossId ?? forge?.design.body ?? (isSecret ? stage.secret!.bossId : stage.boss.archetypeId)];
  const bossName = bossArch ? t(bossArch.nameKey) : stage.boss.id;
  const towerCleared = (tower?.floor ?? 1) - 1;
  const tier = runState?.tier ?? 0;
  const nextTier =
    !region && !challenge && !runState?.match && !runState?.hunt && !coop && !runState?.villain && !forge && !journey && !quick && !workshop && !nextStage && tier < getHighestSelectableTier(saveState, STAGES.length, TIER_CONFIG)
      ? tier + 1
      : null;
  const runLevel = runState?.runLevel ?? 1;
  const runExp = runState?.runExp ?? 0;
  const expNeeded = Math.max(1, getRunExpForNextLevel(runLevel, PROGRESSION_CONFIG));
  const expPct = Math.min(100, Math.round((runExp / expNeeded) * 100));
  const deployedCount = runState ? runState.roster.filter((u) => u.deployed).length : 0;
  const maxSlots = runState?.maxSquadSlots ?? PROGRESSION_CONFIG.startingMaxSquadSlots;
  const hpPct = Math.min(
    100,
    Math.round((telemetry.commanderHp / Math.max(1, telemetry.commanderMaxHp)) * 100),
  );
  const bossHpPct =
    combatStatus.bossMaxHp && combatStatus.bossHp !== undefined
      ? Math.max(0, Math.min(100, Math.round((combatStatus.bossHp / combatStatus.bossMaxHp) * 100)))
      : 0;

  // Detect if any available shop slot completes a 2-star merge
  const hasMergeInShop = (() => {
    if (!runState) return false;
    const oneStar = new Map<string, number>();
    for (const unit of runState.roster) {
      if (unit.star === 1) {
        oneStar.set(unit.definitionId, (oneStar.get(unit.definitionId) ?? 0) + 1);
      }
    }
    return runState.shop.slots.some(
      (slot) => !slot.sold && slot.unitId && (oneStar.get(slot.unitId) ?? 0) >= 2,
    );
  })();

  const commanderId = runState?.commanderId ?? saveState.commanderId;
  const skills = useMemo(() => commanderOf(commanderId, COMMANDERS).skills.flatMap((id) => SKILL_MAP[id] ?? []), [commanderId]);

  // Bind keyboard hotkeys 1-4 to cast Commander active skills (suppressed during draft/end modals)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (draftOptions !== null || relicOptions !== null || pickOffers !== null || evolving !== null || activeEventId !== null || runEnded !== null) return;
      const targetTag = (event.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

      const idx = Number(event.key) - 1;
      if (idx >= 0 && idx < skills.length) {
        const skill = skills[idx];
        if (skill) {
          EventBus.emit('skill:castRequested', { skillId: skill.id });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [draftOptions, relicOptions, pickOffers, evolving, activeEventId, runEnded, skills]);

  /** Something comes after this run, so playing it again is second choice. */
  const leadsOn = runEnded?.victory === true && Boolean(follow || nextStage || nextTier !== null);
  // The first stage is done: the moment to tell about the four lands.
  const showLands = runEnded?.victory === true && nextStage?.index === 2 && !first && saveState.settings.rpg && !saveState.regionsSeen;
  const retryButton = !match?.ladder && !((journey || first) && runEnded?.victory) && <button
    type="button"
    id="btn-run-retry"
    onClick={() => (region && !isSure ? setSure(true) : restartRun())}
    className={`min-h-[44px] w-full rounded-xl px-1 py-1 text-sm font-bold transition ${
      leadsOn
        ? 'border border-[#334155] bg-[#162038] text-slate-100 hover:bg-[#1e2c4d]'
        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
    }`}
  >
    {t(region ? (isSure ? 'region.restart.sure' : 'region.restart') : match ? 'army.again' : quick && !first ? 'quick.again' : 'run.retry')}
  </button>;

  /** In a fight only what a fight needs stays on screen. */
  const isFighting = combatStatus.active;

  const handleCastSkill = (skillId: string) => {
    EventBus.emit('skill:castRequested', { skillId });
  };

  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between p-2.5 text-slate-100 transition-opacity duration-200 ${
        bossIntro ? 'opacity-0' : ''
      }`}
    >
      {/* Top Bar */}
      <div className="space-y-1.5">
        <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl border border-[#24324f]/90 bg-[#0b101d]/85 px-2.5 py-2 backdrop-blur-sm">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="line-clamp-2 min-w-0 text-xs font-bold leading-tight text-slate-50">{t(stage.nameKey)}</span>
              <WeatherChip />
              <TideChip />
              <LavaChip />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 whitespace-nowrap text-[11px] text-slate-300">
              <span className="shrink-0 rounded bg-amber-400/20 px-1 text-[11px] font-semibold text-amber-300">
                {t('hud.level', { level: runLevel })}
              </span>
              {tower && (
                <span
                  id="tower-floor"
                  className="shrink-0 rounded bg-indigo-400/25 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-100"
                >
                  {t('tower.floor', { floor: tower.floor })}
                </span>
              )}
              {challenge && (
                <span id="challenge-rule" className="min-w-0 truncate rounded bg-cyan-400/20 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-100">
                  {t(`challenge.rule.${challenge.ruleId}.name`)}
                </span>
              )}
              {tier > 0 && (
                <span className="shrink-0 rounded bg-rose-500/25 px-1.5 py-0.5 text-[11px] font-semibold text-rose-200">
                  {t('tier.label', { tier })}
                </span>
              )}
              <span className="font-semibold text-amber-300">
                {runState?.gold ?? 0} {t('hud.gold')}
              </span>
              <span className="text-sky-300">
                {!tower
                  ? t('hud.fog', { pct: telemetry.fogExploredPct })
                  : saveState.towerBest > 0
                    ? t('tower.best', { floor: saveState.towerBest })
                    : t('tower.noBest')}
              </span>
              <span className="text-emerald-300">
                {t('hud.squad', { used: deployedCount, max: maxSlots })}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 gap-1.5">
            {!isFighting && !isPuzzle && (<button
              type="button"
              id="btn-open-stats"
              onClick={() => EventBus.emit('stats:requested', {})}
              className="min-h-[40px] rounded-lg border border-sky-400/60 bg-sky-500/20 px-2 text-[11px] font-bold text-sky-100 transition hover:bg-sky-500/30"
            >
              {t('sheet.open')}
            </button>)}
            {isOpen('hub') && !isFighting && (<button
              type="button"
              id="btn-open-hub"
              onClick={goHome}
              className="flex min-h-[40px] items-center gap-1 rounded-lg border border-violet-400/60 bg-violet-500/20 px-2 text-[11px] font-bold text-violet-100 transition hover:bg-violet-500/30"
            >
              <span>{t('hub.open')}</span>
              {hubBadge > 0 && (
                <span className="rounded bg-violet-300 px-1 text-[11px] text-slate-950">
                  {hubBadge}
                </span>
              )}
            </button>)}
            <button
              type="button"
              id="btn-open-settings"
              aria-label={t('settings.title')}
              onClick={() => setSettingsOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#334155] bg-[#162038] text-slate-200 transition hover:bg-[#1e2c4d]"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
                <circle cx="16" cy="7" r="2.6" />
                <circle cx="8" cy="17" r="2.6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Thin EXP Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0f172a]/90">
          <div
            className="h-full bg-sky-400 transition-all duration-200"
            style={{ width: `${expPct}%` }}
          />
        </div>

        <WeatherNote />
        {(runState?.relics.length ?? 0) > 0 && !isFighting && (
          <button
            type="button"
            id="btn-relics"
            aria-label={t('relic.showOwned')}
            onClick={() => setActiveMobileDrawer('synergy')}
            className="pointer-events-auto flex flex-wrap gap-0.5 rounded-lg bg-[#0b101d]/70 p-1 lg:pointer-events-none"
          >
            {runState?.relics.map((id) => <RelicIcon key={id} id={id} className="h-7 w-7" />)}
          </button>
        )}

        {newFeature && !first ? <FeatureCard /> : <TutorialHint />}

        {/* Combat Banner, Active Buff Pills & Toasts */}
        <div className="flex flex-col items-center gap-1">
          {combatStatus.active && combatStatus.isBoss && (
            <div className="w-full max-w-[310px] rounded-xl border border-red-400/60 bg-red-950/90 px-3 py-1.5 shadow-lg">
              <div className="flex items-center justify-between text-[11px] font-bold text-red-100">
                <span>{t('hud.combat.boss', { name: bossName })}</span>
                <span>
                  {combatStatus.secondsLeft !== undefined ? (
                    <b id="hunt-clock" className="whitespace-nowrap text-sm text-amber-300">{t('hunt.clock', { sec: combatStatus.secondsLeft })}</b>
                  ) : (
                    `${combatStatus.bossHp ?? 0}/${combatStatus.bossMaxHp ?? 0}`
                  )}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-red-950">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-orange-400 transition-all duration-100"
                  style={{ width: `${bossHpPct}%` }}
                />
              </div>
            </div>
          )}

          {combatStatus.active && !combatStatus.isBoss && (
            <div className="rounded-full border border-rose-400/50 bg-[#2a1219]/90 px-3 py-1 text-[11px] font-bold text-rose-200 shadow">
              {t(match ? 'army.fight' : 'hud.combat.camp', {
                camp: tower
                  ? t('tower.floor', { floor: tower.floor })
                  : t(isPuzzle ? 'puzzle.foe' : match ? 'army.foe' : campNumber === 0 ? 'hud.combat.extra' : stage.siege ? 'siege.wave' : 'world.camp.label', {
                      num: campNumber,
                      wave: campNumber,
                      total: stage.camps.length,
                    }),
                alive: combatStatus.enemiesAlive,
                total: combatStatus.enemiesTotal,
              })}
            </div>
          )}

          {region && !runEnded && !bossIntro && !combatStatus.active && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <QuestTracker />
              <CompanionChip />
            </div>
          )}

          <WagerPill />

          {(activeBuffs.hasteRemainingSec > 0 || activeBuffs.vortexRemainingSec > 0) && (
            <div className="flex flex-wrap justify-center gap-1">
              {activeBuffs.hasteRemainingSec > 0 && (
                <span className="rounded-full border border-amber-400/50 bg-amber-950/85 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                  {t('hud.buff.haste', {
                    pct: activeBuffs.hastePct,
                    sec: Math.ceil(activeBuffs.hasteRemainingSec),
                  })}
                </span>
              )}
              {activeBuffs.vortexRemainingSec > 0 && (
                <span className="rounded-full border border-sky-400/50 bg-sky-950/85 px-2 py-0.5 text-[11px] font-semibold text-sky-200">
                  {t('hud.buff.vortex', {
                    sec: Math.ceil(activeBuffs.vortexRemainingSec),
                  })}
                </span>
              )}
            </div>
          )}

          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium shadow-lg backdrop-blur-sm ${
                toast.tone === 'loot'
                  ? 'border-amber-400/50 bg-amber-950/85 text-amber-200'
                  : toast.tone === 'heal'
                    ? 'border-emerald-400/50 bg-emerald-950/85 text-emerald-200'
                    : toast.tone === 'warning'
                      ? 'border-rose-400/50 bg-rose-950/85 text-rose-200'
                      : 'border-sky-400/40 bg-[#121a2d]/90 text-sky-200'
              }`}
            >
              {toast.text}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="space-y-2">
        {stage.siege && siege && !runEnded && !bossIntro && (
          <SiegePanel config={stage.siege} status={siege} gold={runState?.gold ?? 0} />
        )}
        {tower && !tower.fighting && !runEnded && tower.door && <TowerDoors floor={tower.floor} door={tower.door} />}
        {tower && !tower.fighting && !tower.door && (
          <button
            type="button"
            id="btn-tower-enter"
            onClick={() => EventBus.emit('tower:enterFloor', {})}
            className={`pointer-events-auto mx-auto block rounded-xl border px-5 py-2 text-sm font-extrabold shadow-lg transition ${
              tower.bossId
                ? 'border-rose-300 bg-rose-600 text-white hover:bg-rose-500'
                : 'border-indigo-200 bg-indigo-500 text-white hover:bg-indigo-400'
            }`}
          >
            {tower.bossId
              ? t('tower.enterBoss', { floor: tower.floor, boss: bossName })
              : t('tower.enter', { floor: tower.floor })}
          </button>
        )}

        {!isFighting && (
          <div className={`flex ${lefty ? 'justify-end' : ''}`}>
            <ReportChip />
          </div>
        )}

        {/* Action row: the drawers and the board between fights, the speed during one, the shop always. */}
        <div className={`pointer-events-auto flex items-center justify-between gap-2 ${lefty ? 'flex-row-reverse' : ''}`}>
          {isFighting && (
            <button
              type="button"
              id="btn-fight-speed"
              aria-label={t('hud.speed')}
              aria-pressed={saveState.settings.fast}
              onClick={() => toggleSetting('fast')}
              className={`pointer-events-auto rounded-lg border min-h-[40px] min-w-[48px] px-3 text-sm font-extrabold shadow backdrop-blur-sm transition ${
                saveState.settings.fast
                  ? 'border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-[#475569] bg-[#0b101d]/85 text-slate-200'
              }`}
            >
              x{saveState.settings.fast ? FEEL_CONFIG.fightSpeed : 1}
            </button>
          )}
          {!isFighting && (<div className="flex gap-1.5 lg:hidden">
            {isOpen('synergy') && (<button
              type="button"
              id="btn-drawer-synergy"
              onClick={() =>
                setActiveMobileDrawer(activeMobileDrawer === 'synergy' ? 'none' : 'synergy')
              }
              className={`min-h-[40px] rounded-lg border px-2 text-[11px] font-semibold backdrop-blur-sm transition ${
                activeMobileDrawer === 'synergy'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-[#24324f] bg-[#0b101d]/85 text-slate-200'
              }`}
            >
              {t('hud.drawer.synergy')}
            </button>)}
            {isOpen('hub') && (<button
              type="button"
              id="btn-drawer-inventory"
              onClick={() =>
                setActiveMobileDrawer(activeMobileDrawer === 'inventory' ? 'none' : 'inventory')
              }
              className={`min-h-[40px] rounded-lg border px-2 text-[11px] font-semibold backdrop-blur-sm transition ${
                activeMobileDrawer === 'inventory'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-[#24324f] bg-[#0b101d]/85 text-slate-200'
              }`}
            >
              {t('hud.drawer.inventory')}
            </button>)}
          </div>)}

          <div className="hidden lg:block" />

          {isFighting && !isPuzzle && !villain && isOpen('draw') && <DrawPad skills={skills} />}
          {!isFighting && !isPuzzle && (<button
            type="button"
            id="btn-open-formation"
            onClick={() => setFormationOpen(true)}
            className={`relative rounded-lg border border-emerald-400/60 bg-emerald-500/20 min-h-[40px] px-2 text-[11px] font-bold text-emerald-100 shadow backdrop-blur-sm transition hover:bg-emerald-500/30 ${lefty ? 'mr-auto' : 'ml-auto'}`}
          >
            {t('formation.open')}
            {(runState?.gearBag.length ?? 0) > 0 && (
              <span className="absolute -right-1.5 -top-1.5 rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-slate-900">
                {runState?.gearBag.length}
              </span>
            )}
          </button>)}

          {!match && !hunt && !coop && !villain && !forge && (<button
            type="button"
            id="btn-open-shop"
            onClick={() => setShopOpen(!shopOpen)}
            className={`relative flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/20 min-h-[40px] px-2 text-[11px] font-bold text-amber-200 shadow backdrop-blur-sm transition hover:bg-amber-500/30 ${!isFighting ? '' : lefty ? 'mr-auto' : 'ml-auto'}`}
          >
            {hasMergeInShop && (
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-300" />
            )}
            <span>{t('shop.open')}</span>
            <span className="rounded bg-[#0b101d]/70 px-1.5 py-0.5 text-[11px] text-amber-300">
              {runState?.gold ?? 0}v
            </span>
          </button>)}
        </div>

        {/* Commander HP + 4 Active Skill Buttons */}
        <div className="pointer-events-auto rounded-xl border border-[#24324f]/90 bg-[#0b101d]/88 p-2 backdrop-blur-sm">
          {villain && <VillainBar />}
          {isPuzzle && <p id="puzzle-watch" className="py-2 text-center text-xs font-semibold text-sky-100">{t('puzzle.watch')}</p>}
          {numbers && !villain && !isPuzzle && (
            <div id="commander-hp">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-emerald-300">{t('hud.commanderHp')}</span>
                <span className="text-slate-200">
                  {telemetry.commanderHp}/{telemetry.commanderMaxHp}
                </span>
              </div>
              <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full bg-emerald-500 transition-all duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>
          )}

          {!villain && !isPuzzle && commanderOf(commanderId, COMMANDERS).rhythm && <BeatBar />}
          <div className={`grid-cols-4 gap-1.5 ${villain || isPuzzle ? 'hidden' : 'grid'}`} style={{ direction: lefty ? 'rtl' : 'ltr' }}>
            {skills.map((skill, idx) => {
              const cd = skillCooldowns[skill.id];
              const remaining = cd?.remainingSec ?? 0;
              const cooling = remaining > 0;
              const total = cd?.totalSec ?? skill.cooldownSec;
              const cdPct = cooling ? Math.min(100, Math.round((remaining / Math.max(1, total)) * 100)) : 0;
              const skillLv = runState?.skillLevels[skill.id] ?? 1;

              return (
                <button
                  key={skill.id}
                  id={`btn-skill-${skill.id}`}
                  type="button"
                  disabled={cooling}
                  title={`${t(skill.nameKey)} — ${t(skill.descriptionKey)}`}
                  onClick={() => handleCastSkill(skill.id)}
                  className={`relative flex flex-col items-center overflow-hidden rounded-lg border px-0 py-1.5 text-center transition ${
                    cooling
                      ? 'border-[#1e293b] bg-[#0f172a]/90 opacity-75 cursor-not-allowed'
                      : 'border-[#334155] bg-[#162038]/95 hover:border-amber-300/60 active:scale-95'
                  }`}
                  style={
                    cooling
                      ? undefined
                      : {
                          backgroundImage: `radial-gradient(circle at 50% 32%, ${skill.color}66, ${skill.color}14 62%, transparent)`,
                          borderColor: `${skill.color}88`,
                        }
                  }
                >
                  {cooling && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/75"
                      style={{ height: `${cdPct}%` }}
                    />
                  )}
                  <span className="absolute left-1 top-0.5 hidden text-[11px] font-bold text-slate-400 lg:block">
                    {idx + 1}
                  </span>
                  {skillLv > 1 && (
                    <span className="absolute right-1 top-0.5 text-[11px] font-extrabold text-amber-300">
                      Lv.{skillLv}
                    </span>
                  )}
                  <SpriteArt
                    artKey={skill.iconKey}
                    color={skill.color}
                    className="relative z-10 -mt-0.5 h-9 w-9 drop-shadow-[0_2px_2px_rgba(0,0,0,0.55)]"
                  />
                  <span className="relative z-10 mt-0.5 whitespace-nowrap text-[11px] font-semibold tracking-tight text-slate-100">
                    {t(`skill.${skill.id}.short`)}
                  </span>
                  <span className="relative z-10 text-[11px] text-slate-300">
                    {cooling ? `${remaining.toFixed(1)}s` : `${skill.cooldownSec}s`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Victory / Defeat Overlay */}
      {runEnded?.hunt && <HuntResult />}
      {runEnded?.coop && <CoopResult />}
      {runEnded?.villain && <VillainResult />}
      {runEnded?.forge && <ForgeResult />}
      {runEnded && !runEnded.hunt && !runEnded.coop && !runEnded.villain && !runEnded.forge && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm">
          <div id="run-result" className="flex max-h-full w-full max-w-[320px] flex-col rounded-2xl border border-[#334155] bg-[#121a2d] text-center shadow-2xl">
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 pb-2">
            <h2
              className={`text-xl font-extrabold tracking-tight ${
                runEnded.victory ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {tower
                ? t('tower.result.title', { floor: tower.floor })
                : runEnded.victory
                  ? t('run.victory.title')
                  : t('run.defeat.title')}
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              {journey && runEnded.victory
                ? t(journey.leg + 1 < JOURNEY_CONFIG.legs.length ? 'journey.legWon' : 'journey.won', { leg: journey.leg + 1, total: JOURNEY_CONFIG.legs.length })
                : match
                ? match.ladder
                  ? ladderWords(runEnded.victory, ladderResult)
                  : t(runEnded.victory ? 'army.won' : 'army.lost')
                : runEnded.challenge && challenge?.duel
                ? duelTarget > 0
                  ? t(runEnded.challenge.score > duelTarget ? 'duel.won' : runEnded.challenge.score === duelTarget ? 'duel.tied' : 'duel.lost', {
                      gap: Math.abs(runEnded.challenge.score - duelTarget),
                      target: duelTarget,
                    })
                  : t('duel.first', { best: duelBest?.best ?? runEnded.challenge.score })
                : runEnded.challenge
                ? t(runEnded.challenge.isRecord ? 'challenge.record' : 'challenge.result', { best: saveState.challenge.best })
                : tower
                ? t(towerCleared > tower.bestBefore ? 'tower.result.record' : 'tower.result.desc', {
                    floor: towerCleared,
                    best: saveState.towerBest,
                  })
                : first
                ? t(runEnded.victory ? 'first.won' : 'first.lost', { boss: bossName })
                : region && runEnded.victory
                ? t(`region.${stageId}.won`)
                : runEnded.victory
                ? t('run.victory.desc', { boss: bossName, stage: t(stage.nameKey) })
                : t(runEnded.gateLost ? 'siege.lost' : 'run.defeat.desc', { stage: t(stage.nameKey) })}
            </p>
            {runEnded.challenge && (
              <div className="rounded-xl border border-cyan-400/50 bg-cyan-400/10 p-3">
                <div id="challenge-score" className="text-2xl font-extrabold text-cyan-100">
                  {t('challenge.score', { score: runEnded.challenge.score })}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">{t('challenge.scoreHint')}</div>
              </div>
            )}
            {!match && <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#24324f] bg-[#162038] p-3 text-xs">
              <div>
                <div className="text-[11px] text-slate-400">
                  {tower
                    ? t('tower.result.gold')
                    : runEnded.victory
                      ? t('run.summary.gold')
                      : t('run.summary.goldLost')}
                </div>
                <div className={`mt-0.5 flex items-center justify-center gap-1 text-sm font-bold ${tower || runEnded.victory ? 'text-teal-300' : 'text-amber-300'}`}>
                  {(tower || runEnded.victory) && <GemIcon />}
                  {tower?.gold ?? runEnded.gold}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{t('run.summary.exp')}</div>
                <div className="mt-0.5 text-sm font-bold text-sky-300">{tower?.exp ?? runEnded.commanderExp}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{t(tower ? 'tower.result.floors' : stage.siege ? 'siege.waves' : 'run.summary.camps')}</div>
                <div className="mt-0.5 text-sm font-bold text-emerald-300">
                  {tower ? towerCleared : `${runEnded.campsCleared}/${runEnded.totalCamps}`}
                </div>
              </div>
              {runEnded.victory && !region && !tower && !journey && !runEnded.challenge && !workshop && (
                <p className="col-span-3 text-[11px] text-teal-100/80">{t('run.summary.gemsHint')}</p>
              )}
            </div>}
            {runEnded.challenge?.duel && (
              <button
                type="button"
                id="btn-run-duel"
                onClick={() => {
                  const { duel, score } = runEnded.challenge!;
                  const best = challenge?.duel ? (duelBest?.best ?? 0) : saveState.challenge.best;
                  void inviteToDuel({ ...duel!, target: Math.max(score, best) });
                }}
                className="w-full rounded-xl border border-fuchsia-300/60 bg-fuchsia-500/15 min-h-[44px] text-sm font-bold text-fuchsia-100 transition hover:bg-fuchsia-500/25"
              >
                {t('duel.challenge')}
              </button>
            )}
            {!runEnded.victory && !tower && !match && <NemesisCard after />}
            {!runEnded.victory && !tower && !match && <LossAdvice />}
            <AskCard />
            {first && runEnded.victory && <p id="first-keeps" className="rounded-xl bg-teal-400/10 p-2.5 text-xs font-semibold leading-relaxed text-teal-100">{t('first.keeps')}</p>}
            {showLands && (
              <div id="lands-news" className="space-y-2 rounded-xl border border-emerald-300/60 bg-[#10291f] p-2.5">
                <p className="text-xs leading-relaxed text-emerald-50">{t('regions.news')}</p>
                <button type="button" id="btn-run-lands" onClick={() => startRegion(REGIONS[0]!.stage.id)} className="min-h-[44px] w-full rounded-xl border border-emerald-300 text-sm font-bold text-emerald-100">
                  {t('regions.news.go')}
                </button>
              </div>
            )}
            <button ref={moreRef} type="button" id="btn-run-more" aria-expanded={hasMore} onClick={() => setMore(!hasMore)} className="min-h-[40px] w-full text-xs font-bold text-slate-300 underline">
              {t(hasMore ? 'run.less' : 'run.more')}
            </button>
            {hasMore && (
              <>
                {workshop && runEnded.victory && (
                  <button
                    type="button"
                    id="btn-run-map"
                    onClick={() => void inviteToMap(workshop)}
                    className="w-full rounded-xl border border-lime-300/60 bg-lime-500/15 min-h-[44px] text-sm font-bold text-lime-100 transition hover:bg-lime-500/25"
                  >
                    {t('workshop.send')}
                  </button>
                )}
                {workshop && runEnded.victory && <ShareMapButton code={workshop} />}
                {latestArmy && !match && !first && (
                  <button
                    type="button"
                    id="btn-run-army"
                    onClick={() => void inviteToMatch(latestArmy)}
                    className="w-full rounded-xl border border-orange-300/60 bg-orange-500/15 min-h-[44px] text-sm font-bold text-orange-100 transition hover:bg-orange-500/25"
                  >
                    {t('army.send')}
                  </button>
                )}
                {!match && !tower && hasComic(runState?.diary) && (
                  <button
                    type="button"
                    id="btn-run-comic"
                    onClick={() => setSharing('comic')}
                    className="w-full rounded-xl border border-yellow-300/60 bg-yellow-400/15 min-h-[44px] text-sm font-bold text-yellow-100 transition hover:bg-yellow-400/25"
                  >
                    {t('comic.open')}
                  </button>
                )}
                {!match && (<button
                  type="button"
                  id="btn-run-share"
                  onClick={() => setSharing('card')}
                  className="w-full rounded-xl border border-sky-400/50 bg-sky-500/15 min-h-[44px] text-sm font-bold text-sky-100 transition hover:bg-sky-500/25"
                >
                  {t('share.open')}
                </button>)}
                <ClipButton />
                {hasReport && (
                  <button
                    type="button"
                    id="btn-run-report"
                    onClick={() => setReportOpen(true)}
                    className="w-full rounded-xl border border-[#334155] bg-[#162038] min-h-[44px] text-sm font-bold text-slate-100 transition hover:bg-[#1e2c4d]"
                  >
                    {t('report.open')}
                  </button>
                )}
              </>
            )}
            </div>
            <div className="shrink-0 space-y-2 border-t border-[#24324f] p-4 pt-3">
            {journey && runEnded.victory && journey.leg + 1 < JOURNEY_CONFIG.legs.length && (
              <button
                type="button"
                id="btn-run-journey"
                onClick={startJourney}
                className="w-full rounded-xl bg-emerald-400 min-h-[44px] text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
              >
                {t('journey.goOn')}
              </button>
            )}
            {runEnded.region && follow && (
              <button
                type="button"
                id="btn-run-region"
                onClick={() => startRegion(follow.stage.id)}
                className="w-full rounded-xl bg-emerald-400 min-h-[44px] text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
              >
                {t('regions.goOn', { name: t(follow.stage.nameKey) })}
              </button>
            )}
            {runEnded.victory && nextStage && (
              <button
                type="button"
                id="btn-run-next"
                onClick={() => startStage(nextStage.id)}
                className="w-full rounded-xl bg-amber-400 min-h-[44px] text-sm font-bold text-slate-950 transition hover:bg-amber-300"
              >
                {first ? t('first.goOn') : t('run.nextStage', { stage: t(nextStage.nameKey) })}
              </button>
            )}
            {runEnded.victory && nextTier !== null && (
              <button
                type="button"
                id="btn-run-next-tier"
                onClick={() => startStage(stageId, nextTier)}
                className="w-full rounded-xl bg-amber-400 min-h-[44px] text-sm font-bold text-slate-950 transition hover:bg-amber-300"
              >
                {t('run.nextTier', { tier: nextTier })}
              </button>
            )}
            {match?.ladder && (
              <button
                type="button"
                id="btn-run-ladder"
                onClick={() => openMode('friends')}
                className="w-full rounded-xl bg-amber-400 min-h-[44px] text-sm font-bold text-slate-950 transition hover:bg-amber-300"
              >
                {t('ladder.goOn')}
              </button>
            )}
            {!leadsOn && retryButton}
              <div className="flex gap-2 leading-tight">
                {leadsOn && retryButton}
                {!runEnded.victory && <ReplayButton />}
                {isOpen('hub') && (<button
              type="button"
              id="btn-run-hub"
              onClick={goHome}
              className="w-full rounded-xl border border-violet-400/50 bg-violet-500/15 min-h-[44px] text-sm font-bold text-violet-100 transition hover:bg-violet-500/25"
            >
              {t('hub.open')}
            </button>)}
              </div>
            </div>
          </div>
        </div>
      )}
      {runEnded && sharing && <ShareModal kind={sharing} onClose={() => setSharing(null)} />}
    </div>
  );
}
