import React, { useState } from 'react';
import { companionLevel, companionStar, openTalents, talentsOf } from '../../core/companions';
import type { CompanionDefinition, CompanionTalent } from '../../core/types';
import { BOND_CONFIG, COMPANION_CONFIG, UNIT_MAP, t } from '../../data';
import { useDyedPortrait } from '../dye';
import { formatStatBadges } from '../formatStats';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

function talentText({ own, squad, skillPct, reachPct }: CompanionTalent): string {
  return [
    own && t('companion.for.own', { stats: formatStatBadges(own).join(', ') }),
    squad && t('companion.for.squad', { stats: formatStatBadges(squad).join(', ') }),
    skillPct && t('companion.skillPct', { val: skillPct }),
    reachPct && t('companion.reachPct', { val: reachPct }),
  ]
    .filter(Boolean)
    .join(' · ');
}

const levelOf = (exp: number) => companionLevel(exp, COMPANION_CONFIG);

/** In its own colours; only a shape while nobody has met it. */
export function Portrait({ def, exp, className }: { def: CompanionDefinition; exp: number | undefined; className: string }): React.ReactElement {
  const { textureKey, primaryColor } = UNIT_MAP[def.unitId]!.visual;
  const star = companionStar(levelOf(exp ?? 0).level, COMPANION_CONFIG);
  const dyed = useDyedPortrait({ textureKey, cloth: BOND_CONFIG.units[def.unitId]!.cloth }, { id: `companion_${def.id}`, dye: def.dye }, star);
  const look = `${className} ${exp === undefined ? 'opacity-60 brightness-0' : ''}`;
  if (dyed) return <img src={dyed} alt="" draggable={false} className={`${look} object-contain`} />;
  return <SpriteArt artKey={textureKey} color={primaryColor} star={star} className={look} />;
}

/** A row of a talent already chosen, or a button for one that can be. */
function Talent({ talent, onChoose }: { talent: CompanionTalent; onChoose?: () => void }): React.ReactElement {
  const words = (
    <>
      <span className="block text-xs font-bold text-amber-100">{t(`companion.talent.${talent.id}`)}</span>
      <span className="block text-[11px] text-slate-200">{talentText(talent)}</span>
    </>
  );
  if (!onChoose) return <div className="rounded-lg bg-[#0f172a] px-3 py-2">{words}</div>;
  return (
    <button type="button" id={`btn-talent-${talent.id}`} onClick={onChoose} className="min-h-[48px] w-full rounded-xl border border-amber-300/60 bg-[#2a200c] px-3 py-2 text-left transition hover:bg-[#3a2d12]">
      {words}
    </button>
  );
}

/** Somebody the player knows: how far it has come, what it can do and what it tells. */
function Friend({ def }: { def: CompanionDefinition }): React.ReactElement {
  const companions = useGameStore((s) => s.saveState.companions);
  const toggle = useGameStore((s) => s.toggleCompanion);
  const choose = useGameStore((s) => s.chooseCompanionTalent);
  const forget = useGameStore((s) => s.forgetCompanionTalents);
  const { id } = def;
  const name = t(`companion.${id}.name`);
  const { level, into, need } = levelOf(companions.known[id]!.exp);
  const isAlong = companions.along.includes(id);
  const waiting = openTalents(companions, id, COMPANION_CONFIG);
  const chosen = talentsOf(companions, id, COMPANION_CONFIG);
  const later = def.talents.find((step) => step.level > level);
  const nextTale = def.tales.find((at) => at > level);

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 flex justify-between text-[11px] font-semibold">
          <span className="text-emerald-300">{t('companion.level', { level })}</span>
          <span className="tabular-nums text-slate-200">{need > 0 ? t('companion.exp', { into, need }) : t('companion.exp.full')}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-900">
          <div className="h-full bg-emerald-500" style={{ width: `${need > 0 ? (100 * into) / need : 100}%` }} />
        </div>
      </div>

      {waiting && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-amber-300">{t('companion.choose', { level: waiting.level })}</h3>
          {waiting.options.map((talent) => (
            <Talent key={talent.id} talent={talent} onChoose={() => choose(id, talent.id)} />
          ))}
        </div>
      )}

      {(chosen.length > 0 || later) && (
        <div className="space-y-1.5">
          <h3 className="text-xs font-bold text-sky-300">{t('companion.talents')}</h3>
          {chosen.map((talent) => (
            <Talent key={talent.id} talent={talent} />
          ))}
          {!waiting && later && <p className="text-[11px] text-slate-300">{t('companion.next', { level: later.level })}</p>}
          {chosen.length > 0 && (
            <button type="button" id="btn-talents-forget" onClick={() => forget(id)} className="min-h-[40px] text-[11px] font-semibold text-slate-300 underline">
              {t('companion.forget')}
            </button>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <h3 className="text-xs font-bold text-sky-300">{t('companion.tales', { name })}</h3>
        {def.tales
          .filter((at) => at <= level)
          .map((at) => (
            <p key={at} className="text-xs italic leading-relaxed text-slate-100">
              {t(`companion.${id}.tale.${at}`)}
            </p>
          ))}
        {nextTale && <p className="text-[11px] text-slate-300">{t('companion.tale.locked', { level: nextTale })}</p>}
      </div>

      <button
        type="button"
        id="btn-companion-along"
        aria-pressed={isAlong}
        onClick={() => toggle(id)}
        className={`min-h-[44px] w-full rounded-xl text-sm font-bold transition ${isAlong ? 'border border-[#334155] bg-[#162038] text-slate-100 hover:bg-[#1e2c4d]' : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'}`}
      >
        {t(isAlong ? 'companion.rest' : 'companion.go')}
      </button>
    </div>
  );
}

/** Everybody who can walk along through the regions, one at a time. */
export function CompanionModal(): React.ReactElement | null {
  const isOpen = useGameStore((s) => s.companionsOpen);
  return isOpen ? <CompanionSheet /> : null;
}

function CompanionSheet(): React.ReactElement {
  const setOpen = useGameStore((s) => s.setCompanionsOpen);
  const companions = useGameStore((s) => s.saveState.companions);
  const all = COMPANION_CONFIG.companions;
  const isWaiting = (id: string) => openTalents(companions, id, COMPANION_CONFIG) !== null;
  const [shownId, setShownId] = useState(() => (all.find(({ id }) => isWaiting(id)) ?? all.find(({ id }) => companions.along.includes(id)) ?? all[0]!).id);
  const def = all.find(({ id }) => id === shownId)!;
  const isKnown = companions.known[def.id] !== undefined;

  return (
    <div className="pointer-events-auto absolute inset-0 z-[61] flex items-end justify-center bg-black/60 p-3">
      <div
        id="companions"
        role="dialog"
        aria-modal="true"
        aria-labelledby="companions-title"
        className="flex max-h-[88%] w-full max-w-[420px] flex-col gap-3 rounded-2xl border border-emerald-300/50 bg-[#121a2d] p-4 shadow-2xl"
      >
        <div>
          <h2 id="companions-title" className="text-base font-extrabold text-slate-50">
            {t('companion.title')}
          </h2>
          <p className="text-[11px] leading-relaxed text-slate-300">{t('companion.hint', { most: COMPANION_CONFIG.most })}</p>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
          <div className="flex items-center gap-3">
            <Portrait key={def.id} def={def} exp={companions.known[def.id]?.exp} className="h-20 w-20 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-emerald-200">{t(isKnown ? `companion.${def.id}.name` : 'companion.unknown')}</h3>
              <p className="text-xs leading-relaxed text-slate-100">{t(`companion.${def.id}.${isKnown ? 'desc' : 'where'}`)}</p>
            </div>
          </div>
          {isKnown && <Friend def={def} />}
        </div>

        <div className="grid shrink-0 gap-2" style={{ gridTemplateColumns: `repeat(${all.length}, minmax(0, 1fr))` }}>
          {all.map((one) => {
            const isMet = companions.known[one.id] !== undefined;
            return (
              <button
                key={one.id}
                type="button"
                data-companion={one.id}
                aria-pressed={one.id === shownId}
                onClick={() => setShownId(one.id)}
                className={`relative flex min-h-[64px] flex-col items-center rounded-xl border p-1 ${one.id === shownId ? 'border-amber-300 bg-amber-500/20' : 'border-[#24324f] bg-[#0f172a]'}`}
              >
                <Portrait def={one} exp={companions.known[one.id]?.exp} className="h-11 w-11" />
                <span className="text-[11px] font-semibold text-slate-100">{t(isMet ? `companion.${one.id}.name` : 'companion.unknown')}</span>
                {companions.along.includes(one.id) && <span className="text-[10px] font-semibold text-emerald-300">{t('companion.along')}</span>}
                {isWaiting(one.id) && <span aria-hidden="true" className="absolute right-1 top-1 h-3 w-3 rounded-full bg-amber-400" />}
              </button>
            );
          })}
        </div>
        <button type="button" id="btn-companions-close" onClick={() => setOpen(false)} className="min-h-[44px] w-full shrink-0 rounded-xl border border-[#334155] bg-[#162038] text-sm font-semibold text-slate-100 transition hover:bg-[#1e2c4d]">
          {t('companion.close')}
        </button>
      </div>
    </div>
  );
}
