import React from 'react';
import { canAffordChoice } from '../../core/worldEvents';
import type { WorldEventChoice } from '../../core/types';
import { CAMPFIRE_CONFIG, ENEMY_MAP, WORLD_EVENT_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { SpriteArt } from './SpriteArt';
import { useGameStore } from '../store/useGameStore';

function describeCosts(choice: WorldEventChoice): string[] {
  const costs: string[] = [];
  if (choice.goldCost) costs.push(t('event.cost.gold', { gold: choice.goldCost }));
  if (choice.hpCostPct) costs.push(t('event.cost.hp', { pct: choice.hpCostPct }));
  if (choice.successPct !== undefined) {
    costs.push(t(choice.failHpCostPct ? 'event.chance' : 'event.odds', { pct: choice.successPct, hp: choice.failHpCostPct ?? 0 }));
  }
  if (choice.fight) {
    const enemies = choice.fight.map(({ archetypeId, count }) => `${count} ${t(ENEMY_MAP[archetypeId]!.nameKey)}`).join(', ');
    costs.push(t('event.cost.fight', { enemies }));
  }
  return costs;
}

export function WorldEventModal(): React.ReactElement | null {
  const eventId = useGameStore((s) => s.activeEventId);
  const gold = useGameStore((s) => s.runState?.gold ?? 0);
  const hpPct = useGameStore(
    (s) => (s.telemetry.commanderHp / Math.max(1, s.telemetry.commanderMaxHp)) * 100,
  );

  const event = eventId ? WORLD_EVENT_MAP[eventId] : undefined;
  if (!event || eventId === CAMPFIRE_CONFIG.eventId) return null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-title"
        className="w-full max-w-[330px] space-y-3 rounded-2xl border bg-[#121a2d] p-4 shadow-2xl"
        style={{ borderColor: event.color }}
      >
        <div className="text-center">
          <SpriteArt artKey={`event_${event.id}`} color={event.color} className="mx-auto mb-1 h-28 w-28" />
          <h2
            id="event-title"
            className="text-lg font-extrabold tracking-tight"
            style={{ color: event.color }}
          >
            {t(event.nameKey)}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">{t(event.descriptionKey)}</p>
        </div>

        <div className="space-y-2">
          {event.choices.map((choice) => {
            const affordable = canAffordChoice(choice, gold, hpPct);
            const costs = describeCosts(choice);
            return (
              <button
                key={choice.id}
                id={`btn-event-${choice.id}`}
                type="button"
                disabled={!affordable}
                onClick={() => EventBus.emit('event:choiceSelected', { choiceId: choice.id })}
                className="w-full rounded-xl border border-[#334155] bg-[#162038] p-3 text-left transition enabled:hover:border-amber-300 enabled:hover:bg-[#1e2d4f] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <p className="text-sm font-bold text-slate-50">{t(choice.labelKey)}</p>
                {costs.length > 0 && (
                  <p className="mt-0.5 text-[11px] font-semibold text-rose-300">
                    {costs.join(' · ')}
                  </p>
                )}
                {choice.reward?.followUp && (
                  <p className="mt-0.5 text-[11px] font-semibold text-sky-300">{t('event.more')}</p>
                )}
                {!affordable && (
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    {gold < (choice.goldCost ?? 0)
                      ? t('event.notEnoughGold', { gold })
                      : t('event.notEnoughHp')}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
