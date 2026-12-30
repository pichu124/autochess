import React, { useState } from 'react';
import { withVillage } from '../../core/village';
import {
  COMMANDER_TARGET_ID,
  computeItemStats,
  findFusionTriplet,
  getEnhanceCost,
  getEquippedItemsForTarget,
  RARITY_ORDER,
} from '../../core/equipment';
import { weekKeyOf } from '../../core/journey';
import { canReforge, reforgeCost } from '../../core/market';
import { getDayKey } from '../../core/quests';
import type { EquipmentSlot, ItemInstance, SubStat } from '../../core/types';
import { ENHANCE_CONFIG, IDLE_CONFIG, LOOT_CONFIG, MARKET_CONFIG, VILLAGE_CONFIG, ITEM_RARITIES, ITEM_TEMPLATE_MAP, UNIT_MAP, t } from '../../data';
import { formatStatBadges } from '../formatStats';
import { describeEffects } from '../gearText';
import { marksOf } from '../marks';
import { useGameStore } from '../store/useGameStore';

const SLOTS: readonly EquipmentSlot[] = ['weapon', 'armor', 'accessory'];

const ACTION_CLASS =
  'rounded-lg border px-2 py-2 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:border-[#24324f] disabled:bg-[#162038] disabled:text-slate-500';

function itemLabel(item: ItemInstance): string {
  const template = ITEM_TEMPLATE_MAP[item.templateId];
  const name = template ? t(template.nameKey) : item.templateId;
  return item.enhanceLevel > 0 ? `${name} +${item.enhanceLevel}` : name;
}

export function EquipmentTab(): React.ReactElement {
  const inventory = useGameStore((s) => s.saveState.inventory);
  const gold = useGameStore((s) => s.saveState.commander.gold);
  const roster = useGameStore((s) => s.runState?.roster);
  const selectedItemId = useGameStore((s) => s.selectedItemId);
  const selectItem = useGameStore((s) => s.selectItem);
  const equip = useGameStore((s) => s.equipInventoryItem);
  const unequip = useGameStore((s) => s.unequipInventoryItem);
  const enhance = useGameStore((s) => s.enhanceInventoryItem);
  const fuse = useGameStore((s) => s.fuseInventoryItem);
  const [chosenTargetId, setChosenTargetId] = useState(COMMANDER_TARGET_ID);

  const targets = [
    { id: COMMANDER_TARGET_ID, name: t('commander.name') },
    ...(roster ?? []).map((unit) => {
      const def = UNIT_MAP[unit.definitionId];
      const name = def ? t(def.nameKey) : unit.definitionId;
      return { id: unit.instanceId, name: `${name} ${marksOf(unit)}` };
    }),
  ];
  // A chosen unit can disappear when a new run starts, so fall back to the Commander.
  const target = targets.find((entry) => entry.id === chosenTargetId) ?? targets[0]!;
  const worn = getEquippedItemsForTarget(inventory, target.id);

  const sorted = [...inventory].sort(
    (a, b) =>
      RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) ||
      a.templateId.localeCompare(b.templateId) ||
      b.enhanceLevel - a.enhanceLevel,
  );
  const selected = inventory.find((item) => item.instanceId === selectedItemId);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <div>
        <p className="mb-1 text-[11px] font-semibold text-slate-300">{t('inventory.target')}</p>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {targets.map((entry) => (
            <button
              key={entry.id}
              type="button"
              id={`btn-target-${entry.id}`}
              aria-pressed={entry.id === target.id}
              onClick={() => setChosenTargetId(entry.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                entry.id === target.id
                  ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                  : 'border-[#24324f] bg-[#121a2d] text-slate-300'
              }`}
            >
              {entry.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {SLOTS.map((slot) => {
          const item = worn.find((entry) => ITEM_TEMPLATE_MAP[entry.templateId]?.slot === slot);
          return (
            <button
              key={slot}
              type="button"
              id={`btn-slot-${slot}`}
              disabled={!item}
              onClick={() => item && selectItem(item.instanceId)}
              className="min-w-0 rounded-xl border border-[#24324f] bg-[#121a2d] p-2 text-left disabled:border-dashed"
              style={item ? { borderColor: ITEM_RARITIES[item.rarity].color } : undefined}
            >
              <span className="block text-[10px] text-slate-400">{t(`app.itemSlot.${slot}`)}</span>
              <span
                className="block truncate text-[11px] font-semibold text-slate-500"
                style={item ? { color: ITEM_RARITIES[item.rarity].color } : undefined}
              >
                {item ? itemLabel(item) : t('inventory.emptySlot')}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] leading-relaxed text-slate-400">
        {t(target.id === COMMANDER_TARGET_ID ? 'inventory.commanderHint' : 'inventory.unitHint')}
      </p>

      <div className="flex min-h-0 flex-1 flex-col">
        <p className="mb-1 text-[11px] font-semibold text-slate-300">
          {t('inventory.bag', { count: inventory.length })}
        </p>
        {sorted.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#24324f] p-3 text-[11px] text-slate-400">
            {t('panel.inventory.empty')}
          </p>
        ) : (
          <div className="grid grid-cols-2 content-start gap-1.5 overflow-y-auto">
            {sorted.map((item) => {
              const wearer = targets.find((entry) => entry.id === item.equippedBy);
              const slot = ITEM_TEMPLATE_MAP[item.templateId]?.slot;
              return (
                <button
                  key={item.instanceId}
                  type="button"
                  data-item-id={item.instanceId}
                  aria-pressed={item.instanceId === selectedItemId}
                  onClick={() => selectItem(item.instanceId)}
                  className={`min-w-0 rounded-xl border p-2 text-left ${
                    item.instanceId === selectedItemId
                      ? 'border-sky-400 bg-[#1a2642]'
                      : 'border-[#24324f] bg-[#121a2d]'
                  }`}
                >
                  <span
                    className="block truncate text-[11px] font-bold"
                    style={{ color: ITEM_RARITIES[item.rarity].color }}
                  >
                    {itemLabel(item)}
                  </span>
                  <span className="block truncate text-[10px] text-slate-400">
                    {wearer
                      ? t('inventory.wornBy', { name: wearer.name })
                      : `${t(ITEM_RARITIES[item.rarity].nameKey)} · ${slot ? t(`app.itemSlot.${slot}`) : ''}`}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected ? (
        <SelectedItemActions
          item={selected}
          inventory={inventory}
          gold={gold}
          targetId={target.id}
          targetName={target.name}
          onEquip={() => equip(selected.instanceId, target.id)}
          onUnequip={() => unequip(selected.instanceId)}
          onEnhance={() => enhance(selected.instanceId)}
          onFuse={() => fuse(selected.instanceId)}
        />
      ) : (
        sorted.length > 0 && (
          <p className="rounded-xl border border-dashed border-[#24324f] p-3 text-center text-[11px] text-slate-400">
            {t('inventory.selectHint')}
          </p>
        )
      )}
    </div>
  );
}

const subLine = (item: ItemInstance, { stat, value }: SubStat) =>
  formatStatBadges({ [stat]: Math.round(value * ITEM_RARITIES[item.rarity].statMultiplier * 10) / 10 }).join('');

/** The second line of a piece: rolled as often as the gems reach, and nothing good is lost by trying. */
function ReforgeRow({ item }: { item: ItemInstance }): React.ReactElement {
  const market = useGameStore((s) => s.saveState.market);
  const gems = useGameStore((s) => s.saveState.commander.gold);
  const reforge = useGameStore((s) => s.reforge);
  const answer = useGameStore((s) => s.answerReforge);
  const cost = reforgeCost(market, weekKeyOf(getDayKey(Date.now())), MARKET_CONFIG);
  const offer = market.offer?.itemId === item.instanceId ? market.offer.sub : null;
  return (
    <div id="reforge" className="space-y-1.5 border-t border-[#24324f] pt-2 text-[11px]">
      {item.sub && <p className="font-semibold text-teal-200">{t('reforge.now', { line: subLine(item, item.sub) })}</p>}
      {offer ? (
        <>
          <p className="font-bold text-amber-200">{t('reforge.new', { line: subLine(item, offer) })}</p>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" id="btn-reforge-keep" onClick={() => answer(false)} className={`${ACTION_CLASS} border-slate-500 bg-slate-600/30 text-slate-100`}>
              {t('reforge.keep')}
            </button>
            <button type="button" id="btn-reforge-take" onClick={() => answer(true)} className={`${ACTION_CLASS} border-amber-400/60 bg-amber-500/20 text-amber-100`}>
              {t('reforge.take')}
            </button>
          </div>
        </>
      ) : (
        <>
          <button type="button" id="btn-reforge" disabled={gems < cost} onClick={() => reforge(item.instanceId)} className={`${ACTION_CLASS} w-full border-teal-400/60 bg-teal-500/20 text-teal-100`}>
            {t('reforge.do', { cost })}
          </button>
          <p className="text-[10px] text-slate-400">{t('reforge.hint')}</p>
        </>
      )}
    </div>
  );
}

interface SelectedItemActionsProps {
  item: ItemInstance;
  inventory: readonly ItemInstance[];
  gold: number;
  targetId: string;
  targetName: string;
  onEquip: () => void;
  onUnequip: () => void;
  onEnhance: () => void;
  onFuse: () => void;
}

function SelectedItemActions(props: SelectedItemActionsProps): React.ReactElement {
  const { item, inventory, gold, targetId, targetName } = props;
  const village = useGameStore((s) => s.saveState.village);
  const prices = withVillage({ village }, VILLAGE_CONFIG, ENHANCE_CONFIG, IDLE_CONFIG).enhance;
  const template = ITEM_TEMPLATE_MAP[item.templateId];
  const badges = template
    ? formatStatBadges(computeItemStats(item, template, ITEM_RARITIES, ENHANCE_CONFIG))
    : [];
  const cost = getEnhanceCost(item, prices);
  const enhanceMaxed = item.enhanceLevel >= ENHANCE_CONFIG.maxLevel;
  const freeCopies = inventory.filter(
    (entry) =>
      entry.templateId === item.templateId &&
      entry.rarity === item.rarity &&
      entry.equippedBy === null,
  ).length;

  return (
    <div className="space-y-2 rounded-xl border border-[#334155] bg-[#121a2d] p-2.5">
      <div>
        <p className="text-xs font-bold" style={{ color: ITEM_RARITIES[item.rarity].color }}>
          {itemLabel(item)} · {t(ITEM_RARITIES[item.rarity].nameKey)}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-200">{badges.join(', ')}</p>
        {item.rarity === 'ancient' && (
          <div id="ancient-effect" className="mt-1 text-[11px] font-semibold text-rose-200">
            {describeEffects(template?.ancient ?? {}).map((line) => <p key={line}>{line}</p>)}
            <p className="text-[10px] font-normal text-slate-400">{t('loot.commanderShare', { pct: LOOT_CONFIG.commanderSharePct })}</p>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {item.equippedBy === targetId ? (
          <button
            type="button"
            id="btn-item-unequip"
            onClick={props.onUnequip}
            className={`${ACTION_CLASS} col-span-2 border-rose-400/50 bg-rose-500/15 text-rose-100`}
          >
            {t('inventory.unequip')}
          </button>
        ) : (
          <button
            type="button"
            id="btn-item-equip"
            onClick={props.onEquip}
            className={`${ACTION_CLASS} col-span-2 border-sky-400/60 bg-sky-500/25 text-sky-50`}
          >
            {t('inventory.equip', { name: targetName })}
          </button>
        )}
        <button
          type="button"
          id="btn-item-enhance"
          disabled={enhanceMaxed || gold < cost}
          onClick={props.onEnhance}
          className={`${ACTION_CLASS} border-amber-400/60 bg-amber-500/20 text-amber-100`}
        >
          {enhanceMaxed
            ? t('inventory.enhanceMax')
            : t('inventory.enhanceCost', { level: item.enhanceLevel + 1, cost })}
        </button>
        <button
          type="button"
          id="btn-item-fuse"
          disabled={findFusionTriplet(inventory, item.instanceId) === null}
          onClick={props.onFuse}
          className={`${ACTION_CLASS} border-violet-400/60 bg-violet-500/20 text-violet-100`}
        >
          {t('inventory.fuseCount', { count: Math.min(3, freeCopies) })}
        </button>
      </div>
      {canReforge(item, MARKET_CONFIG) && <ReforgeRow item={item} />}
    </div>
  );
}
