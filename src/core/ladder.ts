import { decodeArmy, encodeArmy } from './army';
import type { ArmyLists, LadderConfig, LadderFoe, League, SaveState } from './types';

export function leagueOf(points: number, { leagues }: LadderConfig): League {
  return leagues.filter(({ from }) => points >= from).at(-1) ?? leagues[0]!;
}

/** How many times stronger than usual a squad with so many points holds its place. */
export function guardStat(points: number, { guard }: LadderConfig): number {
  return 1 + (Math.max(0, points - guard.from) / 100) * (guard.pctPer100 / 100);
}

export function nextLeague(points: number, { leagues }: LadderConfig): League | null {
  return leagues.find(({ from }) => from > points) ?? null;
}

/** Other players first; squads of the game fill the places that are left. The weakest comes first. */
export function pickFoes(players: readonly LadderFoe[], points: number, config: LadderConfig, lists: ArmyLists): LadderFoe[] {
  const real = players.filter(({ army }) => decodeArmy(army, lists)).slice(0, config.offered);
  const house = config.house
    .map((squad) => ({ id: `h${squad.points}`, name: `ladder.house.${squad.id}`, army: encodeArmy(squad.army, lists), points: squad.points }))
    .sort((a, b) => Math.abs(a.points - points) - Math.abs(b.points - points));
  return [...real, ...house.slice(0, config.offered - real.length)].sort((a, b) => a.points - b.points);
}

/** The gold for how last week ended; null points mean there was no fight. Nothing when it has been paid. */
export function payLeague(
  save: SaveState,
  weekKey: string,
  lastPoints: number | null,
  config: LadderConfig,
): { saveState: SaveState; league: League } | null {
  if (lastPoints === null || save.ladder.paidWeek === weekKey) return null;
  const league = leagueOf(lastPoints, config);
  return {
    league,
    saveState: { ...save, ladder: { paidWeek: weekKey }, commander: { ...save.commander, gold: save.commander.gold + league.gold } },
  };
}
