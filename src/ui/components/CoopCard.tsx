import React, { useEffect, useState } from 'react';
import { halfOf, isGone, isJointWin, prizesLeft } from '../../core/coop';
import { ARMY_LISTS, COOP_CONFIG, ENEMY_MAP, HUNT_CONFIG, t } from '../../data';
import { huntArmies } from '../../core/hunt';
import { getDayKey } from '../../core/quests';
import { hasCoop, useCoopStore } from '../cloud/coopStore';
import { useGameStore } from '../store/useGameStore';
import { Faces } from './ArmyCard';
import { ClipButton } from './ClipButton';
import { SpriteArt } from './SpriteArt';

const BUTTON = 'min-h-[42px] w-full rounded-lg text-xs font-bold transition disabled:bg-[#1e293b] disabled:text-slate-400';

/** Meets a friend in a room, then both fight one boss together. */
export function CoopCard(): React.ReactElement | null {
  const saveState = useGameStore((s) => s.saveState);
  const { status, room, isWrong, host, join, leave } = useCoopStore();
  const [text, setText] = useState('');
  if (!hasCoop || saveState.highestStageCleared < COOP_CONFIG.unlockStage) return null;
  const prizes = prizesLeft(saveState, getDayKey(Date.now()), COOP_CONFIG);
  const army = halfOf(huntArmies(saveState.armies, HUNT_CONFIG, ARMY_LISTS)[0]!, COOP_CONFIG);

  return (
    <div id="coop-card" className="space-y-2 rounded-xl border border-sky-400/60 bg-[#0f2036] p-3">
      <h3 className="text-sm font-bold text-slate-50">
        {t('coop.title')}
      </h3>
      <p className="text-[11px] leading-relaxed text-slate-300">{t('coop.hint', { units: COOP_CONFIG.unitsEach, sec: COOP_CONFIG.fightSec })}</p>
      <p id="coop-prizes" className="text-[11px] font-semibold text-amber-200">{prizes.length > 0 ? t('coop.prizes', { gems: prizes.join(', ') }) : t('coop.prize.none')}</p>
      <Faces army={army} />
      {status === 'waiting' || status === 'joining' ? (
        <>
          <p className="text-center text-[12px] text-slate-200">{t(`coop.${status}`)}</p>
          <p id="coop-room" className="select-text text-center font-mono text-2xl font-extrabold tracking-[0.2em] text-sky-200">{room}</p>
          <button type="button" id="btn-coop-leave" onClick={leave} className={`${BUTTON} border border-[#334155] bg-[#162038] text-slate-100`}>
            {t('coop.cancel')}
          </button>
        </>
      ) : (
        <>
          <button type="button" id="btn-coop-host" onClick={() => host()} className={`${BUTTON} bg-sky-500 text-white`}>
            {t('coop.host')}
          </button>
          <div className="flex gap-2">
            <input
              id="coop-code"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t('coop.placeholder')}
              aria-label={t('coop.placeholder')}
              autoComplete="off"
              className="min-h-[42px] min-w-0 flex-1 rounded-lg border border-[#334155] bg-[#0b101d] px-2 font-mono text-sm uppercase text-slate-100"
            />
            <button type="button" id="btn-coop-join" disabled={!text.trim()} onClick={() => join(text)} className={`${BUTTON} !w-24 bg-emerald-500 text-slate-950`}>
              {t('coop.join')}
            </button>
          </div>
          {isWrong && <p id="coop-error" className="text-[11px] font-semibold text-rose-300">{t('coop.wrong')}</p>}
        </>
      )}
    </div>
  );
}

/** Goes on counting while the friend still fights. */
export function CoopResult(): React.ReactElement | null {
  const runEnded = useGameStore((s) => s.runEnded);
  const { openMode, setReportOpen } = useGameStore.getState();
  const { run, mate, status, gems, leave, again } = useCoopStore();
  const [now, setNow] = useState(Date.now());
  const isOpen = Boolean(runEnded?.coop);
  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isOpen]);
  if (!runEnded?.coop || !run) return null;
  const mine = Math.round(runEnded.coop.damage);
  const theirs = Math.min(mate.pulse?.dealt ?? 0, Math.max(0, run.hp - mine));
  const won = runEnded.victory || isJointWin(mine, theirs, run.hp);
  const isOn = !won && status === 'fighting' && mate.pulse?.done === false && !isGone(mate, now, { goneAfterMs: COOP_CONFIG.goneAfterMs * 3 });
  const boss = ENEMY_MAP[run.bossId]!;
  const pct = (value: number) => (100 * value) / run.hp;
  const number = (value: number) => Math.round(value).toLocaleString('vi-VN');
  const button = 'w-full rounded-xl border py-2.5 text-sm font-bold';

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div id="coop-result" className="w-full max-w-[320px] space-y-3 rounded-2xl border border-sky-400/60 bg-[#101c33] p-4 text-center shadow-2xl">
        <h2 className="text-xl font-extrabold text-sky-200">{t(won ? 'coop.result.won' : isOn ? 'coop.result.on' : 'coop.result.lost')}</h2>
        <SpriteArt artKey={`enemy_${boss.id}`} color={boss.color} className="mx-auto h-24 w-24" />
        <p className="text-[12px] text-slate-300">{t(boss.nameKey)}</p>
        <div className="flex h-4 overflow-hidden rounded-full bg-[#1e293b]">
          <div className="bg-amber-400" style={{ width: `${pct(mine)}%` }} />
          <div className="bg-sky-400 transition-all" style={{ width: `${pct(theirs)}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <p className="text-amber-300">
            {t('coop.result.me')} <b className="block text-lg">{number(mine)}</b>
          </p>
          <p className="text-sky-300">
            {t('coop.mate')} <b className="block text-lg">{number(theirs)}</b>
          </p>
        </div>
        {gems !== null && <p id="coop-gems" className="text-sm font-bold text-amber-300">{gems > 0 ? t('coop.prize', { gems }) : t('coop.prize.none')}</p>}
        {status === 'left' && <p className="text-[11px] text-slate-400">{t('coop.left')}</p>}
        <ClipButton />
        <button type="button" onClick={() => setReportOpen(true)} className={`${button} border-[#334155] bg-[#162038] text-slate-100`}>
          {t('report.open')}
        </button>
        {!isOn && status === 'fighting' && (
          <button
            type="button"
            id="btn-coop-again"
            onClick={() => {
              again();
              openMode('friends');
            }}
            className={`${button} border-emerald-300 bg-emerald-500 text-slate-950`}
          >
            {t('coop.rematch')}
          </button>
        )}
        <button
          type="button"
          id="btn-coop-home"
          onClick={() => {
            leave();
            openMode('friends');
          }}
          className={`${button} border-sky-300 bg-sky-500 text-white`}
        >
          {t('coop.again')}
        </button>
      </div>
    </div>
  );
}
