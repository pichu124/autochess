import { computeUnitEffectiveStats, mergeStatModifiers } from './synergy';
import type {
  CompanionConfig,
  CompanionDefinition,
  CompanionTalent,
  CompanionsSave,
  StarLevel,
  StatModifier,
  UnitDefinition,
  UnitEffectiveStats,
} from './types';

export const noCompanions = (): CompanionsSave => ({ known: {}, along: [] });

const definitionOf = (id: string, { companions }: CompanionConfig): CompanionDefinition | undefined => companions.find((one) => one.id === id);

const mostExp = ({ expCurve, levelCap }: CompanionConfig): number => expCurve.slice(0, levelCap - 1).reduce((sum, need) => sum + need, 0);

/** The level that all experience so far makes, and the way to the next. Nothing is needed at the cap. */
export function companionLevel(exp: number, { expCurve, levelCap }: CompanionConfig): { level: number; into: number; need: number } {
  let into = exp;
  for (let level = 1; level < levelCap; level += 1) {
    const need = expCurve[level - 1] ?? Infinity;
    if (into < need) return { level, into, need };
    into -= need;
  }
  return { level: levelCap, into: 0, need: 0 };
}

const learn = (save: CompanionsSave, id: string, exp: number, config: CompanionConfig): CompanionsSave => {
  const friend = save.known[id]!;
  return { ...save, known: { ...save.known, [id]: { ...friend, exp: Math.min(mostExp(config), friend.exp + exp) } } };
};

/** Walks along at once when there is room. Whoever is known already learns something instead. */
export function joinCompanion(save: CompanionsSave, id: string, config: CompanionConfig): { companions: CompanionsSave; isNew: boolean } {
  if (!definitionOf(id, config)) return { companions: save, isNew: false };
  if (save.known[id]) return { companions: learn(save, id, config.againExp, config), isNew: false };
  const along = save.along.length < config.most ? [...save.along, id] : save.along;
  return { companions: { known: { ...save.known, [id]: { exp: 0, talents: [] } }, along }, isNew: true };
}

/** Everybody who walks along learns from what was won. */
export function learnAlong(save: CompanionsSave, exp: number, config: CompanionConfig): { companions: CompanionsSave; leveled: string[] } {
  const here = save.along.filter((id) => save.known[id]);
  const companions = here.reduce((now, id) => learn(now, id, exp, config), save);
  const levelIn = (from: CompanionsSave, id: string) => companionLevel(from.known[id]!.exp, config).level;
  return { companions, leveled: here.filter((id) => levelIn(companions, id) > levelIn(save, id)) };
}

/** Along or at rest. When too many walk along, the one longest there makes way. */
export function toggleAlong(save: CompanionsSave, id: string, { most }: CompanionConfig): CompanionsSave {
  if (!save.known[id]) return save;
  return { ...save, along: save.along.includes(id) ? save.along.filter((one) => one !== id) : [...save.along, id].slice(-most) };
}

/** The next step that waits for a choice. */
export function openTalents(save: CompanionsSave, id: string, config: CompanionConfig): { level: number; options: CompanionTalent[] } | null {
  const friend = save.known[id];
  if (!friend) return null;
  const { level } = companionLevel(friend.exp, config);
  return definitionOf(id, config)?.talents.find((step) => step.level <= level && !step.options.some((option) => friend.talents.includes(option.id))) ?? null;
}

export function chooseTalent(save: CompanionsSave, id: string, talentId: string, config: CompanionConfig): CompanionsSave {
  if (!openTalents(save, id, config)?.options.some((option) => option.id === talentId)) return save;
  const friend = save.known[id]!;
  return { ...save, known: { ...save.known, [id]: { ...friend, talents: [...friend.talents, talentId] } } };
}

/** Free, so that nobody has to regret a choice. */
export function forgetTalents(save: CompanionsSave, id: string): CompanionsSave {
  const friend = save.known[id];
  return friend ? { ...save, known: { ...save.known, [id]: { ...friend, talents: [] } } } : save;
}

/** What a companion has chosen so far. */
export function talentsOf(save: CompanionsSave, id: string, config: CompanionConfig): CompanionTalent[] {
  const chosen = save.known[id]?.talents ?? [];
  return (definitionOf(id, config)?.talents ?? []).flatMap(({ options }) => options.filter((option) => chosen.includes(option.id)));
}

/** What those along do for every hero of the squad. */
export function companionAura(save: CompanionsSave, config: CompanionConfig): StatModifier {
  return mergeStatModifiers(...save.along.flatMap((id) => talentsOf(save, id, config).map(({ squad }) => squad)));
}

/** It looks like a hero of more stars as it grows. */
export function companionStar(level: number, { starLevels }: CompanionConfig): StarLevel {
  return level >= starLevels[1] ? 3 : level >= starLevels[0] ? 2 : 1;
}

/** The companion as a fighter; `strength` is how much stronger everything in this region is. */
export function companionFighter(
  id: string,
  save: CompanionsSave,
  config: CompanionConfig,
  units: Readonly<Record<string, UnitDefinition>>,
  strength: number,
): { definition: UnitDefinition; stats: UnitEffectiveStats; star: StarLevel } | null {
  const friend = save.known[id];
  const unit = units[definitionOf(id, config)?.unitId ?? ''];
  if (!friend || !unit) return null;
  const { level } = companionLevel(friend.exp, config);
  const talents = talentsOf(save, id, config);
  const sum = (key: 'skillPct' | 'reachPct') => talents.reduce((total, talent) => total + (talent[key] ?? 0), 0);
  const growth = (config.basePct / 100) * (1 + (config.perLevelPct * (level - 1)) / 100) * strength;
  const { baseStats, ultimate, visual } = unit;
  const definition: UnitDefinition = {
    ...unit,
    id: `companion_${id}`,
    nameKey: `companion.${id}.name`,
    cost: 0,
    origins: [],
    classes: [],
    baseStats: { ...baseStats, hp: baseStats.hp * growth, atk: baseStats.atk * growth },
    ultimate: { ...ultimate, powerMultiplier: ultimate.powerMultiplier * (1 + sum('skillPct') / 100), radius: ultimate.radius * (1 + sum('reachPct') / 100) },
    visual,
  };
  const plain = { hpMult: 1, atkMult: 1, defMult: 1, skillMult: 1 };
  const stats = computeUnitEffectiveStats({
    unit: { instanceId: definition.id, definitionId: definition.id, star: 1, deployed: true },
    unitDef: definition,
    // Its level is its growth; the stars are only for show.
    starScaling: { '1': plain, '2': plain, '3': plain },
    equipmentModifiers: talents.map(({ own }) => own ?? {}),
  });
  return { definition, stats, star: companionStar(level, config) };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** What makes sense of a save that may be damaged, or from a version with other companions. */
export function sanitizeCompanions(raw: unknown, config?: CompanionConfig): CompanionsSave {
  if (!isRecord(raw) || !isRecord(raw['known'])) return noCompanions();
  const known: CompanionsSave['known'] = {};
  for (const [id, friend] of Object.entries(raw['known'])) {
    if (!isRecord(friend) || (config && !definitionOf(id, config))) continue;
    const exp = Math.max(0, Math.floor(Number(friend['exp']) || 0));
    const options = config && definitionOf(id, config)!.talents.flatMap((step) => step.options.map((option) => option.id));
    const talents = Array.isArray(friend['talents']) ? friend['talents'].filter((one): one is string => typeof one === 'string' && (!options || options.includes(one))) : [];
    known[id] = { exp, talents: [...new Set(talents)] };
  }
  const along = Array.isArray(raw['along']) ? raw['along'].filter((id): id is string => typeof id === 'string' && Object.hasOwn(known, id)) : [];
  return { known, along: [...new Set(along)].slice(0, config?.most) };
}
