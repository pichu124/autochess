import type { HuntProgress, PackConfig, PackMember, SaveState } from './types';

/** The letters of sync codes: none of them looks like another. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_LENGTH = 6;
const FULL = 1000;

export const newPackCode = (bytes: Uint8Array): string => Array.from(bytes.slice(0, CODE_LENGTH), (byte) => ALPHABET[byte % ALPHABET.length]).join('');

export function readPackCode(text: string): string | null {
  const letters = text.toUpperCase().replace(/[\s-]/g, '');
  return letters.length === CODE_LENGTH && [...letters].every((letter) => ALPHABET.includes(letter)) ? letters : null;
}

/** What a player did to their own boss of the week, in thousandths of its health. */
export function packShare({ maxHp, dealt }: Pick<HuntProgress, 'maxHp' | 'dealt'>): number {
  if (maxHp <= 0 || dealt <= 0) return 0;
  return Math.min(FULL, Math.max(1, Math.floor((dealt / maxHp) * FULL)));
}

export function packState(members: readonly PackMember[], { minMembers, hpPerMember }: PackConfig): { maxHp: number; dealt: number; isWon: boolean } {
  const maxHp = Math.max(minMembers, members.length) * hpPerMember;
  const dealt = Math.min(maxHp, members.reduce((sum, { done }) => sum + done, 0));
  return { maxHp, dealt, isWon: dealt >= maxHp };
}

/** The save with the prize of the week, or null when there is none to give. */
export function payPack(save: SaveState, week: string, members: readonly PackMember[], config: PackConfig): SaveState | null {
  const tookPart = members.some(({ isMe, done }) => isMe && done > 0);
  if (week <= save.pack.paidWeek || !tookPart || !packState(members, config).isWon) return null;
  return { ...save, pack: { ...save.pack, paidWeek: week }, commander: { ...save.commander, gold: save.commander.gold + config.gems } };
}
