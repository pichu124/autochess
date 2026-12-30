import React from 'react';
import { playNow, type PlayPick } from '../../core/playNow';
import { getDayKey } from '../../core/quests';
import { CHALLENGE_CONFIG, FEATURES, HUNT_CONFIG, JOURNEY_CONFIG, PUZZLE_CONFIG, STAGE_MAP, STAGES, TIER_CONFIG, VILLAGE_CONFIG, nemesisName, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

const CONFIG = { stages: STAGES, tiers: TIER_CONFIG, features: FEATURES, today: { challenge: CHALLENGE_CONFIG, hunt: HUNT_CONFIG, journey: JOURNEY_CONFIG, village: VILLAGE_CONFIG, puzzle: PUZZLE_CONFIG } };

function go(pick: PlayPick): void {
  const { closeVillage, startStage, startChallenge, startJourney, openMode, openCup, openPuzzle } = useGameStore.getState();
  useGameStore.setState({ hubInVillage: false });
  closeVillage();
  if (pick.kind === 'resume') useGameStore.getState().closeHub();
  else if (pick.kind === 'cup') openCup();
  else if (pick.kind === 'puzzle') openPuzzle();
  else if (pick.kind === 'stage') startStage(pick.stageId, pick.tier);
  else if (pick.kind === 'challenge') startChallenge();
  else if (pick.kind === 'journey') startJourney();
  // The hunt wants a squad to be picked first.
  else openMode('hunt');
}

/** Plays whatever is most worth playing, so nobody has to look through the camp for it. */
export function PlayButton(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const isPlaying = useGameStore((s) => s.runEnded === null && s.resumeOffer === null && (s.runState?.clearedCampIds.length ?? 0) > 0);
  const playedId = useGameStore((s) => s.runState?.stageId);
  const pick = playNow(saveState, getDayKey(Date.now()), isPlaying, CONFIG);
  const stageId = pick.kind === 'stage' ? pick.stageId : pick.kind === 'resume' ? playedId : undefined;
  const stage = stageId ? STAGE_MAP[stageId] : undefined;
  const place = stage ? t(stage.nameKey) : t(`play.${pick.kind}`);
  const tier = pick.kind === 'stage' ? pick.tier : 0;

  return (
    <button type="button" id="btn-play-now" onClick={() => go(pick)} className="relative z-10 flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-b-4 border-amber-600 bg-amber-400 px-4 py-2 text-left text-slate-950 transition hover:bg-amber-300 active:translate-y-0.5 active:border-b-2">
      <svg viewBox="0 0 24 24" className="h-8 w-8 shrink-0" fill="currentColor" aria-hidden>
        <path d="M6 3.800a1.500 1.500 0 0 1 2.300-1.300l12 8.200a1.500 1.500 0 0 1 0 2.600l-12 8.200A1.500 1.500 0 0 1 6 20.200z" />
      </svg>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-extrabold">
          {t(pick.kind === 'resume' ? 'play.goOn' : 'play.play')} · {place}
          {tier > 0 && ` · ${t('tier.label', { tier })}`}
        </span>
        <span className="block text-[11px] font-semibold leading-snug">{t(`play.why.${pick.why}`, { name: saveState.nemesis ? nemesisName(saveState.nemesis) : '' })}</span>
      </span>
    </button>
  );
}
