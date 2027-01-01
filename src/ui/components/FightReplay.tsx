import React, { useEffect, useMemo, useState } from 'react';
import { replayBounds, spotsAt } from '../../core/replay';
import type { FightReplay } from '../../core/types';
import { REPLAY_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

const CONTROL = 'min-h-[40px] rounded-lg border px-3 text-xs font-bold';

function Stage({ replay, sec }: { replay: FightReplay; sec: number }): React.ReactElement {
  const { left, right, top, bottom } = useMemo(() => replayBounds(replay, REPLAY_CONFIG), [replay]);
  const [width, height] = [right - left, bottom - top];
  const spots = spotsAt(replay, sec).sort((a, b) => a.y - b.y);
  return (
    <div
      id="replay-stage"
      className="relative mx-auto w-full shrink-0 overflow-hidden rounded-xl border border-[#334155] bg-[radial-gradient(circle_at_50%_45%,#22304f,#0b101d)]"
      style={{ aspectRatio: `${width} / ${height}`, maxWidth: `calc(44vh * ${width / height})` }}
    >
      {spots.map(({ id, x, y, hpPct }) => {
        const { isFoe, textureKey, color, star, size } = replay.cast[id]!;
        const hasFallen = !isFoe && hpPct <= 0;
        const line = replay.lines.filter((entry) => entry.id === id && entry.sec <= sec && sec - entry.sec < REPLAY_CONFIG.lineSec).at(-1);
        return (
          <div
            key={id}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: `${((x - left) / width) * 100}%`, top: `${((y - top) / height) * 100}%`, width: `${(size / width) * 100}%` }}
          >
            {line && <span className="absolute bottom-full z-10 whitespace-nowrap rounded bg-black/75 px-1 text-[9px] font-bold text-fuchsia-200">{line.text}</span>}
            <span className="mb-0.5 block h-1 w-full min-w-5 overflow-hidden rounded-full bg-black/70">
              <span className={`block h-full ${isFoe ? 'bg-rose-400' : 'bg-emerald-400'}`} style={{ width: `${hpPct}%` }} />
            </span>
            <span className={`block w-full ${isFoe ? '-scale-x-100' : ''}`}>
              <SpriteArt artKey={textureKey} color={color} star={star} className={`aspect-square w-full ${hasFallen ? 'rotate-90 opacity-40 grayscale' : ''}`} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Player({ replay, onClose }: { replay: FightReplay; onClose: () => void }): React.ReactElement {
  const { fromSec, toSec, cast, falls } = replay;
  const [sec, setSec] = useState(fromSec);
  const [isPlaying, setPlaying] = useState(true);
  const [isSlow, setSlow] = useState(false);
  const isOver = sec >= toSec;

  useEffect(() => {
    if (!isPlaying) return undefined;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const passed = ((now - last) / 1000) * (isSlow ? REPLAY_CONFIG.slowPct / 100 : 1);
      last = now;
      setSec((at) => Math.min(toSec, at + passed));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, isSlow, toSec]);

  useEffect(() => {
    if (isOver) setPlaying(false);
  }, [isOver]);

  const playFrom = (from: number) => {
    setSec(Math.max(fromSec, from));
    setPlaying(true);
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-[60] flex items-center justify-center bg-black/80 p-3">
      <div id="fight-replay" className="flex max-h-[94%] w-full max-w-[400px] flex-col gap-2.5 overflow-y-auto rounded-2xl border border-[#334155] bg-[#121a2d] p-3.5 text-left">
        <h2 className="text-base font-extrabold text-slate-50">{t('replay.title', { sec: Math.round(toSec - fromSec) })}</h2>
        <Stage replay={replay} sec={sec} />
        <input
          type="range"
          id="replay-seek"
          aria-label={t('replay.seek')}
          min={fromSec}
          max={toSec}
          step={0.05}
          value={sec}
          onChange={(event) => {
            setPlaying(false);
            setSec(Number(event.target.value));
          }}
          className="h-8 w-full accent-amber-400"
        />
        <div className="flex gap-2">
          <button
            type="button"
            id="btn-replay-play"
            onClick={() => (isPlaying ? setPlaying(false) : playFrom(isOver ? fromSec : sec))}
            className={`${CONTROL} flex-1 border-amber-300 bg-amber-400 text-slate-950`}
          >
            {t(isPlaying ? 'replay.pause' : 'replay.play')}
          </button>
          <button
            type="button"
            id="btn-replay-slow"
            aria-pressed={isSlow}
            onClick={() => setSlow(!isSlow)}
            className={`${CONTROL} ${isSlow ? 'border-sky-300 bg-sky-500/30 text-sky-50' : 'border-[#334155] bg-[#162038] text-slate-200'}`}
          >
            {t('replay.slow')}
          </button>
          <button type="button" id="btn-replay-close" onClick={onClose} className={`${CONTROL} border-[#334155] bg-[#162038] text-slate-100`}>
            {t('hud.drawer.close')}
          </button>
        </div>

        <h3 className="text-xs font-bold text-slate-100">{t('replay.falls')}</h3>
        {falls.length === 0 && <p className="text-[11px] text-slate-300">{t('replay.noFalls')}</p>}
        {falls.some((fall) => fall.sec >= fromSec) && <p className="text-[11px] text-slate-400">{t('replay.fallsHint')}</p>}
        <ol id="replay-falls" className="space-y-1">
          {falls.map((fall, index) => {
            const looks = cast[fall.id];
            if (!looks) return null;
            const { nameKey, move } = fall.by;
            const values = { sec: Math.max(1, Math.round(fall.sec)), move: t(`replay.move.${move}`) };
            return (
              <li key={`${fall.id}${fall.sec}`}>
                <button
                  type="button"
                  disabled={fall.sec < fromSec}
                  onClick={() => playFrom(fall.sec - REPLAY_CONFIG.leadInSec)}
                  className="flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-[#24324f] bg-[#162038] px-2 py-1 text-left enabled:border-amber-400/40"
                >
                  <SpriteArt artKey={looks.textureKey} color={looks.color} star={looks.star} className="h-8 w-8 shrink-0" />
                  <span className="min-w-0 text-[11px] leading-snug text-slate-300">
                    <span className="block font-bold text-slate-50">
                      {t(looks.nameKey)}
                      {index === 0 && <span className="ml-1.5 text-rose-300">{t('replay.first')}</span>}
                    </span>
                    {nameKey ? t('replay.fall', { ...values, foe: t(nameKey) }) : t('replay.fallGround', values)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** Opens the last seconds of the fight that was just lost. */
export function ReplayButton(): React.ReactElement | null {
  const hasReplay = useGameStore((s) => s.fightReplay !== null);
  const setReplayOpen = useGameStore((s) => s.setReplayOpen);
  if (!hasReplay) return null;
  return (
    <button type="button" id="btn-replay" onClick={() => setReplayOpen(true)} className="w-full rounded-xl border border-sky-300/60 bg-sky-500/15 min-h-[44px] px-1 text-sm font-bold text-sky-100">
      {t('replay.open')}
    </button>
  );
}

export function FightReplayModal(): React.ReactElement | null {
  const replay = useGameStore((s) => (s.replayOpen ? s.fightReplay : null));
  const setReplayOpen = useGameStore((s) => s.setReplayOpen);
  return replay && <Player replay={replay} onClose={() => setReplayOpen(false)} />;
}
