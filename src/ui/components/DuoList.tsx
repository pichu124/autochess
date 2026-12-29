import React from 'react';
import type { DuoMove } from '../../core/types';
import { DUO_CONFIG, SYNERGY_MAP, UNIT_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

function Face({ unitId, hidden }: { unitId: string; hidden: boolean }): React.ReactElement {
  const { visual } = UNIT_MAP[unitId]!;
  if (hidden) return <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0b101d] text-lg font-bold text-slate-500">?</span>;
  return <SpriteArt artKey={visual.textureKey} color={visual.accentColor} className="h-10 w-10" />;
}

/** Someone the player has met, and which people the other belongs to. */
function hint({ units: [a, b] }: DuoMove, met: Record<string, unknown>): string {
  const [known, other] = met[a] ? [a, b] : met[b] ? [b, a] : [null, a];
  if (!known) return t('duo.unknown');
  return t('duo.hint', { name: t(UNIT_MAP[known]!.nameKey), trait: t(SYNERGY_MAP[UNIT_MAP[other]!.origins[0]!].nameKey) });
}

/** Moves of two units standing side by side. Those not found yet only give a hint. */
export function DuoList(): React.ReactElement {
  const found = useGameStore((s) => s.saveState.duosFound);
  const met = useGameStore((s) => s.saveState.collection.units);
  return (
    <section id="duo-list" className="space-y-1.5">
      <h3 className="pt-1 text-sm font-bold text-slate-50">{t('duo.title', { found: found.length, total: DUO_CONFIG.duos.length })}</h3>
      <p className="text-[11px] text-slate-400">{t('duo.how', { gold: DUO_CONFIG.foundGold })}</p>
      {DUO_CONFIG.duos.map((duo) => {
        const isFound = found.includes(duo.id);
        return (
          <div
            key={duo.id}
            className={`flex items-center gap-2 rounded-lg border p-2 ${isFound ? 'bg-[#162038]' : 'border-dashed border-[#24324f] bg-[#0f172a]'}`}
            style={isFound ? { borderColor: duo.color } : undefined}
          >
            <span className="flex shrink-0">
              {duo.units.map((unitId) => (
                <Face key={unitId} unitId={unitId} hidden={!isFound && !met[unitId]} />
              ))}
            </span>
            <span className="min-w-0 flex-1 text-[11px] leading-snug">
              <span className={`block text-xs font-bold ${isFound ? 'text-slate-50' : 'text-slate-400'}`}>{isFound ? t(`duo.${duo.id}.name`) : '???'}</span>
              <span className={isFound ? 'text-slate-300' : 'text-slate-400'}>{isFound ? t(`duo.${duo.id}.desc`) : hint(duo, met)}</span>
            </span>
          </div>
        );
      })}
    </section>
  );
}
