import React, { useEffect, useState } from 'react';
import { decodeArmy } from '../../core/army';
import { leagueOf, nextLeague } from '../../core/ladder';
import { ARMY_LISTS, LADDER_CONFIG as config, t } from '../../data';
import { useCloudStore } from '../cloud/cloudStore';
import { pointsOf, useLadderStore } from '../cloud/ladderStore';
import { useGameStore } from '../store/useGameStore';
import { Faces } from './ArmyCard';
import { Row } from './BoardModal';
import { NameForm } from './NameForm';

const TOP = 10;

/** Fights the squads of other players for points; nobody has to be there at the same time. */
export function LadderCard(): React.ReactElement {
  const { view, foes, status } = useLadderStore();
  const { load, join, fight } = useLadderStore.getState();
  const name = useCloudStore((s) => s.name);
  const armies = useGameStore((s) => s.saveState.armies);
  const [chosen, setChosen] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);
  useEffect(() => void load(), [load]);

  const me = view?.me;
  const mine = [...new Set([...(me ? [me.army] : []), ...armies])].filter((code) => decodeArmy(code, ARMY_LISTS));
  const army = chosen ?? mine[0];
  const points = pointsOf(view);
  const league = leagueOf(points, config);
  const next = nextLeague(points, config);
  const left = config.triesPerDay - (me?.triesToday ?? 0);
  const isBusy = status === 'busy';

  return (
    <div id="ladder-card" className="space-y-2 rounded-xl border border-amber-300/60 bg-[#2a200c] p-3">
      <h3 className="text-sm font-bold text-slate-50">{t('ladder.title')}</h3>
      {!me && <p className="text-[11px] leading-relaxed text-slate-300">{t('ladder.hint')}</p>}
      {!view && <p role="status" className="text-xs text-slate-300">{t(status === 'offline' ? 'board.failed' : 'board.loading')}</p>}
      {view && status === 'offline' && <p role="status" className="text-xs font-semibold text-rose-300">{t('board.failed')}</p>}

      {me && view.mine && (
        <div id="ladder-me" className="space-y-1 rounded-lg bg-black/25 p-2.5 text-[11px] text-slate-200">
          <p className="flex items-baseline justify-between gap-2">
            <b className="text-sm" style={{ color: league.color }}>{t(`ladder.league.${league.id}`)}</b>
            <span className="font-semibold text-slate-50">{t('ladder.points', { points, rank: view.mine.rank, total: view.total })}</span>
          </p>
          <p>
            {next ? t('ladder.next', { points: next.from - points, league: t(`ladder.league.${next.id}`) }) : t('ladder.top')} {t('ladder.prize', { gold: league.gold })}
          </p>
          {me.held + me.fallen > 0 && <p className="text-emerald-200">{t('ladder.away', { held: me.held, fallen: me.fallen })}</p>}
        </div>
      )}

      {view && !army && <p className="text-[11px] font-semibold text-slate-200">{t('army.none')}</p>}
      {view && army && (
        <div className="flex items-center gap-2 rounded-lg bg-black/20 p-1.5">
          <Faces army={decodeArmy(army, ARMY_LISTS)!} />
          {mine.length > 1 && (
            <button type="button" id="btn-ladder-swap" onClick={() => setChosen(mine[(mine.indexOf(army) + 1) % mine.length]!)} className="min-h-[40px] shrink-0 rounded-lg border border-amber-300/60 px-3 text-xs font-bold text-amber-100">
              {t('ladder.swap')}
            </button>
          )}
        </div>
      )}
      {view && army && !me && (name === null ? (
        <NameForm hint="ladder.needName" button="ladder.join" onNamed={() => void join(army)} />
      ) : (
        <button type="button" id="btn-ladder-join" disabled={isBusy} onClick={() => void join(army)} className="min-h-[44px] w-full rounded-lg bg-amber-400 text-xs font-bold text-slate-950 disabled:opacity-60">
          {t('ladder.join')}
        </button>
      ))}

      {me && army && (
        <>
          <p className="flex items-center justify-between text-[11px] font-semibold text-slate-200">
            <span>{t('ladder.foes')}</span>
            <span id="ladder-tries" className="text-amber-200">{t('ladder.tries', { left, total: config.triesPerDay })}</span>
          </p>
          {foes.map((foe) => (
            <div key={foe.id} className="ladder-foe flex items-center gap-2 rounded-lg bg-black/25 p-1.5">
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-2 text-[11px] font-semibold text-slate-50">
                  <span className="min-w-0 truncate">{foe.name.startsWith('ladder.house.') ? t(foe.name) : foe.name}</span>
                  <span className="shrink-0" style={{ color: leagueOf(foe.points, config).color }}>{foe.points}</span>
                </p>
                <Faces army={decodeArmy(foe.army, ARMY_LISTS)!} />
              </div>
              <button type="button" disabled={left <= 0 || isBusy} onClick={() => void fight(foe, army)} className="btn-ladder-fight min-h-[44px] shrink-0 rounded-lg bg-amber-400 px-3.5 text-xs font-bold text-slate-950 disabled:bg-[#1e293b] disabled:text-slate-400">
                {t('ladder.fight')}
              </button>
            </div>
          ))}
          <p className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
            {t('ladder.quit')}
            <button type="button" id="btn-ladder-others" disabled={isBusy} onClick={() => void load()} className="min-h-[36px] shrink-0 px-2 font-semibold text-amber-200 underline">
              {t('ladder.others')}
            </button>
          </p>
        </>
      )}

      {view && view.total > 0 && (
        <button type="button" id="btn-ladder-table" aria-expanded={showTable} onClick={() => setShowTable(!showTable)} className="min-h-[40px] w-full rounded-lg border border-[#334155] text-xs font-bold text-slate-100">
          {t('ladder.table')}
        </button>
      )}
      {showTable && view && (
        <ol className="space-y-1">
          {view.rows.slice(0, TOP).map((row) => <Row key={row.rank} {...row} />)}
          {view.mine && view.mine.rank > TOP && <Row {...view.mine} />}
        </ol>
      )}
    </div>
  );
}
