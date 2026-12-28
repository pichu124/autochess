import React from 'react';
import { combineGear } from '../../core/gear';
import type { UnitInstance } from '../../core/types';
import { GEAR_CONFIG, GEAR_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { describeGear, gearName } from '../gearText';
import { SpriteArt } from './SpriteArt';

export function GearIcon({ id, className }: { id: string; className: string }): React.ReactElement {
  const piece = GEAR_MAP[id];
  return <SpriteArt artKey={piece?.iconKey ?? ''} color={piece?.color ?? '#64748b'} className={`${className} pointer-events-none`} />;
}

function GearLine({ id }: { id: string }): React.ReactElement {
  const { stats, effects } = describeGear(id);
  return (
    <span className="min-w-0 flex-1 text-left">
      <span className="block text-[12px] font-bold text-slate-100">{gearName(id)}</span>
      <span className="block text-[11px] leading-snug text-sky-200">{stats.join(' · ')}</span>
      {effects.map((line) => (
        <span key={line} className="block text-[11px] leading-snug text-amber-200">
          {line}
        </span>
      ))}
    </span>
  );
}

interface GearTrayProps {
  bag: readonly string[];
  picked: string | null;
  onPick: (gearId: string | null) => void;
  /** The unit the player tapped, to look at what it wears. */
  unit: UnitInstance | undefined;
}

/** Loose fragments, what the chosen one can become, and what the chosen unit wears. */
export function GearTray({ bag, picked, onPick, unit }: GearTrayProps): React.ReactElement {
  const counts = new Map<string, number>();
  for (const id of bag) counts.set(id, (counts.get(id) ?? 0) + 1);
  const isFragment = GEAR_CONFIG.fragments.some((fragment) => fragment.id === picked);

  return (
    <section id="gear-tray" className="rounded-xl border border-[#2b3a5a] bg-[#0f172a]/80 p-2.5">
      <p className="mb-1.5 text-[11px] font-bold text-amber-200">{t('gear.bag', { count: bag.length })}</p>
      {bag.length === 0 ? (
        <p className="text-[11px] text-slate-400">{t('gear.empty')}</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {[...counts].map(([id, count]) => (
            <button
              key={id}
              type="button"
              data-gear={id}
              aria-label={gearName(id)}
              aria-pressed={picked === id}
              onClick={() => onPick(picked === id ? null : id)}
              className={`relative h-12 w-12 rounded-lg border p-1 ${
                picked === id ? 'border-amber-300 bg-amber-500/25' : 'border-[#334155] bg-[#1a2642]'
              }`}
            >
              <GearIcon id={id} className="h-full w-full" />
              {count > 1 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-slate-900">
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {picked ? (
        <div className="mt-2 space-y-1.5">
          <div className="flex items-start gap-2">
            <GearLine id={picked} />
          </div>
          <p className="text-[11px] text-slate-300">{t('gear.pickUnit', { name: gearName(picked) })}</p>
          {isFragment && (
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{t('gear.recipes')}</p>
              <ul className="space-y-1">
                {GEAR_CONFIG.fragments.map((other) => {
                  const result = combineGear(picked, other.id, GEAR_CONFIG);
                  if (!result) return null;
                  return (
                    <li
                      key={other.id}
                      className={`flex items-center gap-1.5 rounded-lg bg-[#1a2642] px-1.5 py-1 ${
                        bag.filter((id) => id === other.id).length > (other.id === picked ? 1 : 0) ? '' : 'opacity-55'
                      }`}
                    >
                      <span className="text-[11px] text-slate-400">+</span>
                      <GearIcon id={other.id} className="h-6 w-6" />
                      <span className="text-[11px] text-slate-400">=</span>
                      <GearIcon id={result} className="h-8 w-8" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-bold text-slate-100">{gearName(result)}</span>
                        <span className="block text-[10px] leading-snug text-amber-200">{describeGear(result).effects.join(' ')}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      ) : unit?.gear?.length ? (
        <div className="mt-2 space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{t('gear.worn')}</p>
          {unit.gear.map((id, i) => (
            <div key={`${id}${i}`} className="flex items-start gap-2 rounded-lg bg-[#1a2642] p-1.5">
              <GearIcon id={id} className="h-9 w-9" />
              <GearLine id={id} />
              <button
                type="button"
                onClick={() => EventBus.emit('gear:unequipRequested', { unitId: unit.instanceId, gearId: id })}
                className="rounded-lg border border-slate-500/60 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200"
              >
                {t('gear.remove')}
              </button>
            </div>
          ))}
        </div>
      ) : (
        bag.length > 0 && <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{t('gear.hint')}</p>
      )}
    </section>
  );
}
