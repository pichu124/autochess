import React, { useEffect, useRef, useState } from 'react';
import type { BeatVerdict } from '../../core/types';
import { RHYTHM_CONFIG, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { beatClock } from '../../game/beat';

const LOOK: Record<BeatVerdict, string> = { perfect: 'text-amber-200', good: 'text-teal-200', off: 'text-slate-300' };
const NOTES = [0, 1, 2];
/** How far apart two beats are drawn, in percent of half the bar. */
const GAP_PCT = 34;
const FLASH_MS = 900;

/** Notes slide towards the middle; a skill pressed when they meet there is on the beat. */
export function BeatBar(): React.ReactElement {
  const [combo, setCombo] = useState(0);
  const [verdict, setVerdict] = useState<{ kind: BeatVerdict; key: number } | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      EventBus.on('song:changed', (song) => {
        setCombo(song.combo);
        if (song.verdict) setVerdict({ kind: song.verdict, key: performance.now() });
      }),
    [],
  );

  useEffect(() => {
    if (!verdict) return;
    const timer = setTimeout(() => setVerdict(null), FLASH_MS);
    return () => clearTimeout(timer);
  }, [verdict]);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { current } = bar;
      if (!current) return;
      const phase = beatClock.phase();
      const near = Math.min(phase, 1 - phase) * beatClock.pulse <= RHYTHM_CONFIG.goodSec;
      current.dataset.on = near ? 'yes' : 'no';
      current.querySelectorAll<HTMLElement>('[data-note]').forEach((note) => {
        const away = (Number(note.dataset.note) + 1 - phase) * GAP_PCT;
        note.style.left = `${50 + (Number(note.dataset.side) * away) / 2}%`;
        note.style.opacity = `${Math.max(0, 1 - away / 110)}`;
      });
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div id="beat-bar" ref={bar} className="group relative mb-2 h-7 overflow-hidden rounded-lg border border-fuchsia-300/40 bg-slate-950/80" aria-label={t('rhythm.label')}>
      {NOTES.flatMap((note) =>
        [-1, 1].map((side) => (
          <span key={`${note}${side}`} data-note={note} data-side={side} className="absolute top-1/2 h-3.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-300" />
        )),
      )}
      <span className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-400 transition-transform duration-75 group-data-[on=yes]:scale-110 group-data-[on=yes]:border-amber-300 group-data-[on=yes]:bg-amber-300/40" />
      {verdict && (
        <span key={verdict.key} id="beat-verdict" className={`absolute left-2 top-1/2 -translate-y-1/2 rounded bg-slate-950/90 px-1 text-[11px] font-extrabold ${LOOK[verdict.kind]}`}>
          {t(`rhythm.${verdict.kind}`)}
        </span>
      )}
      <span id="beat-combo" className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-slate-950/90 px-1 text-[11px] font-extrabold text-amber-200">
        {combo > 0 ? t('rhythm.combo', { pct: combo * RHYTHM_CONFIG.damagePctPerCombo }) : ''}
      </span>
    </div>
  );
}
