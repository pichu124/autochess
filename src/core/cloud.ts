/** Letters and digits nobody mistakes for each other. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_LENGTH = 16;
const NAME_MAX = 16;

/** Sixteen random bytes become the code that a save on the network answers to. */
export function newSyncCode(bytes: Uint8Array): string {
  const letters = Array.from(bytes.slice(0, CODE_LENGTH), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
  return letters.match(/.{4}/g)!.join('-');
}

/** The code as it was made, whatever case and spacing it was typed in; null when it cannot be one. */
export function readSyncCode(text: string): string | null {
  const letters = text.toUpperCase().replace(/[\s-]/g, '');
  const isCode = letters.length === CODE_LENGTH && [...letters].every((letter) => ALPHABET.includes(letter));
  return isCode ? letters.match(/.{4}/g)!.join('-') : null;
}

/** A name fit for the board, or null when nothing is left of it. */
export function cleanName(text: string): string | null {
  const plain = text.replace(/\s+/g, ' ').replace(/[\p{C}]/gu, '').trim();
  const name = plain.slice(0, NAME_MAX).trim();
  return name.length < 2 ? null : name;
}

/** `remoteRev` is null when nothing is there yet. Progress from elsewhere is never taken without asking. */
export function decideSync({ rev, isDirty }: { rev: number; isDirty: boolean }, remoteRev: number | null): 'none' | 'push' | 'ask' {
  if (remoteRev === null) return 'push';
  if (remoteRev !== rev) return 'ask';
  return isDirty ? 'push' : 'none';
}
