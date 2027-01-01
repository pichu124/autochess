import React, { useEffect, useState } from 'react';
import { COMPANION_CONFIG, REGION_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import type { RegionTalk } from '../../core/types';
import { Portrait } from './CompanionModal';
import { SpriteArt } from './SpriteArt';
import { useGameStore } from '../store/useGameStore';

/** Long enough that the second tap of two does not answer a question nobody has read. */
const READ_MS = 400;
const MAIN = 'w-full rounded-xl bg-amber-400 p-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300';
const SIDE = 'w-full rounded-xl border border-[#334155] bg-[#162038] py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-[#1e2c4d]';

/** Somebody in the valley speaks, at the bottom of the screen so the village stays in view. */
export function RegionTalkModal(): React.ReactElement | null {
  const talk = useGameStore((s) => s.regionTalk);
  const stageId = useGameStore((s) => s.runState?.stageId ?? '');
  const [asked, setAsked] = useState<RegionTalk | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setAsked(talk), READ_MS);
    return () => window.clearTimeout(timer);
  }, [talk]);
  if (!talk) return null;
  const answer = (choiceId: string | null) => {
    if (asked === talk) EventBus.emit('region:answered', { choiceId });
  };
  const { villagerId, companionId, questId, status } = talk;
  const friend = COMPANION_CONFIG.companions.find(({ id }) => id === companionId);
  const quest = REGION_MAP[stageId]?.quests.find(({ id }) => id === questId);
  const words = quest ? t(`region.quest.${quest.id}.${status === 'ready' ? 'done' : status}`) : t(friend ? `companion.${friend.id}.hello` : `region.chat.${villagerId}`);
  const choices = status === 'ready' ? quest?.choices : undefined;

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-end justify-center bg-black/45 p-3">
      <div role="dialog" aria-modal="true" aria-labelledby="talk-name" className="w-full max-w-[420px] space-y-3 rounded-2xl border border-amber-300/60 bg-[#121a2d] p-4 shadow-2xl">
        <div className="flex items-start gap-3">
          {friend ? <Portrait def={friend} exp={0} className="h-24 w-24 shrink-0" /> : <SpriteArt artKey={`region_${villagerId}`} color="#fcd34d" className="h-24 w-24 shrink-0" />}
          <div className="min-w-0">
            <h2 id="talk-name" className="text-base font-extrabold text-amber-200">
              {friend ? t(`companion.${friend.id}.name`) : t(`region.who.${villagerId}`)}
            </h2>
            {friend && <p className="text-xs font-semibold text-emerald-300">{t('companion.joins')}</p>}
            {quest && <p className="text-xs font-semibold text-sky-300">{t(`region.quest.${quest.id}.name`)}</p>}
            <p className="mt-1 text-sm leading-relaxed text-slate-100">{words}</p>
          </div>
        </div>
        <div className="space-y-2">
          {status === 'offer' && (
            <button type="button" id="btn-talk-accept" onClick={() => answer('accept')} className={MAIN}>
              {t('region.accept')}
            </button>
          )}
          {status === 'ready' && !choices && (
            <button type="button" id="btn-talk-hand-in" onClick={() => answer('take')} className={MAIN}>
              {t('region.handIn')}
            </button>
          )}
          {choices?.map(({ id }) => (
            <button key={id} type="button" id={`btn-talk-${id}`} onClick={() => answer(id)} className="w-full rounded-xl border border-amber-300/60 bg-[#2a200c] p-3 text-left text-sm font-bold text-amber-50 transition hover:bg-[#3a2d12]">
              {t(`region.quest.${quest!.id}.${id}`)}
            </button>
          ))}
          <button type="button" id="btn-talk-leave" onClick={() => answer(null)} className={SIDE}>
            {t(friend ? 'companion.welcome' : status === 'offer' || status === 'ready' ? 'region.later' : 'region.bye')}
          </button>
        </div>
      </div>
    </div>
  );
}
