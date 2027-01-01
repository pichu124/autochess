import React, { useState } from 'react';
import { commanderOf, isCommanderUnlocked } from '../../core/commanders';
import { computeCommanderEffectiveStats } from '../../core/commander';
import { commanderModifiers, statRows } from '../../core/statSheet';
import { isOutfitUnlocked, outfitOf } from '../../core/outfits';
import { ACHIEVEMENTS, COMMANDERS, COMMANDER_BASE_STATS, COMMANDER_SOURCES, OUTFITS, SEASON_CONFIG, SKILL_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { CommanderPortrait } from './CommanderPortrait';
import { PathPicker } from './PathPicker';
import { StatRows } from './StatSheet';
import { SpriteArt } from './SpriteArt';

/** Colours for one Commander. A locked one tells how to get it. */
function OutfitRow({ commanderId }: { commanderId: string }): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const choose = useGameStore((s) => s.chooseOutfit);
  const [lockedId, setLockedId] = useState<string | null>(null);
  const worn = outfitOf(saveState, commanderId, OUTFITS);
  const source = ACHIEVEMENTS.find((entry) => entry.outfitId !== undefined && entry.outfitId === lockedId);
  const season = SEASON_CONFIG.seasons.find(({ outfitId }) => outfitId === lockedId);

  return (
    <div className="space-y-1">
      <span className="text-[11px] text-slate-300">{t('outfit.title')}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {OUTFITS.map((outfit) => {
          const unlocked = isOutfitUnlocked(outfit.id, saveState, ACHIEVEMENTS);
          return (
            <button
              key={outfit.id}
              type="button"
              id={`btn-outfit-${outfit.id}`}
              aria-label={t(outfit.nameKey)}
              aria-pressed={outfit.id === worn.id}
              onClick={() => {
                setLockedId(unlocked ? null : outfit.id);
                choose(commanderId, outfit.id);
              }}
              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-[11px] ${
                outfit.id === worn.id ? 'border-white' : 'border-[#334155]'
              } ${unlocked ? '' : 'opacity-50'}`}
              style={{ backgroundColor: outfit.color }}
            >
              {!unlocked && <span className="h-0.5 w-5 -rotate-45 rounded bg-slate-950" />}
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-400">
        {source ? t('outfit.locked', { name: t(source.nameKey) }) : season ? t('outfit.lockedSeason', { name: t(`season.${season.id}.name`) }) : lockedId ? t('outfit.lockedShop') : t(worn.nameKey)}
      </p>
    </div>
  );
}

/** Who leads the next run, and what they can do. */
export function CommanderPicker(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const chosenId = saveState.commanderId;
  const highestStageCleared = useGameStore((s) => s.saveState.highestStageCleared);
  const choose = useGameStore((s) => s.chooseCommander);
  // Locked ones can still be looked at.
  const [shownId, setShownId] = useState(chosenId);
  const shown = commanderOf(shownId, COMMANDERS);
  const [isOpen, setOpen] = useState(false);

  if (!isOpen) {
    const chosen = commanderOf(chosenId, COMMANDERS);
    return (
      <button
        type="button"
        id="btn-commander-open"
        onClick={() => setOpen(true)}
        className="flex min-h-[52px] w-full items-center gap-2 rounded-xl border border-amber-300/40 bg-[#121a2d] px-3 py-1 text-left transition hover:bg-[#1e2c4d]"
      >
        <CommanderPortrait commander={chosen} className="h-11 w-11 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] text-slate-400">{t('commander.title')}</span>
          <span className="block truncate text-xs font-bold text-slate-50">{t(chosen.nameKey)}</span>
        </span>
        <span className="shrink-0 text-xs font-semibold text-amber-300">{t('commander.change')}</span>
      </button>
    );
  }

  return (
    <section className="space-y-2 rounded-xl border border-amber-300/40 bg-[#121a2d] p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('commander.title')}</h3>
        <span className="text-[11px] text-slate-400">{t('commander.nextRun')}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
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
              <CommanderPortrait
                commander={commander}
                className={`h-14 w-14 ${unlocked ? '' : 'opacity-40 grayscale'}`}
              />
              <span className="text-[11px] font-bold leading-tight text-slate-100">{t(commander.nameKey)}</span>
              <span className={`text-[11px] ${isChosen ? 'text-amber-300' : 'text-slate-400'}`}>
                {isChosen ? t('commander.chosen') : unlocked ? '\u00a0' : t('commander.locked', { index: commander.unlockStage })}
              </span>
            </button>
          );
        })}
      </div>
      {isCommanderUnlocked(shown, highestStageCleared) && <OutfitRow commanderId={shown.id} />}
      <p className="text-[11px] leading-relaxed text-slate-300">{t(shown.descriptionKey)}</p>
      <StatRows rows={statRows(computeCommanderEffectiveStats(COMMANDER_BASE_STATS, commanderModifiers(saveState, shown.id, COMMANDER_SOURCES)), COMMANDER_BASE_STATS)} />
      <p className="text-[11px] text-slate-400">{t('sheet.bonus')}</p>
      {isCommanderUnlocked(shown, highestStageCleared) && <PathPicker commanderId={shown.id} color={shown.color} />}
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
