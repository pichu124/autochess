import React, { useEffect, useRef, useState } from 'react';
import { createDuel, decodeDuel, duelRecord, encodeDuel } from '../../core/duel';
import type { Duel } from '../../core/types';
import { CHALLENGE_CONFIG, STAGE_MAP, t } from '../../data';
import { inviteToDuel } from '../duelInvite';
import { useGameStore } from '../store/useGameStore';

const RECENT = 3;
const nameOf = ({ ruleId, stageId }: Duel): string => `${t(`challenge.rule.${ruleId}.name`)} · ${t(STAGE_MAP[stageId]!.nameKey)}`;

/** Who leads, from the best score of both sides. */
function standing(best: number, target: number): string {
  if (target === 0) return t('duel.mine', { best });
  return t(best > target ? 'duel.ahead' : best === target ? 'duel.even' : 'duel.behind', { best, target });
}

/** Plays the same map and rule as a friend, by means of a short code. */
export function DuelCard(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const offered = useGameStore((s) => s.duelOffer);
  const startDuel = useGameStore((s) => s.startDuel);
  const card = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(offered ?? '');
  const [ruleId, setRuleId] = useState('');
  const [fair, setFair] = useState(true);
  const found = decodeDuel(text, CHALLENGE_CONFIG);
  const known = found && duelRecord(saveState, found);
  const target = Math.max(found?.target ?? 0, known?.target ?? 0);
  const unlocked = saveState.highestStageCleared >= CHALLENGE_CONFIG.unlockStage;

  useEffect(() => {
    if (!offered) return;
    setText(offered);
    card.current?.scrollIntoView({ block: 'center' });
  }, [offered]);

  const show = (duel: Duel) => setText(encodeDuel(duel, CHALLENGE_CONFIG));
  const field = 'min-h-[40px] min-w-0 flex-1 rounded-lg border border-[#334155] bg-[#0b101d] px-2 text-xs text-slate-100';
  const button = 'min-h-[40px] rounded-lg px-3 text-xs font-bold transition';

  return (
    <div ref={card} className="space-y-2 rounded-xl border border-fuchsia-400/50 bg-[#24152f] p-3">
      <h3 className="text-sm font-bold text-slate-50">{t('duel.title')}</h3>
      <p className="text-[11px] leading-relaxed text-slate-300">{t('duel.hint')}</p>

      <input
        id="duel-code"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t('duel.placeholder')}
        aria-label={t('duel.placeholder')}
        autoComplete="off"
        className={`${field} w-full font-mono`}
      />
      {text.trim() && !found && (
        <p id="duel-error" className="text-[11px] font-semibold text-rose-300">
          {t('duel.invalid')}
        </p>
      )}
      {found && (
        <div id="duel-found" className="space-y-1.5 rounded-lg bg-black/25 p-2.5">
          <p className="text-xs font-bold text-fuchsia-100">{nameOf(found)}</p>
          <p className="text-[11px] leading-relaxed text-slate-200">{t(`challenge.rule.${found.ruleId}.desc`)}</p>
          <p className="text-[11px] leading-relaxed text-emerald-200">{t(found.fair ? 'duel.fair' : 'duel.own')}</p>
          <p className="text-[11px] font-semibold text-amber-300">
            {known ? standing(known.best, target) : target > 0 ? t('duel.beat', { target }) : t('duel.fresh')}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              id="btn-duel-start"
              disabled={!unlocked}
              onClick={() => startDuel({ ...found, target })}
              className={`${button} flex-1 bg-fuchsia-400 text-slate-950 hover:bg-fuchsia-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400`}
            >
              {unlocked ? t('duel.start') : t('challenge.locked', { index: CHALLENGE_CONFIG.unlockStage })}
            </button>
            <button
              type="button"
              id="btn-duel-send"
              onClick={() => void inviteToDuel({ ...found, target: Math.max(target, known?.best ?? 0) })}
              className={`${button} border border-fuchsia-300/60 text-fuchsia-100 hover:bg-fuchsia-400/15`}
            >
              {t('duel.send')}
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <select
          id="duel-rule"
          value={ruleId}
          onChange={(event) => setRuleId(event.target.value)}
          aria-label={t('duel.rule')}
          className={field}
        >
          <option value="">{t('duel.anyRule')}</option>
          {CHALLENGE_CONFIG.rules.map(({ id }) => (
            <option key={id} value={id}>
              {t(`challenge.rule.${id}.name`)}
            </option>
          ))}
        </select>
        <button
          type="button"
          id="btn-duel-create"
          onClick={() => show({ ...createDuel(Math.random, CHALLENGE_CONFIG, ruleId || undefined), ...(fair && { fair }) })}
          className={`${button} border border-[#334155] bg-[#162038] text-slate-100 hover:bg-[#1e2c4d]`}
        >
          {t('duel.create')}
        </button>
      </div>

      <label className="flex min-h-[36px] items-center gap-2 text-[11px] text-slate-200">
        <input id="duel-fair" type="checkbox" checked={fair} onChange={(event) => setFair(event.target.checked)} className="h-4 w-4 accent-fuchsia-400" />
        {t('duel.fair.choice')}
      </label>

      {saveState.duels.slice(0, RECENT).map((duel) => (
        <button
          key={encodeDuel({ ...duel, target: 0 }, CHALLENGE_CONFIG)}
          type="button"
          onClick={() => show(duel)}
          className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg bg-black/20 px-2.5 text-left text-[11px] transition hover:bg-black/35"
        >
          <span className="min-w-0 truncate text-slate-100">{nameOf(duel)}</span>
          <span className="shrink-0 font-semibold text-amber-300">{standing(duel.best, duel.target)}</span>
        </button>
      ))}
    </div>
  );
}
