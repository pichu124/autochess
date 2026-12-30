import type { AnswerConfig, BestiaryConfig, EnemyArchetype, SaveState, StageDefinition } from './types';

type Foe = Pick<EnemyArchetype, 'id' | 'role'>;

const ranksOf = ({ role }: Foe, { ranks }: BestiaryConfig) => (role === 'boss' ? ranks.boss : ranks.crowd);

/** How well a foe is known after so many wins, from 0 up. */
export function foeRank(foe: Foe, kills: number, config: BestiaryConfig): number {
  return ranksOf(foe, config).filter((rank) => kills >= rank.kills).length;
}

/** Wins needed for the next rank, or `null` when all is known. */
export function nextRankAt(foe: Foe, kills: number, config: BestiaryConfig): number | null {
  return ranksOf(foe, config)[foeRank(foe, kills, config)]?.kills ?? null;
}

/** Extra damage against a foe that is well known. */
export function foeDamagePct(foe: Foe, kills: number, config: BestiaryConfig): number {
  return ranksOf(foe, config)[foeRank(foe, kills, config) - 1]?.damagePct ?? 0;
}

/** Counts a win; `rank` is set when it brought a new one. */
export function recordFoe(saveState: SaveState, foe: Foe, config: BestiaryConfig): { saveState: SaveState; rank: number | null } {
  const before = saveState.foes[foe.id] ?? 0;
  const rank = foeRank(foe, before + 1, config);
  return {
    saveState: { ...saveState, foes: { ...saveState.foes, [foe.id]: before + 1 } },
    rank: rank > foeRank(foe, before, config) ? rank : null,
  };
}

/** The stages where a foe can be met. */
export function whereabouts(foeId: string, stages: readonly StageDefinition[], answers?: AnswerConfig): string[] {
  const isSent = Object.values(answers?.habits ?? {}).some(({ foe }) => foe === foeId);
  const lives = ({ camps, boss, secret, index }: StageDefinition) =>
    (isSent && index >= answers!.fromStage) ||
    boss.archetypeId === foeId ||
    secret?.bossId === foeId ||
    camps.some(({ enemies, later }) => [enemies, ...(later ?? [])].some((group) => group.some(({ archetypeId }) => archetypeId === foeId)));
  return stages.filter(lives).map(({ id }) => id);
}
