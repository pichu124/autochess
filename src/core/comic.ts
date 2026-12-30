import type { ComicConfig, ComicPanel, RunBeat, TurnKind } from './types';

type FightBeat = Extract<RunBeat, { kind: 'fight' }>;

const isFight = (beat: RunBeat): beat is FightBeat => beat.kind === 'fight';

/** Without a fight that was won there is no story yet. */
export const hasComic = (diary: readonly RunBeat[] | undefined): boolean => diary?.some(isFight) === true;

const turnOf = (beat: RunBeat): TurnKind | null =>
  beat.kind === 'start' || beat.kind === 'fight' ? null : beat.kind === 'star' ? (beat.star === 3 ? 'star3' : 'star2') : beat.kind;

function dangerPanel(fights: readonly FightBeat[], { calmFromPct, fallenPct }: ComicConfig): ComicPanel {
  const margin = ({ lowPct, fallen }: FightBeat) => lowPct - fallen * fallenPct;
  const worst = fights.reduce((a, b) => (margin(b) < margin(a) ? b : a));
  const mood = margin(worst) >= calmFromPct ? 'calm' : worst.fallen > 0 ? 'fallen' : 'close';
  return { scene: 'danger', textKey: `comic.danger.${mood}`, vars: { camp: worst.camp, pct: worst.lowPct, fallen: worst.fallen }, heroes: [], foe: worst.foeId };
}

function turnPanel(diary: readonly RunBeat[], fights: readonly FightBeat[], { weights }: ComicConfig): ComicPanel {
  const weightOf = (beat: RunBeat) => weights[turnOf(beat)!] ?? 0;
  const best = diary.filter((beat) => turnOf(beat)).reduce<RunBeat | null>((top, beat) => (!top || weightOf(beat) >= weightOf(top) ? beat : top), null);
  const base = { scene: 'turn' as const, vars: {}, heroes: [] as string[] };
  if (!best) return { ...base, textKey: 'comic.turn.hero', heroes: [fights.at(-1)!.heroId] };
  const textKey = `comic.turn.${turnOf(best)}`;
  if (best.kind === 'star' || best.kind === 'awake') return { ...base, textKey, heroes: [best.unitId] };
  if (best.kind === 'fused') return { ...base, textKey, heroes: [best.unitId, best.otherId] };
  if (best.kind === 'tamed' || best.kind === 'avenged') return { ...base, textKey, foe: best.foeId };
  if (best.kind === 'relic') return { ...base, textKey, relicId: best.relicId };
  return { ...base, textKey, vars: { gold: best.kind === 'wager' ? best.gold : 0 }, heroes: [fights.at(-1)!.heroId] };
}

/** Four pictures: how it began, how close it got, what changed it and how it ended. */
export function comicOf(diary: readonly RunBeat[], end: { victory: boolean; foe?: string | undefined }, config: ComicConfig): ComicPanel[] {
  const fights = diary.filter(isFight);
  const start = diary.find((beat) => beat.kind === 'start');
  return [
    { scene: 'start', textKey: 'comic.start', vars: {}, heroes: start?.kind === 'start' ? start.unitIds : [] },
    dangerPanel(fights, config),
    turnPanel(diary, fights, config),
    { scene: 'end', textKey: `comic.end.${end.victory ? 'won' : end.foe ? 'lost' : 'midway'}`, vars: {}, heroes: [], ...(end.foe && { foe: end.foe }) },
  ];
}
