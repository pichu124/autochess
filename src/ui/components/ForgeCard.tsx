import React, { useState } from 'react';
import { bodiesFor, decodeBoss, encodeBoss, keyOfBoss, toggleMove } from '../../core/forge';
import { huntArmies } from '../../core/hunt';
import type { ArmyUnit, BossDesign } from '../../core/types';
import { ARMY_LISTS, ENEMY_MAP, FORGE_CONFIG, HUNT_CONFIG, STAGES, t } from '../../data';
import { inviteToBoss } from '../duelInvite';
import { useGameStore } from '../store/useGameStore';
import { Faces } from './ArmyCard';
import { SpriteArt } from './SpriteArt';

const LABEL = 'text-[11px] font-semibold text-slate-200';
const PLAIN = 'border-[#4a3a1c] bg-black/25 text-slate-200';
const CHOSEN = 'border-amber-300 bg-amber-400/25 text-amber-50';

const weakText = (id: string): string => t(`forge.weak.${id}`, { pct: FORGE_CONFIG.weaks[id]!.weakPct ?? 0 });

function SquadPicker({ armies, chosen, onPick }: { armies: ArmyUnit[][]; chosen: ArmyUnit[]; onPick: (index: number) => void }): React.ReactElement {
  const isOwn = useGameStore((s) => s.saveState.armies.length > 0);
  return (
    <>
      <p className={LABEL}>{t(isOwn ? 'forge.squad' : 'forge.borrowed')}</p>
      {armies.map((entry, index) => (
        <button key={index} type="button" aria-pressed={entry === chosen} onClick={() => onPick(index)} className={`btn-forge-army flex min-h-[44px] w-full rounded-lg p-1.5 text-left ${entry === chosen ? 'bg-amber-400/20 ring-1 ring-amber-300' : 'bg-black/20'}`}>
          <Faces army={entry} />
        </button>
      ))}
    </>
  );
}

/** A friend's boss, found in a code. */
function FriendBoss({ design, seconds }: { design: BossDesign; seconds: number }): React.ReactElement {
  const best = useGameStore((s) => s.saveState.forge.beaten[keyOfBoss(design, FORGE_CONFIG)]);
  const { nameKey, color } = ENEMY_MAP[design.body]!;
  return (
    <div id="forge-found" className="flex gap-2.5 rounded-lg bg-black/25 p-2">
      <SpriteArt artKey={`enemy_${design.body}`} color={color} className="h-20 w-20 shrink-0" />
      <div className="min-w-0 space-y-0.5 text-[11px] leading-snug text-slate-200">
        <p className="font-bold text-amber-100">{t(nameKey)}</p>
        <p>{t('forge.friend', { power: design.power })}</p>
        <p>{design.moves.map((id) => t(`forge.move.${id}`)).join(', ')}</p>
        <p>{weakText(design.weak)}</p>
        {seconds > 0 && <p className="font-semibold text-amber-300">{t('forge.target', { sec: seconds })}</p>}
        {best !== undefined && <p className="font-semibold text-emerald-300">{t('forge.beaten', { sec: best })}</p>}
      </div>
    </div>
  );
}

/** Puts a boss together, to beat it and then send it to friends. */
export function ForgeCard(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const { startForge, draftBoss } = useGameStore.getState();
  const offered = useGameStore((s) => s.bossOffer);
  const [typed, setTyped] = useState<string | null>(null);
  const [picked, setPicked] = useState(0);
  const text = typed ?? offered ?? '';
  const friend = decodeBoss(text, FORGE_CONFIG);
  const armies = huntArmies(saveState.armies, HUNT_CONFIG, ARMY_LISTS);
  const army = armies[Math.min(picked, armies.length - 1)]!;

  if (saveState.highestStageCleared < FORGE_CONFIG.unlockStage) {
    return (
      <div id="forge-card" className="space-y-2 rounded-xl border border-amber-400/50 bg-[#241a0c] p-3">
        <h3 className="text-sm font-bold text-slate-50">{t('forge.title')}</h3>
        <p className="text-xs font-semibold text-slate-400">{t('challenge.locked', { index: FORGE_CONFIG.unlockStage })}</p>
      </div>
    );
  }

  const bodies = bodiesFor(saveState.highestStageCleared, STAGES, FORGE_CONFIG);
  const { draft } = saveState.forge;
  const known = draft?.moves.filter((id) => FORGE_CONFIG.moves[id]) ?? [];
  const design: BossDesign = {
    body: draft && bodies.includes(draft.body) ? draft.body : bodies.at(-1)!,
    moves: draft ? known : Object.keys(FORGE_CONFIG.moves).slice(0, FORGE_CONFIG.moveCount),
    weak: draft && FORGE_CONFIG.weaks[draft.weak] ? draft.weak : Object.keys(FORGE_CONFIG.weaks)[0]!,
    power: Math.min(FORGE_CONFIG.powers.length, Math.max(1, Math.round(draft?.power ?? 1))),
  };
  const change = (part: Partial<BossDesign>): void => draftBoss({ ...design, ...part });
  const isWhole = design.moves.length === FORGE_CONFIG.moveCount;
  const best = isWhole ? saveState.forge.beaten[keyOfBoss(design, FORGE_CONFIG)] : undefined;

  return (
    <div id="forge-card" className="space-y-2 rounded-xl border border-amber-400/50 bg-[#241a0c] p-3">
      <h3 className="text-sm font-bold text-slate-50">{t('forge.title')}</h3>
      <p className="text-[11px] leading-relaxed text-slate-300">{t('forge.hint')}</p>
      <input
        id="forge-code"
        value={text}
        onChange={(event) => setTyped(event.target.value)}
        placeholder={t('forge.placeholder')}
        aria-label={t('forge.placeholder')}
        className="min-h-[44px] w-full rounded-lg border border-[#4a3a1c] bg-[#0b101d] px-2 font-mono text-xs text-slate-100"
      />
      {text.trim() && !friend && <p id="forge-error" className="text-[11px] font-semibold text-rose-300">{t('forge.invalid')}</p>}

      {friend ? (
        <>
          <FriendBoss {...friend} />
          <SquadPicker armies={armies} chosen={army} onPick={setPicked} />
          <button type="button" id="btn-forge-friend" onClick={() => startForge({ design: friend.design, target: friend.seconds, army })} className="min-h-[44px] w-full rounded-lg bg-amber-400 text-xs font-bold text-slate-950 hover:bg-amber-300">
            {t('forge.fightFriend')}
          </button>
        </>
      ) : (
        <>
          <p className={LABEL}>{t('forge.body')}</p>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {bodies.map((id) => (
              <button key={id} type="button" aria-pressed={id === design.body} aria-label={t(ENEMY_MAP[id]!.nameKey)} onClick={() => change({ body: id })} className={`btn-forge-body h-16 w-16 shrink-0 rounded-xl border ${id === design.body ? CHOSEN : PLAIN}`}>
                <SpriteArt artKey={`enemy_${id}`} color={ENEMY_MAP[id]!.color} className="h-full w-full" />
              </button>
            ))}
          </div>
          <p className={LABEL}>{t('forge.moves', { used: design.moves.length, max: FORGE_CONFIG.moveCount })}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {Object.keys(FORGE_CONFIG.moves).map((id) => {
              const place = design.moves.indexOf(id);
              return (
                <button key={id} type="button" aria-pressed={place >= 0} onClick={() => change({ moves: toggleMove(design.moves, id, FORGE_CONFIG) })} className={`btn-forge-move min-h-[44px] rounded-lg border px-1 text-[11px] font-semibold ${place >= 0 ? CHOSEN : PLAIN}`}>
                  {place >= 0 && `${place + 1}. `}
                  {t(`forge.move.${id}`)}
                </button>
              );
            })}
          </div>
          <p className={LABEL}>{t('forge.weak')}</p>
          {Object.keys(FORGE_CONFIG.weaks).map((id) => (
            <button key={id} type="button" aria-pressed={id === design.weak} onClick={() => change({ weak: id })} className={`btn-forge-weak min-h-[44px] w-full rounded-lg border px-2 text-left text-[11px] leading-snug ${id === design.weak ? CHOSEN : PLAIN}`}>
              {weakText(id)}
            </button>
          ))}
          <p className={LABEL}>{t('forge.power', { power: design.power })}</p>
          <div className="flex gap-1.5">
            {FORGE_CONFIG.powers.map((_, index) => (
              <button key={index} type="button" aria-pressed={design.power === index + 1} aria-label={t('forge.power', { power: index + 1 })} onClick={() => change({ power: index + 1 })} className={`btn-forge-power min-h-[44px] flex-1 rounded-lg border text-sm font-bold ${design.power === index + 1 ? CHOSEN : PLAIN}`}>
                {index + 1}
              </button>
            ))}
          </div>
          <SquadPicker armies={armies} chosen={army} onPick={setPicked} />
          <button type="button" id="btn-forge-fight" disabled={!isWhole} onClick={() => startForge({ design, target: 0, army })} className="min-h-[44px] w-full rounded-lg bg-amber-400 text-xs font-bold text-slate-950 enabled:hover:bg-amber-300 disabled:bg-[#1e293b] disabled:text-slate-400">
            {isWhole ? t('forge.fight') : t('forge.needMoves', { max: FORGE_CONFIG.moveCount })}
          </button>
          <p className={`text-[11px] font-semibold ${best === undefined ? 'text-slate-300' : 'text-emerald-300'}`}>{best === undefined ? t('forge.unbeaten') : t('forge.beaten', { sec: best })}</p>
          {best !== undefined && (
            <button type="button" id="btn-forge-send" onClick={() => void inviteToBoss(encodeBoss(design, best, FORGE_CONFIG), best)} className="min-h-[44px] w-full rounded-lg border border-amber-300/60 text-xs font-bold text-amber-100 hover:bg-amber-400/15">
              {t('forge.send')}
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** How a fight against a built boss went. */
export function ForgeResult(): React.ReactElement | null {
  const runEnded = useGameStore((s) => s.runEnded);
  const { restartRun, openMode } = useGameStore.getState();
  if (!runEnded?.forge) return null;
  const { design, target, seconds, gems = 0, best } = runEnded.forge;
  const { victory } = runEnded;
  const sec = Math.ceil(seconds);
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div id="forge-result" className="w-full max-w-[300px] space-y-3 rounded-2xl border border-amber-400/60 bg-[#241a0c] p-5 text-center shadow-2xl">
        <SpriteArt artKey={`enemy_${design.body}`} color={ENEMY_MAP[design.body]!.color} className={`mx-auto h-28 w-28 ${victory ? 'opacity-50 grayscale' : ''}`} />
        <h2 className={`text-xl font-extrabold tracking-tight ${victory ? 'text-amber-300' : 'text-rose-300'}`}>{t(victory ? (target > 0 ? 'forge.wonFriend' : 'forge.won') : 'forge.lost')}</h2>
        {victory ? (
          <div className="space-y-1 text-xs font-semibold text-slate-200">
            <p className="text-base font-bold text-slate-50">{t('forge.time', { sec })}</p>
            {target > 0 && sec !== target && <p className={sec < target ? 'text-emerald-300' : 'text-slate-300'}>{t(sec < target ? 'forge.faster' : 'forge.slower', { gap: Math.abs(target - sec) })}</p>}
            {best !== undefined && best < sec && <p>{t('forge.best', { sec: best })}</p>}
            {gems > 0 && <p className="text-teal-300">{t('forge.gems', { gems })}</p>}
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-slate-200">{t('forge.lost.desc')}</p>
        )}
        {victory && best !== undefined && target === 0 && (
          <button type="button" id="btn-forge-result-send" onClick={() => void inviteToBoss(encodeBoss(design, best, FORGE_CONFIG), best)} className="min-h-[44px] w-full rounded-xl bg-amber-400 text-sm font-bold text-slate-950 hover:bg-amber-300">
            {t('forge.send')}
          </button>
        )}
        <button type="button" id="btn-forge-again" onClick={restartRun} className="min-h-[44px] w-full rounded-xl border border-amber-300/60 text-sm font-bold text-amber-100 hover:bg-amber-400/15">
          {t('forge.again')}
        </button>
        <button type="button" id="btn-forge-back" onClick={() => openMode('friends')} className="min-h-[44px] w-full rounded-xl border border-[#4a3a1c] text-sm font-bold text-slate-100 hover:bg-white/5">
          {t('forge.back')}
        </button>
      </div>
    </div>
  );
}
