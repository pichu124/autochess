import React from 'react';
import { dangersOf } from '../../core/scout';
import type { ClassId, FightRating } from '../../core/types';
import { ENEMY_MAP, MUTATION_MAP, SCOUTING_CONFIG, SYNERGY_MAP, UNIT_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { PartList } from './PartList';
import { WagerBox } from './WagerBox';
import { SpriteArt } from './SpriteArt';

const RATING_LOOK: Record<FightRating, string> = {
  easy: 'bg-emerald-500/20 text-emerald-200',
  fair: 'bg-amber-500/20 text-amber-200',
  hard: 'bg-rose-500/25 text-rose-200',
};

/** Who waits in a camp, what they can do and who deals with it well. */
export function ScoutModal(): React.ReactElement | null {
  const scout = useGameStore((s) => s.scout);
  const roster = useGameStore((s) => s.runState?.roster);
  const setFormationOpen = useGameStore((s) => s.setFormationOpen);
  if (!scout) return null;

  const enemies = scout.enemies.flatMap(({ archetypeId, count }) => {
    const enemy = ENEMY_MAP[archetypeId];
    return enemy ? [{ enemy, count }] : [];
  });
  // Whoever was sent on purpose matters most, and stands at the end.
  const dangers = [...new Set([...enemies].reverse().flatMap(({ enemy }) => dangersOf(enemy).reverse()))];
  const owned = new Set<ClassId>((roster ?? []).flatMap(({ definitionId }) => UNIT_MAP[definitionId]?.classes ?? []));
  const mutation = scout.mutationId ? MUTATION_MAP[scout.mutationId] : undefined;
  const close = () => useGameStore.setState({ scout: null });

  return (
    <div className="pointer-events-auto absolute inset-0 z-[52] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm">
      <div
        id="scout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scout-title"
        className="flex max-h-[88%] w-full max-w-[380px] flex-col gap-3 rounded-2xl border border-rose-400/40 bg-[#121a2d] p-4 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="scout-title" className="text-base font-extrabold text-slate-50">{scout.title}</h2>
          <span id="scout-rating" className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold ${RATING_LOOK[scout.rating]}`}>
            {t(`scout.rating.${scout.rating}`)}
          </span>
        </div>

        <div className="flex flex-col gap-3 overflow-y-auto">
          <ul aria-label={t('scout.enemies')} className="flex flex-wrap justify-center gap-2">
            {enemies.map(({ enemy, count }) => (
              <li key={enemy.id} className="flex w-[84px] flex-col items-center rounded-xl border border-[#24324f] bg-[#0f172a] px-1 py-1.5">
                <div className="relative">
                  <SpriteArt artKey={`enemy_${enemy.id}`} color={enemy.color} className="h-14 w-14" />
                  <span className="absolute -right-3 bottom-0 rounded-md bg-slate-950/90 px-1 text-xs font-extrabold text-amber-200">×{count}</span>
                </div>
                <span className="mt-1 text-center text-[11px] font-semibold leading-tight text-slate-100">{t(enemy.nameKey)}</span>
              </li>
            ))}
          </ul>

          {scout.wagers && <WagerBox {...scout.wagers} />}

          {mutation && (
            <div id="scout-mutation" className="rounded-xl border bg-[#0f172a] px-3 py-2" style={{ borderColor: mutation.color }}>
              <p className="text-[13px] font-bold" style={{ color: mutation.color }}>
                {t('mutation.label', { name: t(`mutation.${mutation.id}.name`) })}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-200">{t(`mutation.${mutation.id}.desc`)}</p>
              <p className="mt-1 text-[11px] font-semibold text-amber-300">{t('mutation.reward')}</p>
            </div>
          )}
          {scout.habit && (
            <div id="scout-habit" className="rounded-xl border border-amber-300/60 bg-[#0f172a] px-3 py-2">
              <p className="text-[13px] font-bold text-amber-200">{t('answer.title')}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-200">{t(`answer.${scout.habit}`)}</p>
            </div>
          )}
          {scout.wary && (
            <p id="scout-wary" className="text-[12px] font-semibold text-rose-200">
              {t('answer.wary', { names: scout.wary.map(({ unitId, pct }) => `${t(UNIT_MAP[unitId]!.nameKey)} -${pct}%`).join(', ') })}
            </p>
          )}
          {scout.heatPct && <p id="scout-heat" className="text-[12px] font-semibold text-amber-300">{t('answer.heat', { pct: scout.heatPct })}</p>}
          {scout.mirror && (
            <p id="scout-mirror" className="rounded-xl border border-cyan-200/60 bg-[#0f172a] px-3 py-2 text-[12px] leading-snug text-cyan-100">
              {t('mirror.copies', { count: scout.mirror })}
            </p>
          )}
          {enemies.map(({ enemy }) => (
            <PartList key={enemy.id} bossId={enemy.id} />
          ))}
          <h3 className="text-xs font-bold text-rose-200">{t('scout.dangers')}</h3>
          {dangers.length === 0 && <p className="-mt-2 text-xs text-slate-300">{t('scout.none')}</p>}
          <ul className="-mt-1.5 space-y-1.5">
            {dangers.map((id) => {
              const { nameKey, tipKey, counters } = SCOUTING_CONFIG.dangers[id];
              return (
                <li key={id} className="rounded-xl border border-[#24324f] bg-[#162038] px-3 py-2">
                  <p className="text-[13px] font-bold text-slate-50">{t(nameKey)}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-300">{t(tipKey)}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300">
                    {t('scout.counter')}
                    {counters.map((classId) => (
                      <span
                        key={classId}
                        className={`rounded px-1.5 py-0.5 font-semibold ${owned.has(classId) ? 'bg-emerald-500/20 text-emerald-200' : 'bg-slate-700/60 text-slate-200'}`}
                      >
                        {t(SYNERGY_MAP[classId].nameKey)}
                        {owned.has(classId) && ` · ${t('scout.have')}`}
                      </span>
                    ))}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            id="btn-scout-formation"
            onClick={() => {
              close();
              setFormationOpen(true);
            }}
            className="flex-1 rounded-xl border border-emerald-400/50 bg-emerald-600/20 py-2.5 text-sm font-bold text-emerald-100"
          >
            {t('scout.formation')}
          </button>
          <button type="button" id="btn-scout-close" onClick={close} className="flex-1 rounded-xl bg-amber-400 py-2.5 text-sm font-extrabold text-slate-950">
            {t('scout.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
