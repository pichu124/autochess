import { isOnGround } from './islands';
import { terrainAt } from './terrain';
import type { StageDefinition, TacticKind, TacticSpot, TacticsConfig, TerrainPatch } from './types';

interface Point {
  x: number;
  y: number;
}

/** Puts powder kegs, hiding places and old towers around the fights of a stage. */
export function placeTactics(
  stage: StageDefinition,
  taken: readonly Point[],
  terrain: readonly TerrainPatch[],
  config: TacticsConfig,
  rng: () => number,
): TacticSpot[] {
  const spots: TacticSpot[] = [];
  const between = (from: number, to: number) => from + (to - from) * rng();
  const isFree = (at: Point) =>
    at.x > config.margin &&
    at.x < stage.mapWidth - config.margin &&
    at.y > config.margin &&
    at.y < stage.mapHeight - config.margin &&
    terrainAt(terrain, at) === null &&
    (!stage.islands || isOnGround(stage.islands, at)) &&
    [...taken, ...spots, stage.spawnPoint].every((other) => Math.hypot(other.x - at.x, other.y - at.y) >= config.gap);

  const place = (kind: TacticKind, campId: string, fight: Point & { aggroRadius: number }) => {
    const { from = fight.aggroRadius, to = fight.aggroRadius, angles } = config.places[kind];
    for (let i = 0; i < config.tries; i += 1) {
      const [least, most] = angles[Math.floor(rng() * angles.length)]!;
      const angle = (between(least, most) * Math.PI) / 180;
      const away = between(from, to);
      const at = { x: Math.round(fight.x + Math.cos(angle) * away), y: Math.round(fight.y + Math.sin(angle) * away) };
      if (!isFree(at)) continue;
      spots.push({ id: `${campId}_${kind}_${spots.length}`, kind, campId, ...at });
      return;
    }
  };
  const placeMany = (kegs: number, towers: number, campId: string, fight: Point & { aggroRadius: number }) => {
    for (let i = 0; i < kegs; i += 1) place('keg', campId, fight);
    for (let i = 0; i < towers; i += 1) place('tower', campId, fight);
  };

  // All waves are fought on the same spot.
  if (stage.siege) {
    placeMany(config.inSiege.kegs, config.inSiege.tower, 'siege', stage.camps[0]!);
    return spots;
  }
  const { kegs, towerChance, thicketChance } = config.perCamp;
  for (const camp of stage.camps) {
    placeMany(Math.round(between(kegs[0], kegs[1])), rng() < towerChance ? 1 : 0, camp.id, camp);
    if (rng() < thicketChance) place('thicket', camp.id, camp);
  }
  placeMany(config.atBoss.kegs, config.atBoss.tower, stage.boss.id, stage.boss);
  return spots;
}

/** The hiding place of a camp that the Commander stands in, if any. */
export function hiddenIn(who: Point, campId: string, spots: readonly TacticSpot[], { thicket }: TacticsConfig): TacticSpot | null {
  return spots.find((spot) => spot.kind === 'thicket' && spot.campId === campId && Math.hypot(spot.x - who.x, spot.y - who.y) <= thicket.radius) ?? null;
}

export function tacticDamage(enemy: { maxHp: number; isBoss: boolean }, power: { damagePct: number; bossDamagePct: number }): number {
  return (enemy.maxHp * (enemy.isBoss ? power.bossDamagePct : power.damagePct)) / 100;
}
