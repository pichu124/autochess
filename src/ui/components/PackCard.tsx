import React, { useEffect, useState } from 'react';
import { packState, readPackCode } from '../../core/pack';
import { PACK_CONFIG, t } from '../../data';
import { useCloudStore } from '../cloud/cloudStore';
import { usePackStore } from '../cloud/packStore';
import { inviteToPack } from '../duelInvite';
import { useGameStore } from '../store/useGameStore';
import { NameForm } from './NameForm';

const BUTTON = 'min-h-[44px] rounded-lg px-3 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50';

/** The boss a group of friends wears down together; everyone's own hunt counts. */
export function PackCard(): React.ReactElement {
  const { code } = useGameStore((s) => s.saveState.pack);
  const offer = useGameStore((s) => s.packOffer);
  const named = useCloudStore((s) => s.name !== null);
  const { status, members, isFull, join, sync, leave } = usePackStore();
  const [typed, setTyped] = useState(offer ?? '');
  const [leaving, setLeaving] = useState(false);
  const wanted = readPackCode(typed);
  const busy = status === 'busy';
  useEffect(() => {
    void sync();
  }, [sync]);
  useEffect(() => {
    if (offer) setTyped(offer);
  }, [offer]);
  const state = members && packState(members, PACK_CONFIG);

  return (
    <div id="pack-card" className="space-y-2 rounded-xl border border-fuchsia-400/60 bg-[#23102b] p-3">
      <h3 className="text-sm font-bold text-slate-50">{t('pack.title')}</h3>
      <p className="text-[11px] leading-relaxed text-slate-300">{t('pack.hint', { gems: PACK_CONFIG.gems, max: PACK_CONFIG.maxMembers })}</p>
      {!named ? (
        <NameForm hint="pack.name" button="pack.named" />
      ) : code ? (
        <>
          <p className="flex items-center justify-between text-xs font-semibold text-slate-100">
            <span>{t('pack.code')} <b id="pack-code" className="ml-1 text-base tracking-[0.2em] text-fuchsia-200">{code}</b></span>
            <button type="button" id="btn-pack-invite" onClick={() => void inviteToPack(code)} className={`${BUTTON} bg-fuchsia-500 text-white hover:bg-fuchsia-400`}>
              {t('pack.invite')}
            </button>
          </p>
          {state && members && (
            <>
              <div className="h-3 overflow-hidden rounded-full bg-black/40 ring-1 ring-fuchsia-300/40">
                <div id="pack-bar" className="h-full bg-gradient-to-r from-red-500 to-orange-400" style={{ width: `${100 - (state.dealt / state.maxHp) * 100}%` }} />
              </div>
              <p className="text-[11px] font-semibold text-slate-200">
                {state.isWon ? t('pack.won') : t(members.length < PACK_CONFIG.minMembers ? 'pack.alone' : 'pack.left', { pct: Math.ceil(100 - (state.dealt / state.maxHp) * 100) })}
              </p>
              <ul className="space-y-1">
                {members.map((member, i) => (
                  <li key={i} className={`flex items-center gap-2 rounded-md px-2 py-1 text-[11px] ${member.isMe ? 'bg-fuchsia-400/20 text-fuchsia-50' : 'bg-black/25 text-slate-200'}`}>
                    <span className="min-w-0 flex-1 truncate font-semibold">{member.name}</span>
                    <span className="h-1.5 w-20 overflow-hidden rounded-full bg-black/40"><span className="block h-full bg-fuchsia-300" style={{ width: `${member.done / 10}%` }} /></span>
                    <span className="w-9 text-right tabular-nums">{Math.floor(member.done / 10)}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" id="btn-pack-leave" disabled={busy} onClick={() => (leaving ? void leave().then(() => setLeaving(false)) : setLeaving(true))} className={`${BUTTON} w-full border border-[#4b2a55] text-slate-300 hover:bg-white/5`}>
            {t(leaving ? 'pack.leaveSure' : 'pack.leave')}
          </button>
        </>
      ) : (
        <>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (wanted) void join(wanted);
            }}
          >
            <input id="pack-input" aria-label={t('pack.code')} placeholder={t('pack.typeCode')} value={typed} maxLength={8} autoComplete="off" onChange={(event) => setTyped(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#4b2a55] bg-black/30 px-2.5 text-sm uppercase tracking-widest text-slate-50 placeholder:normal-case placeholder:tracking-normal" />
            <button type="submit" id="btn-pack-join" disabled={!wanted || busy} className={`${BUTTON} bg-fuchsia-500 text-white hover:bg-fuchsia-400`}>{t('pack.join')}</button>
          </form>
          <button type="button" id="btn-pack-new" disabled={busy} onClick={() => void join(null)} className={`${BUTTON} w-full border border-fuchsia-300/60 text-fuchsia-100 hover:bg-white/5`}>
            {t('pack.new')}
          </button>
        </>
      )}
      {isFull && <p className="text-[11px] font-semibold text-rose-200">{t('pack.full', { max: PACK_CONFIG.maxMembers })}</p>}
      {status === 'offline' && <p className="text-[11px] font-semibold text-rose-200">{t('pack.offline')}</p>}
    </div>
  );
}
