import React, { useState } from 'react';
import { huntArmies, huntFor, huntOf, triesLeft } from '../../core/hunt';
import { daysLeft, weekKeyOf } from '../../core/journey';
import { getDayKey } from '../../core/quests';
import type { HuntProgress } from '../../core/types';
import { ARMY_LISTS, ENEMY_MAP, HUNT_CONFIG, ITEM_RARITIES, t } from '../../data';
import { BoardButton } from './BoardButton';
import { useGameStore } from '../store/useGameStore';
import { Faces } from './ArmyCard';
import { SpriteArt } from './SpriteArt';

/** How far the week has come, with the prizes on the way. */
export function HuntBar({ maxHp, dealt, paid }: HuntProgress): React.ReactElement {
  const donePct = Math.min(100, (dealt / maxHp) * 100);
  return (
    <div className="space-y-1.5">
      <div className="relative h-3 overflow-hidden rounded-full bg-[#1e1030] ring-1 ring-purple-300/40">
        <div id="hunt-bar" className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-300" style={{ width: `${donePct}%` }} />
        {HUNT_CONFIG.marks.slice(0, -1).map(({ pct }) => (
          <span key={pct} className="absolute inset-y-0 w-0.5 bg-white/60" style={{ left: `${pct}%` }} />
        ))}
      </div>
      <ol className="grid grid-cols-5 gap-1 text-center text-[10px] leading-tight">
        {HUNT_CONFIG.marks.map(({ pct, gold, minRarity }, i) => (
          <li key={pct} className={`rounded-md border px-0.5 py-1 ${i < paid ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-100' : 'border-[#3b2a55] text-slate-300'}`}>
            <b className="block text-[11px]">{i < paid ? '✓' : t('hunt.mark', { pct })}</b>
            <span className="block font-semibold text-amber-300">{t('hunt.markGold', { gold })}</span>
            {minRarity && (
              <span className="block" style={{ color: ITEM_RARITIES[minRarity].color }}>
                {t('hunt.markItem', { rarity: t(ITEM_RARITIES[minRarity].nameKey).toLowerCase() })}
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The boss of the week: a little damage every day, prizes on the way. */
export function HuntCard(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const startHunt = useGameStore((s) => s.startHunt);
  const [picked, setPicked] = useState(0);
  const today = getDayKey(Date.now());
  const weekKey = weekKeyOf(today);
  const { id, moves } = huntFor(weekKey, HUNT_CONFIG);
  const boss = ENEMY_MAP[id]!;
  const progress = huntOf(saveState, weekKey, HUNT_CONFIG);
  const tries = triesLeft(progress, today, HUNT_CONFIG);
  const unlocked = saveState.highestStageCleared >= HUNT_CONFIG.unlockStage;
  const armies = huntArmies(saveState.armies, HUNT_CONFIG, ARMY_LISTS);
  const army = armies[Math.min(picked, armies.length - 1)]!;
  const isWon = progress.dealt >= progress.maxHp;

  return (
    <div id="hunt-card" className="space-y-2 rounded-xl border border-purple-400/60 bg-[#1c1230] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('hunt.title')}</h3>
        <span className="shrink-0 text-[10px] font-semibold text-purple-200">{t('journey.days', { days: daysLeft(today) })}</span>
      </div>
      <div className="flex items-center gap-2.5">
        <SpriteArt artKey={`enemy_${id}`} color={boss.color} className="h-20 w-20 shrink-0 rounded-xl bg-purple-950/70" />
        <div className="min-w-0 space-y-1 text-[11px] leading-snug">
          <p className="text-xs font-bold text-purple-100">{t('hunt.boss', { name: t(boss.nameKey) })}</p>
          <p className="text-slate-300">{t('hunt.hint')}</p>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-rose-200">{t('hunt.moves', { moves: moves.map((move) => t(`hunt.move.${move}`)).join(', ') })}</p>
      <p className="text-[11px] font-semibold text-slate-200">
        {t('hunt.hp', { left: (progress.maxHp - progress.dealt).toLocaleString('vi-VN'), max: progress.maxHp.toLocaleString('vi-VN') })}
      </p>
      <HuntBar {...progress} />
      {unlocked && tries > 0 && (
        <>
          <p className="text-[11px] leading-relaxed text-slate-400">{t('hunt.rules', { sec: HUNT_CONFIG.fightSec })}</p>
          <p className="text-[11px] font-semibold text-slate-200">{t(saveState.armies.length > 0 ? 'hunt.squad' : 'hunt.borrowed')}</p>
          {armies.map((entry, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={entry === army}
              onClick={() => setPicked(index)}
              className={`btn-hunt-army flex min-h-[40px] w-full rounded-lg p-1.5 text-left ${entry === army ? 'bg-purple-400/25 ring-1 ring-purple-300' : 'bg-black/20'}`}
            >
              <Faces army={entry} />
            </button>
          ))}
        </>
      )}
      <button
        type="button"
        id="btn-start-hunt"
        disabled={!unlocked || tries === 0}
        onClick={() => startHunt(army)}
        className="w-full rounded-lg bg-purple-500 py-2 text-xs font-bold text-white transition enabled:hover:bg-purple-400 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
      >
        {!unlocked
          ? t('challenge.locked', { index: HUNT_CONFIG.unlockStage })
          : isWon
            ? t('hunt.won')
            : tries > 0
              ? `${t('hunt.start')} · ${t('hunt.tries', { count: tries })}`
              : t('hunt.noTries')}
      </button>
      {unlocked && <BoardButton board="hunt" />}
    </div>
  );
}
