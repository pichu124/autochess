import type { IdleConfig, ReminderConfig } from './types';

/** When to tell the player that the store is full, or null when it is already. At night it waits for the morning. */
export function reminderAt(leftMs: number, nowMs: number, { maxHours }: Pick<IdleConfig, 'maxHours'>, { morningHour, nightHour }: ReminderConfig): number | null {
  const full = leftMs + maxHours * 3_600_000;
  if (full <= nowMs) return null;
  const at = new Date(full);
  if (at.getHours() >= nightHour) at.setDate(at.getDate() + 1);
  else if (at.getHours() >= morningHour) return full;
  at.setHours(morningHour, 0, 0, 0);
  return at.getTime();
}
