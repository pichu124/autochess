import React, { useState } from 'react';
import { commanderOf, isCommanderUnlocked } from '../../core/commanders';
import { COMMANDERS, SKILL_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

/** Who leads the next run, and what they can do. */
export function CommanderPicker(): React.ReactElement {
  const chosenId = useGameStore((s) => s.saveState.commanderId);
  const highestStageCleared = useGameStore((s) => s.saveState.highestStageCleared);
  const choose = useGameStore((s) => s.chooseCommander);
  // Locked ones can still be looked at.
  const [shownId, setShownId] = useState(chosenId);
  const shown = commanderOf(shownId, COMMANDERS);

  return (
    <section className="space-y-2 rounded-xl border border-amber-300/40 bg-[#121a2d] p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('commander.title')}</h3>
        <span className="text-[10px] text-slate-400">{t('commander.nextRun')}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {COMMANDERS.map((commander) => {
          const unlocked = isCommanderUnlocked(commander, highestStageCleared);
          const isChosen = commander.id === chosenId;
          return (
            <button
              key={commander.id}
              type="button"
              id={`btn-commander-${commander.id}`}
              aria-pressed={isChosen}
              onClick={() => {
                setShownId(commander.id);
                choose(commander.id);
              }}
              className={`flex flex-col items-center rounded-lg border px-1 pb-1.5 pt-1 transition ${
                commander.id === shown.id ? 'bg-[#1e2c4d]' : 'bg-[#162038]'
              }`}
              style={{ borderColor: isChosen ? commander.color : '#334155' }}
            >
              <SpriteArt
                artKey={commander.textureKey}
                color={commander.color}
                className={`h-16 w-16 ${unlocked ? '' : 'opacity-40 grayscale'}`}
              />
              <span className="text-[11px] font-bold text-slate-100">{t(commander.nameKey)}</span>
              <span className={`text-[10px] ${isChosen ? 'text-amber-300' : 'text-slate-400'}`}>
                {isChosen ? t('commander.chosen') : unlocked ? '\u00a0' : t('commander.locked', { index: commander.unlockStage })}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] leading-relaxed text-slate-300">{t(shown.descriptionKey)}</p>
      <ul className="space-y-1">
        {shown.skills.map((id) => {
          const skill = SKILL_MAP[id];
          return (
            skill && (
              <li key={id} className="flex items-center gap-2 text-[11px] text-slate-300">
                <SpriteArt artKey={skill.iconKey} color={skill.color} className="h-7 w-7 shrink-0" />
                <span>
                  <b className="text-slate-100">{t(skill.nameKey)}.</b> {t(skill.descriptionKey)}
                </span>
              </li>
            )
          );
        })}
      </ul>
    </section>
  );
}
