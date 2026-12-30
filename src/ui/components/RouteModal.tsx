import React from 'react';
import { canStep, isWhole, stopsOf } from '../../core/route';
import type { RouteKind } from '../../core/types';
import { ENEMY_MAP, ROUTE_CONFIG, STAGE_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

const LOOKS: Record<RouteKind, { art: string; color: string }> = {
  hard: { art: 'event_rival_captain', color: '#fb7185' },
  shop: { art: 'event_merchant', color: '#fbbf24' },
  event: { art: 'event_fallen_star', color: '#a78bfa' },
  rest: { art: 'event_mana_spring', color: '#34d399' },
};

const WORDS = {
  ...ROUTE_CONFIG.hard,
  ...ROUTE_CONFIG.shop,
  hpPct: ROUTE_CONFIG.rest.squad.hpPct ?? 0,
};

/** Height of the map and where things stand on it, in percent. */
const laneX = (lane: number) => ((lane + 0.5) * 100) / ROUTE_CONFIG.lanes;
const rungY = (rung: number) => 100 - ((rung + 1) * 100) / (ROUTE_CONFIG.rungs + 1);

function Ways({ path }: { path: readonly number[] }): React.ReactElement {
  const lines: Array<{ x1: number; y1: number; x2: number; y2: number; taken: boolean }> = [];
  const lanes = Array.from({ length: ROUTE_CONFIG.lanes }, (_, lane) => lane);
  for (const lane of lanes) {
    lines.push({ x1: 50, y1: 100, x2: laneX(lane), y2: rungY(0), taken: path[0] === lane });
    lines.push({ x1: laneX(lane), y1: rungY(ROUTE_CONFIG.rungs - 1), x2: 50, y2: 0, taken: path[ROUTE_CONFIG.rungs - 1] === lane });
    for (let rung = 1; rung < ROUTE_CONFIG.rungs; rung += 1) {
      for (const from of lanes.filter((other) => Math.abs(other - lane) <= 1)) {
        lines.push({ x1: laneX(from), y1: rungY(rung - 1), x2: laneX(lane), y2: rungY(rung), taken: path[rung - 1] === from && path[rung] === lane });
      }
    }
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
      {[...lines]
        .sort((a, b) => Number(a.taken) - Number(b.taken))
        .map(({ taken, ...at }) => (
          <line
            key={Object.values(at).join()}
            {...at}
            vectorEffect="non-scaling-stroke"
            stroke={taken ? '#fbbf24' : '#334155'}
            strokeWidth={taken ? 4 : 2}
            strokeDasharray={taken ? undefined : '5 6'}
            strokeLinecap="round"
          />
        ))}
    </svg>
  );
}

/** The way to the boss, chosen before the run. */
export function RouteModal(): React.ReactElement | null {
  const offer = useGameStore((s) => s.routeOffer);
  const { stepRoute, takeRoute, skipRoute, closeRoute } = useGameStore.getState();
  const stage = offer && STAGE_MAP[offer.stageId];
  if (!offer || !stage) return null;
  const { map, path } = offer;
  const last = path.length - 1;
  const kind = last >= 0 ? map[last]![path[last]!]! : null;
  const stop = stopsOf(map, path, stage.camps.length).at(-1);
  const boss = ENEMY_MAP[stage.boss.archetypeId]!;

  return (
    <div className="pointer-events-auto absolute inset-0 z-[70] flex flex-col bg-[#0b101d]/95 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="route-title" className="mx-auto flex min-h-0 w-full max-w-[380px] flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="route-title" className="text-lg font-extrabold text-amber-300">
              {t('route.title')}
            </h2>
            <p className="text-[12px] leading-snug text-slate-300">{t('route.subtitle')}</p>
          </div>
          <button type="button" id="btn-route-close" onClick={closeRoute} className="shrink-0 rounded-lg border border-[#334155] bg-[#162038] px-3 py-2 text-[12px] font-semibold text-slate-200">
            {t('route.later')}
          </button>
        </div>

        <div className="mt-2 flex flex-col items-center">
          <SpriteArt artKey={`enemy_${boss.id}`} color={boss.color} className="h-20 w-20" />
          <span className="text-[13px] font-bold text-rose-200">{t(boss.nameKey)}</span>
        </div>

        <div className="relative my-1 min-h-0 flex-1">
          <Ways path={path} />
          {map.map((rung, r) =>
            rung.map((place, lane) => {
              const isTaken = path[r] === lane;
              const isOpen = canStep(path.slice(0, r), lane, ROUTE_CONFIG) && r <= path.length;
              const { art, color } = LOOKS[place];
              return (
                <button
                  key={`${r}_${lane}`}
                  type="button"
                  data-route={`${r}_${lane}`}
                  aria-pressed={isTaken}
                  disabled={!isOpen}
                  onClick={() => stepRoute(lane, r)}
                  className={`absolute flex w-[86px] -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-2xl border-2 bg-[#162038] px-1 pb-1 pt-0.5 transition ${isOpen ? '' : 'opacity-45'} ${isTaken ? 'scale-110' : ''}`}
                  style={{ left: `${laneX(lane)}%`, top: `${rungY(r)}%`, borderColor: isTaken ? '#fbbf24' : isOpen ? color : '#334155', boxShadow: isTaken ? `0 0 18px ${color}` : undefined }}
                >
                  <SpriteArt artKey={art} color={color} className="h-11 w-11" />
                  <span className="text-[11px] font-bold" style={{ color }}>
                    {t(`route.${place}.name`)}
                  </span>
                </button>
              );
            }),
          )}
        </div>
        <p className="mx-auto rounded-full bg-[#1e293b] px-4 py-1 text-[12px] font-semibold text-slate-200">{t('route.start')}</p>

        <div className="mt-2 min-h-[58px] rounded-xl border border-[#24324f] bg-[#121a2d] p-2.5 text-[12px] leading-snug text-slate-100">
          {!kind && t('route.hint')}
          {kind && stop && (
            <>
              <b style={{ color: LOOKS[kind].color }}>
                {t(`route.${kind}.name`)} · {kind === 'hard' ? t('route.camp', { num: stop.after + 1 }) : t('route.after', { count: stop.after })}
              </b>
              <span className="block">{t(`route.${kind}.text`, WORDS)}</span>
            </>
          )}
        </div>
        <div className="mt-2 flex gap-2">
          <button type="button" id="btn-route-skip" onClick={skipRoute} className="flex-1 rounded-xl border border-[#334155] bg-[#162038] py-3 text-[13px] font-semibold text-slate-200">
            {t('route.skip')}
          </button>
          <button
            type="button"
            id="btn-route-go"
            disabled={!isWhole(path, ROUTE_CONFIG)}
            onClick={takeRoute}
            className="flex-1 rounded-xl bg-amber-400 py-3 text-[14px] font-extrabold text-slate-950 disabled:bg-[#1e293b] disabled:text-slate-400"
          >
            {t('route.go')}
          </button>
        </div>
      </div>
    </div>
  );
}
