import React, { useEffect, useRef, useState } from 'react';
import { drawnPower, readStroke } from '../../core/gesture';
import type { ActiveSkillDefinition, GestureShape, Point } from '../../core/types';
import { GESTURE_CONFIG, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

const PATHS: Record<GestureShape, string> = {
  circle: 'M12 3a9 9 0 1 0 .1 0',
  bolt: 'M18 2 6 11h12L5 22',
  vee: 'M3 4l9 17L21 4',
  line: 'M2 14 22 10',
};

export function ShapeIcon({ shape, className }: { shape: GestureShape; className: string }): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[shape]} />
    </svg>
  );
}

/** Casting by drawing: a tap on the button slows the fight down, the next stroke is the spell. */
export function DrawPad({ skills }: { skills: readonly ActiveSkillDefinition[] }): React.ReactElement {
  const cooldowns = useGameStore((s) => s.skillCooldowns);
  const [isOpen, setOpen] = useState(false);
  const [trail, setTrail] = useState<Point[]>([]);
  const [missed, setMissed] = useState(false);
  const stroke = useRef<{ id: number; points: Point[] } | null>(null);

  useEffect(() => {
    EventBus.emit('draw:toggled', { isOpen });
    return () => EventBus.emit('draw:toggled', { isOpen: false });
  }, [isOpen]);

  const at = (event: React.PointerEvent): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const finish = () => {
    const points = stroke.current?.points ?? [];
    stroke.current = null;
    setTrail([]);
    const read = readStroke(points, GESTURE_CONFIG);
    const skill = read && skills[GESTURE_CONFIG.order.indexOf(read.shape)];
    if (skill) {
      EventBus.emit('skill:castRequested', { skillId: skill.id, drawn: drawnPower(read.score, GESTURE_CONFIG).id });
      setOpen(false);
    } else if (points.length < 4) setOpen(false);
    else setMissed(true);
  };

  return (
    <>
      <button
        type="button"
        id="btn-draw"
        onClick={() => {
          setMissed(false);
          setOpen(true);
        }}
        className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-fuchsia-300/70 bg-fuchsia-500/25 px-3 text-xs font-bold text-fuchsia-50 shadow backdrop-blur-sm"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 20l1.200-4.500L16.500 4.200a2 2 0 0 1 2.800 0l.500.500a2 2 0 0 1 0 2.800L8.500 18.800z" />
        </svg>
        {t('draw.button')}
      </button>
      {isOpen && (
        <div
          id="draw-pad"
          role="application"
          aria-label={t('draw.hint')}
          className="fixed inset-0 z-30 cursor-crosshair bg-fuchsia-950/25"
          style={{ touchAction: 'none' }}
          onPointerDown={(event) => {
            if (stroke.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            stroke.current = { id: event.pointerId, points: [at(event)] };
            setMissed(false);
          }}
          onPointerMove={(event) => {
            if (stroke.current?.id !== event.pointerId) return;
            stroke.current.points.push(at(event));
            setTrail([...stroke.current.points]);
          }}
          onPointerUp={(event) => stroke.current?.id === event.pointerId && finish()}
          onPointerCancel={() => {
            stroke.current = null;
            setTrail([]);
          }}
        >
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            <polyline points={trail.map(({ x, y }) => `${x},${y}`).join(' ')} fill="none" stroke="#f0abfc" strokeWidth={16} strokeOpacity={0.35} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={trail.map(({ x, y }) => `${x},${y}`).join(' ')} fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-[#12081c] via-[#12081c]/95 to-transparent px-3 pb-3 pt-6">
            <p id="draw-word" className="rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-fuchsia-50">{t(missed ? 'draw.missed' : 'draw.hint')}</p>
            <ul className="grid w-full max-w-[380px] grid-cols-4 gap-1.5">
              {skills.map((skill, i) => {
                const shape = GESTURE_CONFIG.order[i];
                if (!shape) return null;
                const cooling = (cooldowns[skill.id]?.remainingSec ?? 0) > 0;
                return (
                  <li key={skill.id} className={`flex flex-col items-center rounded-xl border border-fuchsia-300/50 bg-[#1a0f26] py-1.5 ${cooling ? 'text-fuchsia-50/35 grayscale' : 'text-fuchsia-50'}`}>
                    <span className="flex items-center gap-1">
                      <ShapeIcon shape={shape} className="h-9 w-9" />
                      <SpriteArt artKey={skill.iconKey} color={skill.color} className="h-7 w-7" />
                    </span>
                    <span className="text-[10px] font-semibold">{cooling ? `${Math.ceil(cooldowns[skill.id]!.remainingSec)}s` : t(`skill.${skill.id}.short`)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
