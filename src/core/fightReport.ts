import type { FightReport, FightReportRow, StarLevel } from './types';

/** Skills and relics of the Commander count for this row. */
export const COMMANDER_ROW = 'commander';

/** Companions have rows too, named like their fighters. */
export const COMPANION_ROWS = 'companion_';

/** Whether a row is about somebody of the squad. */
export const isHeroRow = (id: string): boolean => id !== COMMANDER_ROW && !id.startsWith(COMPANION_ROWS);

export type FightDeed = 'dealt' | 'taken' | 'healed';

/** Counts what everyone did in one fight. */
export class FightTally {
  private readonly rows = new Map<string, FightReportRow>();

  join(id: string, definitionId: string, star: StarLevel): void {
    const known = this.rows.get(id);
    this.rows.set(id, known ? { ...known, definitionId, star } : { id, definitionId, star, dealt: 0, taken: 0, healed: 0 });
  }

  add(id: string, deed: FightDeed, amount: number): void {
    if (!(amount > 0)) return;
    if (id === COMMANDER_ROW && !this.rows.has(id)) this.join(id, COMMANDER_ROW, 1);
    const row = this.rows.get(id);
    if (row) row[deed] += amount;
  }

  /** Who of the squad did the most damage so far; null before the first blow. */
  best(): string | null {
    let top: FightReportRow | null = null;
    for (const row of this.rows.values()) if (isHeroRow(row.id) && row.dealt > (top?.dealt ?? 0)) top = row;
    return top?.id ?? null;
  }

  report(meta: Omit<FightReport, 'rows'>): FightReport {
    const rows = [...this.rows.values()]
      .map((row) => ({
        ...row,
        dealt: Math.round(row.dealt),
        taken: Math.round(row.taken),
        healed: Math.round(row.healed),
      }))
      .sort((a, b) => b.dealt - a.dealt || Number(a.id === COMMANDER_ROW) - Number(b.id === COMMANDER_ROW));
    return { ...meta, rows };
  }
}
