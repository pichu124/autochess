import React from 'react';
import { evolutionOf } from '../../core/evolution';
import { commanderOf } from '../../core/commanders';
import { plainUnitStats, statRows, type StatRow } from '../../core/statSheet';
import { COMMANDERS, COMMANDER_BASE_STATS, EVOLUTIONS, SKILL_MAP, STAR_SCALING, SYNERGY_MAP, UNIT_MAP, t } from '../../data';
import { wayName } from '../gearText';
import { marksOf } from '../marks';
import { useGameStore } from '../store/useGameStore';
import { UnitPortrait } from './BondPanel';
import { CommanderPortrait } from './CommanderPortrait';
import { GearIcon } from './GearTray';
import { SpriteArt } from './SpriteArt';

const COMMANDER = 'commander';

const numberOf = ({ key }: StatRow, value: number): string => {
  const rounded = Number(value.toFixed(2)).toLocaleString('vi-VN');
  return key.includes('Pct') ? `${rounded}%` : rounded;
};

/** Numbers in two columns; what was added on top stands behind them. */
export function StatRows({ rows }: { rows: readonly StatRow[] }): React.ReactElement {
  return (
    <dl className="grid grid-cols-2 gap-1">
      {rows.map((row) => (
        <div key={row.key} data-stat={row.key} className="flex items-baseline justify-between gap-1 rounded-lg bg-[#0f172a] px-2 py-1.5">
          <dt className="text-[11px] leading-tight text-slate-300">{t(`sheet.stat.${row.key}`)}</dt>
          <dd className="whitespace-nowrap text-right text-[13px] font-bold tabular-nums text-slate-50">
            {numberOf(row, row.value)}
            {row.bonus !== 0 && row.bonus !== row.value && (
              <span className={`block text-[10px] font-semibold leading-none ${row.bonus > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {row.bonus > 0 ? '+' : ''}
                {numberOf(row, row.bonus)}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Health({ hp, max }: { hp: number; max: number }): React.ReactElement {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px]">
        <span className="font-semibold text-emerald-300">{t('sheet.hp')}</span>
        <span className="tabular-nums text-slate-200">
          {Math.ceil(hp)}/{max}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-900">
        <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (hp / Math.max(1, max)) * 100)}%` }} />
      </div>
    </div>
  );
}

/** What everybody of the own side can do right now, one at a time. */
export function StatSheet(): React.ReactElement | null {
  const sheet = useGameStore((s) => s.statSheet);
  const skillLevels = useGameStore((s) => s.runState?.skillLevels);
  if (!sheet) return null;

  const { commander, units, focus } = sheet;
  const leader = commanderOf(commander.id, COMMANDERS);
  const shown = units.find(({ unit }) => unit.instanceId === focus);
  const def = shown && UNIT_MAP[shown.unit.definitionId]!;
  const way = shown && evolutionOf(shown.unit, EVOLUTIONS);
  const show = (id: string) => useGameStore.setState({ statSheet: { ...sheet, focus: id } });
  const faceLook = (isShown: boolean) => `flex w-14 shrink-0 flex-col items-center rounded-lg border p-1 ${isShown ? 'border-amber-300 bg-amber-500/20' : 'border-[#24324f] bg-[#0f172a]'}`;

  return (
    <div className="pointer-events-auto absolute inset-0 z-[52] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm">
      <div
        id="stat-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stat-sheet-title"
        className="flex max-h-[92%] w-full max-w-[380px] flex-col gap-2.5 rounded-2xl border border-sky-400/40 bg-[#121a2d] p-3.5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="stat-sheet-title" className="text-base font-extrabold text-slate-50">{t('sheet.title')}</h2>
          <button
            type="button"
            id="btn-stats-close"
            onClick={() => useGameStore.setState({ statSheet: null })}
            className="min-h-[40px] rounded-lg border border-[#334155] bg-[#162038] px-4 text-xs font-bold text-slate-100"
          >
            {t('sheet.close')}
          </button>
        </div>

        <div className="flex shrink-0 gap-1.5 overflow-x-auto pb-1">
          <button type="button" data-face={COMMANDER} aria-label={t('sheet.unit', { name: t(leader.nameKey) })} aria-pressed={!shown} onClick={() => show(COMMANDER)} className={faceLook(!shown)}>
            <CommanderPortrait commander={leader} className="h-11 w-11" />
            <span className="text-[10px] font-semibold leading-none text-amber-200">{t('sheet.commander')}</span>
          </button>
          {units.map(({ unit }) => (
            <button
              key={unit.instanceId}
              type="button"
              data-face={unit.definitionId}
              aria-label={t('sheet.unit', { name: t(UNIT_MAP[unit.definitionId]!.nameKey) })}
              aria-pressed={unit === shown?.unit}
              onClick={() => show(unit.instanceId)}
              className={`${faceLook(unit === shown?.unit)} ${unit.deployed ? '' : 'opacity-60'}`}
            >
              <UnitPortrait unit={UNIT_MAP[unit.definitionId]!} star={unit.star} className="h-11 w-11" />
              <span className="text-[10px] leading-none text-amber-300">{marksOf(unit)}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 overflow-y-auto">
          {shown && def ? (
            <>
              <div className="flex items-center gap-3">
                <UnitPortrait unit={def} star={shown.unit.star} className="h-20 w-20 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-50">
                    {t(def.nameKey)} <span className="text-amber-300">{marksOf(shown.unit)}</span>
                  </h3>
                  <p className="flex flex-wrap gap-1 pt-1">
                    {[...def.origins, ...def.classes].map((id) => (
                      <span key={id} className="rounded bg-[#0f172a] px-1.5 py-0.5 text-[10px] font-semibold" style={{ color: SYNERGY_MAP[id].color }}>
                        {t(SYNERGY_MAP[id].nameKey)}
                      </span>
                    ))}
                    {way && <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">◆ {wayName(def.id, way.id)}</span>}
                    {shown.unit.temper && <span className="rounded bg-lime-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-lime-100">{t(`temper.${shown.unit.temper}.name`)}</span>}
                  </p>
                  {(shown.unit.gear?.length ?? 0) > 0 && (
                    <span className="flex gap-1 pt-1">
                      {shown.unit.gear!.map((id, i) => (
                        <GearIcon key={`${id}${i}`} id={id} className="h-7 w-7 rounded bg-[#0b101d]" />
                      ))}
                    </span>
                  )}
                </div>
              </div>
              {shown.unit.deployed ? <Health hp={shown.hp} max={shown.stats.hp} /> : <p className="text-[11px] text-slate-300">{t('sheet.bench')}</p>}
              <StatRows rows={statRows(shown.stats, plainUnitStats(def, shown.unit.star, STAR_SCALING))} />
              <p className="text-[11px] leading-snug text-slate-300">
                <b className="text-violet-200">{t(def.ultimate.nameKey)}:</b> {t(def.ultimate.descriptionKey)}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <CommanderPortrait commander={leader} className="h-20 w-20 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-50">{t(leader.nameKey)}</h3>
                  <p className="text-[11px] leading-snug text-slate-300">{t(leader.descriptionKey)}</p>
                </div>
              </div>
              <Health hp={commander.hp} max={commander.stats.hp} />
              <StatRows rows={statRows(commander.stats, COMMANDER_BASE_STATS)} />
              <ul className="space-y-1">
                {leader.skills.flatMap((id) => {
                  const skill = SKILL_MAP[id];
                  return skill
                    ? [
                        <li key={id} className="flex items-center gap-2 text-[11px] leading-snug text-slate-300">
                          <SpriteArt artKey={skill.iconKey} color={skill.color} className="h-8 w-8 shrink-0" />
                          <span>
                            <b className="text-slate-100">
                              {t(skill.nameKey)} {(skillLevels?.[id] ?? 1) > 1 && <span className="text-amber-300">Lv.{skillLevels![id]}</span>}
                            </b>{' '}
                            {t(skill.descriptionKey)}
                          </span>
                        </li>,
                      ]
                    : [];
                })}
              </ul>
            </>
          )}
          <p className="text-[10px] text-slate-400">{t('sheet.bonus')}</p>
        </div>
      </div>
    </div>
  );
}
