import React, { useState } from 'react';
import { decodeArmy } from '../../core/army';
import { neededUnits } from '../../core/plans';
import type { ArmyUnit } from '../../core/types';
import { ARMY_LISTS, PRESET_PLANS, UNIT_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { Faces } from './ArmyCard';

const SMALL = 'min-h-[36px] shrink-0 rounded-lg border px-2.5 text-[11px] font-bold';

/** The squad the player builds towards: which one, who is missing, and putting them in place. */
export function PlanPicker({ plan }: { plan: ArmyUnit[] | null }): React.ReactElement {
  const [isChoosing, setChoosing] = useState(false);
  const plans = useGameStore((s) => s.saveState.plans);
  const planCode = useGameStore((s) => s.saveState.planCode);
  const roster = useGameStore((s) => s.runState?.roster ?? []);
  const { savePlan, removePlan, choosePlan } = useGameStore.getState();
  const mine = plans.map((code, i) => ({ code, name: t('plan.mine', { index: i + 1 }), isMine: true }));
  const all = [...mine, ...PRESET_PLANS.map(({ id, code }) => ({ code, name: t(`plan.${id}`), isMine: false }))];
  const missing = plan ? neededUnits(plan, roster) : [];

  return (
    <section id="plan-picker" className="space-y-2 rounded-xl border border-violet-400/40 bg-[#171a33] p-2.5">
      <div className="flex items-center gap-2">
        <h3 className="min-w-0 flex-1 truncate text-xs font-bold text-violet-100">{all.find(({ code }) => code === planCode)?.name ?? t('plan.title')}</h3>
        {plan && !isChoosing && (
          <button type="button" id="btn-plan-arrange" onClick={() => EventBus.emit('formation:arrange', { code: planCode! })} className={`${SMALL} border-violet-300 bg-violet-500 text-white`}>
            {t('plan.arrange')}
          </button>
        )}
        <button type="button" id="btn-plan-choose" onClick={() => setChoosing(!isChoosing)} className={`${SMALL} border-violet-400/60 bg-violet-500/15 text-violet-100`}>
          {t(isChoosing ? 'plan.close' : 'plan.choose')}
        </button>
      </div>
      {!isChoosing && (
        <p id="plan-missing" className="text-[11px] leading-snug text-slate-300">
          {!plan ? t('plan.none') : missing.length > 0 ? t('plan.missing', { names: missing.map((id) => t(UNIT_MAP[id]!.nameKey)).join(', ') }) : t('plan.complete')}
        </p>
      )}
      {isChoosing && (
        <div className="space-y-1.5">
          <button type="button" id="btn-plan-save" onClick={savePlan} className={`${SMALL} w-full border-emerald-400/60 bg-emerald-500/15 text-emerald-100`}>
            {t('plan.save')}
          </button>
          {all.map(({ code, name, isMine }) => {
            const army = decodeArmy(code, ARMY_LISTS);
            if (!army) return null;
            return (
              <div key={code} className={`flex items-center gap-1.5 rounded-lg border p-1.5 ${code === planCode ? 'border-violet-300 bg-violet-500/20' : 'border-[#334155] bg-[#0f172a]'}`}>
                <button
                  type="button"
                  data-plan={code}
                  onClick={() => {
                    choosePlan(code);
                    setChoosing(false);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block text-[11px] font-bold text-slate-100">{name}</span>
                  <Faces army={army} />
                </button>
                {isMine && (
                  <button type="button" aria-label={t('plan.remove')} onClick={() => removePlan(code)} className={`${SMALL} border-[#334155] text-slate-300`}>
                    ✕
                  </button>
                )}
              </div>
            );
          })}
          {planCode && (
            <button type="button" id="btn-plan-stop" onClick={() => choosePlan(null)} className={`${SMALL} w-full border-[#334155] text-slate-200`}>
              {t('plan.stop')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
