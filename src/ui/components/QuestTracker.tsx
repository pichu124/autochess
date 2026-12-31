import React from 'react';
import { goalOf, newRegion, nextGoal } from '../../core/region';
import { REGION_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** The one thing to do next in the valley. The arrow on the map points at the same thing. */
export function QuestTracker(): React.ReactElement | null {
  const run = useGameStore((s) => s.runState);
  const region = run?.region ?? newRegion();
  const cleared = run?.clearedCampIds ?? [];
  const x = useGameStore((s) => s.telemetry.commanderX);
  const y = useGameStore((s) => s.telemetry.commanderY);
  const config = REGION_MAP[run?.stageId ?? ''];
  const goal = config && nextGoal(config, config.stage, region, cleared, { x, y });
  const quest = goal && config.quests.find(({ id }) => id === goal.questId);
  if (!goal || !quest) return null;
  const { have, need } = goalOf(quest, region, cleared);
  const name = t(`region.quest.${quest.id}.track`);
  const words = goal.status !== 'active' ? t('region.track.talk', { who: t(`region.who.${quest.giver}`) }) : need > 1 ? t('region.track', { name, have, need }) : name;
  return (
    <p id="quest-tracker" className="w-fit max-w-full rounded-full border border-amber-300/50 bg-[#1b1a12]/90 px-3 py-1.5 text-center text-xs font-bold text-amber-100 shadow-lg">
      <span aria-hidden="true" className="mr-1.5 text-amber-300">
        {goal.status === 'ready' ? '?' : goal.status === 'offer' ? '!' : '➤'}
      </span>
      {words}
    </p>
  );
}
