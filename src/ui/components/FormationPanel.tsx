import { decodeArmy } from '../../core/army';
import { activeDuos } from '../../core/duos';
import { isFeatureOpen } from '../../core/features';
import React, { useEffect, useState } from 'react';
import { COMBAT_GRID_COLS, COMBAT_GRID_ROWS } from '../../core/combat';
import type { UnitInstance } from '../../core/types';
import { evolutionOf } from '../../core/evolution';
import { previewEquip } from '../../core/gear';
import { ARMY_LISTS, DUO_CONFIG, EVOLUTIONS, FORMATION_CONFIG, GEAR_CONFIG, SHOP_CONFIG, UNIT_MAP, t, FEATURES } from '../../data';
import { EventBus } from '../../game/EventBus';
import { marksOf } from '../marks';
import { useGameStore } from '../store/useGameStore';
import { describeWay, gearName, wayName } from '../gearText';
import { GearIcon, GearTray } from './GearTray';
import { FusionBox } from './FusionBox';
import { PlanPicker } from './PlanPicker';
import { SpriteArt } from './SpriteArt';

/** Finger travel that turns a tap into a drag, in pixels. */
const DRAG_START_PX = 8;

interface Drag {
  unitId: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
}

const CELLS = Array.from({ length: COMBAT_GRID_ROWS * COMBAT_GRID_COLS }, (_, i) => ({
  col: i % COMBAT_GRID_COLS,
  row: Math.floor(i / COMBAT_GRID_COLS),
}));

/** Board where the player chooses the cell of each unit, by dragging or by two taps. */
export function FormationPanel(): React.ReactElement | null {
  const hasGear = useGameStore((s) => isFeatureOpen('gear', s.saveState, FEATURES));
  const planCode = useGameStore((s) => s.saveState.planCode);
  const duosFound = useGameStore((s) => s.saveState.duosFound);
  const open = useGameStore((s) => s.formationOpen);
  const setOpen = useGameStore((s) => s.setFormationOpen);
  const runState = useGameStore((s) => s.runState);
  const [picked, setPicked] = useState<string | null>(null);
  const [pickedGear, setPickedGear] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const place = (unitId: string, cell: { col: number; row: number }) => {
    EventBus.emit('formation:moveRequested', { unitId, cell });
    setPicked(null);
  };

  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return undefined;
    const onMove = (event: PointerEvent) =>
      setDrag(
        (now) =>
          now && {
            ...now,
            x: event.clientX,
            y: event.clientY,
            moved: now.moved || Math.hypot(event.clientX - now.startX, event.clientY - now.startY) > DRAG_START_PX,
          },
      );
    const onUp = (event: PointerEvent) => {
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-cell]');
      if (drag?.moved && target?.dataset.cell) {
        const [col = 0, row = 0] = target.dataset.cell.split(',').map(Number);
        place(drag.unitId, { col, row });
      }
      setDrag(null);
    };
    const onCancel = () => setDrag(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [dragging, drag?.moved, drag?.unitId]);

  if (!open || !runState) return null;

  const deployed = runState.roster.filter((unit) => unit.deployed);
  const plan = planCode ? decodeArmy(planCode, ARMY_LISTS) : null;
  const isArena = Boolean(runState.match || runState.hunt || runState.villain || runState.forge);
  const readyDuos = activeDuos(deployed, DUO_CONFIG.duos).filter(({ id }) => duosFound.includes(id));
  const bench = runState.roster.filter((unit) => !unit.deployed);
  const covered = (unit: UnitInstance) =>
    deployed.some((ally) => ally.gridCol === unit.gridCol && (ally.gridRow ?? 0) < (unit.gridRow ?? 0));
  const startDrag = (unitId: string) => (event: React.PointerEvent) =>
    setDrag({
      unitId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    });
  // The last piece of a kind may just have been used up.
  const gear = pickedGear && runState.gearBag.includes(pickedGear) ? pickedGear : null;
  const giveGear = (unitId: string) => gear && EventBus.emit('gear:equipRequested', { unitId, gearId: gear });
  const worn = (unit: UnitInstance) => (
    <span className="flex gap-0.5">
      {(unit.gear ?? []).map((id, i) => (
        <GearIcon key={`${id}${i}`} id={id} className="h-5 w-5 rounded bg-[#0b101d]/80" />
      ))}
    </span>
  );
  /** What the unit would get from the chosen piece. */
  const offer = (unit: UnitInstance) => {
    if (!gear) return null;
    const result = previewEquip(unit, gear, GEAR_CONFIG);
    return (
      <span className="absolute inset-x-0.5 bottom-0.5 truncate rounded bg-amber-400 px-0.5 text-[9px] font-bold text-slate-900">
        {result === null ? t('gear.full') : result === gear ? `+ ${gearName(gear)}` : t('gear.becomes', { name: gearName(result) })}
      </span>
    );
  };
  const face = (unit: UnitInstance, size: string) => {
    const visual = UNIT_MAP[unit.definitionId]?.visual;
    return (
      <SpriteArt
        artKey={visual?.textureKey ?? ''}
        color={visual?.primaryColor ?? '#334155'}
        star={unit.star}
        className={`${size} pointer-events-none`}
      />
    );
  };
  const pickedUnit = runState.roster.find((unit) => unit.instanceId === picked);
  const pickedWay = pickedUnit && evolutionOf(pickedUnit, EVOLUTIONS);
  const nameOf = (unit: UnitInstance) => t(UNIT_MAP[unit.definitionId]?.nameKey ?? unit.definitionId);
  const seatNames = (runState.campfire?.unitIds ?? []).map((id) => t(UNIT_MAP[id]!.nameKey));
  const ghost = drag?.moved ? runState.roster.find((unit) => unit.instanceId === drag.unitId) : undefined;

  return (
    <div
      id="formation-panel"
      className="pointer-events-auto absolute inset-0 z-40 flex select-none flex-col justify-end bg-black/60 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[92%] flex-col gap-2.5 overflow-y-auto rounded-t-2xl border-t border-[#334155] bg-[#121a2d] p-3.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-emerald-300">{t('formation.title')}</h2>
          <span className="text-[11px] font-semibold text-slate-300">
            {t('formation.squad', { used: deployed.length, max: runState.maxSquadSlots })}
          </span>
          <button
            type="button"
            id="btn-formation-close"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-emerald-400/60 bg-emerald-500/20 px-4 py-1.5 text-xs font-bold text-emerald-100"
          >
            {t('formation.close')}
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-300">{t('formation.help')}</p>

        <div>
          <p className="mb-1 text-center text-[10px] font-semibold text-rose-300">{t('formation.front')}</p>
          <div className="grid grid-cols-4 gap-1.5 border-t-2 border-rose-400/40 pt-2">
            {CELLS.map((cell) => {
              const unit = deployed.find((entry) => entry.gridCol === cell.col && entry.gridRow === cell.row);
              const wished = unit ? undefined : plan?.find((entry) => entry.col === cell.col && entry.row === cell.row);
              const active = unit !== undefined && unit.instanceId === picked;
              return (
                <button
                  key={`${cell.col},${cell.row}`}
                  type="button"
                  data-cell={`${cell.col},${cell.row}`}
                  aria-label={
                    t('formation.cell', { row: cell.row + 1, col: cell.col + 1 }) + (unit ? `: ${nameOf(unit)}` : '')
                  }
                  onPointerDown={unit && startDrag(unit.instanceId)}
                  onClick={() => {
                    if (gear) {
                      if (unit) giveGear(unit.instanceId);
                    } else if (picked && picked !== unit?.instanceId) place(picked, cell);
                    else setPicked(active ? null : (unit?.instanceId ?? null));
                  }}
                  style={{ touchAction: 'none' }}
                  className={`relative flex h-20 flex-col items-center justify-center rounded-xl border ${
                    active
                      ? 'border-amber-300 bg-amber-500/20'
                      : unit
                        ? 'border-emerald-500/40 bg-[#1a2642]'
                        : picked || ghost
                          ? 'border-dashed border-sky-400/70 bg-sky-500/10'
                          : 'border-dashed border-[#334155] bg-[#0f172a]/70'
                  }`}
                >
                  {wished && (
                    <SpriteArt artKey={UNIT_MAP[wished.id]!.visual.textureKey} color={UNIT_MAP[wished.id]!.visual.primaryColor} className="pointer-events-none h-12 w-12 opacity-30 grayscale" />
                  )}
                  {unit && (
                    <>
                      <span className={ghost === unit ? 'opacity-30' : ''}>{face(unit, unit.temper ? 'h-12 w-12' : 'h-14 w-14')}</span>
                      <span className="text-[10px] leading-none text-amber-300">{marksOf(unit)}</span>
                      {unit.fused && <SpriteArt artKey={UNIT_MAP[unit.fused]!.visual.textureKey} color={UNIT_MAP[unit.fused]!.visual.primaryColor} className="pointer-events-none absolute bottom-1 right-1 h-7 w-7 rounded-full bg-fuchsia-500/40" />}
                      <span className="absolute right-1 top-1">{worn(unit)}</span>
                      {unit.temper && <span className="mt-0.5 whitespace-nowrap text-[9px] font-semibold leading-none text-lime-200">{t(`temper.${unit.temper}.name`)}</span>}
                      {offer(unit)}
                      {covered(unit) && (
                        <span className="absolute left-1 top-1 rounded bg-sky-500/80 px-1 text-[9px] font-bold text-white">
                          {t('formation.covered')}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {pickedUnit?.temper && (
          <p id="picked-temper" className="rounded-lg bg-lime-500/15 px-2.5 py-1.5 text-[11px] text-lime-50">
            <b>{t('temper.is', { name: nameOf(pickedUnit), temper: t(`temper.${pickedUnit.temper}.name`) })}</b> {t(`temper.${pickedUnit.temper}.what`)}
          </p>
        )}

        {pickedUnit && (
          <button
            type="button"
            id="btn-picked-stats"
            onClick={() => EventBus.emit('stats:requested', { unitId: pickedUnit.instanceId })}
            className="min-h-[40px] rounded-lg border border-sky-400/60 bg-sky-500/20 text-xs font-bold text-sky-100"
          >
            {t('sheet.unit', { name: nameOf(pickedUnit) })}
          </button>
        )}

        {pickedUnit && !isArena && <FusionBox unit={pickedUnit} />}

        {!isArena && <PlanPicker plan={plan} />}

        {readyDuos.length > 0 && (
          <p id="ready-duos" className="rounded-lg bg-violet-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-violet-100">
            {t('duo.beside', { names: readyDuos.map(({ id }) => t(`duo.${id}.name`)).join(', ') })}
          </p>
        )}

        {runState.campfire && runState.campfire.kind !== 'rest' && (
          <p id="campfire-seat" className="rounded-lg bg-orange-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-orange-100">
            {t(`fire.${runState.campfire.kind === 'pals' ? 'palsNow' : 'trainedNow'}`, { one: seatNames[0] ?? '', other: seatNames[1] ?? '' })}
          </p>
        )}

        {pickedWay && (
          <div id="picked-way" className="rounded-xl border border-amber-300/50 bg-[#1a2238] p-2.5 text-[11px] text-slate-200">
            <p className="text-xs font-bold text-amber-200">◆ {wayName(pickedUnit!.definitionId, pickedWay.id)}</p>
            <p className="leading-snug">{describeWay(pickedUnit!.definitionId, pickedWay).join(' · ')}</p>
          </div>
        )}

        {hasGear && (
          <GearTray
            bag={runState.gearBag}
            picked={gear}
            onPick={(id) => {
              setPickedGear(id);
              setPicked(null);
            }}
            unit={pickedUnit}
          />
        )}

        <ul className="space-y-0.5 text-[11px] leading-relaxed text-slate-300">
          <li>{t('formation.cover', { pct: FORMATION_CONFIG.coverReductionPct })}</li>
          <li>{t('formation.row')}</li>
        </ul>

        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          {t('formation.bench', { used: bench.length, max: SHOP_CONFIG.benchCapacity })}
        </p>
        <div className="grid min-h-[60px] grid-cols-6 gap-1.5">
          {bench.map((unit) => (
            <button
              key={unit.instanceId}
              type="button"
              aria-label={nameOf(unit)}
              onPointerDown={startDrag(unit.instanceId)}
              onClick={() => (gear ? giveGear(unit.instanceId) : setPicked(picked === unit.instanceId ? null : unit.instanceId))}
              style={{ touchAction: 'none' }}
              className={`relative flex flex-col items-center rounded-lg border p-1 ${
                picked === unit.instanceId ? 'border-amber-300 bg-amber-500/20' : 'border-[#24324f] bg-[#0f172a]'
              }`}
            >
              {face(unit, 'h-10 w-10')}
              <span className="absolute right-0.5 top-0.5">{worn(unit)}</span>
              {offer(unit)}
              <span className="text-[9px] leading-none text-amber-300">{marksOf(unit)}</span>
            </button>
          ))}
        </div>
      </div>
      {ghost && drag && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `calc(${drag.x}px / var(--ui-zoom, 1))`, top: `calc(${drag.y}px / var(--ui-zoom, 1))` }}
        >
          {face(ghost, 'h-20 w-20')}
        </div>
      )}
    </div>
  );
}
